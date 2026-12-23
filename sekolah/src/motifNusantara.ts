// Motif Nusantara yang digambar ulang secara sederhana. Satu ubin dalam milimeter dengan empat peran warna: A utama, B kedua, C terang, D dasar.
import { MOTIF_AWAL } from './motifAwal'
export interface Palet { nama: string; A: string; B: string; C: string; D: string; D2: string }
export const PALET: Record<string, Palet> = {
  sogan: { nama: 'Sogan', A: '#5b3216', B: '#a8642a', C: '#fbf0d9', D: '#f0d9ae', D2: '#cf9f5f' },
  wengi: { nama: 'Sogan gelap', A: '#c58a45', B: '#e9b765', C: '#fbf0d9', D: '#2b1a10', D2: '#4e2f19' },
  cirebon: { nama: 'Biru Cirebon', A: '#0d3b86', B: '#d63a34', C: '#f2f8ff', D: '#2f79cc', D2: '#0c3f8f' },
  pesisir: { nama: 'Pesisir', A: '#c8324a', B: '#1f8a70', C: '#ffd25e', D: '#fdeade', D2: '#f7bba9' },
  lasem: { nama: 'Merah Lasem', A: '#a81c1c', B: '#1f4e8c', C: '#fff6e6', D: '#f8e2c4', D2: '#eab384' },
  madura: { nama: 'Madura', A: '#e8b730', B: '#35a368', C: '#fff1d0', D: '#a3182a', D2: '#4a0812' },
  bali: { nama: 'Senja Bali', A: '#f0a928', B: '#e4572e', C: '#fff3da', D: '#0f5a55', D2: '#0a2333' },
  borneo: { nama: 'Borneo', A: '#e23d28', B: '#f2b705', C: '#ffffff', D: '#1b1b1b', D2: '#4a1212' },
  lembayung: { nama: 'Lembayung', A: '#ff9e7a', B: '#ffd166', C: '#fdeaff', D: '#4a2585', D2: '#c2417c' },
  samudra: { nama: 'Samudra', A: '#9fe8da', B: '#ffcf56', C: '#ffffff', D: '#0b5c74', D2: '#14a69b' },
  taman: { nama: 'Taman', A: '#1f7a45', B: '#e0527a', C: '#fff6cf', D: '#e6f6da', D2: '#9fd79a' },
  poleng: { nama: 'Hitam putih', A: '#1c1c1c', B: '#8c8c8c', C: '#ffffff', D: '#ffffff', D2: '#dcdcdc' },
}
export interface Motif { nama: string; asal: string; palet: string; awal?: boolean; w: number; h: number; putar?: number; isi: string }

