// Latar dan lambang piagam sebagai SVG. Bidangnya 287 x 199 mm: A4 mendatar dikurangi tepi 5 mm yang tidak terjangkau pencetak.
import { MOTIF, PALET, isiWarna } from './motifNusantara'

export interface WarnaPiagam { nama: string; tua: string; muda: string; aksen: string }
export const WARNA_PIAGAM: Record<string, WarnaPiagam> = {
  navy: { nama: 'Biru tua dan emas', tua: '#14284f', muda: '#3c66ad', aksen: '#c39a3b' },
  hijau: { nama: 'Hijau dan emas', tua: '#0f4a37', muda: '#2f8a68', aksen: '#c39a3b' },
  marun: { nama: 'Marun dan emas', tua: '#6b1526', muda: '#b0384e', aksen: '#c79b45' },
  ungu: { nama: 'Ungu dan emas', tua: '#3f2170', muda: '#7d55b5', aksen: '#c39a3b' },
  toska: { nama: 'Toska dan jingga', tua: '#0c5560', muda: '#239aa0', aksen: '#e08a34' },
  hitam: { nama: 'Hitam dan emas', tua: '#1f2227', muda: '#5b616b', aksen: '#b98f35' },
}
export const DESAIN_PIAGAM: Record<string, string> = { klasik: 'Klasik berukir', batik: 'Bingkai batik', gelombang: 'Gelombang modern', panel: 'Panel samping', deko: 'Garis elegan', ceria: 'Ceria (TK dan PAUD)' }

