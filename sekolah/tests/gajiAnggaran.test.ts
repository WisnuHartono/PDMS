import { expect, it } from 'vitest'
import { realisasiAnggaran } from '../src/anggaran'
import { bersihHonor, daftarGaji, hitungGaji, idTarif, keHonor, REG_TARIF, rinciHonor } from '../src/gaji'
import { rekapKosong } from '../src/util'
import type { Arsip, Pegawai, Rombel } from '../src/types'

const a = (register: string, id: string, data: Arsip['data']): Arsip => ({ id, register, data, dibuat: '2026-01-05T00:00:00Z' })
it('gaji dihitung dari kehadiran, jam mengajar, dan potongan', () => {
  const g = hitungGaji({ pokok: 1_000_000, perJp: 20_000, perHadir: 10_000, tetap: 50_000, iuran: 25_000, potAlpa: 30_000, potTelat: 5_000 }, { ...rekapKosong(), H: 18, T: 2, A: 1 }, 24)
  expect(g).toMatchObject({ pokok: 1_000_000, tunjangan: 480_000 + 200_000 + 50_000, potongan: 25_000 + 30_000 + 10_000 })
  expect(g.bersih).toBe(1_665_000)
  expect(hitungGaji({ perJp: 20_000 }, rekapKosong(), 24, 4).bersih).toBe(1_920_000)
})
it('menyimpan ulang bulan yang sama memperbarui catatan lama', () => {
  const p = { id: 'g1', nama: 'Guru', jenis: 'Guru', jk: 'P', aktif: true } as Pegawai
  const rombel = [{ id: 'r', tahunAjaran: '2026/2027', siswaIds: [], pembelajaran: [{ mapelId: 'm', guruId: 'g1', jp: 10 }] }] as unknown as Rombel[]
  const lama = a('honor', 'manual', { bulan: 'Desember', tahun: 2026, pegawai: 'g1', pokok: 1 })
  const [b] = daftarGaji({ pegawai: [p], absensi: [], rombel, arsip: [a(REG_TARIF, idTarif('g1'), { pokok: 500_000, perJp: 15_000 }), lama] }, '2026-12', 1)
  expect(b).toMatchObject({ jp: 10, beda: true })
  const h = keHonor(b, '2026-12')
  expect(h.id).toBe('manual'); expect(bersihHonor(h)).toBe(650_000); expect(rinciHonor(h.data)).toHaveLength(2)
  expect(rinciHonor({ ...h.data, pokok: 1 })).toEqual([])
})
it('realisasi mengikuti kode dan tahun, sisanya di luar pos', () => {
  const d = realisasiAnggaran([
    a('rkas', '1', { kode: 'A.1', kegiatan: 'ATK', volume: 10, harga: 100, tahun: 2026 }), a('rkas', '2', { kegiatan: 'Listrik', volume: 1, harga: 500 }), a('rkas', '3', { kode: 'A.1', kegiatan: 'ATK', volume: 1, harga: 9999, tahun: 2025 }),
    a('bku', 'b1', { tanggal: '2026-02-01', kode: 'a.1', keluar: 950 }), a('bku', 'b2', { tanggal: '2026-02-01', kode: 'Listrik', keluar: 600 }), a('bku', 'b3', { tanggal: '2026-03-01', keluar: 70 }), a('bku', 'b4', { tanggal: '2025-03-01', kode: 'A.1', keluar: 70 }), a('bku', 'b5', { tanggal: '2026-03-01', masuk: 70 }),
  ], 2026)
  expect(d.pos.map((p) => [p.kode, p.anggaran, p.realisasi, p.status])).toEqual([['A.1', 1000, 950, 'hampir'], ['Listrik', 500, 600, 'lebih']])
  expect([d.lepas.length, d.totalLepas]).toEqual([1, 70])
})
