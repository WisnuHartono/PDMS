import 'fake-indexeddb/auto'
import { beforeAll, describe, expect, it } from 'vitest'
import { barisBku, belumDiBku, bkuDariRegister, bkuId, catatBku, hapusPembayaran } from '../src/bku'
import { IndexedDbBackend } from '../src/db'
import { bacaJam, bentrokDengan, semuaBentrok, susunMingguan } from '../src/jadwal'
import { namaKelasBaru, susunKenaikan, usulKeputusan, type Keputusan } from '../src/kenaikan'
import { cakupanDari } from '../src/security/cakupan'
import { pendaftarJadiSiswa, siapDiterima, sudahTerdata } from '../src/spmb'
import { getState, initStore, put } from '../src/store'
import type { Arsip, Jenjang, Pembayaran, Rombel, Siswa } from '../src/types'

const rombel = (id: string, p: Partial<Rombel> = {}) => ({ id, nama: id, jenjang: 'SD', tingkat: '1', tahunAjaran: '2026/2027', kurikulumId: 'k', siswaIds: [], ...p }) as Rombel
const siswa = (id: string, p: Partial<Siswa> = {}) => ({ id, nama: id, noInduk: id, jk: 'L', jenjang: 'SD', status: 'Aktif', ayah: {}, ibu: {}, wali: {}, ...p }) as Siswa
const arsip = (id: string, register: string, data: Arsip['data']) => ({ id, register, dibuat: '', data }) as Arsip
let n = 0
const uid = () => `baru${++n}`
const susun = (r: Rombel[], s: Siswa[], k: Record<string, Keputusan>, jenjangSekolah: Jenjang[] = ['SD']) => susunKenaikan({
  ta: '2026/2027', rombel: r, siswa: s, jenjangSekolah, uid, tanggalLulus: '2027-06-20',
  keputusan: (_, id) => k[id], namaBaru: (x) => namaKelasBaru(x, jenjangSekolah),
})

describe('kenaikan kelas', () => {
  it('nama kelas berikutnya', () => {
    const nama = (nm: string, jenjang: Jenjang, tingkat: string, j: Jenjang[] = [jenjang]) => namaKelasBaru(rombel('x', { nama: nm, jenjang, tingkat }), j)
    expect(nama('7A', 'SMP', '7')).toBe('8A')
    expect(nama('VII A', 'SMP', '7')).toBe('VIII A')
    expect(nama('KELAS A', 'TK', 'A')).toBe('KELAS B')
    expect(nama('6A', 'SD', '6')).toBe('')
  })
  it('naik, tinggal, dan lulus per siswa', () => {
    const r = [rombel('1A', { siswaIds: ['a', 'b', 'x'] }), rombel('6A', { tingkat: '6', siswaIds: ['c', 'd'] })]
    const s = [siswa('a'), siswa('b'), siswa('c'), siswa('d'), siswa('x', { status: 'Mutasi Keluar' as Siswa['status'] })]
    const h = susun(r, s, { a: 'Naik', b: 'Tinggal', c: 'Lulus', d: 'Tinggal' })
    const isi = Object.fromEntries(h.rombel.map((x) => [x.nama, x.siswaIds]))
    expect(isi).toEqual({ '2A': ['a'], '1A': ['b'], '6A': ['d'] })
    expect(h.siswa).toMatchObject([{ id: 'c', status: 'Lulus', tanggalKeluar: '2027-06-20' }])
    expect([h.naik, h.tinggal, h.lulus, h.kelasBaru]).toEqual([1, 2, 1, 3])
    expect(r[0].siswaIds).toEqual(['a', 'b', 'x'])
    // Dijalankan ulang: siswa yang sudah ditempatkan tidak digandakan
    const lagi = susun([...r, ...h.rombel], s.map((x) => h.siswa.find((y) => y.id === x.id) ?? x), { a: 'Tinggal', b: 'Naik' })
    expect([lagi.naik, lagi.tinggal, lagi.lulus]).toEqual([0, 0, 0])
    expect(lagi.rombel.flatMap((x) => x.siswaIds)).toEqual([])
  })
  it('usulan mengikuti keputusan rapor', () => {
    const r = rombel('1A')
    expect(usulKeputusan(r, ['SD'])).toBe('Naik')
    expect(usulKeputusan(r, ['SD'], 'Tinggal di kelas 1')).toBe('Tinggal')
    expect(usulKeputusan(r, ['SD'], 'Tidak naik ke kelas 2')).toBe('Tinggal')
    expect(usulKeputusan(rombel('6A', { tingkat: '6' }), ['SD'])).toBe('Lulus')
  })
})

describe('jadwal', () => {
  const r = [rombel('A'), rombel('B'), rombel('C', { indukId: 'A' })]
  const j = (id: string, kelas: string, guru: string, jam: string, hari = 'Senin') => arsip(id, 'jadwal', { rombel: kelas, guru, jam, hari })
  it('membaca jam', () => {
    for (const t of ['07.00–08.10', '7:00 - 8:10', '07.00 s.d. 08.10', '07.00 sd 08.10']) expect(bacaJam(t)).toEqual({ mulai: 420, selesai: 490 })
    for (const t of ['', 'jam ke-1', '08.10-07.00', '07.70-08.00']) expect(bacaJam(t)).toBeUndefined()
  })
  it('bentrok guru dan kelas, bukan jam yang bersambung atau kelas rangkap', () => {
    const d = [j('1', 'A', 'g', '07.00-08.00'), j('2', 'B', 'g', '07.30-08.30'), j('3', 'A', 'h', '07.10-07.20'), j('4', 'B', 'g', '08.30-09.00'), j('5', 'C', 'g', '07.00-08.00'), j('6', 'B', 'g', '07.00-08.00', 'Selasa')]
    expect(semuaBentrok(d, r).map((b) => `${b.a.id}${b.b.id}${b.sebab}`)).toEqual(['12guru', '13rombel', '25guru'])
    expect(bentrokDengan(d[0].data, '1', d, r).map((b) => b.a.id)).toEqual(['2', '3'])
    const m = susunMingguan([...d, j('7', 'A', 'g', 'pagi')])
    expect(m.baris[0].jam).toBe('07.00–08.00'); expect(m.takTerbaca.map((a) => a.id)).toEqual(['7'])
  })
})

