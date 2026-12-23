/** Pengganti wilayahData untuk versi satu berkas: data wilayah (0,4 MB) diambil saat isian alamat dibuka, supaya Jejak Tumbuh cepat tampil di HP. */
import { adaAppsScript, gas } from './cloud'

const g = globalThis as { simasWilayahB64?: string }
export default async (): Promise<string> => {
  if (adaAppsScript()) return (await gas<string>('simasWilayah')).trim()
  if (!g.simasWilayahB64) await new Promise<void>((ok, gagal) => {
    const s = document.createElement('script')
    s.src = 'wilayah.js'; s.onload = () => ok(); s.onerror = () => { s.remove(); gagal(new Error('Data wilayah tidak dapat diunduh.')) }
    document.head.append(s)
  })
  return g.simasWilayahB64!
}