export const campur = (a: string, b: string, t: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')
// Warna ditulis {A}, {B}, {C}, {D}, atau campuran {A>C.5}, lalu diganti saat dipakai.
export const isiWarna = (isi: string, p: Palet) => isi.replace(/\{([ABCD])(?:>([ABCD])(\.\d+))?\}/g, (_, x: 'A', y: 'A' | undefined, t: string) => (y ? campur(p[x], p[y], +t) : p[x]))

type W = string
const c = (x: number, y: number, r: number, f: W) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`
const e = (x: number, y: number, rx: number, ry: number, rot: number, f: W) => `<ellipse rx="${rx}" ry="${ry}" transform="translate(${x} ${y}) rotate(${rot})" fill="${f}"/>`
const p = (d: string, f: W, lain = '') => `<path d="${d}" fill="${f}" ${lain}/>`
const s = (d: string, tebal: number, f: W) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${tebal}" stroke-linecap="round" stroke-linejoin="round"/>`
const bl = (x: number, y: number, a: number, b: number, f: W) => p(`M${x} ${y - b}L${x + a} ${y}L${x} ${y + b}L${x - a} ${y}Z`, f)
const k = (x: number, y: number, w: number, h: number, f: W) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`
const di = (x: number, y: number, isi: string, skala = 1, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${skala})">${isi}</g>`
const deret = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('')
/** Kelopak mengelilingi titik pusat. */
const bunga = (x: number, y: number, n: number, jarak: number, rx: number, ry: number, f: W, awal = 0) => deret(n, (i) => `<ellipse cx="${jarak}" rx="${rx}" ry="${ry}" transform="translate(${x} ${y}) rotate(${awal + (360 / n) * i})" fill="${f}"/>`)
/** Mengulang gambar ke ubin tetangga supaya sambungan antarubin mulus. */
const ulang = (w: number, h: number, isi: string) => [-1, 0, 1].map((i) => [-1, 0, 1].map((j) => `<g transform="translate(${i * w} ${j * h})">${isi}</g>`).join('')).join('')
const A = '{A}', B = '{B}', C = '{C}', D = '{D}'

/** Awan Mega Mendung: satu garis awan yang ditebalkan bertahap, sehingga tiap lapis mengikuti lekuknya; makin ke dalam makin tua. */
const awan = (() => {
  const d = 'M-10.6 2.4C-8.4 2.2-7.4 1.4-6.2 .4A1.9 1.9 0 0 1-3.5-1.5A2.3 2.3 0 0 1 .9-2.2A2 2 0 0 1 4.2-.8A1.6 1.6 0 0 1 6.2 .9C7.4 1.7 8.6 2.1 10.8 1.8C9.2 3.3 7 3.5 5 2.7A1.9 1.9 0 0 1 1.7 2.9A2 2 0 0 1-1.9 2.9A1.9 1.9 0 0 1-5.2 2.7C-7 3.6-9 3.6-10.6 2.4Z'
  return ['{C}', '{A>C.74}', '{A>C.55}', '{A>C.37}', '{A>C.19}', '{A}'].map((f, i) => p(d, f, i < 5 ? `stroke="${f}" stroke-width="${((5 - i) * 1.1).toFixed(1)}" stroke-miterlimit="6"` : '')).join('')
    + s('M-6.4 1.9C-4.4 2.2-2.6 1.6-2 .5C-1.4-.8-3-1.5-3.6-.6C-3.9 0-3.2 .5-2.8 0M-.6 1.5C1 1.9 2.8 1.2 2.6 .2C2.4-.6 1.3-.5 1.4 .2', 0.32, '{A>C.55}')
})()
const daun = (f: W, urat: W) => p('M0 0C1.2-1.5 3.4-1.6 5 0C3.4 1.6 1.2 1.5 0 0Z', f) + s('M.5 0H4.2M1.6 0L2.3-.7M1.6 0L2.3 .7M2.8 0L3.4-.6M2.8 0L3.4 .6', 0.14, urat)
const mawar = bunga(0, 0, 8, 2.3, 1.5, 1.05, B) + bunga(0, 0, 8, 2.1, 0.9, 0.55, '{B>C.45}') + bunga(0, 0, 6, 1.1, 0.95, 0.62, C, 20) + c(0, 0, 0.75, A) + bunga(0, 0, 6, 0.42, 0.12, 0.12, C)
const spiral = 'M0 0C.9-.9 2.3-.1 2 1.2C1.6 2.9-.9 3.2-2 1.6C-3.3-.4-2-3.2 .5-3.5C3.4-3.8 5.4-1.4 5 1.3'
const sulur = 'M7 1.2C3.2 1.2 1 4 1 7C1 10.4 3.6 12.4 5.6 11.4C7.4 10.4 6.9 7.8 5.2 7.7C3.9 7.7 3.6 9 4.4 9.5M7 1.2C6.2 3 4.6 3.4 3.6 4.8'
const segi = (n: number, r1: number, r2: number) => `M${deret(n * 2, (i) => { const a = (Math.PI * i) / n - Math.PI / 2, r = i % 2 ? r2 : r1; return `${i ? 'L' : ''}${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}` })}Z`

/** Pita berlekuk dengan tebal yang berubah-ubah, dihitung dari garis tengahnya. */
const pita = (x: (t: number) => number, y: (t: number) => number, tebal: (t: number) => number, f: W) => {
  const kiri: string[] = [], kanan: string[] = []
  for (let i = 0; i <= 28; i++) {
    const t = i / 28, dx = x(t + 0.001) - x(t - 0.001), dy = y(t + 0.001) - y(t - 0.001), n = Math.hypot(dx, dy) || 1, r = Math.max(0, tebal(t))
    kiri.push(`${(x(t) - (dy / n) * r).toFixed(2)} ${(y(t) + (dx / n) * r).toFixed(2)}`); kanan.unshift(`${(x(t) + (dy / n) * r).toFixed(2)} ${(y(t) - (dx / n) * r).toFixed(2)}`)
  }
  return p(`M${[...kiri, ...kanan].join('L')}Z`, f)
}
/** Bilah parang: huruf S yang menggemuk di kedua kepala dan bersambung seperti ombak. */
const bilah = [[1, C], [0.7, A], [0.52, B], [0.2, C]].map(([z, f]) => pita((t) => 1 + 2.4 * t + 0.95 * Math.sin(t * 2 * Math.PI), (t) => 0.5 + 5.6 * t, (t) => (0.34 + 0.72 * Math.sin(Math.PI * t) ** 0.6) * +z - (1 - +z) * 0.12, String(f))).join('')

/** Sekar Jagad: pulau-pulau tak beraturan yang saling berhimpit, dihitung dari sel Voronoi yang berulang mulus. */
const pulau = (L: number, benih: [number, number][], isian: ((r: number) => string)[], warna: W[]) => {
  type T = [number, number]
  return ulang(L, L, benih.map(([x, y], n) => {
    let sel: T[] = [[x - L, y - L], [x + L, y - L], [x + L, y + L], [x - L, y + L]]
    for (const [bx, by] of benih) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
      const qx = bx + i * L, qy = by + j * L, nx = qx - x, ny = qy - y, d = Math.hypot(nx, ny)
      if (d < 0.01) continue
      const jarak = ([u, v]: T) => ((u - x) * nx + (v - y) * ny) / d - d / 2 + 0.32 // 0,32 mm: sela antarpulau
      sel = sel.flatMap((a, m) => { const b = sel[(m + 1) % sel.length], ja = jarak(a), jb = jarak(b), pot: T = [a[0] + ((b[0] - a[0]) * ja) / (ja - jb), a[1] + ((b[1] - a[1]) * ja) / (ja - jb)]; return ja <= 0 ? (jb <= 0 ? [a] : [a, pot]) : jb <= 0 ? [pot] : [] })
    }
    // sudut dibulatkan
    const g = (a: T, b: T, t: number) => `${(a[0] + (b[0] - a[0]) * t).toFixed(2)} ${(a[1] + (b[1] - a[1]) * t).toFixed(2)}`
    const d = sel.map((a, m) => { const z = sel[(m + sel.length - 1) % sel.length], b = sel[(m + 1) % sel.length]; return `${m ? 'L' : 'M'}${g(z, a, 0.62)}Q${a[0].toFixed(2)} ${a[1].toFixed(2)} ${g(a, b, 0.38)}` }).join('') + 'Z'
    const cx = sel.reduce((q, a) => q + a[0], 0) / sel.length, cy = sel.reduce((q, a) => q + a[1], 0) / sel.length
    const r = Math.min(...sel.map((a, m) => { const b = sel[(m + 1) % sel.length]; return Math.abs((b[0] - a[0]) * (a[1] - cy) - (a[0] - cx) * (b[1] - a[1])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) }))
    return p(d, warna[n % warna.length], `stroke="${C}" stroke-width=".34"`) + di(+cx.toFixed(2), +cy.toFixed(2), isian[n % isian.length](r))
  }).join(''))
}
const isenJagad: ((r: number) => string)[] = [
  (r) => bunga(0, 0, 8, r * 0.5, r * 0.32, r * 0.17, C) + bunga(0, 0, 8, r * 0.5, r * 0.17, r * 0.06, A) + c(0, 0, r * 0.2, C) + c(0, 0, r * 0.1, A),
  (r) => [0, 90, 180, 270].map((q) => di(0, 0, daun(A, C), r / 6, q + 45)).join('') + bunga(0, 0, 4, r * 0.55, r * 0.09, r * 0.09, A) + c(0, 0, r * 0.12, B),
  (r) => [0.82, 0.56, 0.3].map((z, i) => `<circle r="${(r * z).toFixed(2)}" fill="none" stroke="${i % 2 ? A : B}" stroke-width="${(r * 0.1).toFixed(2)}"/>`).join('') + c(0, 0, r * 0.12, A),
  (r) => [-0.6, -0.2, 0.2, 0.6].map((y, i) => deret(5, (q) => { const x = (q - 2) * 0.36 + (i % 2 ? 0.18 : 0); return Math.hypot(x, y) < 0.85 ? bl(+(x * r).toFixed(2), +(y * r).toFixed(2), r * 0.13, r * 0.13, C) : '' })).join(''),
  (r) => bunga(0, 0, 5, r * 0.45, r * 0.32, r * 0.24, B, -90) + bunga(0, 0, 5, r * 0.42, r * 0.17, r * 0.1, C, -90) + c(0, 0, r * 0.17, A),
]