describe('SPMB menjadi peserta didik', () => {
  const a = arsip('p', 'spmb', { hasil: 'Diterima', nama: 'Budi', jk: 'L', tglLahir: '2019-01-02', ortu: 'Siti', hubungan: 'Ibu', telp: '08', jalur: 'Mutasi', asal: 'SD Lain' })
  it('hanya yang diterima dan belum terdaftar', () => {
    expect(siapDiterima([a, arsip('q', 'spmb', { hasil: 'Cadangan' })], []).map((x) => x.id)).toEqual(['p'])
    expect(siapDiterima([{ ...a, data: { ...a.data, siswaId: 's' } }], [siswa('s')])).toEqual([])
    expect(sudahTerdata(a, [siswa('s', { nama: ' budi', tanggalLahir: '2019-01-02' })])?.id).toBe('s')
    expect(sudahTerdata(a, [siswa('s', { nama: 'Budi', tanggalLahir: '2018-01-02' })])).toBeUndefined()
  })
  it('data tersalin', () => {
    expect(pendaftarJadiSiswa(a, { id: 's', jenjang: 'SD', noInduk: '12', tanggalMasuk: '2027-07-01', kelas: rombel('2A', { tingkat: '2' }) }))
      .toMatchObject({ nama: 'Budi', ibu: { nama: 'Siti', telepon: '08' }, ayah: {}, jenisPendaftaran: 'Pindahan', pindahanDari: 'SD Lain', diterimaDiKelas: '2', status: 'Aktif' })
  })
})

describe('cakupan guru dan wali kelas', () => {
  const r = [
    rombel('A', { waliKelasId: 'g1', siswaIds: ['a'], pembelajaran: [{ mapelId: 'mtk', guruId: 'g2' }] as Rombel['pembelajaran'] }),
    rombel('B', { siswaIds: ['b'] }), rombel('C', { indukId: 'A', siswaIds: ['c'] }),
  ]
  const c = (peran: string, pegawaiId?: string, terbatas?: boolean) => cakupanDari({ akun: { pegawaiId }, peran: { id: peran, terbatas } } as never, r, '2026/2027')
  it('sesuai penugasan', () => {
    expect(c('admin').siswa('b')).toBe(true); expect(c('operator').terbatas).toBe(false); expect(c('operator', 'g1', true).terbatas).toBe(true)
    const w = c('wali', 'g1'); expect([w.rombel(r[0]), w.rombel(r[1]), w.mapel(r[0], 'ipa'), w.siswa('a'), w.siswa('b')]).toEqual([true, false, true, true, false])
    const g = c('guru', 'g2'); expect([g.wali(r[0]), g.mapel(r[0], 'mtk'), g.mapel(r[0], 'ipa'), g.siswa('a'), g.siswa('c'), g.siswa('b')]).toEqual([false, true, false, true, true, false])
    expect(c('guru').alasan).toContain('belum dihubungkan'); expect(c('guru', 'g9').alasan).toContain('belum ditetapkan')
    expect(cakupanDari(null, r, '2026/2027').siswa('a')).toBe(false)
  })
})

describe('pembayaran ke Buku Kas Umum', () => {
  beforeAll(() => initStore(new IndexedDbBackend('alur')))
  const b = { id: 'b1', tagihanId: 't1', siswaId: 'a', tanggal: '2026-07-10', jumlah: 150000, metode: 'Tunai', noKuitansi: 'KW-1' } as Pembayaran
  it('tercatat sekali, terhapus bersama', async () => {
    await put('siswa', siswa('a', { nama: 'Ani' })); await put('pembayaran', b)
    expect(belumDiBku([b], getState().arsip)).toHaveLength(1)
    await catatBku(b); await catatBku(b)
    expect(getState().arsip.filter((x) => x.register === 'bku')).toHaveLength(1)
    expect(barisBku(b).data).toMatchObject({ masuk: 150000, bukti: 'KW-1', sumber: 'Komite/Orang Tua' })
    expect(belumDiBku([b], getState().arsip)).toEqual([])
    expect(belumDiBku([b], [arsip('m', 'bku', { bukti: 'KW-1' })])).toEqual([])
    await hapusPembayaran('b1')
    expect(getState().arsip).toEqual([]); expect(getState().pembayaran).toEqual([])
  })
  it('register pembayaran: ubah memperbarui baris yang sama', async () => {
    await bkuDariRegister(arsip('r1', 'bayar', { siswa: 'a', jenis: 'SPP', jumlah: 100, noKw: '9' }))
    await bkuDariRegister(arsip('r1', 'bayar', { siswa: 'a', jenis: 'SPP', jumlah: 200, noKw: '9' }))
    expect(getState().arsip.map((x) => [x.id, x.data.masuk])).toEqual([[bkuId('r1'), 200]])
  })
})
