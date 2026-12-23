// Latar kartu identitas: tata letak bidang warna, motif Nusantara, atau gambar sendiri. Digambar sekali menjadi satu gambar yang dipakai semua kartu, supaya hasil cetak ringan.
import { campur, isiWarna, MOTIF, PALET, type Motif, type Palet } from './motifNusantara'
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

const pola = (id: string, m: Motif, p: Palet) => `<pattern id="${id}" width="${m.w}" height="${m.h}" patternUnits="userSpaceOnUse"${m.putar ? ` patternTransform="rotate(${m.putar})"` : ''}>${isiWarna(m.isi, p)}</pattern>`
const lereng = (id: string, a: string, b: string) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`

const ikutKartu = (kunci?: string, palet?: string) => palet === 'senada' || (MOTIF[kunci ?? '']?.palet === 'kartu' && !PALET[palet ?? ''] && palet !== 'satu' && palet !== 'bebas')

/** Warna motif: 'asli' khas daerahnya, 'senada' satu warna mengikuti kartu, 'satu' satu warna pilihan, 'bebas' empat warna pilihan, selain itu nama palet. */
export function paletMotif(kunci: string, k: Pick<KartuSetting, 'palet' | 'warnaSatu' | 'warnaBebas'>, w: WarnaKartu): Palet {
  if (ikutKartu(kunci, k.palet) || k.palet === 'satu') { const x = (k.palet === 'satu' && k.warnaSatu) || w.muda; return { nama: '', A: x, B: campur(x, '#ffffff', 0.35), C: campur(x, '#ffffff', 0.88), D: '#ffffff', D2: '#ffffff' } }
  if (k.palet === 'bebas' && k.warnaBebas?.length === 4) { const [A, B, C, D] = k.warnaBebas; return { nama: '', A, B, C, D, D2: campur(D, A, 0.18) } }
  return PALET[k.palet ?? ''] ?? PALET[MOTIF[kunci]?.palet] ?? PALET.sogan
}
/** Warna ujung degradasi pada bidang berwarna kartu. */
export const ujungGradasi = (w: WarnaKartu, gradasi?: string) => (gradasi === 'tanpa' ? w.tua : WARNA[gradasi ?? ''] ? campur(WARNA[gradasi!].tua, WARNA[gradasi!].muda, 0.4) : campur(w.tua, w.muda, 0.7))

/** Contoh kecil motif untuk tombol pilihan. */
export function contohMotif(kunci: string, k: Pick<KartuSetting, 'palet' | 'warnaSatu' | 'warnaBebas'>, w: WarnaKartu): string | undefined {
  const m = MOTIF[kunci]
  if (!m) return undefined
  const p = paletMotif(kunci, k, w)
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 17" width="300" height="170"><defs>${pola('a', m, p)}${lereng('d', p.D, p.D2)}</defs><rect width="30" height="17" fill="url(#d)"/><rect width="30" height="17" fill="url(#a)"/></svg>`)}")`
}

export const pekatBawaan = (k: Pick<KartuSetting, 'latar' | 'palet'>) => (k.latar === 'gambar' ? 55 : ikutKartu(k.latar, k.palet) || k.palet === 'satu' ? 40 : 55)

