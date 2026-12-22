import { svgLatar, WARNA, paletMotif } from '../src/latarKartu'
import { MOTIF, PALET } from '../src/motifNusantara'
import { bidangPotong } from '../src/util'
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { IndexedDbBackend } from '../src/db'
import { buatXlsx } from '../src/ekspor'
import { catatanPindai, pindai, tandaiAlpa } from '../src/kartuAbsen'
import { ringkasPengingat } from '../src/keuangan'
import { laporanKas, lembarLaporan, penerimaanSiswa } from '../src/laporanKas'
import { bacaNilai, lembarNilai, type InfoNilai, type KolomNilai } from '../src/nilaiExcel'
import { KOLOM_BUKU, bacaKatalog, dendaTelat, halangan } from '../src/perpus'
import { getSekolah, getState, initStore, put } from '../src/store'
import { bacaBerkas } from '../src/templateData'
import type { Arsip, Buku, JenisBayar, Pembayaran, Pinjam, Rombel, Siswa, Tagihan } from '../src/types'

describe('nilai dari Excel', () => {
  const cols: KolomNilai[] = [{ key: 'tp0', label: 'TP1', title: 'Menjumlah', type: 'number' }, { key: 'sas', label: 'SAS', type: 'number' }, { key: 'sikap', label: 'Sikap', type: 'select', options: ['A', 'B'] }]
  const orang = [{ id: 'a', nama: 'Ani', noInduk: '001', nisn: '' }, { id: 'b', nama: 'Budi', noInduk: '002', nisn: '' }]
  const info: InfoNilai = { id: 'x|1|r|m', mapel: 'Mat', kelas: '1A', semester: 1, tahunAjaran: '2026/2027' }
  const bolak = async (data: Record<string, Record<string, string | number>>) => bacaBerkas('n.xlsx', buatXlsx(lembarNilai(cols, orang, data, info)))
  it('template yang diunggah kembali tanpa perubahan tidak mengubah apa pun, dan perubahan terbaca', async () => {
    const lama = { a: { tp0: 80, sikap: 'A' } }
    expect(bacaNilai(await bolak(lama), cols, orang, lama, info).baris.every((b) => !b.beda.length && !b.catatan.length)).toBe(true)
    const h = bacaNilai(await bolak({ a: { tp0: 90, sikap: 'b' }, b: { sas: 101, tp0: 75.5 } }), cols, orang, lama, info)
    expect(h.baris[0].ubah).toEqual({ tp0: 90, sikap: 'B' })
    expect(h.baris[1].ubah).toEqual({ tp0: 75.5 })
    expect(h.baris[1].catatan[0]).toContain('101')
  })
  it('menolak berkas kelas atau mapel lain', async () => {
    const l = await bolak({})
    expect(() => bacaNilai(l, cols, orang, {}, { ...info, id: 'lain' })).toThrow('1A')
  })
})

describe('laporan keuangan', () => {
  const bku = (id: string, tanggal: string, masuk: number, keluar: number, sumber = 'BOS') => ({ id, register: 'bku', dibuat: id, data: { tanggal, bukti: id, uraian: 'u', sumber, masuk, keluar } }) as unknown as Arsip
  const arsip = [bku('1', '2026-07-01', 1000, 0), bku('2', '2026-08-02', 500, 0, 'SPP'), bku('3', '2026-08-02', 0, 300), bku('4', '2026-09-01', 0, 50)]
  it('saldo awal, saldo berjalan, rekap, dan saringan sumber dana', () => {
    const l = laporanKas(arsip, '2026-08-01', '2026-08-31')
    expect([l.saldoAwal, l.masuk, l.keluar, l.saldoAkhir]).toEqual([1000, 500, 300, 1200])
    expect(l.baris.map((b) => b.saldo)).toEqual([1500, 1200])
    expect(l.harian).toEqual([{ tanggal: '2026-08-02', masuk: 500, keluar: 300, saldo: 1200 }])
    expect(laporanKas(arsip, '2026-08-01', '2026-08-31', 'SPP').saldoAkhir).toBe(500)
  })
  it('berkas Excel terbaca kembali', async () => {
    const t = { id: 't', nama: 'SPP', periode: '2026-08', siswaId: 's' } as Tagihan, b = { id: 'b', tagihanId: 't', siswaId: 's', tanggal: '2026-08-02', jumlah: 500, metode: 'Tunai', noKuitansi: 'K1' } as Pembayaran
    const x = await bacaBerkas('l.xlsx', buatXlsx(lembarLaporan(laporanKas(arsip, '2026-08-01', '2026-08-31'), penerimaanSiswa([b], [t], '2026-08-01', '2026-08-31'), { sekolah: 'S', periode: 'Agustus', sumber: '', siswa: () => 'Ani', kelas: () => '1A' })))
    expect(x.map((l) => l.nama)).toEqual(['Ringkasan', 'Buku Kas', 'Rekap Harian', 'Pembayaran Siswa'])
    expect(x[1].baris.at(-1)!.sel[7]!.v).toBe('1200')
  })
})

