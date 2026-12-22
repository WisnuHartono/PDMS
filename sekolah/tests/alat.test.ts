import { describe, expect, it } from 'vitest'
import { analisisButir, bagiKelompok, hariEfektif, isiPesan, nilaiSkor, pesertaUjian, selang, tabelRekap, tanggalKata, usiaPada } from '../src/alat'
import type { Siswa } from '../src/types'

describe('alat bantu', () => {
  it('membagi kelompok rata dan seimbang', () => {
    const a = Array.from({ length: 13 }, (_, i) => (i < 6 ? `L${i}` : `P${i}`)), k = bagiKelompok(a, 4, (x) => x[0])
    expect(k.map((x) => x.length).sort()).toEqual([3, 3, 3, 4]); expect(k.flat().sort()).toEqual([...a].sort())
    for (const g of k) expect(g.filter((x) => x[0] === 'L').length).toBeGreaterThan(0)
    expect(bagiKelompok(['a'], 5)).toEqual([['a']]); expect(bagiKelompok([], 3)).toEqual([[]])
    expect(selang(['L1', 'L2', 'P1', 'L3'], (x) => x[0])).toEqual(['L1', 'P1', 'L2', 'L3'])
  })
  it('nomor dan ruang ujian', () => {
    const p = pesertaUjian([{ nama: '7A', siswaIds: ['a', 'b'] }, { nama: '7B', siswaIds: ['c', 'd'] }], { perRuang: 3, campur: true, awalan: 'X-' })
    expect(p.map((x) => x.siswaId)).toEqual(['a', 'c', 'b', 'd']); expect(p[3]).toMatchObject({ ruang: 2, meja: 1, nomor: 'X-02-004' })
  })
  it('analisis butir', () => {
    const r = analisisButir('abc', ['ABC', 'A B D', 'AC-', 'BCD'])
    expect(r.skor).toEqual([3, 2, 1, 0]); expect(r.butir.map((b) => b.p)).toEqual([0.75, 0.5, 0.25]); expect(r.butir[0]).toMatchObject({ d: 1, tingkat: 'Mudah', saran: 'Dipakai' })
    expect(r.butir[2]).toMatchObject({ kosong: 1, tingkat: 'Sukar', pilihan: { C: 1, D: 2 } })
    expect(r.kr20).toBeCloseTo(1.5 * (1 - (0.1875 + 0.25 + 0.1875) / 1.25)); expect(analisisButir('', []).kr20).toBeUndefined()
  })
  it('hari efektif dan usia', () => {
    const libur = [{ id: '1', mulai: '2026-12-21', selesai: '2027-01-02', nama: 'Libur semester', jenis: 'Libur semester', libur: true }]
    const h = hariEfektif('2026-12-01', '2027-01-10', false, libur)
    expect(h.map((b) => [b.bulan, b.efektif, b.libur, b.pekan])).toEqual([['Desember 2026', 14, 9, 3], ['Januari 2027', 5, 1, 1]])
    expect(usiaPada('2020-07-02', '2026-07-01')).toMatchObject({ tahun: 5, bulan: 11 }); expect(usiaPada('2027-01-01', '2026-01-01')).toBeUndefined()
    expect(isiPesan('Halo {nama} {x}', { nama: 'Budi' })).toBe('Halo Budi {x}')
  })
})

describe('alat tambahan', () => {
  it('konversi skor dan tanggal kata', () => {
    expect([nilaiSkor(40, 40), nilaiSkor(30, 40), nilaiSkor(30, 40, 0.25), nilaiSkor(0, 40, 0.5), nilaiSkor(1, 3)]).toEqual([100, 75, 68.75, 0, 33.33])
    expect(tanggalKata('2026-12-22')).toBe('Pada hari ini Selasa tanggal dua puluh dua bulan Desember tahun dua ribu dua puluh enam')
  })
  it('rekap siswa', () => {
    const s = [{ jk: 'L', agama: 'Islam', tanggalLahir: '2015-01-01' }, { jk: 'P', agama: 'Kristen' }, { jk: 'P', agama: 'Islam', tanggalLahir: '2016-12-31' }] as Siswa[]
    const t = tabelRekap([{ nama: '1A', siswa: s.slice(0, 2) }, { nama: '1B', siswa: s.slice(2) }], 'agama', '2026-12-22')
    expect([t.kolom, t.total]).toEqual([['Islam', 'Kristen'], { nama: 'Jumlah', l: 1, p: 2, isi: { Islam: 2, Kristen: 1 } }])
    expect(tabelRekap([{ nama: '1A', siswa: s }], 'usia', '2026-12-22').kolom).toEqual(['9 th', '11 th', 'Belum diisi'])
  })
})
