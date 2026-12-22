import { latarPerHalaman, MARGIN } from './kertas'
import type { CSSProperties, ReactNode } from 'react'
import { Icon } from './icons'
import type { Sekolah, TampilanSetting } from './types'

export const TAMPILAN_DEFAULT: Required<TampilanSetting> = {
  logoUkuran: 42, logoBentuk: 'sudut', logoLatar: 'putih', logoBingkai: false, logoBayangan: false, logoIsi: 'contain',
  logoZoom: 100, logoGeserX: 0, logoGeserY: 0, namaUkuran: 17, tampilLegalitas: true, tampilNama: true,
  dokFont: 'times', dokUkuran: 11.5, dokJarak: 135, tandaAir: true, tandaAirUkuran: 55, tandaAirOpasitas: 18,
  pengamanRapor: false, pengamanKuitansi: false, pengamanWarna: 'hijau', pengamanOpasitas: 40, appFont: 'segoe', appUkuran: 14,
  appNama: 'SIMAS', appSub: 'Administrasi Sekolah', appLogo: '', appLogoUkuran: 48, appLogoBentuk: 'sudut', appLogoLatar: 'kuning',
  appNamaUkuran: 19, appSubUkuran: 11, appNamaFont: 'segoe', appNamaTebal: true, appNamaWarna: '', appNamaSpasi: 2,
  appTampilSub: true, appTampilVersi: true, appTampilLampu: true,
  tema: 'sekolah', temaPilih: false, temaAksen: '', temaSudut: -1, temaBayangan: 'tema', temaSidebar: 'tema', temaLatar: '',
  headerMode: 'tema', headerWarna1: '#0c2537', headerWarna2: '#1e3a8a', headerSudut: 100, headerGambar: '', headerRedam: 35, headerTeks: 'auto', headerGaris: 'tema',
}
export const tampilanDari = (s: Pick<Sekolah, 'tampilan'>): Required<TampilanSetting> => {
  const t = { ...TAMPILAN_DEFAULT, ...Object.fromEntries(Object.entries(s.tampilan ?? {}).filter(([, v]) => v !== undefined)) }
  // 'modern' dulu tersimpan sebagai bawaan, bukan pilihan: ikut tema Sekolah sampai pengguna memilih sendiri.
  return t.tema === 'modern' && !t.temaPilih ? { ...t, tema: 'sekolah' } : t
}

/** Logo sekolah dengan kustomisasi ukuran, bentuk, latar, bingkai, zoom, dan geser. */
export function LogoSekolah({ logo, t }: { logo?: string; t: Required<TampilanSetting> }) {
  const radius = t.logoBentuk === 'lingkaran' ? '50%' : t.logoBentuk === 'kotak' ? 0 : t.logoBentuk === 'tanpa' ? 6 : Math.round(t.logoUkuran * 0.2)
  const latar = t.logoBentuk === 'tanpa' || t.logoLatar === 'transparan' ? 'transparent' : t.logoLatar === 'kaca' ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.95)'
  const st: CSSProperties = {
    width: t.logoUkuran, height: t.logoUkuran, borderRadius: radius, background: latar,
    border: t.logoBingkai ? '2px solid rgba(255,255,255,0.85)' : undefined,
    boxShadow: t.logoBayangan ? '0 4px 14px rgba(0,0,0,0.35)' : undefined,
  }
  return (
    <span className="logo-sk" style={st}>
      {logo
        ? <img src={logo} alt="" draggable={false} style={{ objectFit: t.logoIsi, transform: `translate(${t.logoGeserX}%, ${t.logoGeserY}%) scale(${t.logoZoom / 100})`, padding: t.logoBentuk === 'tanpa' || t.logoIsi === 'cover' ? 0 : '8%' }} />
        : <Icon name="school" size={Math.round(t.logoUkuran * 0.5)} />}
    </span>
  )
}

export const VERSI_APP = 'v0.4'

