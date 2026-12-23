// Ujian digital tanpa server: berkas ujian mandiri untuk HP/komputer, kode jawaban, dan pemeriksaan otomatis. Murni (tanpa UI).
import { HURUF, pengacak, type Soal } from './bankSoal'
import type { Arsip } from './types'

export const REG_UJIAN = '_ujian'
export type Jawab = string | string[] | null
export interface HasilUjian { j: Jawab[]; m: string; k: string; p: number; n?: Record<number, number> }
export interface Kiriman { u: string; s: string; j: Jawab[]; m: string; k: string; p: number }
type SoalUjian = Pick<Soal, 'id' | 'bentuk' | 'teks' | 'opsi' | 'pasangan' | 'kunci' | 'skor'>
export interface Ujian { id: string; naskah: string; judul: string; mapelId: string; rombelId: string; ta: string; semester: 1 | 2; waktu: number; acak: boolean; wa: string; soal: SoalUjian[]; hasil: Record<string, HasilUjian> }

export function dariArsipUjian(a: Arsip): Ujian {
  const d = a.data, hasil: Ujian['hasil'] = {}, s = (k: string) => String(d[k] ?? '')
  for (const [k, v] of Object.entries(d)) if (k.startsWith('h:')) try { hasil[k.slice(2)] = JSON.parse(String(v)) } catch { /* rusak: dianggap belum mengumpulkan */ }
  let soal: SoalUjian[] = []; try { soal = JSON.parse(s('soal') || '[]') } catch { /* kosong */ }
  return { id: a.id, naskah: s('naskah'), judul: s('judul'), mapelId: s('mapel'), rombelId: s('rombel'), ta: s('ta'), semester: Number(d.semester) === 2 ? 2 : 1, waktu: Number(d.waktu) || 0, acak: d.acak === 'Ya', wa: s('wa'), soal, hasil }
}

// ---------- Kode jawaban ----------
/** Penanda kode yang terpotong atau salah ketik; dipakai sama persis di berkas ujian. */
export const jejak = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36) }
const keB64 = (t: string) => { let b = ''; for (const x of new TextEncoder().encode(t)) b += String.fromCharCode(x); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
const dariB64 = (t: string) => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))
export const buatKode = (k: Kiriman) => { const b = keB64(JSON.stringify(k)); return `SIMAS1.${b}.${jejak(b)}` }
/** Membaca semua kode dalam satu tempelan (boleh bercampur dengan teks pesan). */
export function bacaKode(teks: string): { kiriman: Kiriman[]; rusak: number } {
  const kiriman: Kiriman[] = []; let rusak = 0
  for (const bagian of teks.split(/(?=SIMAS1\.)/)) {
    if (!bagian.startsWith('SIMAS1.')) continue
    // Sebagian aplikasi pesan memecah baris panjang, jadi spasi di dalam kode diabaikan bila perlu.
    const m = [bagian, bagian.replace(/\s+/g, '')].map((b) => /^SIMAS1\.([\w-]+)\.([0-9a-z]{1,7})/.exec(b)).find((x) => x && jejak(x[1]) === x[2])
    try {
      const k = m && (JSON.parse(dariB64(m[1])) as Kiriman)
      if (!k || typeof k.u !== 'string' || typeof k.s !== 'string' || !Array.isArray(k.j)) throw new Error()
      kiriman.push({ u: k.u, s: k.s, m: String(k.m ?? ''), k: String(k.k ?? ''), p: Number(k.p) || 0, j: k.j.slice(0, 500).map((x) => (Array.isArray(x) ? x.slice(0, 50).map((y) => String(y).slice(0, 500)) : x === null || x === undefined ? null : String(x).slice(0, 8000))) })
    } catch { rusak++ }
  }
  return { kiriman, rusak }
}

