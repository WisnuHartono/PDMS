import { describe, expect, it } from 'vitest'
import { KOLOM, type JenisData } from '../src/kolomData'
import { bacaBerkas, bacaTanggal, bacaXlsx, buatTemplate, cocokkan, rombelBaru, type Acuan, type LembarBaca } from '../src/templateData'
import type { Pegawai, Rombel, Siswa } from '../src/types'

const budi: Siswa = { id: 's1', noInduk: '001', nisn: '0012345678', nik: '3273010101150001', nama: 'Budi & "Ani" <x>', jk: 'L', jenjang: 'SD', status: 'Aktif', tanggalLahir: '2015-01-01', beratBadan: 29.5, ayah: { nama: 'Hadi', statusHidup: 'Hidup' }, ibu: {}, wali: {}, foto: 'data:x' }
const rina: Pegawai = { id: 'p1', nama: 'Rina', jenis: 'Guru', jk: 'P', aktif: true, tmt: '2010-07-01', mapelIds: ['m1'] }
const r = (id: string, nama: string, siswaIds: string[], jenis?: Rombel['jenis']): Rombel => ({ id, nama, jenjang: 'SD', tingkat: '4', tahunAjaran: '2026/2027', kurikulumId: 'k', siswaIds, jenis })
const a: Acuan = { siswa: [budi], pegawai: [rina], rombel: [r('ra', '4A', ['s1']), r('rb', '4B', []), r('rp', 'Praktik 1', ['s1'], 'Praktik')], mapel: [{ id: 'm1', kode: 'SD-MTK', nama: 'Matematika', jenjang: ['SD'], urutan: 1 }, { id: 'm2', kode: 'SD-IPA', nama: 'IPAS', jenjang: ['SD'], urutan: 2 }], tahunAjaran: '2026/2027', sekolah: 'SD Uji' }
const lembar = (kepala: string[], ...isi: (string | { v: string; angka?: boolean })[][]): LembarBaca[] => [{ nama: 'x', baris: [kepala, ...isi].map((b, i) => ({ no: i + 1, sel: b.map((v) => (typeof v === 'string' ? { v } : v)) })) }]
const satu = (j: JenisData, k: string[], ...isi: Parameters<typeof lembar>[1][]) => cocokkan(j, lembar(k, ...isi), a).baris