/** Bidang gambar kartu sebagai SVG. `bening` dipakai bila gambar sendiri sudah dilukis di bawahnya. */
export function svgLatar(k: KartuSetting, w: WarnaKartu, sisi: 'depan' | 'belakang', bening = false): string {
  const datar = k.arah === 'lanskap', [L, T] = datar ? [86, 54] : [54, 86]
  const tata = k.tata ?? 'bersih', kunci = k.latar ?? 'megamendung', m = MOTIF[kunci], p = (k.pekat ?? pekatBawaan(k)) / 100
  const pal = paletMotif(kunci, k, w), ujung = ujungGradasi(w, k.gradasi)
  const semua = `<rect width="${L}" height="${T}"`
  const batik = (kuat: number) => (m ? `<g opacity="${Math.min(1, kuat)}">${semua} fill="url(#d)"/>${semua} fill="url(#t)"/></g>` : '')
  const warnai = (bentuk: string) => `<${bentuk} fill="url(#g)"/>${m ? `<${bentuk} fill="url(#p)" opacity="${0.04 + p * 0.1}"/>` : ''}`
  let isi = bening ? '' : `${semua} fill="#fff"/>`
  if (sisi === 'depan' && tata === 'bingkai') {
    const x = 3, y = datar ? 14 : 27, tinggi = T - y - 3
    isi += `${semua} fill="url(#g)"${bening ? ' opacity=".35"' : ''}/>` + batik(0.35 + p)
      + `<rect width="${L}" height="${datar ? 15 : 19}" fill="url(#s)"/><rect x="${x}" y="${y}" width="${L - 2 * x}" height="${tinggi}" rx="2.6" fill="#fff"/><rect x="${x + 0.8}" y="${y + 0.8}" width="${L - 2 * x - 1.6}" height="${tinggi - 1.6}" rx="2" fill="none" stroke="${w.aksen}" stroke-width=".3"/>`
  } else {
    // bidang putih di belakang tulisan: motif tetap penuh di sekelilingnya, tulisan tetap tajam
    const [x, y, l, t0] = sisi === 'belakang' ? (datar ? [1.5, 9.6, 83, 33.4] : [2, 10, 50, 62]) : tata === 'bersih' ? (datar ? [30.4, 14.9, 53.6, 35.6] : [2, 49.2, 50, 33.4]) : datar ? [34.8, 1.8, 49.4, 50.2] : [2, 45.6, 50, 36.6]
    isi += batik(sisi === 'depan' ? p : p * 0.7) + (m || bening ? `<rect x="${x}" y="${y}" width="${l}" height="${t0}" rx="1.8" fill="#fff" fill-opacity="${sisi === 'depan' ? 0.93 : 0.88}" stroke="${w.muda}" stroke-opacity=".35" stroke-width=".2"/>` : '')
    if (sisi === 'depan' && tata === 'bersih') {
      const t = datar ? 12.5 : 14.5
      isi += warnai(`rect width="${L}" height="${t}"`) + `<rect y="${t}" width="${L}" height=".7" fill="${w.aksen}"/><rect y="${T - 1.9}" width="${L}" height="1.9" fill="url(#g)"/><rect y="${T - 1.9}" width="${L * 0.28}" height="1.9" fill="${w.aksen}"/>`
    } else if (sisi === 'depan') {
      const bidang = datar ? 'M0 0H31C27 14 38 26 31 40C29 45 30 50 32 54H0Z' : 'M0 0H54V33C44 41 33 30 21 35C12 39 5 38 0 35Z'
      const garis = datar ? 'M31 0C27 14 38 26 31 40C29 45 30 50 32 54' : 'M54 33C44 41 33 30 21 35C12 39 5 38 0 35'
      isi += warnai(`path d="${bidang}"`) + `<path d="${garis}" fill="none" stroke="${w.aksen}" stroke-width="1"/>`
        + (datar ? `<path d="M86 54V47C80 50 72 54 60 54Z" fill="${w.aksen}"/>` : `<path d="M0 86V83.4H54V86Z" fill="${w.tua}"/><path d="M54 86V79C49 83 42 86 33 86Z" fill="${w.aksen}"/>`)
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${T}" width="${L * 20}" height="${T * 20}"><defs>`
    + lereng('g', w.tua, ujung) + lereng('d', pal.D, pal.D2)
    + `<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${w.tua}" stop-opacity=".95"/><stop offset=".62" stop-color="${campur(w.tua, ujung, 0.5)}" stop-opacity=".85"/><stop offset="1" stop-color="${ujung}" stop-opacity="0"/></linearGradient>`
    + (m ? pola('t', m, pal) + pola('p', m, { nama: '', A: '#ffffff', B: campur(w.muda, '#ffffff', 0.6), C: campur(w.tua, w.muda, 0.5), D: w.tua, D2: w.tua }) : '') + `</defs>${isi}</svg>`
}

const muat = async (src: string) => { const i = new Image(); i.src = src; await i.decode(); return i }
const simpanan = new Map<string, Promise<string>>()
/** Gambar latar siap cetak (sekitar 500 dpi) sebagai data URL. */
export function gambarLatar(k: KartuSetting, w: WarnaKartu, sisi: 'depan' | 'belakang'): Promise<string> {
  const pakai = k.latar === 'gambar' && k.gambar
  const kunci = [k.arah, k.tata, k.latar, k.pekat, k.palet, k.warnaSatu, k.warnaBebas, k.gradasi, w.tua, sisi, pakai || ''].join('|')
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
      x.globalAlpha = sisi === 'depan' && k.tata === 'bingkai' ? 1 : (k.pekat ?? pekatBawaan(k)) / 100 * (sisi === 'belakang' ? 0.5 : 1)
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
