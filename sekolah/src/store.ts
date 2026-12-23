// State aplikasi di memori + sinkron ke Backend. Halaman memakai hook useCol().
import { useSyncExternalStore } from 'react'
import { IndexedDbBackend, type Backend } from './db'
import { catat, gabungSemua, kunciJejak, type Data, type HasilGabung, type PetaJejak } from './gabung'
import { dekripsiJson, enkripsiJson, kdfBaru, turunkan } from './security/crypto'
import { COLLECTIONS, type CollectionName, type Collections, type Sampah, type Sekolah } from './types'

type State = { [K in CollectionName]: Collections[K][] }

const empty = (): State => Object.fromEntries(COLLECTIONS.map((c) => [c, []])) as unknown as State

let backend: Backend | null = null
let state: State = empty()
let jejak: PetaJejak = {}
let waktu = 0
/** Waktu ubah yang selalu naik, juga bila jam perangkat ini tertinggal dari perangkat lain. */
const jam = () => (waktu = Math.max(Date.now(), waktu + 1))
const kenaliWaktu = (p: PetaJejak) => { for (const j of Object.values(p)) waktu = Math.max(waktu, j.t, j.h ?? 0, ...Object.values(j.f ?? {})) }

// Penulisan ke penyimpanan berurutan dan selalu memakai isi terbaru, sehingga hasil gabungan tidak menimpa isian yang lebih baru.
let antre: Promise<unknown> = Promise.resolve()
function simpan(col: CollectionName, id: string): Promise<void> {
  const b = backend
  const p = antre.catch(() => undefined).then(() => {
    const d = (state[col] as { id: string }[]).find((x) => x.id === id), j = jejak[kunciJejak(col, id)]
    return d ? b?.put(col, d as never, j) : b?.remove(col, id, j)
  })
  antre = p
  return p as Promise<void>
}
function kosongkan(): Promise<unknown> {
  const b = backend
  return (antre = antre.catch(() => undefined).then(() => b?.clear()))
}
const listeners = new Set<() => void>()

function emit() {
  for (const l of listeners) l()
}

export async function initStore(b: Backend = new IndexedDbBackend()) {
  backend = b
  state = await b.loadAll()
  jejak = await b.muatJejak()
  waktu = 0
  kenaliWaktu(jejak)
  emit()
}

/** Saat keluar tanpa memuat ulang halaman: tunggu penulisan selesai, lalu buang data yang sudah didekripsi. */
export async function tutupStore() {
  await antre.catch(() => undefined)
  backend = null; state = empty(); jejak = {}
}
/** Sinkronisasi yang masih berjalan saat keluar tidak boleh memakai (apalagi mengirim) data yang sudah dikosongkan. */
const pastikanBuka = () => { if (!backend) throw new Error('Data sudah ditutup karena pengguna keluar.') }

export function getState() {
  return state
}

export function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function useCol<K extends CollectionName>(col: K): Collections[K][] {
  return useSyncExternalStore(subscribe, () => state[col])
}

export async function put<K extends CollectionName>(col: K, doc: Collections[K]) {
  const list = state[col] as Collections[K][]
  const i = list.findIndex((d) => d.id === doc.id)
  const next = i >= 0 ? list.map((d, j) => (j === i ? doc : d)) : [...list, doc]
  const k = kunciJejak(col, doc.id)
  // Profil bawaan bukan isian pengguna: selalu kalah dari profil yang sudah diisi di perangkat lain.
  jejak[k] = catat(col, i >= 0 ? list[i] : undefined, doc, jejak[k], (doc as unknown) === DEFAULT_SEKOLAH ? 1 : jam())
  state = { ...state, [col]: next }
  emit()
  await simpan(col, doc.id)
}

export async function putMany<K extends CollectionName>(col: K, docs: Collections[K][]) {
  for (const d of docs) await put(col, d)
}

export const HARI_SAMPAH = 30
let grup = '', hapusAkhir = 0
let saatHapus: (grup: string) => void = () => undefined
/** Dipanggil setiap dokumen masuk tempat sampah, agar tampilan bisa menawarkan Urungkan. */
export const pantauHapus = (f: (grup: string) => void) => { saatHapus = f }
let siapa: () => string | undefined = () => undefined
export const pasangPenghapus = (f: () => string | undefined) => { siapa = f }

