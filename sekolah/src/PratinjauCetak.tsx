// Pratinjau dokumen sebelum dicetak/disimpan. Semua dokumen (rapor, buku induk, BKU, surat, dll.) lewat sini.
// - Cetak: dialog cetak sistem.
// - Simpan PDF: di aplikasi Windows langsung membuat berkas PDF (printToPDF); di browser memakai "Simpan sebagai PDF".
// - Simpan Word: berkas .doc (HTML yang dapat dibuka dan disunting di Microsoft Word / LibreOffice).
// - Simpan ke Arsip: salinan dokumen disimpan terenkripsi di Administrasi TU → Daftar Arsip.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './icons'
import { getSesi } from './security/sesi'
import { HAL_PENDEK, MARGIN } from './kertas'
import { setUkuranKw, UKURAN_KW, useUkuranKw, type UkuranKw } from './kuitansi'
import { put } from './store'
import { Btn, _pasangPrint, toast } from './ui'
import { download, today, uid } from './util'

interface SimasDesktop { simpanPdf?: (nama: string, kiri?: string, polos?: boolean) => Promise<{ ok: boolean; path?: string; batal?: boolean; pesan?: string }> }
const desktop = () => (globalThis as unknown as { simas?: SimasDesktop }).simas

/** Ukuran dan margin satu dokumen: mengikuti kertas di Pengaturan, kecuali dokumen menetapkan ukurannya sendiri (data-ukuran="LxT" mm). */
function halamanDari(d: HTMLElement) {
  const land = d.classList.contains('landscape'), m = land ? MARGIN.lanskap : MARGIN.potret, rs = getComputedStyle(document.documentElement)
  const [w, h] = d.dataset.ukuran?.split('x').map((x) => `${x}mm`) ?? [(rs.getPropertyValue(land ? '--kw-l' : '--kw') || (land ? '297mm' : '210mm')).trim(), (rs.getPropertyValue(land ? '--kh-l' : '--kh') || (land ? '210mm' : '297mm')).trim()]
  const t = Number(d.dataset.tepi)
  return { land, w, h, polos: !!t, m: t ? { y: t, b: t, x: t } : m }
}

const aman = (s: string) => s.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Dokumen Jejak Tumbuh'

/** CSS yang dipakai dokumen, disalin ke berkas Word/arsip agar tampilannya sama. */
function cssDokumen() {
  let out = ''
  for (const sh of Array.from(document.styleSheets)) {
    try { for (const r of Array.from(sh.cssRules)) out += r.cssText + '\n' } catch { /* stylesheet lintas domain */ }
  }
  return out
}

export function htmlDokumen(isi: string, judul: string, word = false) {
  const u = /data-ukuran="(\d+)x(\d+)"(?: data-tepi="(\d+)")?/.exec(isi) // Word membaca ukuran halaman dari bagian bernama
  const halaman = u ? `@page Bagian1{size:${u[1]}mm ${u[2]}mm;margin:${u[3] ?? 15}mm}div.Bagian1{page:Bagian1}` : ''
  const head = word
    ? '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->'
    : '<!doctype html><html lang="id"><head><meta charset="utf-8">'
  return `${head}<title>${judul.replace(/</g, '&lt;')}</title><style>${cssDokumen()}\n:root{--kw:${getComputedStyle(document.documentElement).getPropertyValue('--kw') || '210mm'};--kh:${getComputedStyle(document.documentElement).getPropertyValue('--kh') || '297mm'};--kw-l:${getComputedStyle(document.documentElement).getPropertyValue('--kw-l') || '297mm'};--kh-l:${getComputedStyle(document.documentElement).getPropertyValue('--kh-l') || '210mm'}}\n#print-root{display:block;position:static;background:#fff}.pp-body{padding:0}.doc{margin:0 auto 12px}${halaman}</style></head><body><div id="print-root"><div class="pp-body${u ? ' Bagian1' : ''}">${isi}</div></div></body></html>`
}

