// Plugin PostCSS: membuat pasangan gelap untuk setiap warna tetap di styles.css, tepat di belakang aturan aslinya.
// Memakai :where() sehingga urutan dan kekhususan aturan tidak berubah. Lembar cetak (TERANG) tetap putih.
export const TERANG = '.doc, .terang'
type RGB = [number, number, number]
const NAMA: Record<string, string> = { white: '#ffffff', black: '#000000' }
function keHsl([r, g, b]: RGB): RGB {
  const x = [r / 255, g / 255, b / 255], a = Math.max(...x), i = Math.min(...x), l = (a + i) / 2, d = a - i
  if (!d) return [0, 0, l]
  const h = a === x[0] ? ((x[1] - x[2]) / d + 6) % 6 : a === x[1] ? (x[2] - x[0]) / d + 2 : (x[0] - x[1]) / d + 4
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l]
}
const keHex = ([h, s, l]: RGB) => { const f = (n: number) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0') }; return `#${f(0)}${f(8)}${f(4)}` }
/** Latar terang menjadi gelap, tulisan gelap menjadi terang; warna yang sudah cocok dibiarkan. */
export function warnaGelap(rgb: RGB, peran: 'latar' | 'teks' | 'garis'): string | undefined {
  const [h, s, l] = keHsl(rgb), netral = s < 0.08
  if (peran === 'latar') return l < 0.7 ? undefined : keHex([netral ? 150 : h, netral ? 0.1 : Math.min(s, 0.5) * 0.7, 0.13 + (1 - l) * 0.55])
  if (peran === 'garis') return l < 0.6 ? undefined : keHex([netral ? 150 : h, Math.min(s, 0.45) * 0.6, 0.24 + (1 - l) * 0.45])
  return l > 0.6 ? undefined : keHex([h, Math.min(s, 0.75), 0.9 - l * 0.42])
}
const PERAN: [RegExp, 'latar' | 'teks' | 'garis'][] = [[/^background(-color|-image)?$/, 'latar'], [/^color$/, 'teks'], [/^(border|outline)(-(top|right|bottom|left|color|top-color|right-color|bottom-color|left-color))?$/, 'garis']]
const WARNA = /url\([^)]*\)|#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|\b(?:white|black)\b/gi
export function nilaiGelap(prop: string, nilai: string): string | undefined {
  const peran = PERAN.find(([r]) => r.test(prop))?.[1]
  if (!peran) return undefined
  let ubah = false
  const baru = nilai.replace(WARNA, (w) => {
    let rgb: RGB, alfa = 1, t = NAMA[w.toLowerCase()] ?? w
    if (t.startsWith('url')) return w
    if (t[0] === '#') { t = t.slice(1); if (t.length < 5) t = [...t].map((c) => c + c).join(''); rgb = [0, 2, 4].map((i) => parseInt(t.slice(i, i + 2), 16)) as RGB; if (t.length === 8) alfa = parseInt(t.slice(6), 16) / 255 }
    else { const n = t.match(/[\d.]+%?/g)!.map((x) => (x.endsWith('%') ? parseFloat(x) / 100 : Number(x))); rgb = n.slice(0, 3) as RGB; alfa = n[3] ?? 1 }
    if (alfa < 0.5) return w
    const g = warnaGelap(rgb, peran)
    if (!g) return w
    ubah = true
    return alfa === 1 ? g : g + Math.round(alfa * 255).toString(16).padStart(2, '0')
  })
  return ubah ? baru : undefined
}
/** Menyisipkan syarat mode gelap ke satu selektor tanpa menambah kekhususan. */
export function selektorGelap(s: string): string {
  const bukan = `:where(:not(${TERANG}, :is(${TERANG}) *))`, i = s.search(/::[a-z-]+(\([^)]*\))?$|:(before|after)$/)
  const inti = i < 0 ? s : s.slice(0, i), semu = i < 0 ? '' : s.slice(i)
  const akar = /^(:root|html|\[data-(tema|sidebar|kertas)[^\]]*\])/.exec(inti)
  return akar ? `${akar[0]}:where([data-gelap])${inti.slice(akar[0].length)}${inti === akar[0] ? '' : bukan}${semu}` : `:where([data-gelap]) ${inti}${bukan}${semu}`
}
interface Simpul { type: string; name?: string; params?: string; parent?: Simpul; nodes?: Simpul[]; selectors?: string[]; prop?: string; value?: string; important?: boolean; selector?: string; clone: (o?: object) => Simpul; after: (n: Simpul) => void; removeAll: () => void; append: (n: object) => void }
export const pluginGelap = () => ({
  postcssPlugin: 'simas-gelap',
  OnceExit(akar: { walkRules: (f: (r: Simpul) => void) => void }) {
    const semua: Simpul[] = []
    akar.walkRules((r) => { semua.push(r) })
    for (const r of semua) {
      let p = r.parent, lewat = false
      while (p) { if (p.type === 'atrule' && (/keyframes|page/.test(p.name ?? '') || /print/.test(p.params ?? ''))) lewat = true; p = p.parent }
      if (lewat || /data-gelap/.test(r.selector ?? '')) continue
      const d = (r.nodes ?? []).flatMap((n) => { const v = n.type === 'decl' ? nilaiGelap(n.prop!, n.value!) : undefined; return v ? [{ prop: n.prop, value: v, important: n.important }] : [] })
      if (!d.length) continue
      const b = r.clone({ selector: r.selectors!.map(selektorGelap).join(', ') })
      b.removeAll()
      for (const x of d) b.append(x)
      r.after(b)
    }
  },
})
