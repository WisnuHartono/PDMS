// Latar pengaman rapor & kwitansi bergaya kertas berharga: garis guilloche, roset, bingkai jalinan, dan tulisan mikro.
// Seluruhnya vektor, sehingga tetap halus saat dicetak dan mudah rusak bila difotokopi atau dipindai resolusi rendah.
import { latarPerHalaman, MARGIN } from './kertas'
import type { TampilanSetting } from './types'

export const WARNA_PENGAMAN = {
  hijau: { nama: 'Hijau – biru', a: '#0f7a55', b: '#2563a8' },
  biru: { nama: 'Biru – ungu', a: '#1d5fa8', b: '#7a3fa0' },
  emas: { nama: 'Emas – cokelat', a: '#b07a12', b: '#8a3f1c' },
  merah: { nama: 'Merah – jingga', a: '#b3263a', b: '#c9741a' },
  abu: { nama: 'Abu-abu (hemat tinta warna)', a: '#4b5563', b: '#7b8492' },
} as const
export type WarnaPengaman = keyof typeof WARNA_PENGAMAN

const f = (n: number) => String(Math.round(n * 100) / 100)
const xml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/** SVG latar seukuran bidang cetak w × h mm. `teks` diulang sebagai tulisan mikro (tinggi ±1 mm) di sekeliling tepi.
 *  Tanpa `bingkai` (rapor, A4) isi dokumen boleh menempel ke tepi tanpa menimpa jalinan. `pekat` 0-1.
 *  `adaLogo`: roset menjadi cincin lebar supaya tidak menumpuk dengan tanda air logo di tengah. */
export function polaPengaman(w: number, h: number, warna: WarnaPengaman, teks: string, bingkai: boolean, pekat = 1, adaLogo = false) {
  const { a, b } = WARNA_PENGAMAN[warna] ?? WARNA_PENGAMAN.hijau
  const T = bingkai ? 5 : 0 // tebal bingkai
  // Medan garis: empat gelombang bergantian; simpangannya membesar-mengecil sehingga garis merapat dan merenggang.
  const gel = [0, 1, 2, 3].map((k) => {
    let d = ''
    for (let x = 0; x <= w + 1.5; x += 1.5) d += `${x ? 'L' : 'M'}${f(x)} ${f(1.7 * Math.sin((2 * Math.PI * x) / 34 + k * 0.55) * Math.cos((2 * Math.PI * x) / w) + 0.6 * Math.sin((2 * Math.PI * x) / 11 + k))}`
    return `<path id="g${k}" d="${d}"/>`
  }).join('')
  let medan = ''
  for (let y = T, i = 0; y < h - T; y += 1.5, i++) medan += `<use href="#g${i % 8 < 4 ? i % 4 : 3 - (i % 4)}" y="${f(y)}"/>`
  // Roset: kelopak yang sama diputar sedikit demi sedikit (radius 1, diperbesar saat dipakai).
  let kelopak = ''
  for (let i = 0; i <= 180; i++) { const t = (i / 180) * 2 * Math.PI, r = adaLogo ? 0.86 + 0.14 * Math.cos(8 * t) : 0.74 + 0.26 * Math.cos(8 * t); kelopak += `${i ? 'L' : 'M'}${(r * Math.cos(t)).toFixed(3)} ${(r * Math.sin(t)).toFixed(3)}` }
  const putar = (n: number) => Array.from({ length: n }, (_, i) => `<use href="#k" transform="rotate(${f((i * 45) / n)})"/>`).join('')
  const roset = (x: number, y: number, r: number, n: number) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(r)})" stroke-width="${(0.13 / r).toFixed(4)}">${putar(n)}</g>`
  const R = Math.min(w, h) * (adaLogo ? 0.44 : 0.36)
  // Bingkai: gelombang sefase dengan simpangan berbeda membentuk jalinan.
  const sisi = (p: number) => {
    const n = Math.max(2, Math.round((p - 2 * T) / 8)), l = (p - 2 * T) / n / 2
    return [-4.4, -2.9, -1.4, 1.4, 2.9, 4.4].map((s) => `<path d="M${T} 0q${f(l / 2)} ${s} ${f(l)} 0${`t${f(l)} 0`.repeat(2 * n - 1)}"/>`).join('')
  }
  const mikro = (p: number) => {
    const satu = `${xml(teks.toUpperCase())} • `, kali = Math.max(1, Math.round((p - 2 * T) / (teks.length + 3) / 0.72))
    return `<text x="${T}" textLength="${f(p - 2 * T)}" lengthAdjust="spacingAndGlyphs">${satu.repeat(kali)}</text>`
  }
  const keliling = (isi: (p: number) => string, m: number) => `<g transform="translate(0 ${f(m)})">${isi(w)}</g><g transform="translate(0 ${f(h - m)})">${isi(w)}</g><g transform="translate(${f(m)} 0) rotate(90)">${isi(h)}</g><g transform="translate(${f(w - m)} 0) rotate(90)">${isi(h)}</g>`
  const sudut = [[T / 2, T / 2], [w - T / 2, T / 2], [T / 2, h - T / 2], [w - T / 2, h - T / 2]].map(([x, y]) => roset(x, y, T / 2, 5)).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="w" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${w}" y2="0"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient><clipPath id="c"><rect x="${T}" y="${T}" width="${f(w - 2 * T)}" height="${f(h - 2 * T)}"/></clipPath>${gel}<path id="k" d="${kelopak}Z"/></defs><g opacity="${pekat}">`
    + `<g fill="none" stroke="url(#w)" stroke-width=".1" clip-path="url(#c)">${medan}</g>`
    + `<g fill="none" stroke="${b}">${roset(w / 2, h / 2, R, 12)}${adaLogo ? '' : roset(w / 2, h / 2, R * 0.46, 8)}</g>`
    + (!bingkai ? '' : `<g fill="none" stroke="${a}" stroke-width=".13">${keliling(sisi, T / 2)}${sudut}<rect x=".1" y=".1" width="${f(w - 0.2)}" height="${f(h - 0.2)}"/></g>`)
    + `<g fill="${a}" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="1.05">${keliling(mikro, T + 1.1)}</g></g></svg>`
}