it('pengingat: menunggak, segera jatuh tempo, dan tagihan bulan ini yang belum dibuat', () => {
  const t = (id: string, siswaId: string, jatuhTempo: string) => ({ id, siswaId, jenisId: 'j', nama: 'SPP', periode: jatuhTempo.slice(0, 7), jumlah: 100, jatuhTempo }) as Tagihan
  const j = [{ id: 'j', nama: 'SPP', aktif: true, periode: 'bulanan' }, { id: 'k', nama: 'Makan', aktif: true, periode: 'bulanan' }] as JenisBayar[]
  const r = ringkasPengingat([t('1', 'a', '2026-08-10'), t('2', 'b', '2026-09-10'), t('3', 'c', '2026-08-10')], [{ id: 'p', tagihanId: '3', siswaId: 'c', jumlah: 100 } as Pembayaran], j, '2026-09-08')
  expect(r.tunggak.map((x) => x.siswaId)).toEqual(['a'])
  expect(r.segera).toEqual({ siswa: 1, total: 100 })
  expect(r.belumDibuat).toEqual(['Makan'])
})

describe('absensi kartu', () => {
  beforeEach(async () => {
    await initStore(new IndexedDbBackend(`kartu-${Math.random()}`))
    for (const i of ['1', '2']) await put('siswa', { id: i, nama: `S${i}`, noInduk: `00${i}`, status: 'Aktif' } as Siswa)
    await put('rombel', { id: 'r', nama: '1A', tahunAjaran: getSekolah().tahunAjaranAktif, siswaIds: ['1', '2'] } as Rombel)
  })
  it('hadir, terlambat, ganda, pulang', () => {
    expect(catatanPindai(undefined, '06:50', '07:00')).toEqual({ catatan: { status: 'H', masuk: '06:50' }, hasil: 'hadir' })
    expect(catatanPindai(undefined, '07:01', '07:00').hasil).toBe('terlambat')
    expect(catatanPindai({ status: 'H', masuk: '06:50' }, '07:30', '07:00').hasil).toBe('ganda')
    expect(catatanPindai({ status: 'H', masuk: '06:50' }, '12:30', '07:00').catatan.pulang).toBe('12:30')
  })
  it('menyimpan pindaian dan menandai sisanya alpa tanpa menimpa', async () => {
    const boleh = { rombel: () => true, pegawai: false }, w = new Date(2026, 8, 1, 6, 45)
    expect((await pindai('SIS-1', w, boleh)).hasil).toBe('hadir')
    expect((await pindai('001', w, boleh)).hasil).toBe('ganda')
    expect((await pindai('SIS-9', w, boleh)).ok).toBe(false)
    expect((await pindai('SIS-2', w, { ...boleh, rombel: () => false })).ok).toBe(false)
    expect(await tandaiAlpa(getState().rombel, '2026-09-01')).toBe(1)
    expect(getState().absensi[0].data).toEqual({ 1: { status: 'H', masuk: '06:45' }, 2: { status: 'A' } })
  })
})