/**
 * Memperbesar/memperkecil lembar dengan transform, bukan CSS zoom: zoom menata ulang teks sehingga tinggi baris bergeser
 * dari batas halaman yang sudah dihitung dan baris tabel terbelah. Pembungkusnya menjaga ruang gulir sesuai ukuran tampilan.
 */
function skalakan(out: HTMLElement, z: number) {
  out.querySelectorAll<HTMLElement>('.pp-kertas').forEach((k) => {
    const sh = k.firstElementChild as HTMLElement
    k.style.width = `${parseFloat(sh.style.width) * z}px`; k.style.height = `${parseFloat(sh.style.height) * z}px`
    sh.style.transform = z === 1 ? '' : `scale(${z})`
  })
}

/** Memotong semua .doc di `el` menjadi lembar kertas di `out`, tepat di batas baris/paragraf. */
function susunLembar(el: HTMLElement, out: HTMLElement) {
  out.textContent = ''
  const px = (v: string) => { const t = document.createElement('div'); t.style.cssText = `position:absolute;visibility:hidden;width:${v}`; out.appendChild(t); const w = t.getBoundingClientRect().width; t.remove(); return w }
  const docs = Array.from(el.querySelectorAll<HTMLElement>('.doc:not(.label-sheet)'))
  const lembar: HTMLElement[] = []
  docs.forEach((d) => {
    const { land, w: lebarK, h: tinggiK, m, polos } = halamanDari(d)
    const W = px(lebarK), H = px(tinggiK), mx = px(`${m.x}mm`), my = px(`${m.y}mm`), myb = px(`${m.b}mm`)
    const cw = W - 2 * mx - px('.3mm'), C = H - my - myb
    d.classList.add('pp-sumber'); d.style.width = `${cw}px`
    // Kwitansi harus muat satu lembar: huruf dikecilkan bila isinya panjang.
    const kw = d.querySelector<HTMLElement>('.kw-lembar')
    if (kw) for (let z = 100; z >= 60; z -= 4) { kw.style.fontSize = `${z}%`; if (kw.scrollHeight <= kw.clientHeight + 1) break }
    // Baris judul kolom (semua sel <th>) dijadikan <thead> agar diulang otomatis di halaman berikutnya (cetak & pratinjau)
    d.querySelectorAll('table').forEach((t) => {
      if (t.tHead) return
      const tr = t.rows[0]
      if (tr && tr.cells.length && Array.from(tr.cells).every((c) => c.tagName === 'TH') && t.rows.length > 1) t.createTHead().appendChild(tr)
    })
    // Tabel yang lebih lebar dari kertas dikecilkan agar kolom kanan tidak terpotong (berlaku juga saat dicetak).
    d.querySelectorAll('table').forEach((t) => {
      if (t.parentElement?.closest('table')) return
      t.style.zoom = ''
      const ruang = (t.parentElement ?? d).clientWidth
      // Huruf tidak mengecil persis sebanding, jadi diukur ulang sampai muat.
      for (let i = 0, z = 1; i < 4 && ruang > 0; i++) {
        const lebar = t.getBoundingClientRect().width
        if (lebar <= ruang + 1) break
        z = Math.floor(z * (ruang / lebar) * 1000) / 1000
        t.style.zoom = String(z)
      }
    })
    const tinggi = d.offsetHeight
    const dTop = d.getBoundingClientRect().top
    // Blok yang tidak boleh terbelah (tabel berdampingan, kotak catatan, tanda tangan) dipindah utuh ke halaman berikutnya,
    // kecuali lebih tinggi dari satu halaman.
    const atom = Array.from(d.querySelectorAll<HTMLElement>('.two, .box, .ttd-row, .rapor-akhir, .so-awal, .so-soal, .lk-lembar')).filter((e) => e.getBoundingClientRect().height <= C)
    // Isi sel (tabel kecil, paragraf, butir) bukan tempat memotong selama barisnya muat dalam satu halaman.
    const dalamBaris = (e: HTMLElement) => { for (let b = e.parentElement?.closest('tr'); b && d.contains(b); b = b.parentElement?.closest('tr')) if (b.getBoundingClientRect().height <= C) return true; return false }
    const batas = Array.from(d.querySelectorAll<HTMLElement>('tr, p, li, .box, .ttd-row, .rapor-akhir, .so-awal, .so-soal, .lk-lembar, .two, .kvn, .kvg, .induk-top, .asm-rapor, img, table')).filter((e) => !e.classList.contains('kel') && !atom.some((a) => a !== e && a.contains(e)) && !dalamBaris(e)).map((e) => e.getBoundingClientRect().bottom - dTop).filter((v) => v > 0).sort((x, y) => x - y)
    const tabel = Array.from(d.querySelectorAll<HTMLTableElement>('table')).filter((t) => t.tHead).map((t) => { const r = t.getBoundingClientRect(); return { t, top: r.top - dTop, bottom: r.bottom - dTop, h: t.tHead!.getBoundingClientRect().height } })
    // Baris/paragraf yang lebih tinggi dari satu halaman terpaksa dibelah: potong di sela baris teks, bukan di tengah huruf.
    const sebelumTeks = (limit: number) => {
      const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT), rg = document.createRange(), teks: { a: number; b: number }[] = []
      while (w.nextNode()) { rg.selectNodeContents(w.currentNode); for (const q of Array.from(rg.getClientRects())) teks.push({ a: q.top - dTop, b: q.bottom - dTop }) }
      let e = limit
      for (let i = 0; i < 20; i++) { const kena = teks.filter((q) => q.a < e - 0.5 && q.b > e + 0.5 && q.b - q.a < 200); if (!kena.length) break; e = Math.min(...kena.map((q) => q.a)) }
      return e > limit - 200 ? e : limit
    }
    // Bagian .hal-baru selalu dimulai di lembar baru; `akhir` = batas bawah isi sebelumnya, tanpa jarak kosong di antaranya.
    const mulaiBaru = Array.from(d.querySelectorAll<HTMLElement>('.hal-baru')).map((x) => { const v = x.getBoundingClientRect().top - dTop; return { v, akhir: x.previousElementSibling ? x.previousElementSibling.getBoundingClientRect().bottom - dTop : v } })
    const halamanDoc: { s: number; e: number; hdr?: (typeof tabel)[number] }[] = []
    let a = 0
    while (a < tinggi - 1) {
      // halaman dimulai di tengah tabel: sisakan ruang untuk judul kolom yang diulang
      const hdr = a > 0 ? tabel.filter((x) => x.top < a - 1 && x.bottom > a + 1).pop() : undefined
      const kap = C - (hdr?.h ?? 0) - (polos || kw ? 0 : 3) // cadangan pembulatan: mesin cetak kadang menata isi sedikit lebih tinggi
      const limit = a + kap
      let e = tinggi
      if (tinggi > limit + 1) { const muat = batas.filter((v) => v > a + 20 && v <= limit + 0.5); e = muat.length ? muat[muat.length - 1] : sebelumTeks(limit) }
      const baru = mulaiBaru.find((x) => x.v > a + 1)
      if (baru) e = Math.min(e, baru.v)
      halamanDoc.push({ s: a, e, hdr })
      a = baru && e >= baru.akhir - 0.5 ? baru.v : e // sisa jarak kosong tidak dijadikan lembar tersendiri
    }
    const n = halamanDoc.length
    // Dokumen dicetak setinggi halaman penuh agar latar di halaman terakhir tidak terpotong mengikuti isi (2 mm cadangan agar tidak muncul halaman kosong).
    d.style.setProperty('--tinggi-cetak', `calc(${n * C}px - 2mm)`)
    d.classList.toggle('cetak-pendek', n <= HAL_PENDEK)
    halamanDoc.forEach(({ s: s0, e: e0, hdr }, i) => {
      const lb = document.createElement('div')
      lb.className = `pp-sheet${land ? ' landscape' : ''}`
      lb.style.cssText = `width:${W}px;height:${H}px;padding:${my}px ${mx}px ${myb}px`
      const hh = hdr?.h ?? 0
      const win = document.createElement('div'); win.className = 'pp-win'; const garis = tabel.some((x) => x.top < e0 && x.bottom > e0 + 1) ? 0.5 : 0; win.style.height = `${e0 - s0 + hh + garis}px` // +0,5px: garis bawah baris terakhir
      const kl = document.createElement('div'); kl.className = 'pp-klon'; kl.style.cssText = `top:${hh - s0}px;width:${cw}px`
      const c = d.cloneNode(true) as HTMLElement
      c.classList.remove('pp-sumber'); c.style.cssText = 'width:100%;min-height:0;padding:0;margin:0;box-shadow:none'
      kl.appendChild(c); win.appendChild(kl); lb.appendChild(win)
      if (hdr) {
        // salinan judul kolom tabel yang terpotong, di bagian atas halaman
        const wrap = d.cloneNode(false) as HTMLElement
        wrap.classList.remove('pp-sumber'); wrap.style.cssText = 'position:absolute;left:0;top:0;width:100%;min-height:0;padding:0;margin:0;box-shadow:none;background:#fff;z-index:2'
        const tb = hdr.t.cloneNode(false) as HTMLTableElement
        tb.style.width = `${hdr.t.getBoundingClientRect().width}px`; tb.style.marginLeft = `${hdr.t.getBoundingClientRect().left - d.getBoundingClientRect().left}px`; tb.style.marginTop = '0'; tb.style.marginBottom = '0' // margin bawah ikut berlatar putih dan menutupi baris pertama
        const th = hdr.t.tHead!.cloneNode(true) as HTMLTableSectionElement
        Array.from(hdr.t.tHead!.rows[0].cells).forEach((cell, k) => { (th.rows[0].cells[k] as HTMLElement).style.width = `${cell.getBoundingClientRect().width}px` })
        tb.appendChild(th); wrap.appendChild(tb); win.appendChild(wrap)
        // tinggi judul kolom hasil salinan diukur langsung agar baris pertama tidak terpotong
        out.appendChild(lb); lb.style.visibility = 'hidden'
        const nyata = tb.getBoundingClientRect().height
        lb.remove(); lb.style.visibility = ''
        if (nyata && Math.abs(nyata - hh) > 0.5) { kl.style.top = `${nyata - s0}px`; win.style.height = `${e0 - s0 + nyata + garis}px` }
      }
      // garis penutup + footer: identitas dokumen di kiri, nomor halaman di kanan
      const no = document.createElement('div'); no.className = 'pp-no'; no.style.cssText = `left:${mx}px;right:${mx}px;bottom:${m.b - (land ? 6 : 8)}mm`
      const kiri = document.createElement('span'); kiri.textContent = d.dataset.footer ?? ''
      const kanan = document.createElement('span'); kanan.textContent = `Halaman ${i + 1} dari ${n}`
      no.append(kiri, kanan)
      if (!polos) lb.appendChild(no)
      lembar.push(lb)
    })
  })
  lembar.forEach((l) => { const k = document.createElement('div'); k.className = 'pp-kertas'; k.appendChild(l); out.appendChild(k) })
}

