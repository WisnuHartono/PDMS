import { describe, expect, it } from 'vitest'
import { hitungKinerja, INSTRUMEN_KINERJA, instrumenKinerja, PERILAKU, predikatKinerja, rentangKinerja, saranInstrumen, saranRating } from '../src/kinerja'
import type { NilaiEkspektasi } from '../src/types'

const isi = (id: string, h: NilaiEkspektasi, p: NilaiEkspektasi) => Object.fromEntries([...instrumenKinerja(id).hasil.flatMap((g) => g.butir).map((b) => [b.id, h]), ...PERILAKU.map((b) => [b.id, p])])

describe('penilaian kinerja', () => {
  it('sembilan kombinasi rating menghasilkan predikat PermenPANRB 6/2022', () => {
    const m = (['atas', 'sesuai', 'bawah'] as const).map((h) => (['atas', 'sesuai', 'bawah'] as const).map((p) => predikatKinerja(h, p)))
    expect(m).toEqual([['Sangat Baik', 'Baik', 'Kurang'], ['Baik', 'Baik', 'Kurang'], ['Butuh Perbaikan', 'Butuh Perbaikan', 'Sangat Kurang']])
  })
  it('predikat baru muncul setelah semua butir terisi, sasaran ikut dihitung', () => {
    const skor = isi('guru', 'atas', 'atas')
    expect(hitungKinerja({ instrumen: 'guru', skor }).predikat).toBe('Sangat Baik')
    expect(hitungKinerja({ instrumen: 'guru', skor, sasaran: [{ uraian: 'Modul ajar' }] }).predikat).toBeUndefined()
    expect(hitungKinerja({ instrumen: 'guru', skor, sasaran: [{ uraian: ' ' }] }).predikat).toBe('Sangat Baik')
    const { b7: _, ...kurang } = skor
    expect(hitungKinerja({ instrumen: 'guru', skor: kurang, ratingPerilaku: 'atas' }).predikat).toBeUndefined()
  })
  it('penilai dapat menetapkan rating lain', () => {
    const h = hitungKinerja({ instrumen: 'umum', skor: isi('umum', 'sesuai', 'sesuai'), ratingPerilaku: 'bawah' })
    expect([h.predikat, h.beda]).toEqual(['Kurang', true])
  })
  it('ambang saran rating', () => {
    expect(saranRating(['atas', 'sesuai'])).toBe('atas')
    expect(saranRating(['sesuai', 'sesuai', 'sesuai', 'bawah'])).toBe('sesuai')
    expect(saranRating(['sesuai', 'bawah'])).toBe('bawah')
    expect(saranRating([])).toBeUndefined()
  })
  it('instrumen disarankan dari jabatan', () => {
    const s = (jenis: 'Guru' | 'Tenaga Kependidikan' | 'Yayasan', jabatan: string, id = 'x') => saranInstrumen({ id, jenis, jabatan }, 'k')
    expect([s('Guru', 'Guru Kelas'), s('Guru', 'Guru Kelas', 'k'), s('Guru', 'Kepala Sekolah'), s('Tenaga Kependidikan', 'Kepala Tata Usaha'), s('Tenaga Kependidikan', 'Operator Sekolah'), s('Tenaga Kependidikan', 'Pustakawan'), s('Tenaga Kependidikan', 'Laboran'), s('Tenaga Kependidikan', 'Satpam')])
      .toEqual(['guru', 'kepsek', 'kepsek', 'administrasi', 'operator', 'perpustakaan', 'laboratorium', 'umum'])
  })
  it('id butir unik di tiap instrumen dan rentang triwulan benar', () => {
    for (const i of INSTRUMEN_KINERJA) { const id = [...i.hasil.flatMap((g) => g.butir), ...PERILAKU].map((b) => b.id); expect(new Set(id).size).toBe(id.length) }
    expect(rentangKinerja(2026, 'Triwulan II')).toEqual(['2026-04-01', '2026-06-30'])
    expect(rentangKinerja(2026, 'Triwulan IV')).toEqual(['2026-10-01', '2026-12-31'])
  })
})