/** Hapus dokumen. Isinya disimpan di tempat sampah, kecuali `tetap` (penanda atau data turunan yang bisa dibuat lagi). */
export async function remove(col: CollectionName, id: string, tetap = false) {
  const isi = (state[col] as { id: string }[]).find((d) => d.id === id)
  if (isi && !tetap && col !== 'sampah') {
    // Tagihan, pembayaran, dan baris kasnya terhapus berurutan dalam sekejap: satu tindakan, satu kelompok.
    if (Date.now() - hapusAkhir > 400) grup = crypto.randomUUID()
    await put('sampah', { id: `${col}|${id}`, grup, waktu: new Date().toISOString(), oleh: siapa(), col, isi })
    hapusAkhir = Date.now()
    saatHapus(grup)
  }
  state = { ...state, [col]: (state[col] as { id: string }[]).filter((d) => d.id !== id) } as State
  const h = jam()
  jejak[kunciJejak(col, id)] = { t: h, h }
  emit()
  await simpan(col, id)
}

/** Kembalikan dokumen dari tempat sampah. Yang idnya sudah dipakai lagi dibiarkan di tempat sampah. */
export async function pulihkanSampah(pilih: (s: Sampah) => boolean) {
  const kena = state.sampah.filter(pilih), bisa = kena.filter((s) => !(state[s.col] as { id: string }[]).some((d) => d.id === s.isi.id))
  for (const s of bisa) { await put(s.col, s.isi as never); await remove('sampah', s.id) }
  return { pulih: bisa.length, lewat: kena.length - bisa.length }
}
export async function buangSampahLama(kini = Date.now()) {
  for (const s of state.sampah) if (kini - Date.parse(s.waktu) > HARI_SAMPAH * 864e5) await remove('sampah', s.id)
}

export function byId<K extends CollectionName>(col: K, id: string | undefined): Collections[K] | undefined {
  if (!id) return undefined
  return (state[col] as Collections[K][]).find((d) => d.id === id)
}

export const DEFAULT_SEKOLAH: Sekolah = {
  id: 'profil',
  nama: 'Nama Sekolah',
  npsn: '',
  jenjang: ['SD'],
  alamat: '',
  tahunAjaranAktif: defaultTahunAjaran(),
  semesterAktif: new Date().getMonth() >= 6 ? 1 : 2,
}

export function defaultTahunAjaran(d = new Date()) {
  const y = d.getFullYear()
  return d.getMonth() >= 6 ? `${y}/${y + 1}` : `${y - 1}/${y}`
}

export function useSekolah(): Sekolah {
  const list = useCol('sekolah')
  return list[0] ?? DEFAULT_SEKOLAH
}

export function getSekolah(): Sekolah {
  return state.sekolah[0] ?? DEFAULT_SEKOLAH
}

/** Cadangan seluruh data ke satu berkas JSON (teks biasa; dipakai internal & pengujian). */
export function exportJson(): string {
  return JSON.stringify({ app: 'simas-sekolah', version: 1, exportedAt: new Date().toISOString(), data: state }, null, 1)
}

/** Cadangan terenkripsi: data dikunci dengan kata sandi cadangan (Argon2id → AES-256-GCM). */
export const exportTerenkripsi = (sandi: string): Promise<string> => kunciPaket(JSON.parse(exportJson()), sandi)
export const kunciCadangan = (data: Partial<Data>, sandi: string) => kunciPaket({ app: 'simas-sekolah', version: 1, exportedAt: new Date().toISOString(), data }, sandi)
async function kunciPaket(isi_: unknown, sandi: string, luar: object = {}): Promise<string> {
  const kdf = await kdfBaru()
  const { kek } = await turunkan(sandi, kdf)
  const isi = await enkripsiJson(isi_, kek, 'simas-cadangan')
  return JSON.stringify({ app: 'simas-sekolah', version: 2, terenkripsi: true, exportedAt: new Date().toISOString(), ...luar, kdf, isi })
}

export const cadanganTerenkripsi = (text: string) => { try { return JSON.parse(text)?.terenkripsi === true } catch { return false } }

/** Buka isi berkas cadangan/sinkronisasi (terenkripsi maupun teks biasa). */
export async function bukaPaket(text: string, sandi?: string): Promise<Paket> {
  let parsed = JSON.parse(text)
  if (parsed?.terenkripsi) {
    if (!sandi) throw new Error('Cadangan ini terenkripsi. Masukkan kata sandi cadangan.')
    const { kek } = await turunkan(sandi, parsed.kdf)
    try { parsed = await dekripsiJson(parsed.isi, kek, 'simas-cadangan') } catch { throw new Error('Kata sandi cadangan salah.') }
  }
  if (parsed?.app !== 'simas-sekolah' || !parsed.data) throw new Error('Berkas bukan cadangan Jejak Tumbuh')
  return parsed
}

