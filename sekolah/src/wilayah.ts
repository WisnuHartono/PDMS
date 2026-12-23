// Deteksi & pencarian wilayah (kelurahan, kecamatan, kabupaten/kota, provinsi, kode pos). Data disertakan di aplikasi:
// berjalan tanpa internet dan alamat siswa tidak dikirim ke mana pun.
export interface WilayahIsi { alamat?: string; kelurahan?: string; kecamatan?: string; kabupaten?: string; provinsi?: string; kodePos?: string }
export interface Wilayah { desa: string; kec: string; kab: string; prov: string; pos: string; nDesa: string; nKec: string; nKab: string; nProv: string }

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const intiKab = (n: string) => n.replace(/^(kabupaten|kab|kota)( administrasi| adm)? /, '')

export function uraiWilayah(teks: string): Wilayah[] {
  const out: Wilayah[] = []
  let prov = '', kab = '', kec = '', pos = '', nProv = '', nKab = '', nKec = ''
  for (const b of teks.split('\n')) {
    const isi = b.slice(1)
    if (b[0] === '#') { prov = isi; nProv = norm(isi) }
    else if (b[0] === '+') { kab = isi; nKab = norm(isi) }
    else if (b[0] === '-') { kec = isi; nKec = norm(isi) }
    else {
      const [desa, p] = b.split('|') // kode pos hanya ditulis bila berbeda dari baris sebelumnya
      if (p !== undefined) pos = p
      out.push({ desa, kec, kab, prov, pos, nDesa: norm(desa), nKec, nKab, nProv })
    }
  }
  return out
}

let janji: Promise<Wilayah[]> | undefined
export function muatWilayah() {
  janji ??= (async () => {
    const { default: isi } = await import('./wilayahData') as { default: string | (() => Promise<string>) }
    const b64 = typeof isi === 'string' ? isi : await isi()
    const byte = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
    return uraiWilayah(await new Response(new Blob([byte]).stream().pipeThrough(new DecompressionStream('gzip'))).text())
  })()
  janji.catch(() => { janji = undefined })
  return janji
}

export const isiDari = (w: Wilayah): WilayahIsi => ({ kelurahan: w.desa, kecamatan: w.kec, kabupaten: w.kab, provinsi: w.prov, kodePos: w.pos })

/** Cari bebas: nama desa/kecamatan/kota atau kode pos. Wilayah di kabupaten sekolah didahulukan. */
export function cariWilayah(data: Wilayah[], q: string, dekat = '', batas = 8): Wilayah[] {
  const kata = norm(q).split(' ').filter((k) => k && !/^(kel|kelurahan|desa|kec|kecamatan|kab|kabupaten|prov|provinsi)$/.test(k))
  if (kata.join('').length < 3) return []
  const frasa = kata.join(' '), nDekat = norm(dekat)
  const hasil: { w: Wilayah; s: number }[] = []
  for (const w of data) {
    const semua = ` ${w.nDesa} ${w.nKec} ${w.nKab} ${w.nProv} ${w.pos}`
    if (!kata.every((k) => semua.includes(` ${k}`))) continue
    const s = (w.nDesa === frasa ? 0 : w.nDesa.startsWith(kata[0]) ? 2 : w.nKec.startsWith(kata[0]) ? 4 : 6) - (nDekat && w.nKab === nDekat ? 3 : 0)
    hasil.push({ w, s })
  }
  return hasil.sort((a, b) => a.s - b.s).slice(0, batas).map((x) => x.w)
}

/** Baca alamat lengkap, mis. "Jl. Dago 10 RT 01/02, Dago, Coblong, Bandung 40135".
 *  `isi` hanya diberikan bila tunggal/pasti; bila beberapa wilayah sama kuat, `pilihan` berisi daftarnya. */
