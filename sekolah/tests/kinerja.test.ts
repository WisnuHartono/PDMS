import { describe, expect, it } from 'vitest'
import { hasilDari, hitungKinerja, INSTRUMEN_KINERJA, instrumenKinerja, pakaiAsn, parameterYayasan, PERILAKU, perilakuDari, predikatKinerja, rentangKinerja, saranInstrumen, saranRating } from '../src/kinerja'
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
    expect([s('Guru', 'Guru Kelas'), s('Guru', 'Guru Kelas', 'k'), s('Guru', 'Kepala Sekolah'), s('Tenaga Kependidikan', 'Kepala Tata Usaha'), s('Tenaga Kependidikan', 'Operator Sekolah'), s('Tenaga Kependidikan', 'Pustakawan'), s('Tenaga Kependidikan', 'Laboran'), s('Tenaga Kependidikan', 'Satpam'), s('Tenaga Kependidikan', 'Bendahara'), s('Tenaga Kependidikan', 'Penjaga Sekolah'), s('Tenaga Kependidikan', 'Sopir'), s('Tenaga Kependidikan', 'Juru Masak')])
      .toEqual(['guru', 'kepsek', 'kepsek', 'administrasi', 'operator', 'perpustakaan', 'laboratorium', 'keamanan', 'keuangan', 'kebersihan', 'pengemudi', 'umum'])
  })
  it('pegawai yayasan memakai parameter yayasan yang tersimpan di lembarnya', () => {
    expect([pakaiAsn({ statusKepegawaian: 'GTY/PTY' }, { statusSekolah: 'Swasta' }), pakaiAsn({}, {}), pakaiAsn({ statusKepegawaian: 'PNS' }, { statusSekolah: 'Swasta' }), pakaiAsn({}, { statusSekolah: 'Negeri' })]).toEqual([false, false, true, true])
    const k = { instrumen: 'guru', skor: {}, ...parameterYayasan({ perilakuKinerja: [{ id: 'y-a', teks: 'Amanah' }] }) }
    expect([perilakuDari(k).length, hasilDari(k).at(-1)!.nama, hitungKinerja(k).total]).toEqual([1, 'Tugas sekolah', 17 + 5 + 1])
    expect(hasilDari({ ...k, instrumen: 'keamanan' }).some((g) => g.nama === 'Tugas sekolah')).toBe(false)
    const id = [...hasilDari({ ...k, ...parameterYayasan() }).flatMap((g) => g.butir), ...parameterYayasan().perilaku].map((b) => b.id)
    expect(new Set(id).size).toBe(id.length)
  })
  it('id butir unik di tiap instrumen dan rentang triwulan benar', () => {
    for (const i of INSTRUMEN_KINERJA) { const id = [...i.hasil.flatMap((g) => g.butir), ...PERILAKU].map((b) => b.id); expect(new Set(id).size).toBe(id.length) }
    expect(rentangKinerja(2026, 'Triwulan II')).toEqual(['2026-04-01', '2026-06-30'])
    expect(rentangKinerja(2026, 'Triwulan IV')).toEqual(['2026-10-01', '2026-12-31'])
  })
})
