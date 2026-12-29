import { dekripsiJson, enkripsiJson, type Bungkus } from './security/crypto'
// Lapisan penyimpanan. Saat ini memakai IndexedDB lokal (berjalan sama di browser dan di Electron).
// Seluruh akses data melewati interface `Backend` agar kelak bisa diganti adaptor server (REST/SQL)
// untuk pemakaian multi-pengguna tanpa mengubah halaman-halaman aplikasi.
import type { Jejak, PetaJejak } from './gabung'
import { COLLECTIONS, type CollectionName, type Collections } from './types'

export interface Backend {
  loadAll(): Promise<{ [K in CollectionName]: Collections[K][] }>
  /** Jejak waktu ubah (untuk penggabungan antarperangkat) disimpan dalam transaksi yang sama dengan dokumennya. */
  muatJejak(): Promise<PetaJejak>
  put<K extends CollectionName>(col: K, doc: Collections[K], jejak?: Jejak): Promise<void>
  remove(col: CollectionName, id: string, jejak?: Jejak): Promise<void>
  clear(): Promise<void>
}

const DB_NAME = 'simas-sekolah'
const DB_VERSION = 8 // v2: tanah, bangunan, ruang, pengajuan · v3: arsip (administrasi) · v4: jenisBayar, tagihan, pembayaran (keuangan) · v5: jejak, buku, pinjam · v6: rpp · v7: sampah · v8: kinerja

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}

export class IndexedDbBackend implements Backend {
  private dbp: Promise<IDBDatabase>
  constructor(name = DB_NAME) {
    this.dbp = new Promise((res, rej) => {
      const open = indexedDB.open(name, DB_VERSION)
      open.onupgradeneeded = () => {
        const db = open.result
        for (const c of COLLECTIONS) if (!db.objectStoreNames.contains(c)) db.createObjectStore(c, { keyPath: 'id' })
        if (!db.objectStoreNames.contains('jejak')) db.createObjectStore('jejak', { keyPath: 'id' })
      }
      open.onsuccess = () => res(open.result)
      open.onerror = () => rej(open.error)
    })
  }
  async loadAll() {
    const db = await this.dbp
    const tx = db.transaction(COLLECTIONS, 'readonly')
    const out = {} as { [K in CollectionName]: Collections[K][] }
    await Promise.all(COLLECTIONS.map(async (c) => {
      ;(out as Record<string, unknown>)[c] = await req(tx.objectStore(c).getAll())
    }))
    return out
  }
  async muatJejak() {
    const db = await this.dbp
    const list = await req(db.transaction('jejak').objectStore('jejak').getAll()) as (Jejak & { id: string })[]
    return Object.fromEntries(list.map(({ id, ...j }) => [id, j]))
  }
  private async tulis(col: CollectionName, id: string, jejak: Jejak | undefined, f: (s: IDBObjectStore) => IDBRequest) {
    const db = await this.dbp
    const tx = db.transaction(jejak ? [col, 'jejak'] : col, 'readwrite')
    if (jejak) tx.objectStore('jejak').put({ id: `${col}|${id}`, ...jejak })
    await req(f(tx.objectStore(col)))
  }
  put<K extends CollectionName>(col: K, doc: Collections[K], jejak?: Jejak) { return this.tulis(col, doc.id, jejak, (s) => s.put(doc)) }
  remove(col: CollectionName, id: string, jejak?: Jejak) { return this.tulis(col, id, jejak, (s) => s.delete(id)) }
  async clear() {
    const db = await this.dbp
    const tx = db.transaction([...COLLECTIONS, 'jejak'], 'readwrite')
    await Promise.all([...COLLECTIONS, 'jejak'].map((c) => req(tx.objectStore(c).clear())))
  }
}

// ---------- Enkripsi data saat tersimpan (at-rest) ----------

type Rekaman = { id: string; _e?: Bungkus }

/**
 * Membungkus IndexedDB: setiap dokumen disimpan sebagai { id, _e: AES-256-GCM(JSON) } dengan AAD "koleksi|id".
 * Dokumen lama yang masih teks biasa otomatis dienkripsi saat pertama dimuat (migrasi).
 */
export class EncryptedBackend implements Backend {
  constructor(private inner: IndexedDbBackend, private key: CryptoKey) {}
  async loadAll() {
    const raw = (await this.inner.loadAll()) as unknown as Record<CollectionName, Rekaman[]>
    const out = {} as { [K in CollectionName]: Collections[K][] }
    for (const c of COLLECTIONS) {
      const list: unknown[] = []
      for (const r of raw[c]) {
        if (r._e) list.push(await dekripsiJson(r._e, this.key, `${c}|${r.id}`))
        else { list.push(r); await this.put(c, r as never) } // migrasi teks biasa → terenkripsi
      }
      ;(out as Record<string, unknown[]>)[c] = list
    }
    return out
  }
  muatJejak() { return this.inner.muatJejak() }
  async put<K extends CollectionName>(col: K, doc: Collections[K], jejak?: Jejak) {
    const _e = await enkripsiJson(doc, this.key, `${col}|${doc.id}`)
    await this.inner.put(col, { id: doc.id, _e } as never, jejak)
  }
  remove(col: CollectionName, id: string, jejak?: Jejak) { return this.inner.remove(col, id, jejak) }
  clear() { return this.inner.clear() }
}
