import { describe, expect, it } from 'vitest'
import { hariLibur, idKaldik, isiKaldik, PROVINSI, provinsiUntuk, saringKaldik } from '../src/liburIndonesia'

const semua = { enam: false, cuti: true, sekolah: true, besar: true }
describe('kalender Indonesia', () => {
  it('jumlah libur sesuai SKB', () => {
    const n = (t: number, j: string) => hariLibur(t).filter((e) => e.jenis === j).length
    expect([n(2026, 'Libur nasional'), n(2026, 'Libur cuti bersama'), n(2027, 'Libur nasional'), n(2027, 'Libur cuti bersama')]).toEqual([17, 8, 18, 8])
    expect(hariLibur(2031)).toHaveLength(5)
  })
  it('semua entri sah dan id unik', () => {
    for (const p of [...PROVINSI.map((x) => x.nama), undefined]) for (const enam of [true, false]) {
      const e = isiKaldik('2026/2027', { ...semua, enam, provinsi: p })
      for (const x of e) { expect(x.mulai <= x.selesai).toBe(true); expect(new Date(`${x.mulai}T12:00Z`).toISOString().slice(0, 10)).toBe(x.mulai) }
      expect(new Set(e.map(idKaldik)).size).toBe(e.length)
      expect(['Pembagian rapor', 'Libur semester'].map((j) => e.filter((x) => x.jenis === j).length)).toEqual([2, 3]); expect(e[0]).toMatchObject({ mulai: '2026-07-01', jenis: 'Libur semester' })
    }
  })
  it('pola umum dan pilihan provinsi', () => {
    const e = isiKaldik('2026/2027', semua), c = (k: string) => e.filter((x) => x.kegiatan === k).map((x) => `${x.mulai} ${x.selesai}`)[0]
    expect([c('Hari pertama masuk sekolah'), c('Libur semester 1'), c('Hari pertama semester 2'), c('Asesmen sumatif akhir semester 1'), c('Libur akhir tahun ajaran')]).toEqual(['2026-07-13 2026-07-13', '2026-12-21 2027-01-02', '2027-01-04 2027-01-04', '2026-11-30 2026-12-11', '2027-06-21 2027-07-10'])
    expect(provinsiUntuk('2026/2027', 'Provinsi Jawa Barat')?.nama).toBe('Jawa Barat'); expect(provinsiUntuk('2026/2027', 'Jakarta')?.nama).toBe('DKI Jakarta'); expect(provinsiUntuk('2026/2027', '')).toBeUndefined(); expect(provinsiUntuk('2027/2028', 'Banten')).toBeUndefined()
  })
  it('catatan sekolah tidak ditimpa', () => {
    const e = isiKaldik('2026/2027', { ...semua, provinsi: 'Jawa Barat' })
    const s = saringKaldik(e, [{ id: 'x', mulai: '2026-07-14', selesai: '2026-07-16', kegiatan: 'MPLS sekolah', jenis: 'MPLS' }])
    expect(s).toHaveLength(e.length - 1); expect(saringKaldik(e, e.map((x) => ({ ...x, id: idKaldik(x) })))).toHaveLength(0)
  })
})