/** Nama + logo aplikasi (pojok kiri atas); `bawah` ditampilkan tepat di bawahnya (mis. lampu status koneksi). */
export function BrandApp({ t, bawah }: { t: Required<TampilanSetting>; bawah?: ReactNode }) {
  const r = t.appLogoBentuk === 'lingkaran' ? '50%' : t.appLogoBentuk === 'kotak' ? 0 : t.appLogoBentuk === 'tanpa' ? 4 : Math.round(t.appLogoUkuran * 0.28)
  const latar = t.appLogoBentuk === 'tanpa' || t.appLogoLatar === 'transparan' ? 'transparent' : t.appLogoLatar === 'putih' ? '#fff' : t.appLogoLatar === 'kaca' ? 'rgba(255,255,255,.22)' : '#fbbf24'
  const sub = [t.appTampilSub ? t.appSub : '', t.appTampilVersi ? VERSI_APP : ''].filter(Boolean).join(' · ')
  return (
    <div className="brand brand-app">
      <div className="brand-row">
        <span className="brand-mark" style={{ width: t.appLogoUkuran, height: t.appLogoUkuran, borderRadius: r, background: latar }}>
          {t.appLogo ? <img src={t.appLogo} alt="" draggable={false} /> : <Icon name="school" size={Math.round(t.appLogoUkuran * 0.6)} />}
        </span>
        <div className="brand-teks">
          <b style={{ fontSize: t.appNamaUkuran, fontFamily: (FONT_APP[t.appNamaFont] ?? FONT_APP.segoe).css, fontWeight: t.appNamaTebal ? 800 : 500, color: t.appNamaWarna || undefined, letterSpacing: t.appNamaSpasi * 0.5 }}>{t.appNama || 'SIMAS'}</b>
          {sub && <span className="brand-sub" style={{ fontSize: t.appSubUkuran, fontFamily: (FONT_APP[t.appNamaFont] ?? FONT_APP.segoe).css }}>{sub}</span>}
          {bawah}
        </div>
      </div>
    </div>
  )
}
/** Tinggi minimal bilah atas agar identitas aplikasi (logo/nama + lampu) tidak terpotong. */
export const tinggiBrand = (t: Required<TampilanSetting>) => Math.max(t.appLogoUkuran, Math.round(t.appNamaUkuran * 1.05 + (t.appTampilSub || t.appTampilVersi ? t.appSubUkuran * 1.35 : 0) + (t.appTampilLampu ? 15 : 0))) + 14

export const FONT_DOK: Record<string, { nama: string; css: string }> = {
  times: { nama: 'Times New Roman (resmi, serif)', css: "'Times New Roman', Times, 'Liberation Serif', serif" },
  cambria: { nama: 'Cambria (serif modern)', css: "Cambria, Georgia, 'Times New Roman', serif" },
  georgia: { nama: 'Georgia (serif mudah dibaca)', css: "Georgia, 'Times New Roman', serif" },
  arial: { nama: 'Arial (sans-serif standar)', css: "Arial, Helvetica, 'Liberation Sans', sans-serif" },
  calibri: { nama: 'Calibri (sans-serif ringkas)', css: "Calibri, Carlito, 'Segoe UI', Arial, sans-serif" },
  tahoma: { nama: 'Tahoma (sans-serif jelas)', css: "Tahoma, Verdana, 'Segoe UI', sans-serif" },
  verdana: { nama: 'Verdana (lebar, besar)', css: "Verdana, Tahoma, 'Segoe UI', sans-serif" },
  bookman: { nama: 'Book Antiqua (klasik)', css: "'Book Antiqua', Palatino, 'Palatino Linotype', Georgia, serif" },
}
export const FONT_APP: Record<string, { nama: string; css: string }> = {
  segoe: { nama: 'Segoe UI / bawaan sistem', css: "'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif" },
  arial: { nama: 'Arial', css: "Arial, Helvetica, sans-serif" },
  calibri: { nama: 'Calibri', css: "Calibri, Carlito, 'Segoe UI', Arial, sans-serif" },
  tahoma: { nama: 'Tahoma', css: "Tahoma, Verdana, sans-serif" },
  verdana: { nama: 'Verdana', css: "Verdana, Tahoma, sans-serif" },
  georgia: { nama: 'Georgia (serif)', css: "Georgia, 'Times New Roman', serif" },
}

/** Terapkan pengaturan huruf sebagai variabel CSS global (dokumen cetak & aplikasi). */
export function terapkanHuruf(t: Required<TampilanSetting>, el: HTMLElement = document.documentElement) {
  el.style.setProperty('--doc-font', (FONT_DOK[t.dokFont] ?? FONT_DOK.times).css)
  el.style.setProperty('--doc-size', `${t.dokUkuran}pt`)
  el.style.setProperty('--doc-line', String(t.dokJarak / 100))
  el.style.setProperty('--app-font', (FONT_APP[t.appFont] ?? FONT_APP.segoe).css)
  el.style.setProperty('--app-size', `${t.appUkuran}px`)
}