export const MOTIF: Record<string, Motif> = {
  megamendung: { nama: 'Mega Mendung', asal: 'Cirebon', palet: 'cirebon', w: 29, h: 18, isi: ulang(29, 18, di(7.5, 4.5, awan, 0.8) + di(22, 13.5, awan, 0.8)) },
  kawung: { nama: 'Kawung', asal: 'Yogyakarta', palet: 'sogan', w: 8, h: 8, isi: k(0, 0, 8, 8, A) + [[2, 2, 45], [6, 6, 45], [6, 2, -45], [2, 6, -45]].map(([x, y, r]) => e(x, y, 2.5, 1.55, r, C) + e(x, y, 2.05, 1.12, r, '{C>D.55}') + di(x, y, s('M-1.15 -.3H-.35M.35 -.3H1.15M-1.15 .3H-.35M.35 .3H1.15', 0.24, A), 1, r)).join('') + ulang(8, 8, [[4, 0], [0, 4]].map(([x, y]) => c(x, y, 0.42, B) + bunga(x, y, 4, 0.78, 0.17, 0.17, C)).join('')) + [[0, 0], [8, 0], [0, 8], [8, 8], [4, 4]].map(([x, y]) => c(x, y, 0.28, B)).join('') },
  parang: { nama: 'Parang Rusak', asal: 'Yogyakarta', palet: 'sogan', w: 3.6, h: 9.2, putar: -45, isi: k(0, 0, 3.6, 9.2, A) + ulang(3.6, 99, bilah) + k(0, 6.7, 3.6, 2.5, '{A>D.12}') + k(0, 6.7, 3.6, 0.2, C) + k(0, 9, 3.6, 0.2, C) + bl(1.8, 7.95, 1.3, 0.78, C) + bl(1.8, 7.95, 0.82, 0.48, B) + bl(1.8, 7.95, 0.3, 0.2, A) + ulang(3.6, 99, c(0, 7.95, 0.24, C)) },
  sekarjagad: { nama: 'Sekar Jagad', asal: 'Surakarta', palet: 'lasem', w: 24, h: 24, isi: k(0, 0, 24, 24, A) + pulau(24, [[3, 4], [10.5, 2.5], [18, 5], [6.5, 11], [14, 10.5], [22, 12.5], [2.5, 18], [10.5, 18.5], [18, 19.5]], isenJagad, [B, D, '{D>B.35}', A, D, '{B>A.5}', D, '{A>D.25}', '{D>A.3}']) },
  buketan: { nama: 'Buketan', asal: 'Pekalongan', palet: 'pesisir', w: 28, h: 28, isi: ulang(28, 28, [[7, 8, 1.2, 0], [21, 22, 1.2, 0], [22, 6.5, 0.78, 100], [8, 21, 0.78, 100]].map(([x, y, z, r]) => di(x, y, s('M0 0C4 2 6 6 10 6.5M0 0C-3 3-3 6-6 8', 0.35, B) + di(2.6, 1.6, daun(B, C), 0.95, 70) + di(5.4, 4.2, daun(B, C), 0.9, -20) + di(-2, 2.8, daun(B, C), 0.95, 165) + di(-3.4, 5.4, daun(B, C), 0.8, 60) + mawar.replaceAll('{B', '{A').replaceAll('{A>C.45}', '{A>C.4}') + di(10.4, 6.7, bunga(0, 0, 5, 1, 0.85, 0.6, C) + c(0, 0, 0.5, A)) + di(-6.4, 8.4, bunga(0, 0, 5, 0.9, 0.75, 0.55, A) + c(0, 0, 0.45, C)), z, r)).join('')) },
  jlamprang: { nama: 'Jlamprang', asal: 'Pekalongan', palet: 'lasem', w: 12, h: 12, isi: k(0, 0, 12, 12, B) + ulang(12, 12, c(6, 6, 5.4, C) + c(6, 6, 4.9, A) + bunga(6, 6, 8, 2.9, 1.7, 0.78, C) + bunga(6, 6, 8, 2.9, 0.9, 0.32, B) + c(6, 6, 1.3, C) + c(6, 6, 0.75, B) + bunga(0, 0, 4, 1.35, 1.05, 0.55, C, 45) + c(0, 0, 0.6, A)) },
  truntum: { nama: 'Truntum', asal: 'Surakarta', palet: 'wengi', w: 8, h: 8, isi: [[2, 2], [6, 6]].map(([x, y]) => bunga(x, y, 8, 1.15, 0.72, 0.3, C) + c(x, y, 0.42, B)).join('') + [[6, 2], [2, 6]].map(([x, y]) => bunga(x, y, 4, 0.55, 0.34, 0.2, '{D>C.55}', 45) + c(x, y, 0.16, C)).join('') },
  ceplok: { nama: 'Ceplok', asal: 'Yogyakarta', palet: 'sogan', w: 11, h: 11, isi: ulang(11, 11, c(5.5, 5.5, 4.7, A) + c(5.5, 5.5, 4.2, C) + bunga(5.5, 5.5, 4, 2.1, 1.85, 1.1, B) + bunga(5.5, 5.5, 4, 2.2, 1.1, 0.42, C) + bunga(5.5, 5.5, 4, 2.5, 1.1, 0.36, A, 45) + c(5.5, 5.5, 0.85, A) + c(5.5, 5.5, 0.4, C) + bl(0, 0, 2.7, 2.7, A) + bl(0, 0, 1.9, 1.9, C) + bl(0, 0, 1.1, 1.1, B)) },
  sidomukti: { nama: 'Sidomukti', asal: 'Surakarta', palet: 'sogan', w: 16, h: 16, isi: ulang(16, 16, p('M8 0L16 8L8 16L0 8Z', A) + p('M8 1.1L14.9 8L8 14.9L1.1 8Z', C) + p('M8 1.7L14.3 8L8 14.3L1.7 8Z', B) + p('M8 2.2L13.8 8L8 13.8L2.2 8Z', '{D}') + bunga(8, 8, 4, 2.2, 1.7, 0.95, A) + bunga(8, 8, 4, 2.2, 0.95, 0.4, C) + bunga(8, 8, 4, 1.6, 1.1, 0.32, B, 45) + c(8, 8, 0.8, C) + c(8, 8, 0.42, A) + [[0, 0]].map(([x, y]) => e(x - 2.2, y - 0.7, 2, 1, 25, A) + e(x + 2.2, y - 0.7, 2, 1, -25, A) + e(x - 2.2, y - 0.7, 1.2, 0.45, 25, C) + e(x + 2.2, y - 0.7, 1.2, 0.45, -25, C) + e(x - 1.3, y + 1.5, 1.3, 0.65, -40, B) + e(x + 1.3, y + 1.5, 1.3, 0.65, 40, B) + e(x, y + 0.2, 0.4, 1.9, 0, A)).join('')) },
  udanliris: { nama: 'Udan Liris', asal: 'Yogyakarta', palet: 'sogan', w: 6, h: 15, putar: -40, isi: k(0, 0, 6, 4.4, A) + k(0, 5, 6, 4.4, C) + k(0, 10, 6, 4.4, B) + s('M-1.5 2.2C0-.2 1.5-.2 1.5 2.2S3 4.6 4.5 2.2S6-.2 7.5 2.2', 0.75, C) + [1, 3, 5].map((x) => c(x, 7.2, 0.95, D) + c(x, 7.2, 0.4, B)).join('') + p('M0 14.2L3 10.4L6 14.2H4.6L3 12.2L1.4 14.2Z', C) + c(3, 13.6, 0.38, D) + c(0, 11.4, 0.6, A) + c(6, 11.4, 0.6, A) },
  tambal: { nama: 'Tambal', asal: 'Yogyakarta', palet: 'lasem', w: 20, h: 20, isi: k(0, 0, 20, 20, D) + p('M0 0H10L0 10Z', A) + p('M10 0V10H0Z', B) + p('M10 0H20V10Z', C) + p('M10 0L20 10H10Z', '{A>B.5}') + p('M0 10H10L10 20Z', '{B>C.55}') + p('M0 10L10 20H0Z', '{A>C.7}') + p('M20 10V20H10Z', A) + p('M10 10H20L10 20Z', B) + bunga(3.3, 3.3, 6, 1.1, 0.8, 0.42, C) + c(3.3, 3.3, 0.4, B) + [[8.4, 4.4], [6.4, 6.4], [4.4, 8.4], [8.4, 7.4], [7.4, 8.8]].map(([x, y]) => c(x, y, 0.42, C)).join('') + s('M13 1.4H18.6M14.4 2.8H18.6M15.8 4.2H18.6M17.2 5.6H18.6', 0.4, B) + bl(12.6, 7.2, 1.6, 1.6, C) + bl(12.6, 7.2, 0.7, 0.7, A) + s('M3.5 11.5L8.5 16.5M5.5 11.5L8.5 14.5M7.5 11.5L8.5 12.5', 0.4, A) + bunga(3, 16.6, 4, 1.1, 0.85, 0.5, A) + c(3, 16.6, 0.4, C) + [[13, 13, B], [17, 17, A]].map(([x, y]) => bunga(+x, +y, 8, 1.4, 0.7, 0.3, C) + c(+x, +y, 0.5, '{C>A.5}')).join('') + s('M0 0H20M0 10H20M0 0V20M10 0V20M10 0L0 10L10 20L20 10Z', 0.26, C) },
  gringsing: { nama: 'Gringsing', asal: 'Batang', palet: 'madura', w: 6, h: 6, isi: [[0, -3], [6, -3], [3, 0], [0, 3], [6, 3], [3, 6], [-3, 0], [9, 0], [-3, 6], [9, 6], [0, 9], [6, 9]].sort((a, b) => b[1] - a[1]).map(([x, y]) => c(x, y, 3.05, A) + c(x, y, 2.65, '{D>A.18}') + c(x, y, 1.75, '{A>D.45}') + c(x, y + 0.9, 0.55, C)).join('') },
  bungamadura: { nama: 'Kembang Tase', asal: 'Madura', palet: 'madura', w: 24, h: 20, isi: ulang(24, 20, [[6, 5], [18, 15]].map(([x, y], i) => di(x, y, s('M-6 4C-3 1 3 7 6.4 2.6', 0.4, A) + di(-3.4, 2.8, daun(B, C), 0.85, 120) + di(2.6, 3.8, daun(B, C), 0.85, 50) + di(4.4, 3.4, daun(B, C), 0.75, -60) + (i ? bunga(0, 0, 10, 2.1, 1.3, 0.55, A) + bunga(0, 0, 10, 1.9, 0.7, 0.2, D) + c(0, 0, 1.15, C) + c(0, 0, 0.6, B) : mawar.replaceAll('{B', '{A').replaceAll('{C}', '{D}')))).join('') + deret(7, (i) => c([12, 14, 11, 1, 23, 13, 9][i], [2, 4, 9, 12, 8, 18, 14][i], 0.35, C))) },
  tumpal: { nama: 'Tumpal', asal: 'Betawi', palet: 'pesisir', w: 9, h: 16, isi: k(0, 12.4, 9, 3.2, B) + p('M0 12L4.5 .6L9 12Z', A) + p('M1.3 11.4L4.5 3.2L7.7 11.4Z', C) + p('M2.3 11L4.5 5.4L6.7 11Z', B) + c(4.5, 9.4, 0.75, C) + e(4.5, 7.4, 0.35, 0.9, 0, C) + ulang(9, 16, bunga(0, 3.4, 6, 1.1, 0.8, 0.45, B) + c(0, 3.4, 0.5, C)) + [1.5, 4.5, 7.5].map((x) => bl(x, 14, 1.2, 1.1, C) + bl(x, 14, 0.55, 0.5, A)).join('') },
  poleng: { nama: 'Poleng', asal: 'Bali', palet: 'poleng', w: 8, h: 8, isi: k(0, 0, 8, 8, C) + k(0, 0, 4, 4, A) + k(4, 0, 4, 4, B) + k(0, 4, 4, 4, B) },
  jepun: { nama: 'Jepun', asal: 'Bali', palet: 'samudra', w: 20, h: 20, isi: ulang(20, 20, [[5, 5, 0, 1], [15, 15, 30, 1], [15, 4.6, 12, 0.6], [5, 15, 48, 0.6]].map(([x, y, r, z]) => di(x, y, [36, 160, 268].map((q) => di(0, 0, `<g transform="translate(2.6 0)">${daun('{D>A.35}', A)}</g>`, 0.95, q)).join('') + deret(5, (i) => `<g transform="rotate(${i * 72})">${p('M0 0C-2-1.4-2-4 0-4.6C2.2-4 1.7-1.4 0 0Z', C, 'stroke="{D>C.6}" stroke-width=".16"')}${p('M0 0C-.8-.8-.8-2 0-2.5C.9-2 .8-.8 0 0Z', B)}</g>`), z, r)).join('')) },
  songket: { nama: 'Songket', asal: 'Palembang', palet: 'madura', w: 12, h: 12, isi: ulang(12, 12, p('M6 0L12 6L6 12L0 6Z', A) + p('M6 .7L11.3 6L6 11.3L.7 6Z', D) + p('M6 1.7L10.3 6L6 10.3L1.7 6Z', A) + p('M6 2.3L9.7 6L6 9.7L2.3 6Z', '{D>A.25}') + bunga(6, 6, 4, 1.4, 1.2, 0.55, A) + bunga(6, 6, 4, 1.2, 0.8, 0.26, C, 45) + c(6, 6, 0.55, B) + bl(0, 0, 2.7, 2.7, A) + bl(0, 0, 2, 2, B) + bl(0, 0, 1, 1, C)) },
  rebung: { nama: 'Pucuk Rebung', asal: 'Riau', palet: 'taman', w: 8, h: 14.6, isi: p('M.2 10.4L4 .8L7.8 10.4Z', A) + p('M1.3 9.9L4 3L6.7 9.9Z', C) + p('M2.2 9.5L4 4.9L5.8 9.5Z', B) + s('M4 9.4V6.4M4 8.4L3.2 7.6M4 8.4L4.8 7.6', 0.24, C) + ulang(8, 14.6, s('M0 .6V5M0 3L-1.2 1.6M0 3L1.2 1.6M0 4.8L-1 3.6M0 4.8L1 3.6', 0.34, B) + c(0, 0.5, 0.42, B)) + k(0, 10.9, 8, 3.2, A) + bl(2, 12.5, 1.6, 1.1, C) + bl(6, 12.5, 1.6, 1.1, C) + bl(2, 12.5, 0.8, 0.55, B) + bl(6, 12.5, 0.8, 0.55, B) },
  gorga: { nama: 'Gorga', asal: 'Batak Toba', palet: 'borneo', w: 14, h: 11, isi: ulang(14, 11, [[4, 5.5, 1, 1], [11, 0, -1, 1], [11, 11, -1, 1]].map(([x, y, a, b]) => `<g transform="translate(${x} ${y}) scale(${a} ${b})">${s(spiral + 'C4.8 3.4 3.6 4.8 2 5.4', 1.5, C)}${s(spiral + 'C4.8 3.4 3.6 4.8 2 5.4', 1, A)}${c(0.2, 0.3, 0.6, C)}</g>`).join('') + [[7.4, 8.6], [0.4, 1.6]].map(([x, y]) => c(x, y, 0.55, C)).join('')) },
  ulos: { nama: 'Ulos', asal: 'Batak', palet: 'borneo', w: 8, h: 19, isi: k(0, 0, 8, 6.4, A) + k(0, 8.2, 8, 1.1, A) + k(0, 16.2, 8, 1.1, A) + s('M-1 5.4L2 1L4 5.4L6 1L9 5.4', 0.5, C) + [2, 6].map((x) => bl(x, 4.7, 0.6, 0.6, C)).join('') + ulang(8, 19, bl(4, 1.4, 0.6, 0.6, B) + bl(0, 1.4, 0.6, 0.6, B)) + k(0, 7.2, 8, 0.35, C) + k(0, 18, 8, 0.35, C) + ulang(8, 19, bl(2, 12.7, 1.9, 2.4, C) + bl(2, 12.7, 1.2, 1.5, A) + bl(2, 12.7, 0.5, 0.6, C) + bl(6, 12.7, 1.9, 2.4, B) + bl(6, 12.7, 1.2, 1.5, D) + bl(6, 12.7, 0.5, 0.6, B)) },
  tapis: { nama: 'Tapis', asal: 'Lampung', palet: 'madura', w: 12, h: 20, isi: k(0, 0, 12, 0.7, A) + s('M0 4L1.5 1.8L3 4L4.5 1.8L6 4L7.5 1.8L9 4L10.5 1.8L12 4', 0.5, A) + k(0, 5, 12, 0.7, A) + p('M1.4 9.6C2.8 12.6 9.2 12.6 10.6 9.6C9.4 10.4 8.6 10.4 7.8 10.2H4.2C3.4 10.4 2.6 10.4 1.4 9.6Z', A) + p('M6 6.4L8.4 9.7H3.6Z', C) + s('M6 6.4V10.2', 0.3, A) + s('M0 12.6Q1.5 11.6 3 12.6T6 12.6T9 12.6T12 12.6', 0.32, B) + k(0, 13.6, 12, 0.7, A) + ulang(12, 20, [0, 4, 8].map((x) => bl(x + 2, 17, 1.8, 2.1, A) + bl(x + 2, 17, 1, 1.2, D) + bl(x + 2, 17, 0.45, 0.55, C)).join('')) },
  dayak: { nama: 'Sulur Dayak', asal: 'Kalimantan', palet: 'borneo', w: 14, h: 14, isi: [[1.15, C], [0.72, A]].map(([t, f]) => s(sulur, +t, String(f)) + `<g transform="matrix(-1 0 0 1 14 0)">${s(sulur, +t, String(f))}</g>`).join('') + bl(7, 4.2, 1.2, 1.7, B) + bl(7, 4.2, 0.5, 0.8, D) + s('M7 7V9M5.6 13.6C6.3 12.7 7 12.3 7 10.8C7 12.3 7.7 12.7 8.4 13.6', 0.55, B) + c(7, 9.9, 0.6, C) + ulang(14, 14, bl(0, 13, 1.1, 1.3, B) + c(0, 13, 0.4, C)) },
  sasirangan: { nama: 'Sasirangan', asal: 'Banjar', palet: 'lembayung', w: 21, h: 14, isi: ulang(21, 99, ([[2, 2.6, A], [2, 1.2, C], [7, 2.2, '{A>D.45}'], [12.4, 3, B], [12.4, 1.5, A], [17.4, 2, '{D>C.35}'], [17.4, 0.6, C]] as [number, number, string][]).map(([x, t, f]) => s(`M${x} -14${'c2.6 2.4 2.6 4.6 0 7s-2.6 4.6 0 7'.repeat(3)}`, t, f)).join('') + [1, 4.5, 8, 11.5].map((y, i) => c(9.8 + (i % 2 ? -1.6 : 1), y, 0.5, C)).join('')) },
  tenun: { nama: 'Tenun Ikat', asal: 'Nusa Tenggara', palet: 'lasem', w: 10, h: 18, isi: k(0, 0, 10, 4.6, A) + s('M-1 4.2L5 .8L11 4.2', 0.75, C) + s('M-1 2.8L5-.6L11 2.8', 0.4, '{C>A.4}') + k(0, 5, 10, 0.5, B) + ulang(10, 18, bl(5, 11.2, 4.6, 4.8, B) + bl(5, 11.2, 3.5, 3.6, C) + bl(5, 11.2, 2.4, 2.5, A) + bl(5, 11.2, 1.1, 1.2, C) + s('M5 6.4L3.6 5.9M5 6.4L6.4 5.9M5 16L3.6 16.5M5 16L6.4 16.5', 0.45, B) + bl(0, 11.2, 0.0, 0, B) + bl(0, 7.4, 1.2, 1.5, A) + bl(0, 15, 1.2, 1.5, A)) + k(0, 17.1, 10, 0.5, B) },
  lipasabbe: { nama: "Lipa' Sabbe", asal: 'Bugis', palet: 'lembayung', w: 14, h: 14, isi: `<g fill-opacity=".62">${k(0, 0, 5, 14, A)}${k(0, 0, 14, 5, A)}${k(8, 0, 2.6, 14, B)}${k(0, 8, 14, 2.6, B)}</g>` + k(0, 6.3, 14, 0.35, C) + k(6.3, 0, 0.35, 14, C) + k(0, 12.2, 14, 0.35, C) + k(12.2, 0, 0.35, 14, C) + `<g stroke="{C}" stroke-width=".22">${k(2.35, 0, 0.12, 14, C)}${k(0, 2.35, 14, 0.12, C)}</g>` + bl(9.3, 9.3, 0.9, 0.9, C) },
  barreallo: { nama: "Pa'barre Allo", asal: 'Toraja', palet: 'borneo', w: 14, h: 14, isi: ulang(14, 14, c(7, 7, 6.3, C) + c(7, 7, 5.9, A) + di(7, 7, p(segi(16, 5.6, 3.5), B)) + c(7, 7, 3.4, D) + c(7, 7, 2.9, C) + di(7, 7, p(segi(8, 2.7, 1.2), A)) + c(7, 7, 0.75, B) + bl(0, 0, 2.6, 2.6, C) + bl(0, 0, 2, 2, A) + bl(0, 0, 0.9, 0.9, B)) },
  pala: { nama: 'Pala Cengkeh', asal: 'Maluku', palet: 'taman', w: 22, h: 20, isi: ulang(22, 20, [[5.5, 5.5, 0], [16.5, 15.5, 25]].map(([x, y, r]) => di(x, y, di(2, -1.6, daun(A, C), 1, -35) + di(-2, -1.6, daun(A, C), 1, 215) + c(0, 0.6, 3, '{C>B.18}') + s('M0-2.3C-1.4 0-1.4 1.6 0 3.6C1.4 1.6 1.4 0 0-2.3Z', 0.2, A) + e(0, 0.7, 1.5, 2, 0, B) + e(0, 0.7, 1.05, 1.5, 0, A) + s('M-1 .1C-.4 .6 .4 0 1 .5M-1 1.2C-.4 1.7 .4 1.1 1 1.6M0-1V2.4', 0.26, B), 1, r)).join('') + [[16.5, 5, 20], [5.5, 15, -25]].map(([x, y, r]) => di(x, y, s('M0 3.4V-.6', 0.95, B) + bunga(0, -1.1, 4, 0.95, 0.62, 0.34, A, 45) + c(0, -1.5, 0.85, '{B>C.35}'), 1, r) + di(x + 2.2, y + 1.4, daun(A, C), 0.55, r + 40)).join('')) },
  sentani: { nama: 'Fouw Sentani', asal: 'Papua', palet: 'bali', w: 15, h: 15, isi: ulang(15, 15, [[3.75, 3.75, 0], [11.25, 11.25, 0], [11.25, 3.75, 90], [3.75, 11.25, 90]].map(([x, y, r]) => di(x, y, [[1.5, C], [0.95, r ? B : A]].map(([t, f]) => s('M.2 .2C.9-.6 1.7 .2 1.3 1C.7 2.1-1 1.8-1.4 .5C-1.9-1.3-.2-2.7 1.4-2.3C3.6-1.8 3.8 1 3.75 3.75', +t, String(f))).join('') + c(0.2, 0.3, 0.5, C), 0.92, r)).join('')) },
  // desain awal
  ...MOTIF_AWAL,
  awal_kawung2: { awal: true, nama: 'Kawung Berwarna', asal: 'Yogyakarta', palet: 'sogan', w: 8, h: 8, isi: [[2, 2, 45], [6, 6, 45], [6, 2, -45], [2, 6, -45]].map(([x, y, r]) => e(x, y, 2.55, 1.5, r, A) + e(x, y, 1.95, 0.98, r, C) + e(x, y, 1.15, 0.34, r, B)).join('') + ulang(8, 8, bl(4, 0, 0.7, 0.7, B) + bl(0, 4, 0.7, 0.7, B) + c(4, 0, 0.25, C) + c(0, 4, 0.25, C)) },
  awal_parang2: { awal: true, nama: 'Parang Berwarna', asal: 'Jawa Tengah', palet: 'sogan', w: 4, h: 9, putar: -45, isi: k(0, 0, 4, 9, A) + ulang(4, 9, p('M0 .5C2.6 .5 3.8 2 2.9 3.3C2.3 4.2 2.8 5.2 4.2 5.3V6C1.5 6.1 .4 4.6 1.2 3.2C1.7 2.2 1 1.4 0 1.3Z', C) + p('M.4 .75C2.1 .9 3.1 2 2.4 3.2C1.9 4.1 2.2 4.9 3.2 5.5C1.8 5.3 1.1 4.3 1.6 3.3C2.2 2.1 1.6 1.1 .4 .75Z', B) + p('M3.1 1C3.8 1.3 4 1.8 4 2.4C3.4 2.2 3 1.7 3.1 1Z', C)) + k(0, 6.4, 4, 2.2, B) + k(0, 6.4, 4, 0.22, C) + k(0, 8.4, 4, 0.22, C) + bl(2, 7.5, 1, 0.68, C) + bl(2, 7.5, 0.5, 0.34, A) },
  awal_sekarjagad2: { awal: true, nama: 'Sekar Jagad Berwarna', asal: 'Surakarta', palet: 'pesisir', w: 26, h: 26, isi: k(0, 0, 26, 26, A) + deret(36, (i) => c((i % 6) * 4.33 + 2, Math.floor(i / 6) * 4.33 + 2, 0.42, C)) + ulang(26, 26,
    p('M2 3C5-1 11 0 12 4C13 8 9 12 5 11C1 10-1 6 2 3Z', B, 'stroke="{C}" stroke-width=".55"') + di(6.5, 5.8, bunga(0, 0, 6, 1.9, 1.3, 0.8, C) + c(0, 0, 0.8, A)) + c(2.6, 6.5, 0.4, C) + c(10.6, 6, 0.4, C)
    + p('M15 2C19-2 25 1 24.5 6C24 11 18 12 15.5 9.5C13 7 13 4 15 2Z', D, 'stroke="{C}" stroke-width=".55"') + s('M15 5.5C17 4 18 7 20 5.5S23 4 24 5M15.6 8C17.5 6.6 18.6 9.4 20.4 8S23 7 23.8 7.6M16.5 3C18 1.8 19 4 20.5 3S23 2.4 23.8 3', 0.4, B)
    + p('M3 15C7 12 13 14 13 19C13 24 7 26 3.5 23.5C0 21 0 17 3 15Z', '{D>B.35}', 'stroke="{C}" stroke-width=".55"') + deret(4, (i) => di(6.8, 19.4, e(1.9, 0, 1.6, 0.95, 0, A) + e(1.9, 0, 0.9, 0.4, 0, C), 1, 45 + i * 90))
    + p('M16 15C20 12 26 14 26 18.5C26 23 21 26 17.5 24C14 22 13 17.5 16 15Z', C, 'stroke="{A}" stroke-width=".4"') + di(17.2, 19.6, daun(B, C), 1.1, -20) + di(21.6, 18, daun(A, C), 0.8, 60) + c(20.4, 16.4, 0.7, A)) },
  awal_buketan2: { awal: true, nama: 'Buketan Berwarna', asal: 'Pekalongan', palet: 'pesisir', w: 28, h: 28, isi: ulang(28, 28, [[7, 8, 1.25, 0], [21, 22, 1.25, 180]].map(([x, y, z, r]) => di(x, y, s('M0 0C4 2 6 6 10 6.5M0 0C-3 3-3 6-6 8', 0.35, B) + di(2.6, 1.6, daun(B, C), 0.95, 70) + di(5.4, 4.2, daun(B, C), 0.9, -20) + di(-2, 2.8, daun(B, C), 0.95, 165) + di(-3.4, 5.4, daun(B, C), 0.8, 60) + mawar.replaceAll('{B', '{A').replaceAll('{A>C.45}', '{A>C.4}') + di(10.4, 6.7, bunga(0, 0, 5, 1, 0.85, 0.6, C) + c(0, 0, 0.5, A)) + di(-6.4, 8.4, bunga(0, 0, 5, 0.9, 0.75, 0.55, A) + c(0, 0, 0.45, C)), z, r)).join('') + c(18, 4, 0.4, A) + c(20.5, 6.5, 0.3, B) + c(9, 20, 0.4, A) + c(6, 22.5, 0.3, B)) },
}