export interface HasilUji { dibuat?: string; baris: { col: CollectionName; berkas: number; kini: number; rusak: number }[]; total: number; utuh: boolean }
/** Buka cadangan seperti saat memulihkan lalu hitung isinya, tanpa mengubah data yang sedang dipakai. */
export async function ujiCadangan(text: string, sandi?: string): Promise<HasilUji> {
  const p = await bukaPaket(text, sandi).catch((e) => { throw e instanceof SyntaxError ? new Error('Berkas rusak atau tidak lengkap.') : e })
  const baris = COLLECTIONS.map((col) => {
    const isi = p.data[col] as { id?: unknown }[] | undefined
    return { col, berkas: Array.isArray(isi) ? isi.length : 0, kini: state[col].length, rusak: Array.isArray(isi) ? isi.filter((d) => typeof d?.id !== 'string').length : isi === undefined ? 0 : 1 }
  })
  const total = baris.reduce((a, b) => a + b.berkas, 0)
  return { dibuat: (p as { exportedAt?: string }).exportedAt, baris, total, utuh: total > 0 && !baris.some((b) => b.rusak) }
}

export interface Paket { data: Partial<Data>; jejak?: PetaJejak; akun?: unknown }

/** Isi berkas data bersama: seluruh data dengan jejaknya, tanpa pengaturan cloud milik perangkat ini. Lisensi di luar enkripsi, agar terbaca sebelum login. */
export async function eksporSinkron(sandi: string, akun: unknown, lisensi?: unknown): Promise<string> {
  pastikanBuka()
  const data = { ...state, sekolah: state.sekolah.map(({ cloud: _, ...s }) => s) }
  return kunciPaket({ app: 'simas-sekolah', version: 3, data, jejak, akun }, sandi, { lisensi })
}

/** Gabungkan data cloud ke perangkat ini. Hasil langsung terlihat, lalu disimpan. */
export async function gabungkan(p: Paket): Promise<HasilGabung> {
  pastikanBuka()
  kenaliWaktu(p.jejak ?? {})
  const r = gabungSemua(state, jejak, p.data, p.jejak ?? {})
  state = r.data as State
  jejak = r.jejak
  if (r.ubahLokal.length) emit()
  await Promise.all(r.ubahLokal.map(({ col, id }) => simpan(col, id)))
  return r
}

/** Jadikan data perangkat ini yang terbaru: menang atas isi `lain` saat digabung, dokumen yang hanya ada di sana dihapus. */
export async function menangkan(lain: Partial<Data>) {
  const w = jam()
  for (const c of COLLECTIONS) {
    const punya = new Set((state[c] as { id: string }[]).map((d) => d.id))
    for (const id of punya) { jejak[kunciJejak(c, id)] = { t: w }; void simpan(c, id) }
    for (const d of (lain[c] ?? []) as { id: string }[]) if (!punya.has(d.id)) { jejak[kunciJejak(c, d.id)] = { t: w, h: w }; void simpan(c, d.id) }
  }
  await antre
}

/** Ganti seluruh isi perangkat ini. Tanpa jejak (cadangan biasa), isinya dianggap perubahan terbaru. */
export async function gantiSemua(p: Paket) {
  pastikanBuka()
  const lama = state, cloud = getSekolah().cloud
  kenaliWaktu(p.jejak ?? {})
  const baru = empty()
  for (const c of COLLECTIONS) if (Array.isArray(p.data[c])) (baru as Record<string, unknown>)[c] = p.data[c]
  if (cloud) baru.sekolah = baru.sekolah.map((s) => ({ ...s, cloud }))
  const bersih = kosongkan()
  state = baru
  jejak = { ...p.jejak }
  if (!p.jejak) await Promise.all([bersih, menangkan(lama)])
  emit()
  for (const c of COLLECTIONS) for (const d of state[c]) void simpan(c, d.id)
  // penghapusan yang dibawa berkas ikut disimpan
  for (const [k, j] of Object.entries(jejak)) if (j.h) { const i = k.indexOf('|'); void simpan(k.slice(0, i) as CollectionName, k.slice(i + 1)) }
  await antre
}

export async function importJson(text: string, sandi?: string) {
  const p = await bukaPaket(text, sandi)
  await gantiSemua({ data: p.data })
}

/** Kosongkan perangkat ini saja (tidak dicatat sebagai penghapusan bagi perangkat lain). */
export async function resetAll() {
  const p = kosongkan()
  state = empty()
  jejak = {}
  emit()
  await p
}