/** Pertajam tepi (unsharp mask) data RGBA di tempat. Warna dihitung berbobot alfa agar tepi transparan tidak menggelap. */
export function tajamkan(d: Uint8ClampedArray, w: number, h: number, jari: number, kuat: number) {
  const n = w * h, asli = new Float32Array(n), kabur = new Float32Array(n), sem = new Float32Array(n)
  const rata = (src: Float32Array, out: Float32Array, langkah: number, panjang: number, baris: number, antar: number) => {
    for (let b = 0; b < baris; b++) {
      const o = b * antar, di = (i: number) => src[o + Math.max(0, Math.min(panjang - 1, i)) * langkah]
      let jml = 0
      for (let i = -jari; i <= jari; i++) jml += di(i)
      for (let i = 0; i < panjang; i++) { out[o + i * langkah] = jml / (2 * jari + 1); jml += di(i + jari + 1) - di(i - jari) }
    }
  }
  const buram = () => { rata(asli, sem, 1, w, h, w); rata(sem, kabur, w, h, w, 1) }
  const alfa = new Float32Array(n), alfaBaru = new Float32Array(n)
  for (let i = 0; i < n; i++) asli[i] = alfa[i] = d[i * 4 + 3] / 255
  buram()
  for (let i = 0; i < n; i++) alfaBaru[i] = Math.max(0, Math.min(1, alfa[i] + kuat * (alfa[i] - kabur[i])))
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < n; i++) asli[i] = d[i * 4 + k] * alfa[i] + 255 * (1 - alfa[i]) // di atas kertas putih
    buram()
    for (let i = 0; i < n; i++) {
      const v = asli[i] + kuat * (asli[i] - kabur[i])
      d[i * 4 + k] = alfaBaru[i] > 0.004 ? (v - 255 * (1 - alfaBaru[i])) / alfaBaru[i] : 255
    }
  }
  for (let i = 0; i < n; i++) d[i * 4 + 3] = alfaBaru[i] * 255
}

/** Putih menjadi bening, warna lain menjadi tinta murni: tampilan di kertas putih sama, tetapi teks di baliknya tidak memudar.
 *  Perlu selain mix-blend-mode karena mode campuran tidak selalu ikut ke PDF/printer. */
export function putihJadiBening(d: Uint8ClampedArray) {
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] / 255
    const r = d[i] * a + 255 * (1 - a), g = d[i + 1] * a + 255 * (1 - a), b = d[i + 2] * a + 255 * (1 - a)
    const t = 1 - Math.min(r, g, b) / 255
    if (t < 0.012) { d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = 0; continue }
    d[i] = (r - 255 * (1 - t)) / t; d[i + 1] = (g - 255 * (1 - t)) / t; d[i + 2] = (b - 255 * (1 - t)) / t; d[i + 3] = t * 255
  }
}

const SISI_TANDA_AIR = 1400 // piksel; ± 300 dpi pada ukuran bawaan di kertas A4
const BATAS_URL = 290_000 // Chromium membuang nilai var() di atas ± 2 MB; gambar ini dipakai HAL_PENDEK kali dalam satu nilai (latarPerHalaman)
let siap: { logo: string; hasil: Promise<{ url: string; rasio: number } | null> } | undefined
/** Logo resolusi tinggi dengan tepi dipertajam untuk tanda air. Hasil disimpan selama logonya sama. */
export function gambarTandaAir(logo: string) {
  if (siap?.logo === logo) return siap.hasil
  const hasil = (async () => {
    const im = new Image()
    im.src = logo
    try { await im.decode() } catch { return null }
    if (!im.naturalWidth || !im.naturalHeight) return null
    const s = SISI_TANDA_AIR / Math.max(im.naturalWidth, im.naturalHeight)
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s))
    const g = c.getContext('2d')!
    g.imageSmoothingQuality = 'high'
    g.drawImage(im, 0, 0, c.width, c.height)
    const px = g.getImageData(0, 0, c.width, c.height)
    tajamkan(px.data, c.width, c.height, Math.max(1, Math.min(6, Math.round(s))), s > 1.2 ? 1.4 : 0.6) // logo kecil yang diperbesar perlu lebih kuat
    putihJadiBening(px.data)
    g.putImageData(px, 0, 0)
    let url = c.toDataURL('image/webp', 0.92)
    for (let k = 0.85; url.length > BATAS_URL && k > 0.3; k *= 0.85) {
      const kecil = document.createElement('canvas')
      kecil.width = Math.max(1, Math.round(c.width * k)); kecil.height = Math.max(1, Math.round(c.height * k))
      const kg = kecil.getContext('2d')!
      kg.imageSmoothingQuality = 'high'
      kg.drawImage(c, 0, 0, kecil.width, kecil.height)
      url = kecil.toDataURL('image/webp', 0.9)
    }
    return { url, rasio: c.width / c.height }
  })()
  siap = { logo, hasil }
  return hasil
}

