// Tetap masuk setelah halaman disegarkan. Kunci data disimpan terbungkus di sessionStorage (hilang saat tab ditutup);
// pembukanya kunci perangkat yang tidak dapat diekspor. Salah satunya saja tidak cukup untuk membuka data.
import { akunTerkini, kebijakan, type Sesi } from './akun'
import { bukaDek, bungkusDek, type Bungkus } from './crypto'
import { ambilKunciPerangkat, buatKunciPerangkat } from './perangkat'

const KUNCI = 'simas.sesi', AKTIF = 'simas.sesiAktif', HALAMAN = 'simas.halaman', PERANGKAT = 'sesi'
const baca = (k: string) => { try { return sessionStorage.getItem(k) } catch { return null } }
const tulis = (k: string, v: string) => { try { sessionStorage.setItem(k, v) } catch { /* penyimpanan diblokir: harus masuk lagi setelah disegarkan */ } }

/** `cap` berubah bila kata sandi atau kunci data diganti, sehingga sesi lama tidak berlaku lagi. */
interface Simpanan { akun: string; cap: string; wrap: Bungkus }

let terakhir = 0
export function catatAktif() {
  if (Date.now() - terakhir < 5000) return
  terakhir = Date.now(); tulis(AKTIF, String(terakhir))
}
export async function simpanSesi(s: Sesi) {
  const kek = (await ambilKunciPerangkat(PERANGKAT)) ?? (await buatKunciPerangkat(PERANGKAT))
  tulis(KUNCI, JSON.stringify({ akun: s.akun.id, cap: s.akun.dekWrap.ct, wrap: await bungkusDek(s.dek, kek) } satisfies Simpanan))
  terakhir = 0; catatAktif()
}
export function lupakanSesi() { for (const k of [KUNCI, AKTIF, HALAMAN]) try { sessionStorage.removeItem(k) } catch { /* diblokir */ } }

/** Sesi sebelum disegarkan, bila akunnya masih berlaku dan belum lewat batas tanpa aktivitas. */
export async function pulihkanSesi(): Promise<Sesi | undefined> {
  try {
    const isi = baca(KUNCI)
    if (!isi) return undefined
    const x = JSON.parse(isi) as Simpanan, diam = Date.now() - Number(baca(AKTIF))
    const n = await akunTerkini(x.akun), kek = await ambilKunciPerangkat(PERANGKAT)
    if (n && kek && !n.akun.wajibGantiSandi && n.akun.dekWrap.ct === x.cap && diam < (await kebijakan()).idleMenit * 60_000) return { ...n, dek: await bukaDek(x.wrap, kek) }
  } catch { /* rusak: masuk seperti biasa */ }
  lupakanSesi()
  return undefined
}

export const halamanTerakhir = () => baca(HALAMAN)
export const catatHalaman = (p: string) => tulis(HALAMAN, p)