/** Pasang latar pengaman di rapor dan/atau kwitansi (pratinjau, cetak, PDF). Terpisah dari tanda air logo. */
export function terapkanPengaman(t: Required<TampilanSetting>, teks: string, kertas: { w: number; h: number }, adaLogo: (jenis: string) => boolean) {
  let st = document.getElementById('simas-pengaman')
  if (!st) { st = document.createElement('style'); st.id = 'simas-pengaman'; document.head.appendChild(st) }
  const aturan = (sel: string, k: { w: number; h: number }, m: { x: number; y: number; b: number }, bingkai = false) => {
    const w = k.w - 2 * m.x, h = k.h - m.y - m.b
    // Pola mengisi bidang di dalam margin, sama di pratinjau dan kertas, karena printer tidak mencetak sampai tepi.
    const url = `url("data:image/svg+xml,${encodeURIComponent(polaPengaman(w, h, t.pengamanWarna, teks, bingkai, t.pengamanOpasitas / 100, adaLogo(sel === '.rapor' ? 'rapor' : 'kuitansi')))}")`
    return `.doc${sel}::after{background:${url} 0 0/${w}mm ${h}mm repeat-y}@media print{.doc${sel}.cetak-pendek::after{--pg:${url};background:${latarPerHalaman('var(--pg)', w, h)}}}.pp-sheet:has(${sel})::after{background:${url} ${m.x}mm ${m.y}mm/${w}mm ${h}mm no-repeat}`
  }
  const isi = [
    t.pengamanRapor && aturan('.rapor', kertas, MARGIN.potret),
    t.pengamanKuitansi && aturan('.kuitansi:not(.kw-asli)', { w: 210, h: 297 }, MARGIN.potret),
    t.pengamanKuitansi && aturan('.kw-asli', { w: 210, h: 100 }, { x: 6, y: 6, b: 6 }, true) + '.kw-asli .kw-lembar{box-sizing:border-box;padding:5.8mm 8mm 6.2mm}.kw-asli .kw-logo img{height:15mm}.kw-asli .kw-kaki .ttd-space{height:8mm}.kw-asli .kw-kaki .kw-jml{margin-bottom:0}',
  ].filter(Boolean).join('\n')
  const s = [t.pengamanRapor && '.rapor', t.pengamanKuitansi && '.kuitansi'].filter(Boolean)
  st.textContent = !isi ? '' : `.doc:is(${s.join()}),.pp-sheet{position:relative;isolation:isolate}
.doc:is(${s.join()})::after,.pp-sheet:has(${s.join()})::after{content:"";position:absolute;inset:0;pointer-events:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.doc:is(${s.join()})::after{z-index:-1}.pp-sheet::after{z-index:4;mix-blend-mode:multiply}
${isi}
.pp-sheet .doc::after{display:none!important}`
}
