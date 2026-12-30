// Tema aplikasi (Sekolah / Modern / Classic / Simple) + latar header yang dapat dikustomisasi.
// Semua gaya dialirkan lewat variabel CSS pada elemen <html>, sehingga satu fungsi cukup untuk menerapkan dan mempratinjau.
import { useSyncExternalStore } from 'react'
import type { TampilanSetting } from './types'

export type NamaTema = 'sekolah' | 'modern' | 'classic' | 'simple'
type T = Required<TampilanSetting>

interface Preset {
  nama: string; ket: string
  aksen: string; bg: string; panel: string; line: string; line2: string; text: string; muted: string
  radius: number; bayangan: string; fontJudul: string
  side: [string, string]; sideMode: 'gelap' | 'terang'; tabOn: string
  header: { css: string; fg: string; garis: string }
}

// Coretan kapur (pensil, buku, penggaris, globe, atom, rumus) untuk papan tulis dan ruang kosong kartu.
const CORETAN = '<path d="M14 44 40 18l7 7-26 26-9 2zM36 22l7 7"/><path d="M74 24c8-4 15-4 21 1 6-5 13-5 21-1v24c-8-3-15-3-21 1-6-4-13-4-21-1zM95 25v24"/><path d="M142 46h52V32h-52zM150 32v6M158 32v8M166 32v6M174 32v8M182 32v6"/><circle cx="232" cy="32" r="14"/><path d="M218 32h28M232 18c-8 8-8 20 0 28M232 18c8 8 8 20 0 28M224 52h16"/><ellipse cx="288" cy="34" rx="20" ry="7"/><ellipse cx="288" cy="34" rx="20" ry="7" transform="rotate(60 288 34)"/><ellipse cx="288" cy="34" rx="20" ry="7" transform="rotate(120 288 34)"/><circle cx="288" cy="34" r="2"/><path d="M336 48V20l34 28zM336 42h6v6"/><path d="M398 22h12M404 16v12M422 22h10M446 19h11M446 26h11M470 16v16M398 46c5-8 9-8 13 0s9 8 13 0 9-8 13 0 9 8 13 0"/>'
const svgUrl = (isi: string, warna: string, op: number, w: number, h: number) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 490 64"><g fill="none" stroke="${warna}" stroke-opacity="${op}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${isi}</g></svg>`)}")`
const KAPUR = `${svgUrl(CORETAN, '#ffffff', 0.075, 490, 64)} 0 50% repeat-x, `
const PAPAN = `radial-gradient(ellipse at 30% 20%, rgba(255,255,255,.09), transparent 55%), linear-gradient(100deg, #1b4636, #24583f 55%, #1d4b38)`

