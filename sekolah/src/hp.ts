/** Aplikasi Android (folder android/): WebView tidak punya cetak, notifikasi, NFC, dan unduhan, jadi diisi lewat jembatan SimasHp. */
interface Jembatan {
  simpanMulai(): boolean; simpanIsi(b64: string): boolean; simpanSelesai(nama: string, mime: string): void
  cetak(judul: string, mendatar: boolean): void
  kirim(id: string, url: string, isi: string): void
  izinNotif(): NotificationPermission; mintaNotif(): void; notif(judul: string, isi: string): void
  nfcAda(): boolean; nfcMulai(): boolean; nfcHenti(): void
}
const g = globalThis as unknown as Record<string, unknown> & { SimasHp?: Jembatan }
const hp = g.SimasHp as Jembatan // hanya dipakai setelah adaHp()

/** Simpan lewat pemilih berkas Android. Dikirim bertahap supaya berkas besar tidak memenuhi memori. */
export async function simpanHp(nama: string, blob: Blob, j = hp!): Promise<void> {
  const LANGKAH = 3 * 256 * 1024 // kelipatan 3: potongan base64 bisa langsung disambung
  if (!j.simpanMulai()) throw new Error('Penyimpanan HP penuh.')
  for (let i = 0; i < blob.size; i += LANGKAH) {
    const b = new Uint8Array(await blob.slice(i, i + LANGKAH).arrayBuffer())
    let s = ''
    for (let k = 0; k < b.length; k += 8192) s += String.fromCharCode(...b.subarray(k, k + 8192))
    if (!j.simpanIsi(btoa(s))) throw new Error('Penyimpanan HP penuh.')
  }
  j.simpanSelesai(nama, blob.type.split(';')[0])
}
export const adaHp = () => !!hp

let nomor = 0
/** Kirim ke Google Script lewat jaringan Android, supaya jawaban kesalahannya bisa dibaca (di browser tertutup CORS). */
export const kirimHp = (url: string, isi: string) => new Promise<{ status: number; teks: string }>((ok, gagal) => {
  const id = `k${++nomor}`, t = (g.__simasBalas ??= {}) as Record<string, (status: number, teks: string) => void>
  t[id] = (status, teks) => { delete t[id]; if (status) ok({ status, teks }); else gagal(new Error(`HP tidak dapat menghubungi Google. Periksa internet. (${teks})`)) }
  hp.kirim(id, url, isi)
})

if (hp) {
  document.documentElement.classList.add('hp-app')
  window.print = () => hp.cetak(document.title, !!document.querySelector('.doc.landscape'))

  g.Notification = class {
    static get permission() { return hp.izinNotif() }
    static requestPermission() { return new Promise<NotificationPermission>((ok) => { g.__simasIzinNotif = ok; hp.mintaNotif() }) }
    onclick = null
    constructor(judul: string, o?: NotificationOptions) { hp.notif(judul, o?.body ?? '') }
    close() { /* Android menutupnya sendiri saat diketuk */ }
  }

  if (hp.nfcAda()) g.NDEFReader = class {
    onreading: ((e: { serialNumber: string }) => void) | null = null
    async scan({ signal }: { signal: AbortSignal }) {
      if (!hp.nfcMulai()) throw new Error('NFC mati')
      g.__simasNfc = (serialNumber: string) => this.onreading?.({ serialNumber })
      signal.addEventListener('abort', () => hp.nfcHenti())
    }
  }

  // Tombol kembali: tutup jendela, tutup menu, lalu ke Dashboard. false = tanya sebelum keluar.
  g.simasKembali = () => {
    const klik = (s: string) => { const e = document.querySelector<HTMLElement>(s); e?.click(); return !!e }
    if (document.querySelector('.modal-bg, .pp-bar')) { (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true }
    return klik('.side-tirai') || klik('.back-bar .btn') || klik('.sidebar > div:first-child .side-item:not(.on)')
  }
}
