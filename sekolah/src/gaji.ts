// Hitung gaji dan honor bulanan dari tarif tiap pegawai, kehadiran, dan jam mengajar. Murni (tanpa UI) supaya mudah diuji.
import { BULAN } from './keuangan'
import type { Absensi, Arsip, Pegawai, Rombel } from './types'
import { daysInMonth, rekapAbsensi, rekapKosong, type Rekap } from './util'

export const REG_TARIF = '_tarif-gaji'
export const idTarif = (pegawaiId: string) => `${REG_TARIF}|${pegawaiId}`
export const idBkuGaji = (bln: string) => `bku|gaji|${bln}`

export const TARIF = [
  { k: 'pokok', l: 'Gaji / honor pokok', ket: 'per bulan' },
  { k: 'perJp', l: 'Honor per JP', ket: 'dikali jam mengajar' },
  { k: 'perHadir', l: 'Uang hadir', ket: 'per hari hadir' },
  { k: 'tetap', l: 'Tunjangan tetap', ket: 'jabatan, wali kelas, keluarga' },
  { k: 'iuran', l: 'Potongan tetap', ket: 'BPJS, koperasi, cicilan' },
  { k: 'potAlpa', l: 'Potongan alpa', ket: 'per hari' },
  { k: 'potTelat', l: 'Potongan terlambat', ket: 'per kali' },
] as const
export type Tarif = Partial<Record<(typeof TARIF)[number]['k'], number>>
export const bacaTarif = (a?: Arsip): Tarif => Object.fromEntries(TARIF.map(({ k }) => [k, Number(a?.data[k]) || 0]))

export interface Rinci { l: string; v: number; jenis: 'pokok' | 'tambah' | 'potong' }
export interface Gaji { pokok: number; tunjangan: number; potongan: number; bersih: number; rinci: Rinci[] }
/** `kaliJp`: 1 bila honor dibayar menurut JP per minggu, 4 bila menurut jam tatap muka sebulan. */
export function hitungGaji(t: Tarif, rek: Rekap, jp: number, kaliJp = 1): Gaji {
  const hadir = rek.H + rek.T, jam = jp * kaliJp
  const rinci = ([
    { l: 'Gaji / honor pokok', v: t.pokok ?? 0, jenis: 'pokok' },
    { l: `Honor mengajar ${jam} JP`, v: (t.perJp ?? 0) * jam, jenis: 'tambah' },
    { l: `Uang hadir ${hadir} hari`, v: (t.perHadir ?? 0) * hadir, jenis: 'tambah' },
    { l: 'Tunjangan tetap', v: t.tetap ?? 0, jenis: 'tambah' },
    { l: 'Potongan tetap', v: t.iuran ?? 0, jenis: 'potong' },
    { l: `Alpa ${rek.A} hari`, v: (t.potAlpa ?? 0) * rek.A, jenis: 'potong' },
    { l: `Terlambat ${rek.T} kali`, v: (t.potTelat ?? 0) * rek.T, jenis: 'potong' },
  ] as Rinci[]).filter((r) => r.v)
  const jml = (j: Rinci['jenis']) => rinci.filter((r) => r.jenis === j).reduce((a, r) => a + r.v, 0)
  const pokok = jml('pokok'), tunjangan = jml('tambah'), potongan = jml('potong')
  return { pokok, tunjangan, potongan, bersih: pokok + tunjangan - potongan, rinci }
}

export const jpMingguan = (rombel: Rombel[], ta: string, guruId: string) => rombel.filter((r) => r.tahunAjaran === ta).flatMap((r) => r.pembelajaran ?? []).filter((p) => p.guruId === guruId).reduce((a, p) => a + (Number(p.jp) || 0), 0)

export interface BarisGaji { p: Pegawai; rek: Rekap; jp: number; g: Gaji; diatur: boolean; tersimpan?: Arsip; beda: boolean }
export function daftarGaji(o: { pegawai: Pegawai[]; absensi: Absensi[]; rombel: Rombel[]; arsip: Arsip[] }, bln: string, kaliJp: number): BarisGaji[] {
  const [y, m] = bln.split('-').map(Number), ta = m >= 7 ? `${y}/${y + 1}` : `${y - 1}/${y}`
  const rek = rekapAbsensi(o.absensi, `${bln}-01`, `${bln}-${daysInMonth(y, m - 1)}`, (a) => a.jenis === 'pegawai')
  const tarif = new Map(o.arsip.filter((a) => a.register === REG_TARIF).map((a) => [a.id, a]))
  const honor = o.arsip.filter((a) => a.register === 'honor' && a.data.bulan === BULAN[m - 1] && Number(a.data.tahun) === y)
  return o.pegawai.filter((p) => p.aktif || honor.some((h) => h.data.pegawai === p.id)).map((p) => {
    const t = tarif.get(idTarif(p.id)), jp = jpMingguan(o.rombel, ta, p.id), g = hitungGaji(bacaTarif(t), rek[p.id] ?? rekapKosong(), jp, kaliJp)
    const s = honor.find((h) => h.data.pegawai === p.id)
    return { p, rek: rek[p.id] ?? rekapKosong(), jp, g, diatur: !!t, tersimpan: s, beda: !!s && (['pokok', 'tunjangan', 'potongan'] as const).some((k) => (Number(s.data[k]) || 0) !== g[k]) }
  }).sort((a, b) => a.p.nama.localeCompare(b.p.nama, 'id'))
}
/** Catatan register Daftar Gaji / Honor; catatan bulan yang sama diperbarui, tidak digandakan. */
export function keHonor(b: BarisGaji, bln: string, kini = new Date().toISOString()): Arsip {
  const [y, m] = bln.split('-').map(Number)
  return {
    id: b.tersimpan?.id ?? `honor|${bln}|${b.p.id}`, register: 'honor', dibuat: b.tersimpan?.dibuat ?? kini, diubah: kini,
    data: { ...b.tersimpan?.data, bulan: BULAN[m - 1], tahun: y, pegawai: b.p.id, pokok: b.g.pokok, tunjangan: b.g.tunjangan, potongan: b.g.potongan, rinci: JSON.stringify(b.g.rinci) },
  }
}
const n = (v: unknown) => Number(v) || 0
export const bersihHonor = (a: Arsip) => n(a.data.pokok) + n(a.data.tunjangan) - n(a.data.potongan)
/** Rincian slip; kosong bila angkanya sudah diubah dengan tangan sehingga tidak lagi cocok. */
export function rinciHonor(d: Arsip['data']): Rinci[] {
  try {
    const r = JSON.parse(String(d.rinci ?? '[]')) as Rinci[], jml = (j: string) => r.filter((x) => x.jenis === j).reduce((a, x) => a + x.v, 0)
    return jml('pokok') === n(d.pokok) && jml('tambah') === n(d.tunjangan) && jml('potong') === n(d.potongan) ? r : []
  } catch { return [] }
}
