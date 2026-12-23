// Perhitungan kecil untuk papan absensi harian.
import type { Absensi, CatatanHadir, StatusHadir } from './types'

type Data = Record<string, CatatanHadir>
/** Jumlah orang yang belum punya catatan pada lembar. */
export const belumTercatat = (ids: string[], lembar?: Pick<Absensi, 'data'>) => ids.filter((i) => !lembar?.data[i]).length

/** Isi yang masih kosong saja; catatan sakit, izin, atau alpa yang sudah ada tidak berubah. */
export const sisanyaHadir = (ids: string[], data: Data): Data => Object.fromEntries(ids.filter((i) => !data[i]).map((i) => [i, { status: 'H' }]))

/** Ganti catatan beberapa orang; undefined berarti dikosongkan. */
export function terapkan(data: Data, ubah: Record<string, CatatanHadir | undefined>): Data {
  const d = { ...data }
  for (const [i, c] of Object.entries(ubah)) if (c) d[i] = c; else delete d[i]
  return d
}

/** Lembar terakhir sebelum tanggal itu, untuk menandai siapa yang tidak masuk pada hari sekolah sebelumnya. */
export function lembarSebelum(absensi: Absensi[], jenis: Absensi['jenis'], tgl: string, rombelId?: string): Absensi | undefined {
  let t: Absensi | undefined
  for (const a of absensi) if (a.jenis === jenis && a.rombelId === rombelId && a.tanggal < tgl && (!t || a.tanggal > t.tanggal)) t = a
  return t
}

/** Huruf pada papan ketik untuk status: huruf depannya, D untuk Dinas Luar. */
export const statusTombol = (key: string, pilihan: StatusHadir[]) => pilihan.find((s) => s[0] === key.toUpperCase())
