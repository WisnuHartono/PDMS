// Jadwal pelajaran: pembacaan jam, deteksi bentrok, dan susunan mingguan dari register 'jadwal'.
import type { Arsip, NilaiArsip, Rombel } from './types'

export const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

/** "07.00–08.10", "7:00 - 8:10", "07.00 s.d. 08.10" → menit sejak tengah malam. */
export function bacaJam(teks: NilaiArsip): { mulai: number; selesai: number } | undefined {
  const m = /^\s*(\d{1,2})[.:](\d{2})\s*(?:-|–|—|s\.?\/?d\.?|sampai)\s*(\d{1,2})[.:](\d{2})\s*$/i.exec(String(teks ?? ''))
  if (!m) return undefined
  const [a, b, c, d] = m.slice(1).map(Number)
  const mulai = a * 60 + b, selesai = c * 60 + d
  return b < 60 && d < 60 && selesai <= 1440 && mulai < selesai ? { mulai, selesai } : undefined
}
const jam = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}.${String(n % 60).padStart(2, '0')}`
export const tulisJam = (j: { mulai: number; selesai: number }) => `${jam(j.mulai)}–${jam(j.selesai)}`

export interface Bentrok { a: Arsip; b: Arsip; sebab: 'guru' | 'rombel' }
type Data = Record<string, NilaiArsip>

/** Sebab bentrok dua jadwal, atau undefined. Kelas rangkap yang diajar bersama tidak dianggap bentrok. */
function sebab(x: Data, y: Data, rombel: Map<string, Rombel>): Bentrok['sebab'] | undefined {
  if (!x.hari || x.hari !== y.hari) return undefined
  const p = bacaJam(x.jam), q = bacaJam(y.jam)
  if (!p || !q || p.mulai >= q.selesai || q.mulai >= p.selesai) return undefined
  const r = rombel.get(String(x.rombel)), s = rombel.get(String(y.rombel))
  if (!r || !s || r.tahunAjaran !== s.tahunAjaran) return undefined
  if (r.id === s.id) return 'rombel'
  return x.guru && x.guru === y.guru && (r.indukId ?? r.id) !== (s.indukId ?? s.id) ? 'guru' : undefined
}

const peta = (rombel: Rombel[]) => new Map(rombel.map((r) => [r.id, r]))
export function bentrokDengan(d: Data, id: string, jadwal: Arsip[], rombel: Rombel[]) {
  const m = peta(rombel)
  return jadwal.filter((a) => a.register === 'jadwal' && a.id !== id).flatMap((a) => { const s = sebab(d, a.data, m); return s ? [{ a, sebab: s }] : [] })
}
export function semuaBentrok(jadwal: Arsip[], rombel: Rombel[]): Bentrok[] {
  const m = peta(rombel), out: Bentrok[] = []
  for (let i = 0; i < jadwal.length; i++) for (let j = i + 1; j < jadwal.length; j++) {
    const s = sebab(jadwal[i].data, jadwal[j].data, m)
    if (s) out.push({ a: jadwal[i], b: jadwal[j], sebab: s })
  }
  return out
}

/** Baris jam (urut) × hari. Jadwal yang jamnya tidak terbaca dikembalikan terpisah. */
export function susunMingguan(jadwal: Arsip[]) {
  const baris = new Map<string, { jam: string; mulai: number; selesai: number; sel: Record<string, Arsip[]> }>()
  const takTerbaca: Arsip[] = []
  for (const a of jadwal) {
    const j = bacaJam(a.data.jam)
    if (!j || !HARI.includes(String(a.data.hari))) { takTerbaca.push(a); continue }
    const k = tulisJam(j)
    const b = baris.get(k) ?? { jam: k, ...j, sel: {} }
    ;(b.sel[String(a.data.hari)] ??= []).push(a)
    baris.set(k, b)
  }
  return { baris: [...baris.values()].sort((a, b) => a.mulai - b.mulai || a.selesai - b.selesai), takTerbaca }
}
