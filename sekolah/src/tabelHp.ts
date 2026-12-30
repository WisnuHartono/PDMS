/** Di HP, tabel daftar tampil sebagai kartu berlabel dan tabel isian tetap tabel dengan kolom nama menempel.
 *  Label diambil dari kepala tabel, jadi halaman tidak perlu menulisnya dua kali. Tampilannya ada di styles.css ([data-hp]). */
export type Baris = { teks: string; isian: number; tebal: boolean; gabung: boolean }[]

/** 'kartu' untuk daftar, 'geser' untuk tabel isian atau tabel lebar, undefined bila tabel sudah muat. */
export function modeTabel(kepala: string[], isi: Baris[], kepalaBerisi = false): 'kartu' | 'geser' | undefined {
  if (kepala.length < 4) return undefined
  if (kepalaBerisi || kepala.length > 13) return 'geser'
  const contoh = isi.filter((b) => b.length === kepala.length).slice(0, 5)
  return contoh.some((b) => b.filter((s) => s.isian).length > 2) ? 'geser' : 'kartu'
}

/** Kolom yang menjadi judul kartu: kolom nama, lalu kolom bercetak tebal, lalu kolom pertama selain nomor. */
export function kolomJudul(kepala: string[], isi: Baris[]): number {
  const nama = kepala.findIndex((k) => /^(nama|judul|topik|rombel|kegiatan|uraian|ajuan)\b/i.test(k))
  if (nama >= 0) return nama
  const tebal = isi[0]?.findIndex((s) => s.tebal) ?? -1
  return tebal >= 0 ? tebal : Math.max(0, kepala.findIndex((k) => k && !NOMOR.test(k)))
}
export const NOMOR = /^(no|urut)\.?$/i

const KOSONG = /^[-–—\s]*$/
const pasang = (e: Element, a: string, v: string | false) => { if (v === false) { if (e.hasAttribute(a)) e.removeAttribute(a) } else if (e.getAttribute(a) !== v) e.setAttribute(a, v) }

function atur(t: HTMLTableElement) {
  const kep = t.tHead?.rows
  if (!kep?.length || kep.length > 1 || [...kep[0].cells].some((c) => c.colSpan > 1)) return pasang(t, 'data-hp', kep && kep.length > 1 ? 'geser' : false)
  const kepala = [...kep[0].cells].map((c) => c.textContent?.trim() ?? '')
  const baris = [...t.tBodies].flatMap((b) => [...b.rows])
  const isi: Baris[] = baris.slice(0, 5).map((r) => [...r.cells].map((c) => ({ teks: c.textContent ?? '', isian: c.querySelectorAll('input,select,textarea').length, tebal: !!c.querySelector('b'), gabung: c.colSpan > 1 })))
  const mode = modeTabel(kepala, isi, !!kep[0].querySelector('input,button,select'))
  pasang(t, 'data-hp', mode ?? false)
  if (!mode) return
  const judul = kolomJudul(kepala, isi)
  pasang(kep[0].cells[judul], 'data-u', '')
  ;[...kep[0].cells].forEach((c, i) => pasang(c, 'data-nomor', NOMOR.test(kepala[i]) && ''))
  for (const r of baris) {
    const penuh = r.cells.length === kepala.length
    let n = 0
    ;[...r.cells].forEach((c, i) => {
      const alat = !!c.querySelector('input,select,textarea,button,svg,img,.vld')
      const kosong = !alat && KOSONG.test(c.textContent ?? '')
      pasang(c, 'data-u', penuh && i === judul && '')
      pasang(c, 'data-l', penuh && i !== judul && !!kepala[i] && kepala[i])
      pasang(c, 'data-nomor', penuh && NOMOR.test(kepala[i]) && '')
      pasang(c, 'data-kosong', penuh && i !== judul && kosong && '')
      pasang(c, 'data-lebar', !penuh || (c.textContent ?? '').trim().length > 26 || !!c.querySelector('select,textarea,input:not([type=checkbox])') ? '' : false)
      // Baris yang bisa diketuk membuka rinciannya sendiri, jadi kartunya cukup empat keterangan.
      const info = penuh && i !== judul && !!kepala[i] && !NOMOR.test(kepala[i]) && !kosong && !c.classList.contains('row-actions')
      if (info) n++
      pasang(c, 'data-lebih', info && n > 4 && !alat && r.classList.contains('click') && '')
    })
  }
}

export function mulaiTabelHp(): () => void {
  const hp = matchMedia('(max-width: 700px)')
  let antre = 0
  const jalan = () => { antre = 0; if (hp.matches) document.querySelectorAll<HTMLTableElement>('.content .tbl:not(.tumpuk), .modal .tbl:not(.tumpuk)').forEach((t) => { if (!t.closest('.doc')) atur(t) }) }
  const minta = () => { if (hp.matches && !antre) antre = requestAnimationFrame(jalan) }
  const o = new MutationObserver(minta)
  o.observe(document.body, { childList: true, subtree: true, characterData: true })
  hp.addEventListener('change', minta)
  minta()
  return () => { o.disconnect(); hp.removeEventListener('change', minta); cancelAnimationFrame(antre) }
}
