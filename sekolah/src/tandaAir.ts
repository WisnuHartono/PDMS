import { latarPerHalaman, MARGIN } from './kertas'
import { tampilanDari } from './logo'
import type { SetelanTandaAir, TampilanSetting } from './types'

/** Jenis dokumen yang tanda airnya bisa berbeda dari setelan umum. `sel` = kelas akar dokumen; `arah` = orientasi kertasnya. */
export const JENIS_TANDA_AIR: Record<string, { nama: string; sel: string; arah: 'p' | 'l' }> = {
  rapor: { nama: 'Rapor', sel: '.rapor', arah: 'p' },
  kuitansi: { nama: 'Kwitansi', sel: '.kuitansi', arah: 'p' },
  piagam: { nama: 'Piagam dan sertifikat', sel: '.pg-doc', arah: 'l' },
  skl: { nama: 'SKL dan transkrip', sel: '.skl', arah: 'p' },
  surat: { nama: 'Surat dan SK', sel: '.surat', arah: 'p' },
  induk: { nama: 'Buku induk', sel: '.induk', arah: 'p' },
  rpp: { nama: 'RPP', sel: '.rpp-doc', arah: 'p' },
  lk: { nama: 'Lembar kerja', sel: '.lk-doc', arah: 'p' },
  jadwal: { nama: 'Jadwal dan kalender', sel: ':is(.cj-lembar,.kd-cetak)', arah: 'l' },
}
export type GambarTA = { url: string; rasio: number } | null
type Tampilan = Required<TampilanSetting>

/** Setelan umum yang ditimpa setelan jenis dokumen itu, bila ada. */
export const setelanTandaAir = (t: Tampilan, jenis?: string): Required<SetelanTandaAir> => ({ ...t, ...(jenis ? t.tandaAirDok[jenis] : {}) })
export const adaTandaAirTengah = (t: Partial<TampilanSetting> | undefined, logo: string | undefined, jenis: string) => {
  const s = setelanTandaAir(tampilanDari({ tampilan: t }), jenis)
  return s.tandaAir && s.tandaAirPosisi === 'tengah' && (!!logo || s.tandaAirIsi !== 'logo')
}

const xml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const n = (x: number) => String(Math.round(x * 100) / 100)