export const PRESET: Record<NamaTema, Preset> = {
  sekolah: {
    nama: 'Sekolah', ket: 'Papan tulis hijau berbingkai kayu, kertas buku kotak, dan garis tepi merah',
    aksen: '#1b6b4c', bg: '#f3f6f1', panel: '#ffffff', line: '#d3ddd6', line2: '#e4ebe6', text: '#1d2b26', muted: '#5f6f67',
    radius: 8, bayangan: '0 1px 2px rgba(24,52,40,.07), 0 3px 10px rgba(24,52,40,.05)', fontJudul: 'inherit',
    side: ['#1c4635', '#112d21'], sideMode: 'gelap', tabOn: '#e0a526',
    header: { css: KAPUR + PAPAN, fg: '#ffffff', garis: '4px solid #b9824a' },
  },
  modern: {
    nama: 'Modern', ket: 'Gradien lembut, sudut membulat, bayangan halus',
    aksen: '#0f7a8c', bg: '#eef2f6', panel: '#ffffff', line: '#d9e1ea', line2: '#e9eef4', text: '#1c2b39', muted: '#6b7a8a',
    radius: 8, bayangan: '0 1px 2px rgba(16,40,60,.06), 0 4px 12px rgba(16,40,60,.04)', fontJudul: 'inherit',
    side: ['#12324a', '#0c2537'], sideMode: 'gelap', tabOn: '#f59e0b',
    header: { css: 'radial-gradient(circle at 78% -40%, rgba(251,191,36,.35), transparent 45%), radial-gradient(circle at 40% 160%, rgba(45,212,191,.35), transparent 40%), linear-gradient(100deg,#0c2537 0%,#0f5c7a 45%,#155e75 70%,#1e3a8a 100%)', fg: '#ffffff', garis: 'none' },
  },
  classic: {
    nama: 'Classic', ket: 'Resmi dan formal: warna navy, aksen emas, huruf serif pada judul',
    aksen: '#1f4e79', bg: '#f4f1ea', panel: '#fffdf8', line: '#cdc5b4', line2: '#e3dccb', text: '#241f18', muted: '#6f6658',
    radius: 2, bayangan: 'none', fontJudul: "Georgia, 'Times New Roman', serif",
    side: ['#1f2d3d', '#17222f'], sideMode: 'gelap', tabOn: '#b8860b',
    header: { css: '#1f3a5f', fg: '#ffffff', garis: '3px solid #b8860b' },
  },
  simple: {
    nama: 'Simple', ket: 'Minimalis: latar putih, tanpa gradien dan bayangan',
    aksen: '#2563eb', bg: '#f8fafc', panel: '#ffffff', line: '#e2e8f0', line2: '#eef2f7', text: '#0f172a', muted: '#64748b',
    radius: 4, bayangan: 'none', fontJudul: 'inherit',
    side: ['#ffffff', '#ffffff'], sideMode: 'terang', tabOn: '#2563eb',
    header: { css: '#ffffff', fg: '#0f172a', garis: '1px solid #e2e8f0' },
  },
}
export const DAFTAR_TEMA = Object.keys(PRESET) as NamaTema[]

