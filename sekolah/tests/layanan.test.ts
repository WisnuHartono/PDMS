import { describe, expect, it } from 'vitest'
import { butirUntuk, periksaBukti } from '../src/akreditasi'
import { BANK_RPP, kelasCocok } from '../src/bankRpp'
import { KOLOM_DAPODIK, barisDapodik, kurangDapodik, rtRw } from '../src/dapodik'
import { nilaiLulus, tempelNilai } from '../src/kelulusan'
import { DESAIN_BATIK, DESAIN_PIAGAM, WARNA_PIAGAM, latarPiagam, peringkat } from '../src/latarPiagam'
import { calonAlumni, mutasiTabungan, penjemputSah, periksaJemput, periksaObat, periksaTabungan, stokObat } from '../src/layananSiswa'
import type { Arsip, Mapel, Rombel, Siswa } from '../src/types'

let u = 0
const a = (register: string, data: Arsip['data'], id = `a${++u}`): Arsip => ({ id, register, data, dibuat: `2026-01-01T00:00:${String(u % 60).padStart(2, '0')}` })
const s = (x: Partial<Siswa> = {}) => ({ id: 's', noInduk: '1', nama: 'Ani', jk: 'P', ayah: { nama: 'Budi' }, ibu: { nama: 'Sari' }, wali: {}, jenjang: 'SD', status: 'Aktif', ...x }) as Siswa

describe('layanan siswa', () => {
  it('menghitung stok obat, batch kedaluwarsa, dan kekurangan', () => {
    const d = [a('obat', { tanggal: '2026-01-01', nama: 'Parasetamol', jenis: 'Masuk', jumlah: 10, satuan: 'tablet', kedaluwarsa: '2026-03-01' }), a('obat', { tanggal: '2026-01-02', nama: 'parasetamol ', jenis: 'Masuk', jumlah: 5, kedaluwarsa: '2027-01-01' }), a('uks', { obat: 'Parasetamol', jumlahObat: 11 })]
    expect(stokObat(d)[0]).toMatchObject({ stok: 4, satuan: 'tablet', kedaluwarsa: '2027-01-01' })
    expect(periksaObat(a('uks', { obat: 'Parasetamol', jumlahObat: 5 }), d)[0]).toContain('tinggal 4')
    expect(periksaObat(d[2], d)).toEqual([])
  })
  it('memeriksa penjemput dan tabungan', () => {
    const d = [a('penjemput', { siswa: 's', nama: 'Tono', berlaku: '2026-02-01' }), a('penjemput', { siswa: 's', nama: 'Budi', status: 'Dicabut' })]
    expect(penjemputSah(s(), d, '2026-01-15').map((x) => x.nama)).toEqual(['Sari', 'Tono'])
    expect(periksaJemput(a('izin-keluar', { siswa: 's', penjemput: 'tono', tanggal: '2026-03-01' }), [s()], d)).toHaveLength(1)
    const t = [a('tabungan', { siswa: 's', tanggal: '2026-01-02', jenis: 'Penarikan', jumlah: 30 }), a('tabungan', { siswa: 's', tanggal: '2026-01-01', jenis: 'Setoran', jumlah: 100 })]
    expect(mutasiTabungan(t, 's').map((x) => x.saldo)).toEqual([100, 70])
    expect(periksaTabungan(a('tabungan', { siswa: 's', jenis: 'Penarikan', jumlah: 71 }), t)).toHaveLength(1)
    expect(periksaTabungan(a('tabungan', { siswa: 's', jenis: 'Penarikan', jumlah: 70 }), t)).toEqual([])
    expect(calonAlumni([s({ status: 'Lulus' }), s({ id: 'x', status: 'Lulus' })], [a('alumni', { siswa: 's' })]).map((x) => x.id)).toEqual(['x'])
  })
})