/** Dokumen di dalam halaman aplikasi, ditampilkan per lembar kertas persis seperti hasil cetak. */
export function LembarKertas({ children }: { children: ReactNode }) {
  const asal = useRef<HTMLDivElement>(null), salinan = useRef<HTMLDivElement>(null), out = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const o = out.current!, wadah = o.parentElement!
    let batal = false
    const skala = () => { const sh = o.querySelector<HTMLElement>('.pp-sheet'); if (sh) skalakan(o, Math.max(0.25, Math.min(1, (wadah.clientWidth - 24) / parseFloat(sh.style.width)))) }
    // Disusun dari salinan, karena penyusunan memindahkan baris judul tabel yang dikelola React.
    const susun = () => { if (batal) return; salinan.current!.innerHTML = asal.current!.innerHTML; susunLembar(salinan.current!, o); salinan.current!.textContent = ''; skala() }
    susun(); document.fonts?.ready.then(susun).catch(() => undefined)
    const ro = new ResizeObserver(skala); ro.observe(wadah)
    return () => { batal = true; ro.disconnect() }
  })
  return <div className="doc-preview"><div ref={asal} className="pp-asal" aria-hidden>{children}</div><div ref={salinan} className="pp-asal" aria-hidden /><div ref={out} className="pp-halaman" /></div>
}

