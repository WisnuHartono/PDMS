// Penggabungan data antarperangkat per isian: untuk setiap isian, perubahan terakhir yang dipakai.
// Setiap dokumen punya "jejak" waktu ubah, sehingga dua orang yang mengubah bagian berbeda tidak saling menimpa.
import { COLLECTIONS, type CollectionName, type Collections } from './types'

/** t = waktu ubah dokumen, f = waktu ubah isian yang berbeda dari t (termasuk isian yang dihapus), h = waktu dokumen dihapus. */
export interface Jejak { t: number; f?: Record<string, number>; h?: number }
export type PetaJejak = Record<string, Jejak>
export type Data = { [K in CollectionName]: Collections[K][] }
type Dok = { id: string } & Record<string, unknown>

export const kunciJejak = (col: string, id: string) => `${col}|${id}`
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const sama = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)
/** Pengaturan cloud milik perangkat masing-masing (lokasi folder, sandi): tidak ikut dibagikan. */
const lewati = (col: string, k: string) => k === 'id' || (col === 'sekolah' && k === 'cloud')

/** Pecah dokumen menjadi isian: `data` per baris (absensi, nilai, buku administrasi) dan anggota kelas per siswa. */
function pecah(col: string, d: Dok): Map<string, unknown> {
  const m = new Map<string, unknown>()
  for (const [k, v] of Object.entries(d)) {
    if (v === undefined || lewati(col, k)) continue
    if (k === 'data' && obj(v)) for (const [x, y] of Object.entries(v)) { if (y !== undefined) m.set(`data/${x}`, y) }
    else if (k === 'siswaIds' && Array.isArray(v)) for (const x of v) m.set(`siswaIds/${x}`, 1)
    else m.set(k, v)
  }
  return m
}
function susun(col: string, id: string, m: Map<string, unknown>, asal: Dok): Dok {
  const d: Dok = { id }
  if (obj(asal.data)) d.data = {}
  if (Array.isArray(asal.siswaIds)) d.siswaIds = []
  for (const [k, v] of m) {
    if (k.startsWith('data/')) ((d.data ??= {}) as Record<string, unknown>)[k.slice(5)] = v
    else if (k.startsWith('siswaIds/')) ((d.siswaIds ??= []) as string[]).push(k.slice(9))
    else d[k] = v
  }
  if (col === 'sekolah' && asal.cloud) d.cloud = asal.cloud
  return d
}
const cap = (j: Jejak | undefined, k: string, ada: boolean) => j?.f?.[k] ?? (ada ? j?.t ?? 0 : -1)
const terbaru = (j: Jejak | undefined) => (j ? Math.max(j.t, ...Object.values(j.f ?? {})) : 0)
const rapikan = (t: number, f: Record<string, number>): Jejak => {
  for (const k of Object.keys(f)) if (f[k] === t) delete f[k]
  return Object.keys(f).length ? { t, f } : { t }
}

/** Jejak baru setelah dokumen `lama` diganti `baru` pada waktu `w`. */
export function catat(col: string, lama: object | undefined, baru: object, j: Jejak | undefined, w: number): Jejak {
  if (!lama || lama === baru) return { t: w }
  const a = pecah(col, lama as Dok), b = pecah(col, baru as Dok)
  const f: Record<string, number> = { ...j?.f }
  let ubah = 0
  for (const k of new Set([...a.keys(), ...b.keys()])) if (!sama(a.get(k), b.get(k))) { f[k] = w; ubah++ }
  return ubah ? { t: j?.t ?? 0, f } : j ?? { t: 0 }
}

