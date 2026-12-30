// Cadangan otomatis harian. Salinan di perangkat dikunci dengan kunci data (DEK) akun, terpisah dari basis data utama,
// sehingga tetap ada saat data utama terhapus. Salinan ke cloud mengikuti jadwal yang sama.
import { awalanBerkas, jatuhTempo, KOSONG, pangkas, slotTerakhir, timpa } from './cloud'
import { dekripsiJson, enkripsiJson, type Bungkus } from './security/crypto'
import { getSesi } from './security/sesi'
import { exportTerenkripsi, getSekolah, getState, gantiSemua, put, remove } from './store'
import { COLLECTIONS, type CloudSetting, type CollectionName } from './types'
import type { Data } from './gabung'
import { isoDate } from './util'

export const JAM_BAWAAN = '15:00', SIMPAN_HARIAN = 14, SEBELUM_PULIH = 'sebelum-pulih'
export interface InfoHarian { tgl: string; waktu: string; jumlah: number; ukuran: number }
type Rekaman = InfoHarian & { _e: Bungkus }

const idb = (): Promise<IDBDatabase> => new Promise((ok, no) => { const r = indexedDB.open('simas-harian', 1); r.onupgradeneeded = () => { r.result.createObjectStore('isi', { keyPath: 'tgl' }); r.result.createObjectStore('info', { keyPath: 'tgl' }) }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
async function transaksi<T>(mode: IDBTransactionMode, f: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> {
  const d = await idb()
  try { return await new Promise((ok, no) => { const t = d.transaction(['isi', 'info'], mode), r = f(t); t.oncomplete = () => ok(r ? r.result : undefined); t.onerror = t.onabort = () => no(t.error ?? new Error('Penyimpanan perangkat penuh.')) }) } finally { d.close() }
}
export const daftarHarian = async (): Promise<InfoHarian[]> => ((await transaksi('readonly', (t) => t.objectStore('info').getAll())) as InfoHarian[]).sort((a, b) => b.waktu.localeCompare(a.waktu))
export const hapusHarian = (tgl: string) => transaksi('readwrite', (t) => { t.objectStore('isi').delete(tgl); t.objectStore('info').delete(tgl) })

const kunci = () => { const k = getSesi()?.dek; if (!k) throw new Error('Masuk ke akun terlebih dahulu.'); return k }
const hitung = (d: Partial<Data>) => COLLECTIONS.reduce((n, c) => n + (c === 'sekolah' || c === 'sampah' ? 0 : d[c]?.length ?? 0), 0)

/** Simpan salinan data sekarang di perangkat ini. Bila penyimpanan penuh, salinan paling lama dikorbankan. */
export async function simpanHarian(tgl: string, simpan = SIMPAN_HARIAN, key = kunci()): Promise<InfoHarian | undefined> {
  const data = getState(), jumlah = hitung(data)
  if (!jumlah) return // data kosong tidak boleh menggeser salinan yang berisi
  const _e = await enkripsiJson(data, key, `harian|${tgl}`)
  const info: InfoHarian = { tgl, waktu: new Date().toISOString(), jumlah, ukuran: _e.ct.length }
  for (;;) {
    try { await transaksi('readwrite', (t) => { t.objectStore('isi').put({ ...info, _e }); t.objectStore('info').put(info) }); break } catch (e) {
      const lama = (await daftarHarian()).filter((x) => x.tgl !== tgl).pop()
      if ((e as Error).name !== 'QuotaExceededError' || !lama) throw e
      await hapusHarian(lama.tgl)
    }
  }
  for (const x of (await daftarHarian()).filter((y) => y.tgl !== SEBELUM_PULIH).slice(Math.max(1, simpan))) await hapusHarian(x.tgl)
  return info
}
export async function bukaHarian(tgl: string): Promise<Partial<Data>> {
  const r = (await transaksi('readonly', (t) => t.objectStore('isi').get(tgl))) as Rekaman | undefined
  if (!r) throw new Error('Salinan ini sudah tidak ada.')
  try { return await dekripsiJson(r._e, kunci(), `harian|${tgl}`) } catch { throw new Error('Salinan ini dibuat dengan kunci data lain dan tidak bisa dibuka.') }
}

/** Isi salinan yang kini sudah tidak ada pada data yang dipakai. */
export function yangHilang(d: Partial<Data>) {
  const kini = getState()
  return COLLECTIONS.filter((c) => c !== 'sekolah' && c !== 'sampah').map((col) => {
    const ada = new Set((kini[col] as { id: string }[]).map((x) => x.id))
    return { col, isi: ((d[col] ?? []) as { id: string }[]).filter((x) => !ada.has(x.id)) }
  }).filter((x) => x.isi.length)
}
/** Kembalikan dokumen terpilih tanpa mengubah data lain. */
export async function kembalikan(pilih: { col: CollectionName; isi: { id: string }[] }[]): Promise<number> {
  let n = 0
  for (const { col, isi } of pilih) for (const d of isi) {
    if ((getState()[col] as { id: string }[]).some((x) => x.id === d.id)) continue
    await put(col, d as never); n++
    if (getState().sampah.some((s) => s.id === `${col}|${d.id}`)) await remove('sampah', `${col}|${d.id}`)
  }
  return n
}
/** Ganti seluruh data dengan isi salinan. Data sebelum diganti disimpan dulu supaya langkah ini bisa dibatalkan. */
export async function gantiDenganSalinan(data: Partial<Data>) {
  await simpanHarian(SEBELUM_PULIH)
  await gantiSemua({ data })
}

let jalan = false, cobaCloud = 0
/** Dipanggil berkala selama aplikasi terbuka. Jadwal yang terlewat dikerjakan saat aplikasi dibuka lagi. */
export async function cekCadanganHarian(kini = new Date()) {
  if (jalan || !getSesi()) return
  jalan = true
  try {
    const c: CloudSetting = { ...KOSONG, ...getSekolah().cloud }, slot = slotTerakhir(c.jamCadangan, kini), tgl = isoDate(slot)
    if (!c.harianMati && !(await daftarHarian()).some((x) => x.tgl === tgl)) await simpanHarian(tgl, c.simpanHarian)
    if (jatuhTempo(c, kini) && kini.getTime() - cobaCloud > 30 * 60e3) {
      cobaCloud = kini.getTime()
      let hasil = 'Otomatis: berhasil', ok = true
      try {
        await timpa(c, `${awalanBerkas(c)}-cadangan-${tgl}.simas.json`, await exportTerenkripsi(c.sandiOto!), 'application/json')
        await pangkas(c)
      } catch (e) { ok = false; hasil = `Otomatis: gagal (${(e as Error).message})` }
      const s = getSekolah(), lama = { ...KOSONG, ...s.cloud }
      if (getSesi()) await put('sekolah', { ...s, cloud: { ...lama, terakhir: ok ? new Date().toISOString() : lama.terakhir, hasilTerakhir: hasil } })
    }
  } finally { jalan = false }
}
export function mulaiCadanganHarian() {
  const cek = () => void cekCadanganHarian().catch((e) => console.warn('Cadangan harian gagal:', e))
  const awal = setTimeout(cek, 8000), ulang = setInterval(cek, 5 * 60e3)
  const lihat = () => { if (document.visibilityState === 'visible') cek() }
  document.addEventListener('visibilitychange', lihat)
  return () => { clearTimeout(awal); clearInterval(ulang); document.removeEventListener('visibilitychange', lihat) }
}