/** SVG satu lembar w × h mm. Kejelasan ditulis di dalam SVG agar ikut ke berkas arsip dan Word. */
export function svgTandaAir(w: number, h: number, s: Required<SetelanTandaAir>, gambar: GambarTA, teksBawaan: string) {
  const ulang = s.tandaAirPosisi === 'ulang', maks = Math.min(w, h) * (s.tandaAirUkuran / 100) * (ulang ? 0.4 : 1)
  const teks = s.tandaAirIsi === 'logo' ? '' : (s.tandaAirTeks.trim() || teksBawaan).toUpperCase(), g = s.tandaAirIsi === 'teks' ? null : gambar
  const lw = !g ? 0 : g.rasio >= 1 ? maks : maks * g.rasio, lh = !g ? 0 : g.rasio >= 1 ? maks / g.rasio : maks
  // Teks selebar tanda air (di bawah logo boleh 1,5 kali supaya terbaca); teks pendek dibatasi tingginya.
  const fs = !teks ? 0 : Math.min((g ? Math.min(maks * 1.5, w * 0.8) : maks) / (teks.length * 0.7), maks * (g ? 0.16 : 0.34)), jarak = g && teks ? fs * 0.5 : 0, tinggi = lh + jarak + fs * 0.75
  const isi = (g ? `<image href="${g.url}" x="${n(-lw / 2)}" y="${n(-tinggi / 2)}" width="${n(lw)}" height="${n(lh)}"/>` : '')
    + (teks ? `<text y="${n(tinggi / 2)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${n(fs)}" textLength="${n(teks.length * 0.7 * fs)}" fill="${xml(s.tandaAirAbu ? '#555555' : s.tandaAirWarna)}">${xml(teks)}</text>` : '')
  if (!isi) return ''
  const titik: [number, number][] = []
  if (ulang) {
    const dx = Math.max(lw, teks.length * 0.7 * fs) * 1.35, dy = Math.max(maks * 0.75, tinggi * 1.6), kol = Math.ceil(w / dx / 2) + 1, bar = Math.ceil(h / dy / 2)
    for (let b = -bar; b <= bar; b++) for (let k = -kol; k <= kol; k++) titik.push([w / 2 + (k + (b % 2 ? 0.5 : 0)) * dx, h / 2 + b * dy])
  } else titik.push([w / 2, s.tandaAirPosisi === 'atas' ? Math.max(h * 0.28, tinggi / 2) : s.tandaAirPosisi === 'bawah' ? Math.min(h * 0.72, h - tinggi / 2) : h / 2])
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><defs><g id="m" transform="rotate(${s.tandaAirPutar})">${isi}</g></defs><g opacity="${s.tandaAirOpasitas / 100}">${titik.map(([x, y]) => `<use href="#m" x="0" y="0" transform="translate(${n(x)} ${n(y)})"/>`).join('')}</g></svg>`
}

/** Aturan CSS tanda air untuk semua dokumen cetak (.doc) dan lembar pratinjau (.pp-sheet), diulang tiap halaman. */
export function cssTandaAir(t: Tampilan, gambar: (abu: boolean) => GambarTA, teks: string, { w, h }: { w: number; h: number }) {
  const cetakP = { w: w - 2 * MARGIN.potret.x, h: h - MARGIN.potret.y - MARGIN.potret.b }
  const cetakL = { w: h - 2 * MARGIN.lanskap.x, h: w - MARGIN.lanskap.y - MARGIN.lanskap.b }
  const aturan = (jenis?: string) => {
    const s = setelanTandaAir(t, jenis), j = jenis ? JENIS_TANDA_AIR[jenis] : undefined, d = `.doc${j?.sel ?? ''}`, p = `.pp-sheet${j ? `:has(${j.sel})` : ''}`
    if (!s.tandaAir) return j ? `${d}::before,${p}::before{display:none}` : ''
    const ubin = (w: number, h: number, ukur = s.tandaAirUkuran) => { const v = svgTandaAir(w, h, { ...s, tandaAirUkuran: ukur }, gambar(s.tandaAirAbu), teks); return v ? `url("data:image/svg+xml,${encodeURIComponent(v)}")` : 'none' }
    const bg = (k: { w: number; h: number }, o: string) => `background:${ubin(k.w, k.h)} ${o}/${k.w}mm ${k.h}mm repeat-y`
    // Piagam memakai kertas A4 sendiri dengan tepi 5 mm: satu gambar di tengah lembar, sama di layar dan kertas.
    // Letaknya di antara kertas dan gambar desain, sehingga bingkai, pita, dan lambang menutupinya. Latar gambar sendiri menutup seluruh lembar.
    if (jenis === 'piagam') return `${d}.landscape.landscape.landscape::before,${p}.landscape::before{display:none}${d} .pg:not(.pg-sendiri)::before{content:"";position:absolute;inset:0;background:${ubin(287, 199)} 50% 50%/287mm 199mm no-repeat;-webkit-print-color-adjust:exact;print-color-adjust:exact}`
    // Layar: satu halaman penuh per ubin. Cetak: isi halaman tanpa margin, sehingga tanda air tepat di tengah halaman fisik.
    const satu = (land: boolean, akhir: string) => {
      const c = land ? cetakL : cetakP
      return [`${d}${akhir}::before,${p}${akhir}::before{${bg(land ? { w: h, h: w } : { w, h }, '50% 0')}}`, `${d}${akhir}::before{${bg(c, '0 0')}}${d}${akhir}.cetak-pendek::before{--ta:${ubin(c.w, c.h)};background:${latarPerHalaman('var(--ta)', c.w, c.h)}}`]
    }
    const bagian = [...(j?.arah === 'l' ? [] : [satu(false, '')]), ...(j?.arah === 'p' ? [] : [satu(true, '.landscape')])]
    // Lembar kwitansi pendek: persen yang sama dari sisi 10 cm terlalu kecil, jadi diperbesar sebatas lembar.
    const kw = (w: number, h: number) => `background:${ubin(w, h, Math.max(s.tandaAirUkuran, Math.min(80, s.tandaAirUkuran * 1.15)))} 0 0/${w}mm ${h}mm no-repeat`
    const pendek = !j || jenis === 'kuitansi'
    return `${bagian.map((b) => b[0]).join('')}${pendek ? `${d}.kw-asli::before{${kw(198, 87.5)}}.pp-sheet:has(.kw-asli)::before{${kw(210, 100)}}` : ''}@media print{${bagian.map((b) => b[1]).join('')}${pendek ? `${d}.kw-asli.kw-asli::before{${kw(198, 87.5)}}` : ''}}`
  }
  const beda = Object.keys(JENIS_TANDA_AIR).filter((k) => k === 'piagam' || Object.keys(t.tandaAirDok[k] ?? {}).length)
  if (![undefined, ...beda].some((k) => setelanTandaAir(t, k).tandaAir)) return ''
  // multiply: tinta tanda air menyatu dengan kertas, sehingga teks hitam di depannya tetap hitam pekat pada kejelasan berapa pun.
  return `.doc,.pp-sheet{position:relative;isolation:isolate}
.doc::before,.pp-sheet::before{content:"";position:absolute;inset:0;z-index:5;pointer-events:none;mix-blend-mode:multiply;-webkit-print-color-adjust:exact;print-color-adjust:exact}
${[undefined, ...beda].map(aturan).join('\n')}
.doc.label-sheet::before{display:none}`
}