export function tebakAlamat(data: Wilayah[], teks: string): { isi?: WilayahIsi; pilihan: Wilayah[] } {
  const pos = teks.match(/\b\d{5}\b(?!.*\b\d{5}\b)/s)?.[0]
  const bagian = teks.replace(pos ?? '\0', ' ').replace(/\bkode\s*pos\b\s*:?/gi, ' ')
    .replace(/\s+(?=(kelurahan|kel|desa|kecamatan|kec|kabupaten|kab|provinsi|prov)\b[.\s])/gi, ', ')
    .split(/[,;\n]+|\s+-\s+/)
    .flatMap((b) => /^\s*(kel|kec|desa)/i.test(b) ? b.replace(/(\S\s+\S+)\s+(?=kota\s)/gi, '$1\n').split('\n') : [b])
    .map((b) => b.trim().replace(/[.\s]+$/, '')).filter(Boolean)
  const seg = bagian.map((asli) => {
    const n = norm(asli)
    const m = n.match(/^(kelurahan|kel|desa|kecamatan|kec|kabupaten|kab|kota|provinsi|prov) (.+)$/)
    const jenis = !m ? '' : m[1] === 'desa' || m[1].startsWith('kel') ? 'desa' : m[1].startsWith('kec') ? 'kec' : m[1].startsWith('prov') ? 'prov' : 'kab'
    return { asli, n, jenis, nama: jenis === 'kab' ? intiKab(n) : m ? m[2] : n, kota: m?.[1] === 'kota' }
  })
  const akhir = (cocok: (s: (typeof seg)[number]) => boolean, pakai: number[]) => { for (let i = seg.length - 1; i >= 0; i--) if (!pakai.includes(i) && cocok(seg[i])) return i; return -1 }
  const kabJelas = seg.find((s) => s.jenis === 'kab'), kecJelas = seg.find((s) => s.jenis === 'kec')
  const namaSeg = new Set(seg.map((s) => s.nama))

  let terbaik = 0, calon: { w: Wilayah; d: number; pakai: number[] }[] = []
  for (const w of data) {
    const inti = intiKab(w.nKab)
    if (!namaSeg.has(w.nKec) && !(namaSeg.has(w.nDesa) && (namaSeg.has(inti) || w.pos === pos)) && w.pos !== pos) continue
    if (kecJelas && kecJelas.nama !== w.nKec) continue
    if (kabJelas && (kabJelas.nama !== inti || kabJelas.kota !== w.nKab.startsWith('kota'))) continue
    const pakai: number[] = []
    const ambil = (jenis: string, nama: string) => { const i = akhir((s) => s.nama === nama && (!s.jenis || s.jenis === jenis), pakai); if (i >= 0) pakai.push(i); return i }
    const k = ambil('kab', inti), c = ambil('kec', w.nKec), d = ambil('desa', w.nDesa)
    const p = !!pos && w.pos === pos
    if (!p && (k >= 0 ? 1 : 0) + (c >= 0 ? 1 : 0) + (d >= 0 ? 1 : 0) < 2) continue
    const skor = (d >= 0 ? 4 : 0) + (c >= 0 ? 3 : 0) + (k >= 0 ? 2 : 0) + (p ? 3 : 0)
    if (skor < terbaik) continue
    if (skor > terbaik) { terbaik = skor; calon = [] }
    calon.push({ w, d, pakai })
  }
  if (!calon.length) return { pilihan: [] }

  // Isi hanya kolom yang nilainya sama pada semua calon terkuat (mis. kecamatan pasti, kelurahan belum).
  const a = calon[0].w
  const sama = (f: (w: Wilayah) => string) => (calon.every((x) => f(x.w) === f(a)) ? f(a) : undefined)
  const kab = sama((w) => w.kab + w.prov) && a.kab
  const kec = kab ? sama((w) => w.kec) : undefined
  const pilihan = calon.length > 1 ? calon.slice(0, 8).map((x) => x.w) : []
  if (!kec) return { pilihan }
  const terpakai = new Set(calon[0].pakai)
  const jalan = seg.filter((s, i) => !terpakai.has(i) && s.jenis !== 'prov' && !(a.nProv === s.n || (i > 0 && s.n.length > 6 && a.nProv.endsWith(s.n)))).map((s) => s.asli).join(', ')
  return { isi: { alamat: jalan || undefined, kelurahan: calon.length === 1 ? a.desa : undefined, kecamatan: kec, kabupaten: a.kab, provinsi: a.prov, kodePos: pos ?? sama((w) => w.pos) }, pilihan }
}
