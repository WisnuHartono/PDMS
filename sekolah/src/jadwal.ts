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

export const hariDari = (tgl: string) => HARI[(new Date(`${tgl}T12:00:00`).getDay() + 6) % 7] as string | undefined

/**
 * Tabel mingguan dengan sel sesuai lamanya pelajaran: baris = selang waktu di antara semua jam mulai/selesai,
 * sel hari digabung ke bawah. Pelajaran yang bertumpuk pada hari yang sama masuk satu sel. Baris tanpa pelajaran = jeda/istirahat.
 */
export interface SelJadwal { span: number; isi: Arsip[] }
export interface BarisJadwal { mulai: number; selesai: number; jeda: boolean; sel: Record<string, SelJadwal | null | undefined> }
export function tabelJadwal(jadwal: Arsip[], hari: string[] = HARI): BarisJadwal[] {
  const ada = jadwal.flatMap((a) => { const j = bacaJam(a.data.jam); return j && hari.includes(String(a.data.hari)) ? [{ a, h: String(a.data.hari), ...j }] : [] })
  const t = [...new Set(ada.flatMap((x) => [x.mulai, x.selesai]))].sort((a, b) => a - b)
  const out: BarisJadwal[] = t.slice(0, -1).map((m, i) => ({ mulai: m, selesai: t[i + 1], jeda: !ada.some((x) => x.mulai < t[i + 1] && x.selesai > m), sel: {} }))
  for (const h of hari) {
    const urut = ada.filter((x) => x.h === h).sort((a, b) => a.mulai - b.mulai)
    for (let i = 0; i < urut.length;) {
      let akhir = urut[i].selesai, k = i + 1
      while (k < urut.length && urut[k].mulai < akhir) { akhir = Math.max(akhir, urut[k].selesai); k++ }
      const a = t.indexOf(urut[i].mulai), b = t.indexOf(akhir)
      out[a].sel[h] = { span: b - a, isi: urut.slice(i, k).map((x) => x.a) }
      for (let r = a + 1; r < b; r++) out[r].sel[h] = null // tertutup sel di atasnya
      i = k
    }
  }
  return out
}

/** Pelajaran yang sedang berlangsung dan berikutnya pada satu hari. */
export function kiniDanNanti(jadwal: Arsip[], hari: string | undefined, menit: number) {
  const x = jadwal.flatMap((a) => { const j = bacaJam(a.data.jam); return j && a.data.hari === hari ? [{ a, ...j }] : [] }).sort((a, b) => a.mulai - b.mulai)
  return { semua: x, kini: x.find((j) => j.mulai <= menit && menit < j.selesai), nanti: x.find((j) => j.mulai > menit) }
}

export interface OpsiSusun { mulai: number; menitJp: number; jpHari: number; hari: string[]; istirahat: { setelahJp: number; menit: number }[] }
/** Jam mulai/selesai tiap JP dalam sehari, sudah memperhitungkan istirahat. */
export function jamPelajaran(o: OpsiSusun) {
  let t = o.mulai
  return Array.from({ length: o.jpHari }, (_, i) => {
    const s = { mulai: t, selesai: t + o.menitJp }
    t = s.selesai + o.istirahat.filter((x) => x.setelahJp === i + 1).reduce((a, x) => a + x.menit, 0)
    return s
  })
}
/**
 * Menyusun jadwal dari pembagian mengajar (Kelas / Rombel → Pembelajaran): blok 2 JP, tidak menabrak istirahat,
 * guru tidak mengajar dua kelas bersamaan (termasuk pada jadwal yang sudah ada), mapel sama disebar ke hari berbeda.
 */
export function susunJadwal(kelas: Rombel[], o: OpsiSusun, ada: Arsip[] = []) {
  const slot = jamPelajaran(o), hasil: Record<string, string>[] = [], sisa: { rombelId: string; mapelId: string; jp: number }[] = []
  const sibuk = new Map<string, { mulai: number; selesai: number }[]>() // kunci: hari|guru/kelas
  const catat = (hari: string, id: string | undefined, j: { mulai: number; selesai: number }) => { if (id) sibuk.set(`${hari}|${id}`, [...(sibuk.get(`${hari}|${id}`) ?? []), j]) }
  const bebas = (hari: string, id: string | undefined, j: { mulai: number; selesai: number }) => !id || !(sibuk.get(`${hari}|${id}`) ?? []).some((x) => x.mulai < j.selesai && j.mulai < x.selesai)
  for (const a of ada) { const j = bacaJam(a.data.jam); if (j) for (const id of [a.data.guru, a.data.rombel]) catat(String(a.data.hari), id ? String(id) : undefined, j) }
  const beban = new Map<string, number>()
  for (const r of kelas) for (const p of r.pembelajaran ?? []) if (p.guruId) beban.set(p.guruId, (beban.get(p.guruId) ?? 0) + p.jp)
  const blok = kelas.flatMap((r) => (r.pembelajaran ?? []).flatMap((p) => Array.from({ length: Math.ceil(p.jp / 2) }, (_, i) => ({ r, p, jp: Math.min(2, p.jp - i * 2) }))))
    .sort((a, b) => b.jp - a.jp || (beban.get(b.p.guruId ?? '') ?? 0) - (beban.get(a.p.guruId ?? '') ?? 0))
  const isi = new Map<string, number>() // JP terpakai per kelas per hari
  const taruh = (r: Rombel, mapelId: string, guruId: string | undefined, jp: number): boolean => {
    const mapelHari = (h: string) => hasil.filter((x) => x.rombel === r.id && x.mapel === mapelId && x.hari === h).length
    // JP tunggal mengisi celah paling pagi, sehingga tidak ada jam kosong di tengah hari.
    const awal = (h: string) => (jp > 1 ? 0 : slot.findIndex((s) => bebas(h, r.id, s) && bebas(h, guruId, s)))
    const hari = [...o.hari].sort((a, b) => mapelHari(a) - mapelHari(b) || awal(a) - awal(b) || (isi.get(r.id + a) ?? 0) - (isi.get(r.id + b) ?? 0))
    for (const h of hari) for (let i = 0; i + jp <= slot.length; i++) {
      if (slot.slice(i, i + jp - 1).some((s, k) => s.selesai !== slot[i + k + 1].mulai)) continue
      const j = { mulai: slot[i].mulai, selesai: slot[i + jp - 1].selesai }
      if (!bebas(h, r.id, j) || !bebas(h, guruId, j)) continue
      catat(h, r.id, j); catat(h, guruId, j); isi.set(r.id + h, (isi.get(r.id + h) ?? 0) + jp)
      hasil.push({ hari: h, jam: tulisJam(j), rombel: r.id, mapel: mapelId, ...(guruId ? { guru: guruId } : {}) })
      return true
    }
    return false
  }
  for (const { r, p, jp } of blok) {
    if (taruh(r, p.mapelId, p.guruId, jp)) continue
    const kurang = jp === 2 ? [1, 1].filter(() => !taruh(r, p.mapelId, p.guruId, 1)).length : 1
    if (kurang) sisa.push({ rombelId: r.id, mapelId: p.mapelId, jp: kurang })
  }
  return { hasil, sisa }
}