describe('perpustakaan', () => {
  const b = { id: 'b', kode: 'BK-0001', judul: 'Laskar', jumlah: 1 } as Buku, p = (o: Partial<Pinjam>) => ({ id: 'p', bukuId: 'b', orangId: 'x', peminjam: 'siswa', tanggal: '2026-09-01', tempo: '2026-09-08', ...o }) as Pinjam
  it('ketersediaan, batas, dan denda', () => {
    expect(halangan(b, 'y', [], 3)).toBe('')
    expect(halangan(b, 'y', [p({})], 3)).toContain('dipinjam')
    expect(halangan({ ...b, jumlah: 5 }, 'x', [p({ bukuId: 'q' })], 1)).toContain('Batas')
    expect(dendaTelat(p({}), '2026-09-11', 500)).toBe(1500)
    expect(dendaTelat(p({ kembali: '2026-09-08' }), '2026-12-11', 500)).toBe(0)
  })
  it('impor katalog: memperbarui kode lama dan memberi nomor baru', async () => {
    let n = 0
    const l = await bacaBerkas('k.xlsx', buatXlsx([{ nama: 'Katalog', kolom: KOLOM_BUKU.map((k) => k[1]), baris: [['BK-0001', 'Laskar Pelangi', 'Andrea', , , , , , 4, 85000], [, 'Bumi'], ['BK-0009', undefined, 'tanpa judul']] }]))
    const h = bacaKatalog(l, [b], () => `n${++n}`)
    expect([h.baru, h.ubah, h.galat.length]).toEqual([1, 1, 1])
    expect(h.buku[0]).toMatchObject({ id: 'b', judul: 'Laskar Pelangi', jumlah: 4, harga: 85000 })
    expect(h.buku[1]).toMatchObject({ kode: 'BK-0002', judul: 'Bumi', jumlah: 1 })
  })
})

describe('pas foto 3x4', () => {
  it('memotong foto lebar maupun tinggi tepat ke 3:4 di dalam gambar', () => {
    for (const [w, h] of [[4000, 3000], [1000, 4000], [300, 400]]) {
      const b = bidangPotong(w, h, 3 / 4)
      expect(b.w / b.h).toBeCloseTo(0.75, 6)
      expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h).toBe(true)
    }
    expect(bidangPotong(300, 400, 3 / 4)).toEqual({ x: 0, y: 0, w: 300, h: 400 })
  })
})

describe('latar kartu', () => {
  it('semua motif, tata letak, bentuk, dan sisi menghasilkan SVG yang utuh', () => {
    for (const latar of ['polos', 'gambar', ...Object.keys(MOTIF)]) for (const tata of ['bersih', 'bingkai', 'gelombang'] as const) for (const arah of ['potret', 'lanskap'] as const) for (const sisi of ['depan', 'belakang'] as const) {
      const v = svgLatar({ arah, tata, latar, siswa: 'hijau', pegawai: 'biru', belakang: true }, WARNA.hijau, sisi)
      expect(v).not.toMatch(/undefined|NaN|\{[ABCD]/)
      expect(v.includes('<pattern')).toBe(latar in MOTIF)
    }
    for (const m of Object.values(MOTIF)) expect(m.palet === 'kartu' || PALET[m.palet]).toBeTruthy()
    const w = Object.values(WARNA)[0]
    expect(paletMotif('awal_parang', { palet: 'asli' }, w).A).toBe(w.muda) // desain awal mengikuti warna kartu
    expect(paletMotif('awal_parang', { palet: 'lasem' }, w)).toBe(PALET.lasem)
    expect(paletMotif('parang', { palet: 'satu', warnaSatu: '#8e24aa' }, w).A).toBe('#8e24aa')
    expect(paletMotif('parang', { palet: 'bebas', warnaBebas: ['#111111', '#222222', '#333333', '#444444'] }, w)).toMatchObject({ A: '#111111', D: '#444444' })
    expect(paletMotif('parang', { palet: 'bebas' }, w)).toBe(PALET.sogan) // warna belum dipilih: kembali ke khas daerah
  })
})