// ---------- Warna ----------
const rgb = (h: string): [number, number, number] => {
  const m = /^#?([0-9a-f]{6})$/i.exec(h.trim()) ?? /^#?([0-9a-f]{3})$/i.exec(h.trim())
  if (!m) return [15, 122, 140]
  const x = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1]
  return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)]
}
const hex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
export const campur = (a: string, b: string, p: number) => { const x = rgb(a), y = rgb(b); return hex(x[0] + (y[0] - x[0]) * p, x[1] + (y[1] - x[1]) * p, x[2] + (y[2] - x[2]) * p) }
export const luminansi = (h: string) => { const [r, g, b] = rgb(h).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
/** Warna teks (putih/gelap) yang terbaca di atas latar tertentu. */
export const teksDiAtas = (latar: string) => (luminansi(latar) > 0.45 ? '#0f172a' : '#ffffff')

/** Variabel CSS untuk satu konfigurasi tampilan. */
export function varsTema(t: T): Record<string, string> {
  const p = PRESET[t.tema] ?? PRESET.sekolah
  const aksen = /^#[0-9a-f]{6}$/i.test(t.temaAksen) ? t.temaAksen : p.aksen
  const radius = t.temaSudut >= 0 ? t.temaSudut : p.radius
  const bayangan = t.temaBayangan === 'tema' ? p.bayangan : t.temaBayangan === 'ada' ? PRESET.modern.bayangan : 'none'
  const bg = /^#[0-9a-f]{6}$/i.test(t.temaLatar) ? t.temaLatar : p.bg

  // Header
  let hCss = p.header.css, hFg = p.header.fg, hGaris = p.header.garis
  if (t.headerMode === 'warna') { hCss = t.headerWarna1; hFg = t.headerTeks === 'auto' ? teksDiAtas(t.headerWarna1) : t.headerTeks === 'terang' ? '#ffffff' : '#0f172a' }
  else if (t.headerMode === 'gradien') { hCss = `linear-gradient(${t.headerSudut}deg, ${t.headerWarna1}, ${t.headerWarna2})`; const tengah = campur(t.headerWarna1, t.headerWarna2, 0.5); hFg = t.headerTeks === 'auto' ? teksDiAtas(tengah) : t.headerTeks === 'terang' ? '#ffffff' : '#0f172a' }
  else if (t.headerMode === 'gambar' && t.headerGambar) {
    const a = Math.max(0, Math.min(90, t.headerRedam)) / 100
    const gelap = t.headerTeks === 'gelap'
    hCss = `linear-gradient(rgba(${gelap ? '255,255,255' : '0,0,0'},${a}), rgba(${gelap ? '255,255,255' : '0,0,0'},${a})), url("${t.headerGambar}") center / cover no-repeat`
    hFg = gelap ? '#0f172a' : '#ffffff'
  }
  if (t.headerGaris === 'ada' && hGaris === 'none') hGaris = `1px solid ${hFg === '#ffffff' ? 'rgba(255,255,255,.35)' : 'rgba(15,23,42,.18)'}`
  if (t.headerGaris === 'tidak') hGaris = 'none'
  const terang = hFg !== '#ffffff'

  // Sidebar
  const mode = t.temaSidebar === 'tema' ? p.sideMode : t.temaSidebar
  const gelapSide = mode === 'gelap'
  const sidePal = gelapSide
    ? { bg: p.sideMode === 'gelap' ? `linear-gradient(180deg, ${p.side[0]}, ${p.side[1]})` : 'linear-gradient(180deg, #1e293b, #0f172a)', fg: '#c7d6e3', fgOn: '#ffffff', hover: 'rgba(255,255,255,.07)', on: 'rgba(251,191,36,.14)', line: '#fbbf24', grp: '#7f9bb3', border: 'none' }
    : { bg: '#ffffff', fg: '#475569', fgOn: '#0f172a', hover: '#f1f5f9', on: campur(aksen, '#ffffff', 0.9), line: aksen, grp: '#94a3b8', border: `1px solid ${p.line}` }

  const papan = t.tema === 'sekolah'
  return {
    '--judul-bg': papan ? PAPAN : p.panel, '--judul-fg': papan ? '#ffffff' : p.text, '--judul-garis': papan ? '3px solid #b9824a' : `1px solid ${p.line2}`,
    '--garis-kartu': papan ? '#e6b1a8' : p.line2,
    '--pola-latar': papan ? 'linear-gradient(rgba(46,110,140,.055) 1px, transparent 1px) 0 0 / 22px 22px, linear-gradient(90deg, rgba(46,110,140,.055) 1px, transparent 1px) 0 0 / 22px 22px' : 'none',
    '--pola-kartu': papan ? svgUrl(CORETAN, aksen, 0.2, 420, 55) : 'none',
    '--bg': bg, '--panel': p.panel, '--line': p.line, '--line-2': p.line2, '--text': p.text, '--muted': p.muted,
    '--accent': aksen, '--accent-2': campur(aksen, '#000000', 0.22), '--accent-soft': campur(aksen, '#ffffff', 0.88),
    '--radius': `${radius}px`, '--shadow': bayangan, '--head-font': p.fontJudul, '--tab-on': p.tabOn,
    '--hdr-bg': hCss, '--hdr-fg': hFg, '--hdr-border': hGaris,
    '--hdr-chip': terang ? 'rgba(15,23,42,.06)' : 'rgba(255,255,255,.14)', '--hdr-chip-line': terang ? 'rgba(15,23,42,.18)' : 'rgba(255,255,255,.25)', '--hdr-sep': terang ? 'rgba(15,23,42,.15)' : 'rgba(255,255,255,.2)',
    '--hdr-hover': terang ? 'rgba(15,23,42,.08)' : 'rgba(255,255,255,.15)',
    '--side-bg': sidePal.bg, '--side-fg': sidePal.fg, '--side-fg-on': sidePal.fgOn, '--side-hover': sidePal.hover, '--side-on': sidePal.on, '--side-on-line': sidePal.line, '--side-group': sidePal.grp, '--side-border': sidePal.border,
    '--side-grp-t': gelapSide ? '#ffffff' : '#0f172a', '--side-grp-bg': gelapSide ? 'linear-gradient(90deg, rgba(255,255,255,.10), rgba(255,255,255,.04) 60%, transparent)' : '#f1f5f9', '--side-grp-line': gelapSide ? 'rgba(255,255,255,.12)' : p.line2, '--side-label': gelapSide ? '#d3e0ea' : '#475569',
  }
}

/** Aksen dicerahkan sampai terbaca sebagai tulisan di latar gelap dan tetap kontras dengan tulisan putih di tombol. */
const cerahkan = (w: string) => { let x = w; for (let i = 0; i < 40 && luminansi(x) < 0.2; i++) x = campur(x, '#ffffff', 0.04); return x }
/** Variabel tema untuk mode gelap: header dan aksen mengikuti pilihan sekolah, latar dan tulisan dibalik. */
export function varsGelap(t: T): Record<string, string> {
  const v = varsTema({ ...t, temaSidebar: 'gelap' }), aksen = cerahkan(v['--accent']), panel = '#1b2420', papan = t.tema === 'sekolah'
  return {
    ...v, '--bg': '#111714', '--panel': panel, '--line': '#36433c', '--line-2': '#2a352f', '--text': '#e3ebe6', '--muted': '#9fb0a7', '--track': '#2d3933',
    '--accent': aksen, '--accent-2': campur(aksen, '#ffffff', 0.18), '--accent-soft': campur(aksen, panel, 0.8), '--ok': '#22a855', '--bad': '#ef5350', '--info': '#5b8def', '--violet': '#9b7bf0', '--pink': '#e2579a',
    '--judul-bg': papan ? v['--judul-bg'] : '#222d28', '--judul-fg': papan ? v['--judul-fg'] : '#e3ebe6', '--judul-garis': papan ? v['--judul-garis'] : '1px solid #2a352f', '--garis-kartu': papan ? '#6b4640' : '#2a352f',
    ...(t.tema === 'simple' && t.headerMode === 'tema' ? { '--hdr-bg': '#18201c', '--hdr-fg': '#e3ebe6', '--hdr-border': '1px solid #2a352f', '--hdr-chip': 'rgba(255,255,255,.1)', '--hdr-chip-line': 'rgba(255,255,255,.2)', '--hdr-sep': 'rgba(255,255,255,.18)', '--hdr-hover': 'rgba(255,255,255,.12)' } : {}),
  }
}

// Pilihan perangkat, bukan pengaturan sekolah: tiap orang boleh berbeda.
const KUNCI = 'simas-gelap', pendengar = new Set<() => void>()
let gelapKini = (() => { try { return localStorage.getItem(KUNCI) === 'ya' } catch { return false } })()
export const setGelap = (v: boolean) => { gelapKini = v; try { localStorage.setItem(KUNCI, v ? 'ya' : 'tidak') } catch { /* penyimpanan diblokir */ } pendengar.forEach((f) => f()) }
export const useGelap = () => useSyncExternalStore((f) => { pendengar.add(f); return () => { pendengar.delete(f) } }, () => gelapKini, () => gelapKini)

export function terapkanTema(t: T, gelap = false, el: HTMLElement = document.documentElement) {
  for (const k of ['--track', '--ok', '--bad', '--info', '--violet', '--pink']) el.style.removeProperty(k)
  for (const [k, v] of Object.entries(gelap ? varsGelap(t) : varsTema(t))) el.style.setProperty(k, v)
  el.dataset.tema = t.tema
  el.dataset.sidebar = gelap || (t.temaSidebar === 'tema' ? (PRESET[t.tema] ?? PRESET.sekolah).sideMode : t.temaSidebar) === 'gelap' ? 'gelap' : 'terang'
  if (gelap) el.dataset.gelap = ''; else delete el.dataset.gelap
  // Lembar cetak di layar tetap memakai warna terang.
  let st = document.getElementById('simas-terang')
  if (!st) { st = document.createElement('style'); st.id = 'simas-terang'; document.head.appendChild(st) }
  st.textContent = gelap ? `[data-gelap] :is(.doc, .terang) { ${Object.entries(varsTema(t)).filter(([k]) => !/^--(hdr|side)/.test(k)).map(([k, v]) => `${k}: ${v}`).join('; ')}; --track: #e5eaf0; --ok: #16a34a; --bad: #dc2626; --info: #2563eb; color: ${PRESET[t.tema].text}; color-scheme: light; }` : ''
}