const L = 287, T = 199
const deret = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('')
const kotak = (j: number, sisa = '', r = 0) => `<rect x="${j}" y="${j}" width="${L - 2 * j}" height="${T - 2 * j}" rx="${r}" ${sisa}/>`
/** Gambar yang sama di keempat sudut. */
const sudut = (isi: string, atasSaja = false) => ['', `translate(${L} 0) scale(-1 1)`, `translate(0 ${T}) scale(1 -1)`, `translate(${L} ${T}) scale(-1 -1)`].slice(0, atasSaja ? 2 : 4).map((t) => `<g transform="${t}">${isi}</g>`).join('')
const lereng = (id: string, a: string, b: string, arah = 'x2="1" y2="1"') => `<linearGradient id="${id}" x1="0" y1="0" ${arah}><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
const logam = (id: string, a: string, b: string, c: string) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b}"/><stop offset=".35" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`
const EMAS: [string, string, string] = ['#c9982f', '#f6e3a1', '#94691a']
const bintang = (x: number, y: number, r: number, f: string, putar = 0) => `<polygon fill="${f}" points="${Array.from({ length: 10 }, (_, i) => { const a = ((i * 36 - 90 + putar) * Math.PI) / 180, q = i % 2 ? r * 0.42 : r; return `${(x + q * Math.cos(a)).toFixed(2)},${(y + q * Math.sin(a)).toFixed(2)}` }).join(' ')}"/>`
/** Mawar garis halus seperti pada kertas berharga. */
const mawar = (x: number, y: number, r: number, warna: string, kuat: number) => `<g fill="none" stroke="${warna}" stroke-width=".18" opacity="${kuat}">${deret(24, (i) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.42}" transform="rotate(${i * 7.5} ${x} ${y})"/>`)}</g>`

export function latarPiagam(desain: string, w: WarnaPiagam, motif = 'megamendung'): string {
  let def = lereng('g', w.tua, w.muda) + logam('e', ...EMAS), isi = `<rect width="${L}" height="${T}" fill="#fffdf7"/>`
  if (desain === 'batik') {
    const m = MOTIF[motif] ?? MOTIF.megamendung, p = PALET[m.palet] ?? PALET.sogan
    def += `<pattern id="m" width="${m.w}" height="${m.h}" patternUnits="userSpaceOnUse"${m.putar ? ` patternTransform="rotate(${m.putar})"` : ''}>${isiWarna(m.isi, p)}</pattern>` + lereng('d', p.D, p.D2)
    isi = kotak(0, 'fill="url(#d)"') + kotak(0, 'fill="url(#m)"') + kotak(0.6, 'fill="none" stroke="url(#e)" stroke-width="1.2"')
      + kotak(15, 'fill="#fffdf7" stroke="url(#e)" stroke-width="1.4"', 3) + kotak(17.6, `fill="none" stroke="${w.tua}" stroke-width=".35"`, 2) + mawar(L / 2, T / 2, 62, w.muda, 0.16)
  } else if (desain === 'gelombang') {
    const atas = (dx: number, f: string, o = 1) => `<path fill="${f}" opacity="${o}" d="M${118 + dx} 0C${150 + dx} 26 ${196 + dx} 6 ${226 + dx} 25S${262 + dx * 0.4} 66 ${L} ${70 - dx}V0Z"/>`
    const bawah = (dx: number, f: string, o = 1) => `<path fill="${f}" opacity="${o}" d="M0 ${132 + dx}C26 ${136 + dx} 34 ${166 + dx * 0.6} 66 ${172 + dx * 0.6}S${120 - dx} 184 ${150 - dx * 1.4} ${T}H0Z"/>`
    isi += mawar(L / 2, T / 2, 70, w.muda, 0.13) + atas(-16, w.muda, 0.16) + atas(-5, w.aksen, 0.55) + atas(0, 'url(#e)') + atas(3, 'url(#g)') + `<path fill="#fff" opacity=".07" d="M196 0C214 20 246 14 ${L} 44V0Z"/>`
      + bawah(-13, w.muda, 0.16) + bawah(-4, w.aksen, 0.55) + bawah(0, 'url(#e)') + bawah(3, 'url(#g)') + `<path fill="#fff" opacity=".07" d="M0 158C30 164 40 188 76 ${T}H0Z"/>` + kotak(5, `fill="none" stroke="${w.aksen}" stroke-width=".35"`)
  } else if (desain === 'panel') {
    isi += mawar(182, 104, 70, w.muda, 0.13) + `<path fill="${w.aksen}" opacity=".35" d="M0 0H84L58 ${T}H0Z"/><path fill="url(#e)" d="M0 0H79L53 ${T}H0Z"/><path fill="url(#g)" d="M0 0H76L50 ${T}H0Z"/>`
      + `<g fill="#fff" opacity=".06"><path d="M0 0H38L0 ${T * 0.72}Z"/><path d="M0 ${T}H50L62 108Z"/></g>` + deret(9, (i) => `<path d="M${8 + i * 3} ${T}L${20 + i * 3} ${T - 44}" stroke="#fff" stroke-width=".25" opacity=".22"/>`)
      + `<path fill="url(#e)" d="M${L} ${T}V${T - 34}L${L - 46} ${T}Z"/><path fill="url(#g)" d="M${L} ${T}V${T - 28}L${L - 38} ${T}Z"/><path fill="url(#g)" d="M${L} 0V20L${L - 27} 0Z"/><path stroke="${w.aksen}" stroke-width=".5" fill="none" d="M${L - 33} 0L${L} 24.500"/>`
  } else if (desain === 'deko') {
    const tangga = (j: number) => `M${j + 26} ${j}V${j + 8}H${j + 17}V${j + 17}H${j + 8}V${j + 26}H${j}`
    isi += kotak(2, `fill="none" stroke="${w.tua}" stroke-width="1.3"`) + mawar(L / 2, T / 2, 76, w.muda, 0.11)
      + sudut(`<path d="${tangga(5)}" fill="none" stroke="url(#e)" stroke-width="1"/><path d="${tangga(9)}" fill="none" stroke="${w.tua}" stroke-width=".4"/><path d="M5 31V${T / 2}M31 5H${L / 2}" stroke="url(#e)" stroke-width="1"/><path d="M9 35V${T / 2}M35 9H${L / 2}" stroke="${w.tua}" stroke-width=".4"/>${deret(7, (i) => `<path d="M6 6L${(6 + 17 * Math.cos((i * 15 * Math.PI) / 180)).toFixed(1)} ${(6 + 17 * Math.sin((i * 15 * Math.PI) / 180)).toFixed(1)}" stroke="${w.aksen}" stroke-width=".35"/>`)}<path d="M5 5H12A7 7 0 0 1 5 12Z" fill="${w.tua}"/>`)
      + `<g fill="url(#e)"><path d="M${L / 2 - 9} 7L${L / 2} 3.500L${L / 2 + 9} 7L${L / 2} 10.500Z"/><path d="M${L / 2 - 9} ${T - 7}L${L / 2} ${T - 3.5}L${L / 2 + 9} ${T - 7}L${L / 2} ${T - 10.5}Z"/></g>`
  } else if (desain === 'ceria') {
    const cerah = ['#ef5b5b', '#f7b32b', '#3aa76d', '#3f8efc', '#9b5de5'], awan = (x: number, y: number, z: number) => `<g transform="translate(${x} ${y}) scale(${z})" fill="#fff"><circle cx="0" cy="0" r="7"/><circle cx="9" cy="-4" r="9"/><circle cx="19" cy="0" r="7"/><rect x="-5" y="0" width="29" height="7" rx="3.500"/></g>`
    const balon = (x: number, y: number, f: string) => `<path d="M${x} ${y + 9}q3 9 -1 17" fill="none" stroke="#7b8794" stroke-width=".4"/><ellipse cx="${x}" cy="${y}" rx="7" ry="8.600" fill="${f}"/><path d="M${x - 1.6} ${y + 10}L${x} ${y + 8.2}L${x + 1.6} ${y + 10}Z" fill="${f}"/><ellipse cx="${x - 2.4}" cy="${y - 3}" rx="1.500" ry="2.500" fill="#fff" opacity=".6"/>`
    def += lereng('l', '#d6efff', '#fff8e4', 'x2="0" y2="1"')
    isi = kotak(0, 'fill="url(#l)"', 6) + `<g fill="none" stroke-width="5">${cerah.map((f, i) => `<circle cx="0" cy="${T}" r="${58 - i * 5}" stroke="${f}"/><circle cx="${L}" cy="${T}" r="${58 - i * 5}" stroke="${f}"/>`).join('')}</g>` + awan(24, 52, 0.9) + awan(L - 44, 58, 0.8)
      + kotak(13, 'fill="#ffffff" fill-opacity=".94"', 9) + kotak(13, `fill="none" stroke="${w.muda}" stroke-width="1.1" stroke-dasharray="4 2.400"`, 9)
      + `<path d="M0 3Q${L / 4} 21 ${L / 2} 5T${L} 3" fill="none" stroke="#7b8794" stroke-width=".5"/>` + deret(17, (i) => { const x = 6 + i * 16.6, u = x / (L / 2), y = u < 1 ? 3 + 2 * u * (1 - u) * 18 + 2 * u * u : 5 - 2 * (u - 1) * (2 - u) * 14 - 2 * (u - 1) ** 2; return `<path transform="translate(${x} ${y.toFixed(1)})" d="M-5.500 0H5.500L0 10Z" fill="${cerah[i % 5]}"/>` })
      + balon(24, 74, cerah[3]) + balon(33, 88, cerah[0]) + balon(L - 25, 78, cerah[1]) + balon(L - 34, 91, cerah[4])
      + [[42, 34, 3.4], [L - 44, 33, 3.4], [72, 27, 2], [L - 74, 27, 2]].map(([x, y, r], i) => bintang(x, y, r, cerah[(i + 1) % 5], i * 12)).join('')
  } else {
    // Klasik: pita berukir berisi rantai lingkaran, garis emas di kedua tepinya, dan ukiran daun di sudut.
    def += `<pattern id="r" width="6" height="6" patternUnits="userSpaceOnUse"><g fill="none" stroke="#fff" stroke-width=".28" opacity=".55"><circle cx="0" cy="3" r="3"/><circle cx="6" cy="3" r="3"/><circle cx="3" cy="3" r="3"/><circle cx="3" cy="3" r="1.200"/></g></pattern>`
    const daun = (x: number, y: number, r: number, z: number) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${z})" d="M0 0C2.500-3.400 7-3.600 10 0C7 1.200 3 1.600 0 0Z"/>`
    isi += kotak(4.5, 'fill="none" stroke="url(#g)" stroke-width="9"') + kotak(4.5, 'fill="none" stroke="url(#r)" stroke-width="6"') + kotak(0.5, 'fill="none" stroke="url(#e)" stroke-width="1"') + kotak(9.6, 'fill="none" stroke="url(#e)" stroke-width="1.1"') + kotak(12, `fill="none" stroke="${w.tua}" stroke-width=".3"`)
      + mawar(L / 2, T / 2, 72, w.muda, 0.16)
      + sudut(`<path d="M0 0H26A26 26 0 0 1 0 26Z" fill="${w.tua}"/><path d="M0 27A27 27 0 0 0 27 0" fill="none" stroke="url(#e)" stroke-width="1.300"/><path d="M0 23A23 23 0 0 0 23 0" fill="none" stroke="${w.aksen}" stroke-width=".4"/><g transform="translate(9 9)">${deret(8, (i) => `<ellipse rx="5.600" ry="1.500" transform="rotate(${i * 45}) translate(4 0)" fill="${w.aksen}" opacity=".9"/>`)}<circle r="2.200" fill="#fff6da"/></g>`)
      + sudut(`<g fill="none" stroke="${w.aksen}" stroke-width=".9" stroke-linecap="round"><path d="M30 17C44 15 50 25 43 29C38 31 35 26 39 24M46 27C56 26 62 18 74 17"/><path d="M17 30C15 44 25 50 29 43C31 38 26 35 24 39M27 46C26 56 18 62 17 74"/></g><g fill="${w.aksen}">${daun(48, 26.500, -30, 0.8)}${daun(57, 23, -38, 0.7)}${daun(65, 18.500, 20, 0.7)}${daun(26.500, 48, 120, 0.8)}${daun(23, 57, 128, 0.7)}${daun(18.500, 65, 70, 0.7)}</g>`, true)
  }
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${T}" width="${L * 4}" height="${T * 4}"><defs>${def}</defs>${isi}</svg>`)}`
}

