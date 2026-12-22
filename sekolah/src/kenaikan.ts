// Kenaikan kelas dan kelulusan: menyusun rombel tahun ajaran berikutnya dari keputusan per siswa. Murni (tanpa UI) supaya mudah diuji.
import { ROMAWI } from './administrasi'
import { kurikulumDefault } from './curricula'
import { TINGKAT_PER_JENJANG, type Jenjang, type Rombel, type Siswa } from './types'
import { rombelUtama } from './validasi'

export type Keputusan = 'Naik' | 'Tinggal' | 'Lulus'
export const taBerikut = (ta: string) => { const y = Number(ta.slice(0, 4)); return `${y + 1}/${y + 2}` }

/** Tingkat sesudahnya; KB/TPA lanjut ke TK A bila sekolah punya TK. undefined = tingkat akhir. */
export function tingkatBerikut(r: Pick<Rombel, 'jenjang' | 'tingkat'>, jenjangSekolah: Jenjang[]): { jenjang: Jenjang; tingkat: string } | undefined {
  if (r.jenjang === 'PAUD') return jenjangSekolah.includes('TK') ? { jenjang: 'TK', tingkat: 'A' } : undefined
  const t = TINGKAT_PER_JENJANG[r.jenjang], i = t.indexOf(r.tingkat)
  return i >= 0 && i < t.length - 1 ? { jenjang: r.jenjang, tingkat: t[i + 1] } : undefined
}

export function pilihanKeputusan(r: Rombel, jenjangSekolah: Jenjang[]): Keputusan[] {
  const lanjut = !!tingkatBerikut(r, jenjangSekolah)
  return [...(lanjut ? ['Naik' as const] : []), 'Tinggal', ...(!lanjut || r.jenjang === 'PAUD' || r.jenjang === 'PKBM' ? ['Lulus' as const] : [])]
}

/** Usulan awal: mengikuti kolom Keputusan pada rapor bila terisi. Paket di PKBM ditempuh beberapa tahun, jadi usulannya tetap. */
export function usulKeputusan(r: Rombel, jenjangSekolah: Jenjang[], teksRapor = ''): Keputusan {
  const p = pilihanKeputusan(r, jenjangSekolah)
  if (/tinggal|tidak\s+(naik|lulus)|mengulang|belum\s+(naik|lulus)/i.test(teksRapor)) return 'Tinggal'
  if (/lulus|tamat/i.test(teksRapor) && p.includes('Lulus')) return 'Lulus'
  if (/naik/i.test(teksRapor) && p.includes('Naik')) return 'Naik'
  return r.jenjang === 'PKBM' ? 'Tinggal' : p.includes('Naik') ? 'Naik' : 'Lulus'
}

/** 7A → 8A, VII A → VIII A. Bila tingkat tidak ada di namanya, nama tetap. */
export function namaKelasBaru(r: Rombel, jenjangSekolah: Jenjang[]) {
  const b = tingkatBerikut(r, jenjangSekolah)
  if (!b) return ''
  if (b.jenjang !== r.jenjang) return r.nama.includes(r.tingkat) ? r.nama.replace(r.tingkat, 'TK A') : `TK A ${r.nama}`
  const n = Number(r.tingkat), rom = ROMAWI[n - 1]
  if (rom) { const re = new RegExp(`(^|[^A-Za-z])${rom}(?![A-Za-z])`); if (re.test(r.nama)) return r.nama.replace(re, `$1${ROMAWI[n]}`) }
  // Utamakan tingkat yang berdiri sendiri: "KELAS A" → "KELAS B", bukan "KELBS A"
  const utuh = new RegExp(`(^|[^A-Za-z0-9])${r.tingkat}(?![A-Za-z0-9])`)
  return utuh.test(r.nama) ? r.nama.replace(utuh, `$1${b.tingkat}`) : r.nama.replace(r.tingkat, b.tingkat)
}

export interface HasilKenaikan { rombel: Rombel[]; siswa: Siswa[]; naik: number; tinggal: number; lulus: number; kelasBaru: number }