export interface HasilDok { dok?: Dok; j?: Jejak; bedaA: boolean; bedaB: boolean }
/** Gabungkan satu dokumen dari dua sisi. bedaA/bedaB: hasil berbeda dari sisi tersebut. */
export function gabungDok(col: string, a: Dok | undefined, ja: Jejak | undefined, b: Dok | undefined, jb: Jejak | undefined): HasilDok {
  const h = Math.max(ja?.h ?? 0, jb?.h ?? 0)
  if (h && h >= Math.max(a ? terbaru(ja) : 0, b ? terbaru(jb) : 0)) return { j: { t: h, h }, bedaA: !!a || ja?.h !== h, bedaB: !!b || jb?.h !== h }
  if (!a || !b) return a ? { dok: a, j: ja, bedaA: false, bedaB: true } : { dok: b, j: jb, bedaA: true, bedaB: false }
  if (ja && jb && sama(ja, jb) && sama(a, b)) return { dok: a, j: ja, bedaA: false, bedaB: false }
  const fa = pecah(col, a), fb = pecah(col, b), hasil = new Map<string, unknown>()
  const t = Math.max(ja?.t ?? 0, jb?.t ?? 0), f: Record<string, number> = {}
  let isiA = false, isiB = false
  for (const k of new Set([...fa.keys(), ...fb.keys(), ...Object.keys(ja?.f ?? {}), ...Object.keys(jb?.f ?? {})])) {
    const va = fa.get(k), vb = fb.get(k), wa = cap(ja, k, fa.has(k)), wb = cap(jb, k, fb.has(k))
    const beda = !sama(va, vb)
    // waktu sama tetapi isi berbeda: pilihan harus sama di semua perangkat, jadi bandingkan teksnya
    const pakaiA = wa !== wb ? wa > wb : !beda || (JSON.stringify(va) ?? '') > (JSON.stringify(vb) ?? '')
    const v = pakaiA ? va : vb
    if (v !== undefined) hasil.set(k, v)
    f[k] = Math.max(wa, wb)
    if (beda) { if (pakaiA) isiB = true; else isiA = true }
  }
  const j = rapikan(t, f)
  return { dok: isiA ? susun(col, a.id, hasil, a) : a, j, bedaA: isiA || !sama(ja, j), bedaB: isiB || !sama(jb, j) }
}

export interface HasilGabung { data: Data; jejak: PetaJejak; ubahLokal: { col: CollectionName; id: string }[]; bedaCloud: boolean }
/** Gabungkan seluruh data perangkat (a) dengan data cloud (b). Dokumen yang tidak berubah tetap objek yang sama. */
export function gabungSemua(a: Data, ja: PetaJejak, b: Partial<Data>, jb: PetaJejak): HasilGabung {
  const data = { ...a }, jejak = { ...ja }, ubahLokal: HasilGabung['ubahLokal'] = []
  let bedaCloud = false
  const hapusan: Record<string, Set<string>> = {}
  for (const k of [...Object.keys(ja), ...Object.keys(jb)]) { const i = k.indexOf('|'); (hapusan[k.slice(0, i)] ??= new Set()).add(k.slice(i + 1)) }
  for (const col of COLLECTIONS) {
    const la = a[col] as unknown as Dok[], lb = (Array.isArray(b[col]) ? b[col] : []) as unknown as Dok[]
    const ma = new Map(la.map((d) => [d.id, d])), mb = new Map(lb.map((d) => [d.id, d]))
    const ganti = new Map<string, Dok | undefined>()
    for (const id of new Set([...ma.keys(), ...mb.keys(), ...(hapusan[col] ?? [])])) {
      const k = kunciJejak(col, id)
      if (!ma.has(id) && !mb.has(id) && !ja[k]?.h && !jb[k]?.h) continue
      const r = gabungDok(col, ma.get(id), ja[k], mb.get(id), jb[k])
      if (r.bedaB) bedaCloud = true
      if (!r.bedaA) continue
      if (r.j) jejak[k] = r.j
      ubahLokal.push({ col, id })
      if (r.dok !== ma.get(id)) ganti.set(id, r.dok)
    }
    if (!ganti.size) continue
    const next = la.flatMap((d) => { if (!ganti.has(d.id)) return [d]; const g = ganti.get(d.id); ganti.delete(d.id); return g ? [g] : [] })
    for (const g of ganti.values()) if (g) next.push(g)
    ;(data as Record<string, unknown>)[col] = next
  }
  return { data, jejak, ubahLokal, bedaCloud }
}

/** Isian yang sedang diketik (draf) dipertahankan saat data dari perangkat lain masuk; isian lain mengikuti data baru. */
export function gabungDraf<T>(dasar: T, draf: T, baru: T): T {
  if (sama(dasar, draf)) return baru
  if (!obj(draf) || !obj(baru)) return draf
  const d = (obj(dasar) ? dasar : {}) as Record<string, unknown>, out: Record<string, unknown> = {}
  for (const k of new Set([...Object.keys(draf), ...Object.keys(baru)])) {
    const v = gabungDraf<unknown>(d[k], (draf as Record<string, unknown>)[k], (baru as Record<string, unknown>)[k])
    if (v !== undefined) out[k] = v
  }
  return out as T
}