// ---------- Pemeriksaan ----------
const rapi = (t: string) => t.toLowerCase().replace(/(\d),(\d)/g, '$1.$2').replace(/[“”"'`]/g, '').replace(/\s+/g, ' ').replace(/^[\s.,;:!?]+|[\s.,;:!?]+$/g, '')
/** Skor satu jawaban; undefined berarti perlu dinilai guru (uraian). */
export function skorButir(q: SoalUjian, j: Jawab | undefined, manual?: number): number | undefined {
  if (manual !== undefined) return manual
  const kosong = j === null || j === undefined || j === '' || (Array.isArray(j) && !j.some(Boolean))
  if (kosong) return 0
  const bulat = (n: number) => Math.round(n * 100) / 100
  switch (q.bentuk) {
    case 'pg': case 'bs': return j === q.kunci ? q.skor : 0
    case 'pgk': { const k = q.kunci.split(',').filter(Boolean), p = Array.isArray(j) ? j : [j as string], b = p.filter((x) => k.includes(x)).length; return k.length ? bulat((Math.max(0, b - (p.length - b)) / k.length) * q.skor) : 0 }
    case 'jodoh': return q.pasangan.length ? bulat((q.pasangan.filter(([, kanan], i) => Array.isArray(j) && j[i] === kanan).length / q.pasangan.length) * q.skor) : 0
    case 'isian': return q.kunci.split(/[;|]|\s+\/\s+|\s+atau\s+/).map(rapi).filter(Boolean).includes(rapi(String(j))) ? q.skor : 0
    default: return undefined
  }
}
export function periksaUjian(u: Pick<Ujian, 'soal'>, h: HasilUjian) {
  const butir = u.soal.map((q, i) => skorButir(q, h.j[i], h.n?.[i])), maks = u.soal.reduce((a, q) => a + q.skor, 0)
  const skor = butir.reduce<number>((a, b) => a + (b ?? 0), 0)
  return { butir, skor, maks, perlu: butir.filter((b) => b === undefined).length, nilai: maks ? Math.round((skor / maks) * 100) : 0 }
}

// ---------- Berkas ujian ----------
export function halamanUjian(o: { u: Ujian; soal: Soal[]; mapel: string; kelas: string; sekolah: string; petunjuk: string; seed: number; peserta: { id: string; nama: string }[]; warna: string }): string {
  const rnd = pengacak(o.seed)
  // Kunci jawaban sengaja tidak ikut; pasangan kanan diacak supaya urutannya tidak membocorkan jawaban.
  const isi = {
    id: o.u.id, judul: o.u.judul, mapel: o.mapel, kelas: o.kelas, sekolah: o.sekolah, petunjuk: o.petunjuk, waktu: o.u.waktu, acak: o.u.acak, wa: o.u.wa.replace(/\D/g, '').replace(/^0/, '62'), peserta: o.peserta,
    soal: o.soal.map((q) => ({ b: q.bentuk, t: q.teks, g: q.gambar && /^data:image\//.test(q.gambar) ? q.gambar : undefined, o: q.bentuk === 'bs' ? ['Benar', 'Salah'] : q.bentuk === 'pg' || q.bentuk === 'pgk' ? q.opsi : [], tetap: q.bentuk === 'bs' || q.opsi.some((x) => /semua|di atas|tidak ada (jawaban )?yang|\b[A-E]\s*(,|dan)\s*[A-E]\b/i.test(x)), l: q.pasangan.map((p) => p[0]), r: q.pasangan.map((p) => ({ p: p[1], a: rnd() })).sort((a, b) => a.a - b.a).map((x) => x.p) })),
  }
  const aman = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${aman(o.u.judul)}</title><style>${GAYA.replace(/__W__/g, /^#[0-9a-f]{6}$/i.test(o.warna) ? o.warna : '#1b6b4c')}</style></head><body><main id="app"><noscript>Buka berkas ini di Chrome atau Edge.</noscript></main><script>var D=${JSON.stringify(isi).replace(/</g, '\\u003c')},HURUF="${HURUF}FGHIJ";(${mesin.toString()})(D,HURUF)</${'script'}></body></html>`
}

const GAYA = `*{box-sizing:border-box}body{margin:0;background:#eef2f0;color:#1c2823;font:17px/1.55 system-ui,'Segoe UI',Roboto,sans-serif}main{max-width:760px;margin:auto;min-height:100vh;background:#fff;padding:0 18px 110px}
header{position:sticky;top:0;z-index:2;background:__W__;color:#fff;margin:0 -18px 18px;padding:12px 18px;display:flex;justify-content:space-between;align-items:center;gap:12px}header b{display:block;font-size:16px}header small{opacity:.85}#jam{font-size:21px;font-weight:700;font-variant-numeric:tabular-nums}#jam.habis{background:#b91c1c;border-radius:6px;padding:2px 8px}
h1{font-size:23px;margin:26px 0 4px}h2{font-size:18px}label.f{display:block;font-weight:600;margin:16px 0 6px}select,textarea,input[type=text]{width:100%;font:inherit;padding:11px 12px;border:1px solid #a9b8b0;border-radius:8px;background:#fff;color:inherit}
button{font:inherit;font-weight:600;min-height:48px;padding:10px 18px;border-radius:8px;border:1px solid #a9b8b0;background:#fff;color:inherit;cursor:pointer}button.u{background:__W__;border-color:__W__;color:#fff}button:disabled{opacity:.45}button:focus-visible,select:focus-visible,textarea:focus-visible,input:focus-visible{outline:3px solid #f2b632;outline-offset:1px}
.teks{white-space:pre-wrap;font-size:18px}.teks+img,img{max-width:100%;max-height:340px;margin:10px 0;display:block}.opsi{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border:1px solid #c5d0ca;border-radius:9px;margin:9px 0;cursor:pointer}.opsi input{width:21px;height:21px;margin:3px 0 0;flex:none;accent-color:__W__}.opsi.on{border-color:__W__;box-shadow:inset 0 0 0 1px __W__;background:#f1f7f4}.jd{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:center;margin:9px 0}
.kisi{display:flex;flex-wrap:wrap;gap:7px;margin:22px 0}.kisi button{min-width:44px;min-height:44px;padding:4px}.kisi .isi{background:#dcebe3;border-color:__W__}.kisi .ragu{background:#fde9b0;border-color:#c98a00}.kisi .kini{outline:3px solid __W__}
footer{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid #c5d0ca;padding:10px}footer div{max-width:724px;margin:auto;display:flex;gap:8px}footer button{flex:1;padding:8px}.abu{color:#5c6d64}.tombol{display:flex;flex-wrap:wrap;gap:9px;margin:14px 0}.kotak{border:1px solid #c5d0ca;border-radius:9px;padding:12px 16px;margin:14px 0;white-space:pre-wrap}.salah{color:#b91c1c;font-weight:600}`

/* eslint-disable */
/** Mesin ujian. Ditulis sebagai fungsi mandiri karena teksnya disalin ke berkas ujian; tidak boleh memakai apa pun dari luar. */
function mesin(D: any, H: string) {
  const app = document.getElementById('app')!, kunci = (s: string) => 'simas-ujian|' + D.id + '|' + s
  const buka = (k: string) => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } }
  const simpan = () => { try { localStorage.setItem(kunci(S.s), JSON.stringify(S)) } catch { /* mode privat: jawaban hanya di layar */ } }
  let S: any = null, no = 0, detak: any = 0
  const el = (t: string, p?: any, ...anak: any[]) => { const e: any = document.createElement(t); for (const k in p || {}) k === 'class' ? (e.className = p[k]) : k.startsWith('on') ? (e[k] = p[k]) : k in e ? (e[k] = p[k]) : e.setAttribute(k, p[k]); for (const a of anak.flat()) if (a !== null && a !== undefined && a !== false) e.append(a); return e }
  const jejak = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36) }
  const kode = () => { let b = ''; for (const x of new TextEncoder().encode(JSON.stringify({ u: D.id, s: S.s, j: S.j, m: S.m, k: S.k, p: S.p })) as any) b += String.fromCharCode(x); b = btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return 'SIMAS1.' + b + '.' + jejak(b) }
  const nama = () => (D.peserta.find((x: any) => x.id === S.s) || {}).nama || ''
  const kosong = (j: any) => j === null || j === undefined || j === '' || (Array.isArray(j) && !j.some(Boolean))
  const acak = (n: number) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[k]; a[k] = t } return a }
  const kepala = (kanan?: any) => el('header', {}, el('div', {}, el('b', {}, D.judul), el('small', {}, D.mapel + ' · Kelas ' + D.kelas)), kanan)
  const ganti = (...x: any[]) => { app.replaceChildren(...x.filter(Boolean)); scrollTo(0, 0) }

  function awal(pesan?: string) {
    clearInterval(detak); S = null
    const pilih: any = el('select', { id: 'nama' }, el('option', { value: '' }, 'Pilih namamu'), D.peserta.map((x: any) => el('option', { value: x.id }, x.nama)))
    const mulai: any = el('button', { class: 'u', disabled: true, onclick: () => masuk(pilih.value) }, 'Mulai mengerjakan')
    pilih.onchange = () => { const l = pilih.value && buka(kunci(pilih.value)); mulai.disabled = !pilih.value; mulai.textContent = l ? (l.k ? 'Lihat kode jawaban' : 'Lanjutkan mengerjakan') : 'Mulai mengerjakan' }
    ganti(kepala(), el('h1', {}, D.judul), el('p', { class: 'abu' }, D.sekolah + '\n' + D.soal.length + ' soal' + (D.waktu ? ', waktu ' + D.waktu + ' menit' : '')), D.petunjuk && el('div', { class: 'kotak' }, D.petunjuk), pesan && el('p', { class: 'salah' }, pesan), el('label', { class: 'f', htmlFor: 'nama' }, 'Nama peserta'), pilih, el('p', { class: 'abu' }, 'Waktu berjalan setelah tombol ditekan. Jawaban tersimpan di perangkat ini, jadi bisa dilanjutkan bila halaman tertutup.'), mulai)
  }
  function masuk(s: string) {
    S = buka(kunci(s)) || { s, m: new Date().toISOString(), k: '', p: 0, j: D.soal.map(() => null), r: D.soal.map(() => false), u: D.acak ? acak(D.soal.length) : D.soal.map((_: any, i: number) => i), o: D.soal.map((q: any) => (D.acak && !q.tetap ? acak(q.o.length) : q.o.map((_: any, i: number) => i))) }
    no = 0; simpan()
    if (S.k) return selesai()
    clearInterval(detak); detak = setInterval(jam, 1000); soal(); jam()
  }
  const sisa = () => (D.waktu ? Math.max(0, Math.round((Date.parse(S.m) + D.waktu * 60000 - Date.now()) / 1000)) : -1)
  function jam() {
    const e = document.getElementById('jam'), n = sisa(); if (!e || !S) return
    if (n < 0) { e.textContent = ''; return }
    e.textContent = String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); e.className = n < 300 ? 'habis' : ''
    if (!n) kumpul()
  }
  function soal() {
    const i = S.u[no], q = D.soal[i], isi = (v: any) => { S.j[i] = v; simpan(); gambarKisi() }
    const wadah: any = el('div', {})
    if (q.b === 'pg' || q.b === 'bs' || q.b === 'pgk') {
      const banyak = q.b === 'pgk'
      S.o[i].forEach((o: number, u: number) => {
        const nilai = q.b === 'bs' ? q.o[o] : H[o], on = banyak ? (S.j[i] || []).includes(nilai) : S.j[i] === nilai
        const inp: any = el('input', { type: banyak ? 'checkbox' : 'radio', name: 'j', checked: on, onchange: () => { if (banyak) { const a = new Set(S.j[i] || []); inp.checked ? a.add(nilai) : a.delete(nilai); isi([...a].sort()) } else isi(nilai); wadah.querySelectorAll('.opsi').forEach((x: any) => x.classList.toggle('on', x.querySelector('input').checked)) } })
        wadah.append(el('label', { class: 'opsi' + (on ? ' on' : '') }, inp, el('span', { dir: 'auto' }, (q.b === 'bs' ? '' : H[u] + '. ') + q.o[o])))
      })
      if (banyak) wadah.prepend(el('p', { class: 'abu' }, 'Pilih semua jawaban yang benar.'))
    } else if (q.b === 'jodoh') q.l.forEach((k: string, n: number) => { const se: any = el('select', { 'aria-label': 'Pasangan untuk ' + k, onchange: () => { const a = q.l.map((_: any, x: number) => (S.j[i] || [])[x] || ''); a[n] = se.value; isi(a) } }, el('option', { value: '' }, 'Pilih pasangan'), q.r.map((r: string) => el('option', { value: r }, r))); se.value = (S.j[i] || [])[n] || ''; wadah.append(el('div', { class: 'jd' }, el('span', { dir: 'auto' }, k), se)) })
    else { const t: any = el(q.b === 'uraian' ? 'textarea' : 'input', q.b === 'uraian' ? { rows: 8 } : { type: 'text', autocomplete: 'off' }); t.setAttribute('aria-label', 'Jawaban'); t.dir = 'auto'; t.value = S.j[i] || ''; t.oninput = () => isi(t.value); wadah.append(t) }
    const kisi = el('div', { class: 'kisi', id: 'kisi' })
    ganti(kepala(el('span', { id: 'jam' })), el('h2', {}, 'Soal ' + (no + 1) + ' dari ' + D.soal.length), el('div', { class: 'teks', dir: 'auto' }, q.t), q.g && el('img', { src: q.g, alt: 'Gambar soal' }), wadah, kisi,
      el('footer', {}, el('div', {}, el('button', { disabled: !no, onclick: () => { no--; soal() } }, 'Kembali'), el('button', { 'aria-pressed': String(!!S.r[i]), onclick: () => { S.r[i] = !S.r[i]; simpan(); soal() } }, S.r[i] ? 'Batal ragu' : 'Ragu'), no < D.soal.length - 1 ? el('button', { class: 'u', onclick: () => { no++; soal() } }, 'Lanjut') : el('button', { class: 'u', onclick: periksa }, 'Selesai'))))
    gambarKisi(); jam()
  }
  function gambarKisi() { const k = document.getElementById('kisi'); if (k) k.replaceChildren(...S.u.map((i: number, u: number) => el('button', { class: (S.r[i] ? 'ragu' : kosong(S.j[i]) ? '' : 'isi') + (u === no ? ' kini' : ''), 'aria-label': 'Soal ' + (u + 1) + (kosong(S.j[i]) ? ', belum dijawab' : ', sudah dijawab'), onclick: () => { no = u; soal() } }, String(u + 1)))) }
  function periksa() {
    const b = S.j.filter(kosong).length, r = S.r.filter(Boolean).length
    ganti(kepala(el('span', { id: 'jam' })), el('h1', {}, 'Kumpulkan jawaban?'), el('p', {}, b ? b + ' soal belum dijawab.' : 'Semua soal sudah dijawab.', r ? ' ' + r + ' soal masih ditandai ragu.' : ''), el('p', { class: 'abu' }, 'Setelah dikumpulkan, jawaban tidak bisa diubah lagi.'), el('div', { class: 'tombol' }, el('button', { onclick: soal }, 'Periksa lagi'), el('button', { class: 'u', onclick: kumpul }, 'Kumpulkan'))); jam()
  }
  function kumpul() { clearInterval(detak); S.k = new Date().toISOString(); simpan(); selesai() }
  function selesai() {
    const k = kode(), pesan = 'Jawaban ' + D.judul + '\n' + nama() + ', kelas ' + D.kelas + '\n\n' + k, t: any = el('textarea', { rows: 6, readOnly: true, id: 'kode' }); t.value = k
    const st = el('p', { class: 'abu', role: 'status' })
    const salin = () => { const ok = () => { st.textContent = 'Kode disalin. Tempel dan kirim ke guru.' }, lama = () => { t.select(); document.execCommand('copy'); ok() }; navigator.clipboard ? navigator.clipboard.writeText(pesan).then(ok, lama) : lama() }
    const unduh = () => { const a: any = el('a', { href: URL.createObjectURL(new Blob([pesan], { type: 'text/plain' })), download: 'jawaban-' + nama().replace(/[^\w]+/g, '-').toLowerCase() + '.txt' }); document.body.append(a); a.click(); a.remove(); st.textContent = 'Berkas jawaban disimpan. Kirim berkas itu ke guru.' }
    ganti(kepala(), el('h1', {}, 'Jawaban ' + nama() + ' terkumpul'), el('p', {}, 'Kirim kode di bawah ini ke guru. Tanpa kode ini, jawabanmu belum diterima.'), t,
      el('div', { class: 'tombol' }, el('button', { class: 'u', onclick: () => window.open('https://wa.me/' + D.wa + '?text=' + encodeURIComponent(pesan), '_blank') }, 'Kirim lewat WhatsApp'), el('button', { onclick: salin }, 'Salin kode'), el('button', { onclick: unduh }, 'Simpan berkas')), st, el('hr'), el('p', { class: 'abu' }, 'Perangkat dipakai bergantian? Pastikan kode sudah dikirim atau disimpan.'), el('button', { onclick: () => awal() }, 'Peserta berikutnya'))
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && S && !S.k) { S.p++; simpan() } })
  awal()
}