/** Peringkat 1 sampai 3 dari tulisan "Juara 1", "Juara I", atau "Juara Pertama". Juara harapan dan tulisan lain: tidak ada. */
export function peringkat(teks: string): 1 | 2 | 3 | undefined {
  if (/harapan|runner/i.test(teks)) return undefined
  const m = /\b(?:juara|peringkat|terbaik|place|winner|rank)\b\D*?\b(1|2|3|i{1,3}|pertama|kedua|ketiga)\b/i.exec(teks) ?? /\b(1st|2nd|3rd|first|second|third)\b/i.exec(teks)
  if (!m) return undefined
  const k = m[1].toLowerCase()
  return ['1', 'i', 'pertama', '1st', 'first'].includes(k) ? 1 : ['2', 'ii', 'kedua', '2nd', 'second'].includes(k) ? 2 : 3
}

export type Lambang = 'medali' | 'toga' | 'bintang'
export function gambarLambang(jenis: Lambang, w: WarnaPiagam, juara?: 1 | 2 | 3): string {
  const m: [string, string, string] = juara === 2 ? ['#9aa3ad', '#f2f5f8', '#6a737d'] : juara === 3 ? ['#b06a34', '#f0c49b', '#7a431a'] : EMAS
  const gerigi = `<polygon fill="url(#e)" points="${Array.from({ length: 48 }, (_, i) => { const a = (i * 7.5 * Math.PI) / 180, r = i % 2 ? 17.6 : 19.4; return `${(24 + r * Math.cos(a)).toFixed(2)},${(21 + r * Math.sin(a)).toFixed(2)}` }).join(' ')}"/>`
  const pita = `<path fill="url(#g)" d="M13 32L6 55L14 52L19 59L25 37Z"/><path fill="url(#g)" d="M35 32L42 55L34 52L29 59L23 37Z"/><path fill="none" stroke="${w.aksen}" stroke-width=".7" d="M16 34L10.500 52.500M32 34L37.500 52.500"/>`
  const daun = [0, 1].map((s) => `<g transform="translate(24 21) scale(${s ? -1 : 1} 1)">${deret(6, (i) => `<ellipse rx="2.700" ry="1.050" fill="${m[2]}" transform="rotate(${100 + i * 25}) translate(12.200 0) rotate(62)"/>`)}</g>`).join('')
  const tengah = jenis === 'toga'
    ? `<g transform="translate(24 20.500)"><path d="M-6.500 1.500V6.500C-3 9.200 3 9.200 6.500 6.500V1.500Z" fill="${w.muda}"/><path d="M0-6L12-1L0 4.200L-12-1Z" fill="${w.tua}"/><path d="M0-1L8.500 1.200V7.500" fill="none" stroke="${w.aksen}" stroke-width=".8"/><circle cx="8.500" cy="8.300" r="1.300" fill="${w.aksen}"/></g>`
    : jenis === 'medali' && juara ? `<text x="24" y="28.200" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="20" font-weight="700" fill="${w.tua}">${juara}</text>` : bintang(24, 21, 8.4, w.tua)
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 60" width="480" height="600"><defs>${logam('e', ...m)}${lereng('g', w.tua, w.muda)}</defs>${pita}${gerigi}<circle cx="24" cy="21" r="15.800" fill="#fffaf0" stroke="${m[2]}" stroke-width=".5"/><circle cx="24" cy="21" r="14.700" fill="none" stroke="${m[0]}" stroke-width=".5"/>${daun}${tengah}</svg>`)}`
}