describe('kelulusan dan piagam', () => {
  it('latar piagam tidak menutup seluruh kertas agar tanda air tetap tampak di bagian kosong', () => {
    for (const k of Object.keys({ ...DESAIN_BATIK, ...DESAIN_PIAGAM })) {
      const v = decodeURIComponent(latarPiagam(k, WARNA_PIAGAM.navy)).split('</defs>')[1]
      expect(v, k).not.toMatch(/undefined|NaN/)
      if (k !== 'ceria') expect(v.replace(/<g class="alas"[\s\S]*?<\/g>/g, ''), k).not.toMatch(/<rect x="0" y="0" width="287" height="199"/)
    }
  })
  const m = { id: 'm', kode: '', nama: 'Matematika', jenjang: ['SD'], urutan: 1 } as Mapel
  it('menggabungkan nilai rapor dan ujian menurut bobot', () => {
    const n = (d: Arsip['data']) => nilaiLulus(s(), [], [], new Map(), [m], d, 60)[0].akhir
    expect(n({ 'r|s|m': '80', 'u|s|m': '90' })).toBe(84)
    expect(n({ 'r|s|m': '80' })).toBe(80)
    expect(n({})).toBeUndefined()
    expect(tempelNilai('80\t90\nx\t70\n', ['s', 't'], ['m', 'n'], 0, 0, 'r')).toEqual({ 'r|s|m': '80', 'r|s|n': '90', 'r|t|n': '70' })
  })
  it('mengenali peringkat juara', () => { expect([peringkat('Juara 1'), peringkat('Juara II'), peringkat('Juara Harapan 1'), peringkat('Peserta')]).toEqual([1, 2, undefined, undefined]) })
})

describe('akreditasi dan Dapodik', () => {
  it('semua kunci bukti dikenali dan menghitung isian', () => {
    for (const j of ['SD', 'SMK', 'PAUD'] as const) for (const b of butirUntuk(j)) expect(periksaBukti(b, [], () => 0).map((x) => x.kunci), String(b.no)).toEqual(b.bukti.split(' '))
    expect([butirUntuk('SD').length, butirUntuk('SMK').length]).toEqual([14, 16])
    const b = periksaBukti(butirUntuk('SD')[6], [a('rkas', {}), a('_dok', { status: 'Ada' }, 'dok|spj')], () => 0)
    expect(b.filter((x) => x.jumlah).map((x) => x.kunci)).toEqual(['rkas', 'dok:spj'])
  })
  it('menyusun kolom Dapodik', () => {
    expect([rtRw('Jl. A RT 03/05'), rtRw('RT/RW 003/005'), rtRw('RT 3 RW 5'), rtRw('RT.03/RW.05'), rtRw('Jl. Melati 3')]).toEqual([['03', '05'], ['003', '005'], ['3', '5'], ['03', '05'], ['', '']])
    const b = barisDapodik(s({ noKk: '77', jumlahSaudara: 2 }), 1, { nama: '6A' } as Rombel), k = (n: string) => b[KOLOM_DAPODIK.indexOf(n)]
    expect(b).toHaveLength(KOLOM_DAPODIK.length)
    expect([k('Nama Ibu'), k('Rombel Saat Ini'), k('No KK'), k('Jml. Saudara Kandung')]).toEqual(['Sari', '6A', '77', 2])
    expect(kurangDapodik(s({ nisn: '123' }))).toContain('NISN 10 angka')
  })
})

describe('RPP Pendidikan Agama', () => {
  it('tersedia untuk enam agama dan mengikuti mapel sekolah', () => {
    const agama = BANK_RPP.filter((d) => ['pai', 'kato', 'kris', 'hin', 'bud', 'kho'].includes(d.kunci))
    expect(agama).toHaveLength(24)
    const kelas = [{ id: 'k', nama: '4A', jenjang: 'SD', tingkat: '4', siswaIds: [], kurikulumId: 'merdeka' } as unknown as Rombel], c = { ajar: () => [], boleh: () => true }
    const mp = (...n: string[]) => n.map((nama) => ({ id: nama, kode: '', nama, jenjang: ['SD'], urutan: 1 }) as Mapel), d = (k: string) => agama.find((x) => x.kunci === k && x.jenjang === 'SD')!
    const umum = 'Pendidikan Agama', islam = 'Pendidikan Agama Islam dan Budi Pekerti'
    expect(kelasCocok(d('pai'), kelas, mp(umum, islam), c)[0].mapelId).toBe(islam)
    expect(kelasCocok(d('hin'), kelas, mp(umum, islam), c)[0].mapelId).toBe(umum)
    expect(kelasCocok(d('hin'), kelas, mp(islam), c)).toEqual([])
  })
})