export function susunKenaikan(o: {
  ta: string; rombel: Rombel[]; siswa: Siswa[]; jenjangSekolah: Jenjang[]
  keputusan: (r: Rombel, siswaId: string) => Keputusan; namaBaru: (r: Rombel) => string; tanggalLulus: string; uid: () => string
}): HasilKenaikan {
  const next = taBerikut(o.ta)
  const kini = o.rombel.filter((r) => r.tahunAjaran === o.ta)
  const nanti = o.rombel.filter((r) => r.tahunAjaran === next).map((r) => ({ ...r, siswaIds: [...r.siswaIds] }))
  const adaDulu = new Set(nanti.map((r) => r.id))
  const terpasang = new Set(nanti.filter(rombelUtama).flatMap((r) => r.siswaIds))
  const aktif = new Map(o.siswa.filter((s) => s.status === 'Aktif').map((s) => [s.id, s]))
  const ubah = new Set<string>(), idBaru = new Map<string, string>()
  const siswa = new Map<string, Siswa>()
  const putus = new Map<string, Keputusan>()
  for (const r of kini) if (rombelUtama(r)) for (const id of r.siswaIds) if (aktif.has(id) && !terpasang.has(id)) putus.set(id, o.keputusan(r, id))

  const buat = (r: Rombel, p: Partial<Rombel>) => {
    const baru: Rombel = { ...r, ...p, id: o.uid(), tahunAjaran: next, siswaIds: [] }
    nanti.push(baru); return baru
  }
  const isi = (r: Rombel, ids: string[]) => { for (const id of ids) if (!r.siswaIds.includes(id)) { r.siswaIds.push(id); ubah.add(r.id) } }

  for (const r of kini) {
    const b = tingkatBerikut(r, o.jenjangSekolah)
    if (!b) continue
    const anggota = r.siswaIds.filter((id) => putus.get(id) === 'Naik')
    if (!anggota.length && r.siswaIds.length) continue
    const nama = o.namaBaru(r).trim() || namaKelasBaru(r, o.jenjangSekolah)
    const tujuan = nanti.find((x) => x.jenjang === b.jenjang && x.tingkat === b.tingkat && x.nama.trim().toLowerCase() === nama.toLowerCase())
      ?? buat(r, { nama, ...b, ...(b.jenjang !== r.jenjang ? { kurikulumId: kurikulumDefault(b.jenjang), pembelajaran: [] } : {}) })
    idBaru.set(r.id, tujuan.id)
    isi(tujuan, anggota)
    if (b.jenjang !== r.jenjang) for (const id of anggota) siswa.set(id, { ...aktif.get(id)!, jenjang: b.jenjang })
  }
  for (const r of kini) {
    if (!rombelUtama(r)) continue
    const anggota = r.siswaIds.filter((id) => putus.get(id) === 'Tinggal')
    if (!anggota.length) continue
    const setingkat = nanti.filter((x) => rombelUtama(x) && x.jenjang === r.jenjang && x.tingkat === r.tingkat)
    isi(setingkat.find((x) => x.nama === r.nama) ?? setingkat[0] ?? buat(r, {}), anggota)
  }
  for (const [id, k] of putus) if (k === 'Lulus') siswa.set(id, { ...aktif.get(id)!, status: 'Lulus', tanggalKeluar: o.tanggalLulus, alasanKeluar: 'Lulus' })
  for (const r of nanti) if (!adaDulu.has(r.id) && r.indukId) r.indukId = idBaru.get(r.indukId)

  const hitung = (k: Keputusan) => [...putus.values()].filter((x) => x === k).length
  return {
    rombel: nanti.filter((r) => !adaDulu.has(r.id) || ubah.has(r.id)), siswa: [...siswa.values()],
    naik: hitung('Naik'), tinggal: hitung('Tinggal'), lulus: hitung('Lulus'), kelasBaru: nanti.filter((r) => !adaDulu.has(r.id)).length,
  }
}
