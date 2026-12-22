// Latar kartu identitas: tata letak bidang warna, motif Nusantara, atau gambar sendiri. Digambar sekali menjadi satu gambar yang dipakai semua kartu, supaya hasil cetak ringan.
import type { KartuSetting } from './types'

export interface WarnaKartu { nama: string; tua: string; muda: string; aksen: string }
export const WARNA: Record<string, WarnaKartu> = {
  hijau: { nama: 'Hijau', tua: '#0f4d36', muda: '#2a8a62', aksen: '#e3ae3a' },
  biru: { nama: 'Biru', tua: '#12356b', muda: '#2f6fc0', aksen: '#e3ae3a' },
  marun: { nama: 'Marun', tua: '#6b1526', muda: '#b03a4e', aksen: '#e8b84e' },
  ungu: { nama: 'Ungu', tua: '#3d2470', muda: '#7650b8', aksen: '#eeb23e' },
  toska: { nama: 'Toska', tua: '#0b4f5c', muda: '#1f97a6', aksen: '#f2b04a' },
  jingga: { nama: 'Jingga', tua: '#8a3a0b', muda: '#dd7421', aksen: '#ffd166' },
  sogan: { nama: 'Cokelat sogan', tua: '#4a2c17', muda: '#96602f', aksen: '#dda84c' },
  abu: { nama: 'Abu tua', tua: '#25313c', muda: '#577083', aksen: '#e3ae3a' },
}
export const TATA = { bersih: 'Bersih', bingkai: 'Bingkai', gelombang: 'Gelombang' } as const

/** Satu ubin motif dalam milimeter. Warnanya memakai currentColor. */
interface Motif { nama: string; asal: string; w: number; h: number; putar?: number; isi: string }
const g = (isi: string, tebal = 0.28, isian = 'none') => `<g fill="${isian}" stroke="currentColor" stroke-width="${tebal}" stroke-linecap="round" stroke-linejoin="round">${isi}</g>`
const penuh = (isi: string) => `<g fill="currentColor">${isi}</g>`
const belah = (x: number, y: number, a: number, b = a) => `<path d="M${x} ${y - b}L${x + a} ${y}L${x} ${y + b}L${x - a} ${y}Z"/>`
const titik = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}"/>`
const kelopak = (x: number, y: number, n: number, jarak: number, rx: number, ry: number) => Array.from({ length: n }, (_, i) => `<ellipse cx="${jarak}" cy="0" rx="${rx}" ry="${ry}" transform="translate(${x} ${y}) rotate(${(360 / n) * i})"/>`).join('')
const awan = (x: number, y: number) => [1, 0.78, 0.56, 0.34].map((s) => `<path transform="translate(${x} ${y}) scale(${s})" stroke-width="${(0.28 / s).toFixed(2)}" d="M-10.5 3C-8.6 3.2-7.6 2.6-7.4 1.4C-10-.2-7.6-3.4-5-2.2C-4.8-5.4-.6-6.2.8-3.8C2.6-5.6 6-4.2 5.4-1.8C8.2-2.4 9.4.8 7.2 1.6C7.6 2.6 8.8 3.1 10.5 3C7.4 4.6 3.6 4.4 1.8 3.2C-.6 4.8-4.4 4.8-5.6 3.4C-7 4.3-9.2 4-10.5 3Z"/>`).join('')
const sulur = 'M7 1.2C3.2 1.2 1 4 1 7C1 10.4 3.6 12.4 5.6 11.4C7.4 10.4 6.9 7.8 5.2 7.7C3.9 7.7 3.6 9 4.4 9.5M7 1.2C6.2 3 4.6 3.4 3.6 4.8'