const batasZoom = (z: number) => Math.max(0.25, Math.min(3, z))

export function PrintHost() {
  const [node, setNode] = useState<ReactNode>(null)
  const [sibuk, setSibuk] = useState(false)
  const ukuranKw = useUkuranKw()
  const [adaKw, setAdaKw] = useState(false)
  const body = useRef<HTMLDivElement>(null)
  const halaman = useRef<HTMLDivElement>(null)
  // Zoom pratinjau: angka (1 = 100%), 'auto' = 100% atau lebih kecil bila jendela sempit, atau 'lebar' / 'halaman' = muat ke layar. Lihat skalakan().
  const [zm, setZm] = useState<'auto' | 'lebar' | 'halaman' | number>('auto')
  const [persen, setPersen] = useState(100)
  const zKini = useRef(1)
  const zmRef = useRef(zm); zmRef.current = zm
  const terapkan = () => {
    const out = halaman.current, root = document.getElementById('print-root')
    if (!out || !root) return
    const zLama = zKini.current, atas = root.scrollTop
    const m = zmRef.current
    let z = typeof m === 'number' ? m : 1
    const sh = out.querySelector<HTMLElement>('.pp-sheet')
    if (sh && typeof m !== 'number') {
      const W = parseFloat(sh.style.width), H = parseFloat(sh.style.height), bar = root.querySelector<HTMLElement>('.pp-bar')?.offsetHeight ?? 0
      const zl = (root.clientWidth - 48) / W
      z = m === 'auto' ? Math.min(1, zl) : m === 'lebar' ? zl : Math.min(zl, (root.clientHeight - bar - 62) / H)
    }
    z = batasZoom(z)
    skalakan(out, z); zKini.current = z
    if (z !== zLama) root.scrollTop = atas * (z / zLama) // tetap di bagian dokumen yang sama saat zoom berubah
    setPersen(Math.round(z * 100))
  }
  const terapkanRef = useRef(terapkan); terapkanRef.current = terapkan
  /** Titik dokumen (lembar + letak di dalamnya) yang sedang berada di posisi layar x, y. */
  const titikDi = (x: number, y: number) => {
    const semua = Array.from(halaman.current?.querySelectorAll<HTMLElement>('.pp-kertas') ?? [])
    const k = semua.find((e) => e.getBoundingClientRect().bottom >= y) ?? semua[semua.length - 1]
    if (!k) return null
    const b = k.getBoundingClientRect()
    return { k, fx: (x - b.left) / b.width, fy: (y - b.top) / b.height }
  }
  /** Zoom ke z dengan titik dokumen itu tetap (atau berpindah) di posisi layar x, y. */
  const zoomKe = (z: number, titik: ReturnType<typeof titikDi>, x: number, y: number) => {
    const root = document.getElementById('print-root')
    if (!root || !halaman.current || !titik) return
    z = batasZoom(z)
    skalakan(halaman.current, z); zKini.current = z
    const b = titik.k.getBoundingClientRect()
    root.scrollLeft += b.left + titik.fx * b.width - x
    root.scrollTop += b.top + titik.fy * b.height - y
    setPersen(Math.round(z * 100)); setZm(z)
  }
  const ubahZoom = (d: number) => {
    const x = window.innerWidth / 2, y = window.innerHeight / 2
    zoomKe(Math.round((zKini.current + d) * 10) / 10, titikDi(x, y), x, y)
  }
  useEffect(() => { terapkanRef.current() }, [zm, node])
  useEffect(() => { setAdaKw(!!body.current?.querySelector('.doc[data-ukuran]:not(.pg-doc)')) }, [node])
  useEffect(() => { _pasangPrint((n) => setNode(n)) }, [])
  useEffect(() => {
    if (!node) return
    const root = document.getElementById('print-root')
    root?.setAttribute('tabindex', '-1'); root?.focus({ preventScroll: true }) // fokus ke pratinjau agar tombol keyboard menggulir dokumen, bukan halaman di belakangnya
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return setNode(null)
      const tg = e.target as HTMLElement | null
      if (!root || tg?.closest('input,textarea,select,[contenteditable],button')) return
      const h = root.clientHeight
      const d = { ArrowDown: 60, ArrowUp: -60, PageDown: h * 0.9, PageUp: -h * 0.9, ' ': e.shiftKey ? -h * 0.9 : h * 0.9 }[e.key as string]
      if (d !== undefined) { root.scrollBy({ top: d }); e.preventDefault() }
      else if (e.key === 'Home') { root.scrollTo({ top: 0 }); e.preventDefault() }
      else if (e.key === 'End') { root.scrollTo({ top: root.scrollHeight }); e.preventDefault() }
    }
    const kz = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return
      if (e.key === '+' || e.key === '=') { e.preventDefault(); ubahZoom(0.1) }
      else if (e.key === '-') { e.preventDefault(); ubahZoom(-0.1) }
      else if (e.key === '0') { e.preventDefault(); setZm(1) }
    }
    // Ctrl + roda mouse; cubitan di touchpad juga datang sebagai wheel + ctrlKey dengan langkah yang jauh lebih kecil.
    const roda = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const d = Math.max(-12, Math.min(12, e.deltaMode ? e.deltaY * 16 : e.deltaY))
      zoomKe(zKini.current * Math.exp(-d * 0.01), titikDi(e.clientX, e.clientY), e.clientX, e.clientY)
    }
    // Cubit dua jari: selama jari bergerak hanya digambar dengan transform (ringan di HP), ukuran lembar diterapkan saat jari diangkat.
    let cubit: { jarak: number; x0: number; y0: number; x: number; y: number; z: number; titik: ReturnType<typeof titikDi> } | null = null
    const ukurJari = (t: TouchList) => ({ jarak: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 })
    const jariTurun = (e: TouchEvent) => {
      if (e.touches.length !== 2 || cubit || !halaman.current) return
      const u = ukurJari(e.touches), b = halaman.current.getBoundingClientRect()
      cubit = { ...u, x0: u.x, y0: u.y, z: zKini.current, titik: titikDi(u.x, u.y) }
      halaman.current.style.transformOrigin = `${u.x - b.left}px ${u.y - b.top}px`
    }
    const jariGeser = (e: TouchEvent) => {
      if (!cubit || e.touches.length !== 2 || !halaman.current) return
      if (e.cancelable) e.preventDefault()
      const u = ukurJari(e.touches)
      cubit.x = u.x; cubit.y = u.y; cubit.z = batasZoom(zKini.current * u.jarak / Math.max(1, cubit.jarak))
      halaman.current.style.transform = `translate(${u.x - cubit.x0}px, ${u.y - cubit.y0}px) scale(${cubit.z / zKini.current})`
      setPersen(Math.round(cubit.z * 100))
    }
    const jariAngkat = (e: TouchEvent) => {
      if (!cubit || e.touches.length >= 2) return
      const c = cubit; cubit = null
      if (halaman.current) { halaman.current.style.transform = ''; halaman.current.style.transformOrigin = '' }
      zoomKe(c.z, c.titik, c.x, c.y)
    }
    const ubahUkuran = () => { root?.style.setProperty('--pp-w', `${root.clientWidth}px`); if (typeof zmRef.current !== 'number') terapkanRef.current() }
    ubahUkuran()
    window.addEventListener('keydown', k); window.addEventListener('keydown', kz); window.addEventListener('resize', ubahUkuran)
    root?.addEventListener('wheel', roda, { passive: false })
    root?.addEventListener('touchstart', jariTurun, { passive: true }); root?.addEventListener('touchmove', jariGeser, { passive: false })
    root?.addEventListener('touchend', jariAngkat); root?.addEventListener('touchcancel', jariAngkat)
    document.body.classList.add('pratinjau')
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('keydown', kz); window.removeEventListener('resize', ubahUkuran); root?.removeEventListener('wheel', roda); root?.removeEventListener('touchstart', jariTurun); root?.removeEventListener('touchmove', jariGeser); root?.removeEventListener('touchend', jariAngkat); root?.removeEventListener('touchcancel', jariAngkat); document.body.classList.remove('pratinjau') }
  }, [node])

  // Pratinjau berupa lembar-lembar kertas sesuai ukuran terpilih: isi dokumen dipotong per halaman di batas baris/paragraf
  // (bukan di tengah teks), lengkap dengan margin, nomor halaman, dan tanda air di tiap lembar.
  useEffect(() => {
    const el = body.current, out = halaman.current
    if (!node || !el || !out) return
    const susun = () => {
      // Selama disusun ulang isinya sempat kosong; posisi gulir disimpan agar tidak meloncat ke atas.
      const root = document.getElementById('print-root'), posisi = root?.scrollTop ?? 0
      susunLembar(el, out)
      skalakan(out, zKini.current)
      if (root) root.scrollTop = posisi
      terapkanRef.current()
    }
    susun()
    document.fonts?.ready.then(susun).catch(() => undefined)
    // Susun ulang hanya bila ukuran dokumen benar-benar berubah: ResizeObserver selalu terpicu sekali saat mulai mengamati.
    const ukuran = () => Array.from(el.querySelectorAll<HTMLElement>('.doc')).map((d) => `${d.offsetWidth}x${d.offsetHeight}`).join()
    let terakhir = ukuran()
    const ro = new ResizeObserver(() => { if (ukuran() === terakhir) return; susun(); terakhir = ukuran() })
    el.querySelectorAll('.doc').forEach((d) => ro.observe(d))
    return () => ro.disconnect()
  }, [node, ukuranKw])

  // Cetak: garis + footer lewat kotak margin @page (browser modern). Tiap dokumen punya halaman bernama sendiri agar teks kirinya berbeda.
  useEffect(() => {
    const el = body.current
    if (!node || !el) return
    const q = (t: string) => t.replace(/[\\"]/g, ' ').replace(/[\r\n]+/g, ' ')
    let css = ''
    el.querySelectorAll<HTMLElement>('.doc:not(.label-sheet)').forEach((d, i) => {
      const { w, h, m, polos } = halamanDari(d)
      d.setAttribute('data-pf', String(i))
      const kotak = 'font: 8.5pt/1.2 sans-serif; color: #333; border-top: 0.3mm solid #333; padding-top: 1mm; vertical-align: top;'
      css += `.doc[data-pf="${i}"] { page: pf${i}; counter-reset: page 1; } @page pf${i} { size: ${w} ${h}; margin: ${m.y}mm ${m.x}mm ${m.b}mm; ${polos ? '' : `@bottom-left { content: "${q(d.dataset.footer ?? '')}"; ${kotak} } @bottom-right { content: "Halaman " counter(page); ${kotak} }`} }\n`
    })
    let st = document.getElementById('simas-footer-cetak')
    if (!st) { st = document.createElement('style'); st.id = 'simas-footer-cetak'; document.head.appendChild(st) }
    st.textContent = css
    return () => { st?.remove() }
  }, [node, ukuranKw])

  const judul = () => aman(body.current?.querySelector('.doc-title')?.textContent ?? body.current?.querySelector('h1')?.textContent ?? 'Dokumen Jejak Tumbuh')
  const namaBerkas = () => `${judul()} ${today()}`
  const isi = () => {
    const c = body.current?.cloneNode(true) as HTMLElement | undefined
    c?.querySelectorAll<HTMLElement>('.pp-sumber').forEach((e) => { e.classList.remove('pp-sumber'); e.style.removeProperty('width') })
    return c?.innerHTML ?? ''
  }

  const cetak = () => { try { window.print() } catch { toast('Cetak tidak tersedia di tampilan ini. Gunakan Simpan Word atau buka aplikasi di browser/Windows.') } }
  const simpanPdf = async () => {
    const d = desktop()
    if (d?.simpanPdf) {
      setSibuk(true)
      try {
        const kiriSet = new Set(Array.from(body.current?.querySelectorAll<HTMLElement>('.doc[data-footer]') ?? []).map((x) => x.dataset.footer ?? ''))
        const r = await d.simpanPdf(`${namaBerkas()}.pdf`, kiriSet.size === 1 ? [...kiriSet][0] : '', !!body.current?.querySelector('.doc[data-tepi]'))
        if (r.ok) toast(`PDF disimpan: ${r.path}`)
        else if (!r.batal) toast(r.pesan ?? 'Gagal menyimpan PDF')
      } finally { setSibuk(false) }
      return
    }
    toast('Pada dialog cetak, pilih tujuan "Simpan sebagai PDF" / "Microsoft Print to PDF".')
    setTimeout(cetak, 600)
  }
  const simpanWord = () => {
    download(`${namaBerkas()}.doc`, '﻿' + htmlDokumen(isi(), judul(), true), 'application/msword')
    toast('Berkas Word (.doc) diunduh')
  }
  const simpanArsip = async () => {
    const html = htmlDokumen(isi(), judul())
    const data = `data:text/html;charset=utf-8;base64,${btoa(unescape(encodeURIComponent(html)))}`
    await put('arsip', {
      id: uid(), register: 'arsip', dibuat: new Date().toISOString(), oleh: getSesi()?.akun.username,
      data: { tanggal: today(), nama: judul(), kategori: 'Lainnya', lokasi: 'Arsip digital Jejak Tumbuh', retensi: 'Aktif 2 th' },
      lampiran: [{ nama: `${namaBerkas()}.html`, ukuran: html.length, tipe: 'text/html', data }],
    })
    toast('Dokumen disimpan ke Administrasi TU → Daftar Arsip')
  }

  return createPortal(
    <div id="print-root" className={node ? 'open' : ''} role={node ? 'dialog' : undefined} aria-label="Pratinjau dokumen">
      {node && (
        <div className="pp-bar no-print">
          <b className="pp-judul"><Icon name="print" size={18} /> Pratinjau dokumen</b>
          <div className="pp-aksi">
            {adaKw && <select className="pp-ukuran" aria-label="Ukuran kwitansi" value={ukuranKw} onChange={(e) => setUkuranKw(e.target.value as UkuranKw)}>{Object.entries(UKURAN_KW).map(([v, u]) => <option key={v} value={v}>{u.nama}</option>)}</select>}
            <Btn kind="ghost" onClick={() => ubahZoom(-0.1)} title="Perkecil (Ctrl −)">−</Btn>
            <Btn kind="ghost" onClick={() => setZm(1)} title="Ukuran asli (Ctrl 0). Zoom juga bisa dengan Ctrl + roda mouse atau cubit dua jari.">{persen}%</Btn>
            <Btn kind="ghost" onClick={() => ubahZoom(0.1)} title="Perbesar (Ctrl +)">+</Btn>
            <Btn kind="ghost" onClick={() => setZm('lebar')}>Fit lebar</Btn>
            <Btn kind="ghost" onClick={() => setZm('halaman')}>Fit halaman</Btn>
            <Btn icon="print" kind="primary" onClick={cetak}>Cetak</Btn>
            <Btn icon="download" onClick={simpanPdf} disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan PDF'}</Btn>
            <Btn icon="download" onClick={simpanWord}>Simpan Word</Btn>
            <Btn icon="induk" onClick={simpanArsip}>Simpan ke Arsip</Btn>
            <Btn icon="close" kind="ghost" onClick={() => setNode(null)}>Tutup</Btn>
          </div>
        </div>
      )}
      <div className="pp-body" ref={body}>{node}</div>
      <div className="pp-halaman no-print" ref={halaman} />
    </div>,
    document.body,
  )
}