let urutan = 0
/** Pasang tanda air logo sekolah di belakang semua dokumen cetak (.doc): ukuran proporsional lebar kertas, diulang tiap halaman. */
export async function terapkanTandaAir(logo: string | undefined, on: boolean, ukuran: number, opasitas: number, kertas: { w: number; h: number } = { w: 210, h: 297 }) {
  let st = document.getElementById('simas-tanda-air') as HTMLStyleElement | null
  if (!st) { st = document.createElement('style'); st.id = 'simas-tanda-air'; document.head.appendChild(st) }
  if (!on || !logo || !logo.startsWith('data:image/')) { urutan++; st.textContent = ''; return }
  const giliran = ++urutan
  const g = await gambarTandaAir(logo)
  if (giliran !== urutan) return // pengaturan sudah berubah lagi selama gambar disiapkan
  if (!g) { st.textContent = ''; return }
  const { url, rasio } = g
  const ubin = (w: number, h: number, ukur = ukuran) => {
    // kotak logo = persen dari sisi pendek kertas, rasio gambar dipertahankan, di tengah halaman
    const maks = Math.min(w, h) * (ukur / 100)
    const lw = rasio >= 1 ? maks : maks * rasio, lh = rasio >= 1 ? maks / rasio : maks
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><image href="${url}" x="${(w - lw) / 2}" y="${(h - lh) / 2}" width="${lw}" height="${lh}" opacity="${opasitas / 100}" preserveAspectRatio="xMidYMid meet"/></svg>`
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
  }
  const { w, h } = kertas
  const cetakP = { w: w - 2 * MARGIN.potret.x, h: h - MARGIN.potret.y - MARGIN.potret.b }
  const cetakL = { w: h - 2 * MARGIN.lanskap.x, h: w - MARGIN.lanskap.y - MARGIN.lanskap.b }
  // Lembar kwitansi pendek (UKURAN_KW): persen yang sama dari sisi 10 cm terlalu kecil, jadi diperbesar sebatas lembar.
  const kw = (w: number, h: number) => `background:${ubin(w, h, Math.min(80, ukuran * 1.15))} 0 0/${w}mm ${h}mm no-repeat`
  const bg = (d: { w: number; h: number }, o: string) => `background:${ubin(d.w, d.h)} ${o}/${d.w}mm ${d.h}mm repeat-y`
  // Layar/pratinjau: satu halaman penuh per ubin. Cetak: isi halaman (tanpa margin), sehingga logo tepat di tengah tiap halaman fisik.
  // multiply: tinta tanda air menyatu dengan kertas, sehingga teks hitam di depannya tetap hitam pekat pada opasitas berapa pun.
  // Kejelasan ditulis di dalam SVG agar ikut ke berkas arsip dan Word.
  st.textContent = `.doc,.pp-sheet{position:relative;isolation:isolate}
.doc::before,.pp-sheet::before{content:"";position:absolute;inset:0;z-index:5;pointer-events:none;mix-blend-mode:multiply;${bg({ w, h }, '50% 0')};-webkit-print-color-adjust:exact;print-color-adjust:exact}
.doc.landscape::before,.pp-sheet.landscape::before{${bg({ w: h, h: w }, '50% 0')}}
.doc.label-sheet::before{display:none}
.doc.kw-asli::before{${kw(198, 87.5)}}.pp-sheet:has(.kw-asli)::before{${kw(210, 100)}}
@media print{.doc::before{${bg(cetakP, '0 0')}}.doc.landscape::before{${bg(cetakL, '0 0')}}.doc.cetak-pendek::before{--ta:${ubin(cetakP.w, cetakP.h)};background:${latarPerHalaman('var(--ta)', cetakP.w, cetakP.h)}}.doc.landscape.cetak-pendek::before{--ta:${ubin(cetakL.w, cetakL.h)};background:${latarPerHalaman('var(--ta)', cetakL.w, cetakL.h)}}.doc.kw-asli.kw-asli::before{${kw(198, 87.5)}}}`
}