export const MOTIF: Record<string, Motif> = {
  kawung: { nama: 'Kawung', asal: 'Yogyakarta', w: 8, h: 8, isi: g([[2, 2, 45], [6, 6, 45], [6, 2, -45], [2, 6, -45]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="2.45" ry="1.45"/><path d="M-1.3 0H-.5M.5 0H1.3"/></g>`).join('')) + penuh(belah(4, 0, 0.45) + belah(0, 4, 0.45) + belah(8, 4, 0.45) + belah(4, 8, 0.45)) },
  parang: { nama: 'Parang', asal: 'Jawa Tengah', w: 4, h: 8.4, putar: -45, isi: penuh('<path d="M0 .5C2.5 .5 3.7 1.9 2.8 3.2C2.2 4.1 2.7 5 4 5.1V5.6C1.6 5.7 .6 4.4 1.3 3.1C1.8 2.1 1.1 1.3 0 1.2Z"/><path d="M3.1 .9C3.8 1.2 4 1.7 4 2.3C3.4 2.1 3 1.6 3.1 .9Z"/>' + belah(2, 7, 0.75, 0.55)) + g('<path d="M0 6.1H4M0 7.9H4"/>', 0.22) },
  megamendung: { nama: 'Mega Mendung', asal: 'Cirebon', w: 26, h: 17, isi: `<g fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-linejoin="round">${awan(13, 5.5)}${awan(0, 14)}${awan(26, 14)}${awan(0, -3)}${awan(26, -3)}</g>` },
  truntum: { nama: 'Truntum', asal: 'Surakarta', w: 7, h: 7, isi: penuh([[1.75, 1.75], [5.25, 5.25]].map(([x, y]) => kelopak(x, y, 8, 0.95, 0.52, 0.2) + titik(x, y, 0.24)).join('') + titik(5.25, 1.75, 0.22) + titik(1.75, 5.25, 0.22)) },
  ceplok: { nama: 'Ceplok', asal: 'Jawa', w: 10, h: 10, isi: g(titik(5, 5, 4) + kelopak(5, 5, 4, 1.9, 1.7, 0.95) + belah(0, 0, 2) + belah(10, 0, 2) + belah(0, 10, 2) + belah(10, 10, 2)) + penuh(titik(5, 5, 0.45) + [45, 135, 225, 315].map((r) => `<ellipse cx="2.7" rx=".6" ry=".28" transform="translate(5 5) rotate(${r})"/>`).join('') + belah(0, 0, 0.8) + belah(10, 0, 0.8) + belah(0, 10, 0.8) + belah(10, 10, 0.8)) },
  poleng: { nama: 'Poleng', asal: 'Bali', w: 6, h: 6, isi: '<g fill="currentColor"><path d="M0 0H3V3H0Z"/><path d="M3 0H6V3H3ZM0 3H3V6H0Z" fill-opacity=".42"/></g>' },
  rebung: { nama: 'Pucuk Rebung', asal: 'Melayu, Sumatra', w: 8, h: 13.4, isi: g('<path d="M.3 10L4 .8L7.7 10ZM1.7 10L4 4L6.3 10M4 10V6.2M4 8.6L3 7.7M4 8.6L5 7.7M0 10.6H8M0 13H8"/><path d="M0 1V4.6M-1.1 1.6L0 3L1.1 1.6M8 1V4.6M6.9 1.6L8 3L9.1 1.6"/>') + penuh(belah(2, 11.8, 0.8, 0.6) + belah(6, 11.8, 0.8, 0.6)) },
  songket: { nama: 'Songket', asal: 'Palembang', w: 10, h: 10, isi: g(belah(5, 5, 4.7) + belah(5, 5, 3.5) + belah(0, 0, 1.6) + belah(10, 0, 1.6) + belah(0, 10, 1.6) + belah(10, 10, 1.6)) + penuh(kelopak(5, 5, 4, 1.25, 1, 0.42) + '<path d="M4.6 4.6H5.4V5.4H4.6Z"/>' + [[5, 2.2], [5, 7.8], [2.2, 5], [7.8, 5], [0, 0], [10, 0], [0, 10], [10, 10]].map(([x, y]) => belah(x, y, 0.45)).join('')) },
  dayak: { nama: 'Sulur Dayak', asal: 'Kalimantan', w: 14, h: 14, isi: g(`<path d="${sulur}"/><path transform="matrix(-1 0 0 1 14 0)" d="${sulur}"/><path d="M7 5V8.4M5.9 13.4C6.4 12.6 7 12.2 7 11C7 12.2 7.6 12.6 8.1 13.4"/>`, 0.62) + penuh(belah(7, 3.9, 0.7, 0.9) + titik(7, 9.6, 0.45) + belah(0, 13, 0.7) + belah(14, 13, 0.7)) },
  tenun: { nama: 'Tenun Ikat', asal: 'Nusa Tenggara', w: 9, h: 15, isi: g('<path d="M0 3L4.5 .6L9 3M0 4.2L4.5 1.8L9 4.2M0 12L4.5 14.4L9 12M0 10.8L4.5 13.2L9 10.8"/>' + belah(4.5, 7.5, 3.6, 2.7) + belah(4.5, 7.5, 2.2, 1.6) + '<path d="M.9 7.5H0M8.1 7.5H9M4.5 4.8V3.6M4.5 10.2V11.4M3.6 3.8L4.5 4.6L5.4 3.8M3.6 11.2L4.5 10.4L5.4 11.2"/>', 0.34) + penuh(belah(4.5, 7.5, 0.9, 0.7) + belah(0, 7.5, 0.7, 1.1) + belah(9, 7.5, 0.7, 1.1)) },
}

const pola = (id: string, m: Motif, warna: string) => `<pattern id="${id}" width="${m.w}" height="${m.h}" patternUnits="userSpaceOnUse"${m.putar ? ` patternTransform="rotate(${m.putar})"` : ''} color="${warna}">${m.isi}</pattern>`

/** Contoh kecil motif untuk tombol pilihan. */
export function contohMotif(kunci: string, w: WarnaKartu): string | undefined {
  const m = MOTIF[kunci]
  return m && `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 26 15" width="260" height="150"><defs>${pola('a', m, w.tua)}</defs><rect width="26" height="15" fill="#fff"/><rect width="26" height="15" fill="url(#a)" opacity=".8"/></svg>`)}")`
}

export const pekatBawaan = (latar?: string) => (latar === 'gambar' ? 35 : 14)

/** Bidang gambar kartu sebagai SVG. `bening` dipakai bila gambar sendiri sudah dilukis di bawahnya. */
export function svgLatar(k: KartuSetting, w: WarnaKartu, sisi: 'depan' | 'belakang', bening = false): string {
  const datar = k.arah === 'lanskap', [L, T] = datar ? [86, 54] : [54, 86]
  const tata = k.tata ?? 'bersih', m = MOTIF[k.latar ?? 'kawung'], p = (k.pekat ?? pekatBawaan(k.latar)) / 100
  const semua = `<rect width="${L}" height="${T}"`
  const dasar = (bening ? '' : `${semua} fill="#fff"/>`) + (m ? `${semua} fill="url(#t)" opacity="${p}"/>` : '')
  const warnai = (bentuk: string, kuat = 1) => `<${bentuk} fill="url(#g)"/>${m ? `<${bentuk} fill="url(#p)" opacity="${Math.min(1, p * kuat)}"/>` : ''}`
  let isi = dasar
  if (bening && tata !== 'bingkai' && sisi === 'depan') isi += `<rect ${datar ? `x="30" width="56" height="54"` : `y="46" width="54" height="40"`} fill="#fff" opacity=".55"/>` // tulisan tetap terbaca di atas gambar
  if (sisi === 'depan' && tata === 'bersih') {
    const t = datar ? 12.5 : 14.5
    isi += warnai(`rect width="${L}" height="${t}"`, 0.9) + `<rect y="${t}" width="${L}" height=".7" fill="${w.aksen}"/><rect y="${T - 1.9}" width="${L}" height="1.9" fill="${w.tua}"/><rect y="${T - 1.9}" width="${L * 0.28}" height="1.9" fill="${w.aksen}"/>`
  } else if (sisi === 'depan' && tata === 'bingkai') {
    const x = 3, y = datar ? 14 : 27, tinggi = T - y - 3
    isi = (bening ? `${semua} fill="url(#g)" opacity=".45"/>` : `${semua} fill="url(#g)"/>${m ? `${semua} fill="url(#p)" opacity="${Math.min(0.85, p * 2.2)}"/>` : ''}`)
      + `<rect width="${L}" height="${datar ? 16 : 30}" fill="url(#s)"/><rect x="${x}" y="${y}" width="${L - 2 * x}" height="${tinggi}" rx="2.6" fill="#fff"/><rect x="${x + 0.8}" y="${y + 0.8}" width="${L - 2 * x - 1.6}" height="${tinggi - 1.6}" rx="2" fill="none" stroke="${w.aksen}" stroke-width=".3"/>`
  } else if (sisi === 'depan') {
    const bidang = datar ? 'M0 0H31C27 14 38 26 31 40C29 45 30 50 32 54H0Z' : 'M0 0H54V33C44 41 33 30 21 35C12 39 5 38 0 35Z'
    const garis = datar ? 'M31 0C27 14 38 26 31 40C29 45 30 50 32 54' : 'M54 33C44 41 33 30 21 35C12 39 5 38 0 35'
    isi += warnai(`path d="${bidang}"`, 1.6) + `<path d="${garis}" fill="none" stroke="${w.aksen}" stroke-width="1"/>`
      + (datar ? `<path d="M86 54V47C80 50 72 54 60 54Z" fill="${w.aksen}"/>` : `<path d="M0 86V83.4H54V86Z" fill="${w.tua}"/><path d="M54 86V79C49 83 42 86 33 86Z" fill="${w.aksen}"/>`)
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${T}" width="${L * 20}" height="${T * 20}"><defs>`
    + `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${w.tua}"/><stop offset="1" stop-color="${tata === 'gelombang' ? w.muda : w.tua}"/></linearGradient>`
    + `<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${w.tua}" stop-opacity=".92"/><stop offset=".55" stop-color="${w.tua}" stop-opacity=".78"/><stop offset="1" stop-color="${w.tua}" stop-opacity="0"/></linearGradient>`
    + (m ? pola('t', m, w.muda) + pola('p', m, '#fff') : '') + `</defs>${isi}</svg>`
}

const muat = async (src: string) => { const i = new Image(); i.src = src; await i.decode(); return i }
const simpanan = new Map<string, Promise<string>>()
/** Gambar latar siap cetak (sekitar 500 dpi) sebagai data URL. */
export function gambarLatar(k: KartuSetting, w: WarnaKartu, sisi: 'depan' | 'belakang'): Promise<string> {
  const pakai = k.latar === 'gambar' && k.gambar
  const kunci = [k.arah, k.tata, k.latar, k.pekat, w.tua, sisi, pakai || ''].join('|')
  const ada = simpanan.get(kunci)
  if (ada) return ada
  const hasil = (async () => {
    const [L, T] = k.arah === 'lanskap' ? [1720, 1080] : [1080, 1720]
    const c = document.createElement('canvas'); c.width = L; c.height = T
    const x = c.getContext('2d')!
    x.fillStyle = '#fff'; x.fillRect(0, 0, L, T)
    if (pakai) {
      const i = await muat(pakai), s = Math.max(L / i.width, T / i.height)
      x.imageSmoothingQuality = 'high'
      x.globalAlpha = sisi === 'depan' && k.tata === 'bingkai' ? 1 : (k.pekat ?? pekatBawaan('gambar')) / 100 * (sisi === 'belakang' ? 0.5 : 1)
      x.drawImage(i, (L - i.width * s) / 2, (T - i.height * s) / 2, i.width * s, i.height * s)
      x.globalAlpha = 1
    }
    x.drawImage(await muat(`data:image/svg+xml,${encodeURIComponent(svgLatar(k, w, sisi, !!pakai))}`), 0, 0, L, T)
    return c.toDataURL('image/webp', 0.92)
  })()
  if (simpanan.size > 11) simpanan.delete(simpanan.keys().next().value!)
  simpanan.set(kunci, hasil)
  hasil.catch(() => simpanan.delete(kunci))
  return hasil
}