describe('template data', () => {
  it('nama kolom dan aliasnya tidak bertabrakan', () => {
    for (const j of ['siswa', 'pegawai'] as const) {
      const n = KOLOM[j].flatMap((c) => [c.l, ...(c.alias ?? [])]).map((x) => x.toLowerCase().replace(/[^a-z0-9]/g, ''))
      expect(n.filter((x, i) => n.indexOf(x) !== i)).toEqual([])
      expect(new Set(KOLOM[j].map((c) => c.k)).size).toBe(KOLOM[j].length)
    }
  })
  it('template berisi data dibaca kembali tanpa perubahan', async () => {
    for (const j of ['siswa', 'pegawai'] as const) {
      const h = cocokkan(j, await bacaXlsx(buatTemplate(j, a, a[j])), a)
      expect(h.baris).toHaveLength(1)
      expect(h.baris[0]).toMatchObject({ no: 5, aksi: 'sama', catatan: [] })
      expect(h.dikenal).toHaveLength(KOLOM[j].length)
      expect(h.asing).toEqual([])
    }
  })
  it('template kosong tidak menghasilkan data', async () => {
    const l = await bacaXlsx(buatTemplate('siswa', a))
    expect(l.map((x) => x.nama)).toEqual(['Peserta Didik', 'Petunjuk', 'Pilihan'])
    expect(() => cocokkan('siswa', l, a)).toThrow('Tidak ada baris data')
  })
  it('memperbarui isian yang berubah dan mempertahankan yang lain', () => {
    const [b] = satu('siswa', ['Kode SIMAS', 'Nama lengkap *', 'Nama ibu', 'Kelas', 'Tanggal lahir', 'Hobi'], ['s1', '', 'Dewi', '4B', '02/01/2015', ''])
    expect(b.aksi).toBe('ubah')
    expect(b.beda.map((d) => d.l)).toEqual(['Nama ibu', 'Kelas', 'Tanggal lahir'])
    expect(b.dok).toMatchObject({ nama: budi.nama, foto: 'data:x', tanggalLahir: '2015-01-02', ibu: { nama: 'Dewi' }, ayah: { nama: 'Hadi' } })
    expect(rombelBaru(a, [b]).map((x) => [x.nama, x.siswaIds])).toEqual([['4A', []], ['4B', ['s1']]])
  })
  it('HAPUS mengosongkan isian, kecuali isian wajib', () => {
    const [b] = satu('siswa', ['Kode SIMAS', 'Nama', 'Berat badan (kg)'], ['s1', 'HAPUS', 'HAPUS'])
    expect((b.dok as Siswa).beratBadan).toBeUndefined()
    expect(b.dok!.nama).toBe(budi.nama)
    expect(b.catatan[0]).toContain('tidak dapat dihapus')
  })
  it('data baru: wajib lengkap, nomor dari angka Excel diperbaiki', () => {
    const k = ['Nama', 'JK', 'Jenjang', 'NISN', 'NIK', 'Telepon']
    const b = satu('siswa', k, ['Citra', 'Perempuan', 'sd', { v: '98765432', angka: true }, { v: '3.2730101011500E+15', angka: true }, { v: '81234567890', angka: true }], ['Tanpa', '', 'SD', '', '', ''])
    expect(b[0]).toMatchObject({ aksi: 'baru', dok: { jk: 'P', jenjang: 'SD', nisn: '0098765432', telepon: '081234567890', status: 'Aktif' } })
    expect((b[0].dok as Siswa).nik).toBeUndefined()
    expect(b[0].catatan[0]).toContain('15 digit')
    expect(b[1]).toMatchObject({ aksi: 'galat' })
    expect(b[1].catatan[0]).toContain('Jenis kelamin')
  })
  it('nomor sama tetapi nama berbeda tidak dicentang otomatis; baris ganda ditolak', () => {
    const b = satu('siswa', ['Nama', 'JK', 'Jenjang', 'NISN'], ['Orang Lain', 'L', 'SD', '0012345678'], ['Eko', 'L', 'SD', '1111111111'], ['Eko', 'L', 'SD', '1111111111'])
    expect(b.map((x) => [x.aksi, !!x.ragu])).toEqual([['ubah', true], ['baru', false], ['galat', false]])
  })
  it('nomor identitas milik orang lain dilewati', () => {
    const c = { ...a, siswa: [budi, { ...budi, id: 's2', nama: 'Dodi', nisn: '2222222222', nik: undefined, noInduk: '002' }] }
    const [b] = cocokkan('siswa', lembar(['Kode SIMAS', 'Nama', 'NISN'], ['s2', 'Dodi', '0012345678']), c).baris
    expect(b.aksi).toBe('sama')
    expect(b.catatan[0]).toContain('sudah dipakai')
  })
  it('guru: status aktif, jenis, dan kode mapel', () => {
    const [b] = satu('pegawai', ['Kode SIMAS', 'Nama', 'Status aktif', 'Kode mapel diampu'], ['p1', 'Rina', 'Nonaktif', 'SD-MTK, sd-ipa'])
    expect(b.dok).toMatchObject({ aktif: false, mapelIds: ['m1', 'm2'] })
    expect(satu('pegawai', ['Kode SIMAS', 'Nama', 'Kode mapel diampu'], ['p1', 'Rina', 'XX'])[0].catatan[0]).toContain('XX')
  })
  it('berkas tertukar dan CSV lama', async () => {
    const g = await bacaXlsx(buatTemplate('pegawai', a, [rina]))
    expect(() => cocokkan('siswa', g, a)).toThrow('Guru & Pegawai')
    const csv = await bacaBerkas('x.csv', new TextEncoder().encode('No Induk;NISN;Nama;JK;Jenjang;Tanggal Lahir\r\n009;;Sari;P;SD;2016-02-03\r\n'))
    expect(cocokkan('siswa', csv, a).baris[0]).toMatchObject({ no: 2, aksi: 'baru', dok: { noInduk: '009', tanggalLahir: '2016-02-03' } })
    await expect(bacaBerkas('a.xls', new Uint8Array([0xd0, 0xcf, 0]))).rejects.toThrow('.xls')
  })
  it('membaca berbagai bentuk tanggal', () => {
    for (const v of ['05/03/2015', '5-3-2015', '2015-03-05', '5 Maret 2015', '05 Mar 2015']) expect(bacaTanggal({ v })).toBe('2015-03-05')
    expect(bacaTanggal({ v: '42068', angka: true })).toBe('2015-03-05')
    expect(bacaTanggal({ v: '31/02/2015' })).toBeUndefined()
  })
})
