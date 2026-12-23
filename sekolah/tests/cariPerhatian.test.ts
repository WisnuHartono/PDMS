import { expect, it } from 'vitest'
import { saring } from '../src/CariCepat'
import { siswaPerhatian } from '../src/dasbor'
import type { LembarNilai, Mapel, Rombel } from '../src/types'

it('pencarian mencocokkan semua kata dan mendahulukan awalan', () => {
  expect(saring(['Buku Kas Umum', 'Umum', 'Kas Kecil'], (x) => x, 'kas', 5)).toEqual(['Kas Kecil', 'Buku Kas Umum'])
  expect(saring(['Berkas Akreditasi', 'Kepala Sekolah'], (x) => x, 'kas', 5)).toEqual([])
  expect(saring(['Buku Kas Umum', 'Kas Kecil'], (x) => x, 'umum kas', 5)).toEqual(['Buku Kas Umum'])
})
it('penurunan nilai dibandingkan pada mapel yang sama', () => {
  const r = (id: string, ta: string) => ({ id, nama: id, tahunAjaran: ta, jenjang: 'SD', kurikulumId: 'merdeka', siswaIds: ['a', 'b'] }) as unknown as Rombel
  const n = (rombelId: string, tahunAjaran: string, semester: 1 | 2, mapelId: string, a: number, b: number) => ({ id: rombelId + mapelId + semester, rombelId, mapelId, tahunAjaran, semester, tujuan: ['x'], data: { a: { tp0: a, sas: a }, b: { tp0: b, sas: b } } }) as unknown as LembarNilai
  const mapel = [{ id: 'm', nama: 'Matematika', kkm: 70 }, { id: 'i', nama: 'IPA', kkm: 70 }] as unknown as Mapel[]
  const hasil = siswaPerhatian({ rombel: [r('5A', '2026/2027')], rombelLalu: [r('5A', '2026/2027'), r('4A', '2025/2026')], absensi: [], mapel, semester: 1, tunggak: [], hariIni: '2026-12-01',
    nilai: [n('4A', '2025/2026', 2, 'm', 90, 80), n('4A', '2025/2026', 2, 'i', 100, 100), n('5A', '2026/2027', 1, 'm', 75, 78)] })
  expect(hasil).toEqual([expect.objectContaining({ siswaId: 'a', turun: { dari: 90, ke: 75 }, kurang: [] })])
})
