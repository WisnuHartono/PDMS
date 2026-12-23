// Lembar kerja TK dan PAUD: setiap jenis kegiatan digambar pada bidang 180 x 225 dan bisa diacak ulang.
import type { ReactNode } from 'react'
import { acak } from './alat'
import { GAMBAR, Gambar, Tulisan, lebarTulisan, type Gaya } from './gambarAnak'

export const L = 180, T = 225
export const USIA = { 1: 'PAUD, usia 3 sampai 4 tahun', 2: 'TK A, usia 4 sampai 5 tahun', 3: 'TK B, usia 5 sampai 6 tahun' }
export type Usia = keyof typeof USIA
export interface Konteks { r: () => number; lv: Usia; kolam: string[]; gaya: Gaya; nama: string; huruf: string; angka: number }
export const GRUP = ['Coding tanpa komputer', 'Mewarnai', 'Menghubungkan', 'Menebalkan dan menulis', 'Berhitung', 'Mengamati dan berpikir'] as const
export interface Kegiatan { id: string; judul: string; grup: (typeof GRUP)[number]; min?: Usia; perintah: string; tujuan: string; dampingi: string; isi: (k: Konteks) => ReactNode }

const bulat = (r: () => number, a: number, b: number) => a + Math.floor(r() * (b - a + 1))
const ambil = <X,>(a: X[], n: number, r: () => number) => acak(a, r).slice(0, n)
const garis = { fill: 'none', stroke: '#334155', strokeWidth: 0.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const titik = { ...garis, stroke: '#64748b', strokeWidth: 0.9, strokeDasharray: '0 2.6' }
const Kata = ({ x, y, s = 5, children, tebal }: { x: number; y: number; s?: number; children: ReactNode; tebal?: boolean }) => <text x={x} y={y} fontSize={s} textAnchor="middle" fill="#1f2937" fontWeight={tebal ? 700 : 400}>{children}</text>
const Kotak = ({ x, y, w, h = w, putus }: { x: number; y: number; w: number; h?: number; putus?: boolean }) => <rect x={x} y={y} width={w} height={h} rx={2.5} {...garis} fill="#fff" strokeDasharray={putus ? '2.5 2' : undefined} />

// ---------- Hitungan yang diuji ----------
export type Arah = 0 | 1 | 2 | 3 // atas, kanan, bawah, kiri
const LANGKAH: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]]
export const maju = (p: number, a: Arah, n: number) => { const x = (p % n) + LANGKAH[a][0], y = Math.floor(p / n) + LANGKAH[a][1]; return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x }
/** Jumlah langkah tersingkat dari a ke b tanpa menginjak rintangan; -1 bila buntu. */
export function jarak(n: number, a: number, b: number, halang: Set<number>) {
  const d = new Map([[a, 0]]), antre = [a]
  for (const p of antre) { if (p === b) return d.get(p)!; for (const h of [0, 1, 2, 3] as Arah[]) { const q = maju(p, h, n); if (q >= 0 && !halang.has(q) && !d.has(q)) { d.set(q, d.get(p)! + 1); antre.push(q) } } }
  return -1
}
export function papanRintangan(n: number, jumlah: number, r: () => number) {
  const a = n * (n - 1), b = n - 1, halang = new Set<number>()
  for (const p of acak(Array.from({ length: n * n }, (_, i) => i).filter((i) => i !== a && i !== b), r)) { if (halang.size >= jumlah) break; halang.add(p); if (jarak(n, a, b, halang) < 0) halang.delete(p) }
  return { a, b, halang, langkah: jarak(n, a, b, halang) }
}
/** Jalan acak yang tidak melewati kotak yang sama dua kali. */
export function jalanAcak(n: number, panjang: number, r: () => number): { kotak: number[]; arah: Arah[] } {
  for (;;) {
    const kotak = [bulat(r, 0, n * n - 1)], arah: Arah[] = []
    while (arah.length < panjang) {
      const bisa = ([0, 1, 2, 3] as Arah[]).filter((h) => { const q = maju(kotak[kotak.length - 1], h, n); return q >= 0 && !kotak.includes(q) })
      if (!bisa.length) break
      const h = bisa[Math.floor(r() * bisa.length)]; arah.push(h); kotak.push(maju(kotak[kotak.length - 1], h, n))
    }
    if (arah.length === panjang) return { kotak, arah }
  }
}
/** Labirin n x n yang semua ruangnya terhubung; isi set = "ruang|arah" yang terbuka. */
export function labirin(n: number, r: () => number) {
  const buka = new Set<string>(), lihat = new Set([0]), tumpuk = [0]
  while (tumpuk.length) {
    const p = tumpuk[tumpuk.length - 1], bisa = ([0, 1, 2, 3] as Arah[]).filter((h) => { const q = maju(p, h, n); return q >= 0 && !lihat.has(q) })
    if (!bisa.length) { tumpuk.pop(); continue }
    const h = bisa[Math.floor(r() * bisa.length)], q = maju(p, h, n)
    buka.add(`${p}|${h}`).add(`${q}|${(h + 2) % 4}`); lihat.add(q); tumpuk.push(q)
  }
  return buka
}
export const POLA: Record<Usia, string[]> = { 1: ['AB', 'AB', 'AB', 'AB'], 2: ['AB', 'AAB', 'ABB', 'ABC'], 3: ['ABC', 'AABB', 'ABB', 'ABCB', 'AAB'] }

// ---------- Bentuk ----------
const BENTUK: Record<string, [string, string]> = {
  lingkaran: ['Lingkaran', 'M50 10 A40 40 0 1 1 49.9 10 Z'], segitiga: ['Segitiga', 'M50 12 L92 88 H8 Z'], persegi: ['Persegi', 'M14 14 H86 V86 H14 Z'], panjang: ['Persegi panjang', 'M26 6 H74 V94 H26 Z'], bintang: ['Bintang', 'M50 7 L62.5 36 L94 38.5 L70 59 L77.5 90 L50 73 L22.5 90 L30 59 L6 38.5 L37.5 36 Z'],
}
const Bentuk = ({ n, x, y, s, isi = '#fff' }: { n: string; x: number; y: number; s: number; isi?: string }) => <path d={BENTUK[n][1]} transform={`translate(${x} ${y}) scale(${s / 100})`} {...garis} strokeWidth={80 / s} fill={isi} />
const Panah = ({ a, x, y, s }: { a: Arah; x: number; y: number; s: number }) => <path d="M50 12 L82 48 H62 V88 H38 V48 H18 Z" transform={`translate(${x} ${y}) scale(${s / 100}) rotate(${a * 90} 50 50)`} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={70 / s} strokeLinejoin="round" />
const Gunting = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`} {...garis}><circle cx="2" cy="-2.6" r="1.9" /><circle cx="2" cy="2.6" r="1.9" /><path d="M3.6 -1.6 L11 2.4 M3.6 1.6 L11 -2.4" /></g>

/** Dua kolom yang dihubungkan dengan garis; kanan diacak dan tidak pernah sejajar semua. */
function hubung<X>(isi: X[], r: () => number, kiri: (x: X, y: number, s: number) => ReactNode, kanan: (x: X, y: number, s: number) => ReactNode) {
  let k = acak(isi, r); if (isi.length > 1 && k.every((x, i) => x === isi[i])) k = [...isi.slice(1), isi[0]]
  const h = T / isi.length, s = Math.min(38, h - 7)
  return <>{isi.map((x, i) => { const y = h * i + h / 2; return <g key={i}>{kiri(x, y - s / 2, s)}{kanan(k[i], y - s / 2, s)}<circle cx="62" cy={y} r="1.9" fill="#1f2937" /><circle cx="118" cy={y} r="1.9" fill="#1f2937" /></g> })}</>
}
/** Menata n gambar di dalam kotak dengan ukuran paling besar yang muat. */
function susun(n: number, w: number, h: number) {
  let baik = { s: 0, k: 1 }
  for (let k = 1; k <= n; k++) { const s = Math.min(w / k, h / Math.ceil(n / k)); if (s > baik.s) baik = { s, k } }
  const b = Math.ceil(n / baik.k)
  return Array.from({ length: n }, (_, i) => ({ s: baik.s * 0.86, x: (w - baik.k * baik.s) / 2 + (i % baik.k) * baik.s + baik.s * 0.07, y: (h - b * baik.s) / 2 + Math.floor(i / baik.k) * baik.s + baik.s * 0.07 }))
}
const banyakMaks: Record<Usia, number> = { 1: 5, 2: 10, 3: 15 }
const GarisBantu = ({ y, h }: { y: number; h: number }) => <g stroke="#93c5fd" strokeWidth="0.35">{[0.1, 0.34, 0.7, 0.92].map((k, i) => <path key={k} d={`M4 ${y + h * k} H176`} strokeDasharray={i === 1 || i === 3 ? '1.5 1.5' : undefined} />)}</g>

// ---------- Mewarnai ----------
const latar = (d: string) => <path d={d} {...garis} strokeWidth={0.9} />
const PEMANDANGAN: { nama: string; isi: () => ReactNode }[] = [
  { nama: 'Taman bunga', isi: () => <>{latar('M0 150 C40 128 80 150 110 138 C140 126 160 134 180 142')}{g('matahari', 128, 4, 46)}{g('awan', 10, 8, 50)}{g('awan', 74, 28, 36)}{g('pohon', 4, 66, 86)}{g('kupu', 104, 66, 48)}{g('bunga', 78, 128, 62)}{g('bunga', 132, 122, 46)}{g('kelinci', 8, 156, 64)}{g('jamur', 134, 172, 44)}{latar('M80 214 l3 -9 l3 9 M116 206 l3 -9 l3 9 M72 200 l2 -7 l3 7')}</> },
  { nama: 'Dunia laut', isi: () => <>{latar('M0 34 Q11 24 22 34 T44 34 T66 34 T88 34 T110 34 T132 34 T154 34 T176 34 T198 34')}{g('perahu', 12, -2, 42)}{g('matahari', 138, -2, 34)}{g('ikan', 14, 52, 74)}{g('ikan', 112, 78, 52)}{g('kura', 26, 124, 88)}{g('bintang', 124, 178, 36)}{[[104, 58, 4], [110, 46, 3], [8, 134, 4], [14, 120, 3], [120, 144, 4]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} {...garis} />)}{latar('M0 212 C30 202 60 216 90 208 C120 200 150 214 180 208 M160 208 C150 190 170 178 160 158 M168 208 C162 190 178 182 172 168 M10 208 C2 194 18 186 10 172')}</> },
  { nama: 'Ke luar angkasa', isi: () => <>{g('roket', 42, 34, 100)}{g('bulan', 118, 6, 56)}{g('bintang', 8, 10, 28)}{g('bintang', 148, 82, 24)}{g('bintang', 10, 92, 22)}{g('bintang', 92, 4, 16)}<circle cx="34" cy="180" r="26" {...garis} strokeWidth={0.9} /><circle cx="26" cy="172" r="6" {...garis} /><circle cx="42" cy="188" r="8" {...garis} /><circle cx="40" cy="168" r="3" {...garis} /><circle cx="142" cy="170" r="21" {...garis} strokeWidth={0.9} />{latar('M122 164 C98 172 104 192 142 184 C182 174 188 154 162 162 M124 178 C134 184 152 180 162 174')}</> },
  { nama: 'Kebun buah', isi: () => <>{g('apel', 6, 6, 78)}{g('pisang', 96, 2, 80)}{g('anggur', 4, 88, 72)}{g('semangka', 86, 92, 88)}{g('jeruk', 8, 162, 60)}{g('ceri', 70, 172, 50)}{g('wortel', 126, 172, 52)}</> },
  { nama: 'Rumahku', isi: () => <>{latar('M0 146 H180 M0 172 H180 M0 216 H180 M14 194 H36 M54 194 H76 M94 194 H116 M134 194 H156')}{g('matahari', 6, 2, 42)}{g('awan', 62, 6, 48)}{g('balon', 134, 12, 38)}{g('rumah', 38, 48, 106)}{g('pohon', -4, 88, 60)}{g('bunga', 144, 110, 38)}{g('mobil', 56, 142, 78)}</> },
  { nama: 'Sahabat hewan', isi: () => <>{g('kucing', 4, 8, 82)}{g('kelinci', 96, 4, 82)}{g('ayam', 4, 102, 74)}{g('ulat', 92, 84, 80)}{g('kura', 78, 152, 88)}{g('daun', 14, 184, 36)}{latar('M0 219 H180')}</> },
]
function g(n: string, x: number, y: number, s: number) { return <Gambar key={`${n}${x}${y}`} n={n} x={x} y={y} s={s} gaya="garis" tebal={0.9} /> }

const PIKSEL: { nama: string; warna: [string, string][]; baris: string[] }[] = [
  { nama: 'hati', warna: [['Merah', '#ef4444']], baris: ['.11..11.', '11111111', '11111111', '11111111', '.111111.', '..1111..', '...11...'] },
  { nama: 'ikan', warna: [['Kuning', '#facc15'], ['Jingga', '#f97316'], ['Hitam', '#1f2937']], baris: ['..1111.2', '.1111122', '13111122', '11111122', '.1111122', '..1111.2'] },
  { nama: 'rumah', warna: [['Merah', '#ef4444'], ['Kuning', '#fde047'], ['Biru', '#38bdf8'], ['Cokelat', '#92400e']], baris: ['...11...', '..1111..', '.111111.', '11111111', '.222222.', '.232232.', '.222442.', '.222442.'] },
  { nama: 'jamur', warna: [['Merah', '#ef4444'], ['Kuning', '#fde047'], ['Cokelat', '#a16207']], baris: ['..1111..', '.112111.', '11111211', '12111111', '..3333..', '..3333..', '..3333..'] },
  { nama: 'bunga', warna: [['Merah muda', '#f472b6'], ['Kuning', '#fde047'], ['Hijau', '#22c55e']], baris: ['..1111..', '.112211.', '.112211.', '..1111..', '...33...', '.3.33.3.', '.333333.', '...33...'] },
]
const TITIK: Record<Usia, [string, number[][]][]> = {
  1: [['rumah', [[40, 190], [40, 95], [90, 40], [140, 95], [140, 190]]], ['layang-layang', [[90, 25], [145, 90], [90, 195], [35, 90]]], ['topi', [[90, 30], [122, 110], [150, 185], [30, 185], [58, 110]]]],
  2: [['bintang', [[90, 22], [109, 80], [168, 80], [121, 116], [139, 176], [90, 140], [41, 176], [59, 116], [12, 80], [71, 80]]], ['ikan', [[20, 110], [45, 78], [85, 66], [120, 88], [160, 55], [152, 110], [160, 165], [120, 132], [85, 154], [45, 142]]]],
  3: [['hati', [[90, 70], [104, 44], [128, 32], [152, 44], [163, 72], [156, 104], [136, 134], [114, 160], [90, 188], [66, 160], [44, 134], [24, 104], [17, 72], [28, 44], [52, 32], [76, 44]]], ['perahu', [[20, 150], [82, 150], [82, 130], [30, 130], [52, 92], [82, 50], [88, 25], [94, 50], [122, 84], [150, 130], [94, 130], [94, 150], [160, 150], [146, 172], [130, 192], [50, 192], [34, 172]]]],
}
// ---------- Urutan kejadian ----------
const tanah = <path d="M22 72 H78 L72 96 H28 Z" fill="#d6a27a" />
const URUTAN: { nama: string; isi: ReactNode[] }[] = [
  { nama: 'biji tumbuh menjadi bunga', isi: [<>{tanah}<ellipse cx="50" cy="66" rx="5" ry="4" fill="#92400e" /></>, <>{tanah}<path d="M50 72 V54" /><path d="M50 56 C44 46 36 48 34 50 C38 58 46 60 50 56 Z M50 56 C56 46 64 48 66 50 C62 58 54 60 50 56 Z" fill="#4ade80" /></>, <>{tanah}<path d="M50 72 V28" /><path d="M50 60 C40 48 30 50 26 53 C32 64 44 66 50 60 Z M50 50 C60 38 70 40 74 43 C68 54 56 56 50 50 Z M50 34 C44 22 48 16 50 12 C54 16 56 22 50 34 Z" fill="#4ade80" /></>, <>{tanah}<path d="M50 72 V34" /><path d="M50 60 C40 48 30 50 26 53 C32 64 44 66 50 60 Z M50 54 C60 42 70 44 74 47 C68 58 56 60 50 54 Z" fill="#4ade80" />{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx="50" cy="13" r="8" transform={`rotate(${a} 50 24)`} fill="#f472b6" />)}<circle cx="50" cy="24" r="7" fill="#fde047" /></>] },
  { nama: 'lilin menyala makin pendek', isi: [20, 38, 56, 72].map((y) => <><path d={`M50 ${y} V${y - 5}`} /><path d={`M50 ${y - 18} C58 ${y - 9} 56 ${y - 4} 50 ${y - 4} C44 ${y - 4} 42 ${y - 9} 50 ${y - 18} Z`} fill="#fb923c" /><rect x="40" y={y} width="20" height={90 - y} fill="#fde68a" /><path d="M26 90 H74 L70 96 H30 Z" fill="#94a3b8" /></>) },
  { nama: 'apel dimakan sampai habis', isi: [<Apel key="0" />, <><Apel /><circle cx="86" cy="50" r="15" fill="#fff" stroke="none" /><path d="M77 38 A15 15 0 0 0 77 62" /></>, <><Apel /><rect x="60" y="14" width="40" height="80" fill="#fff" stroke="none" /><path d="M60 27 Q52 38 60 48 Q52 60 60 70 Q56 78 60 88" /></>, <><path d="M36 26 Q50 36 64 26 Q50 56 64 88 Q50 80 36 88 Q50 56 36 26 Z" fill="#fef3c7" /><path d="M50 32 C50 22 48 14 43 8" /><ellipse cx="50" cy="56" rx="2.5" ry="4" fill="#1f2937" /></>] },
]
function Apel() { return <path d="M50 32 C32 16 8 28 12 56 C16 82 36 94 50 86 C64 94 84 82 88 56 C92 28 68 16 50 32 Z M50 32 C50 22 48 14 43 8" fill="#ef4444" /> }
const Wajah = ({ x, y, s, mulut, alis = '' }: { x: number; y: number; s: number; mulut?: string; alis?: string }) => <g transform={`translate(${x} ${y}) scale(${s / 100})`} {...garis} strokeWidth={90 / s}><circle cx="50" cy="50" r="42" fill="#fff" />{mulut && <><circle cx="35" cy="42" r="4" fill="#1f2937" /><circle cx="65" cy="42" r="4" fill="#1f2937" /><path d={`${mulut} ${alis}`} /></>}</g>

/** Papan berkotak untuk kegiatan coding. */
const Papan = ({ n, x, y, s, isi }: { n: number; x: number; y: number; s: number; isi: (i: number, x: number, y: number) => ReactNode }) => <>{Array.from({ length: n * n }, (_, i) => { const px = x + (i % n) * s, py = y + Math.floor(i / n) * s; return <g key={i}><rect x={px} y={py} width={s} height={s} {...garis} fill="#fff" />{isi(i, px, py)}</g> })}</>
const Batu = ({ x, y, s }: { x: number; y: number; s: number }) => <g transform={`translate(${x} ${y}) scale(${s / 100})`} {...garis} strokeWidth={70 / s}><path d="M8 84 L16 50 L38 28 L66 24 L88 52 L93 84 Z" fill="#cbd5e1" /><path d="M16 50 L46 54 L38 28 M46 54 L66 24 M46 54 L88 52 M46 54 L60 84" /></g>

export const KEGIATAN: Kegiatan[] = [
  { id: 'ikutipanah', judul: 'Ikuti panah', grup: 'Coding tanpa komputer', perintah: 'Mulai dari kotak bertanda. Ikuti panah satu per satu. Lingkari gambar yang kamu temukan di akhir.', tujuan: 'Menjalankan perintah secara berurutan dan mengenal arah.', dampingi: 'Mainkan dahulu di lantai: anak berjalan mengikuti kartu panah. Di kertas, anak menggeser kancing dari kotak mulai.',
    isi: ({ r, lv, kolam, gaya }) => {
      const n = lv === 1 ? 3 : lv === 2 ? 4 : 5, p = lv === 1 ? 3 : lv === 2 ? 5 : 7, s = 150 / n, { kotak, arah } = jalanAcak(n, p, r), akhir = kotak[p]
      const lain = ambil(Array.from({ length: n * n }, (_, i) => i).filter((i) => !kotak.includes(i)), lv + 1, r), gb = ambil(kolam, lain.length + 1, r), sp = Math.min(22, 176 / p)
      return <><Papan n={n} x={15} y={2} s={s} isi={(i, x, y) => { const k = [akhir, ...lain].indexOf(i); return i === kotak[0] ? <><circle cx={x + s / 2} cy={y + s / 2} r={s * 0.3} {...garis} fill="#bbf7d0" /><Kata x={x + s / 2} y={y + s / 2 + 1.6} s={Math.min(7, s / 7)} tebal>MULAI</Kata></> : k >= 0 ? <Gambar n={gb[k]} x={x + s * 0.12} y={y + s * 0.12} s={s * 0.76} gaya={gaya} /> : null }} />
        {arah.map((a, i) => { const x = 90 - (p * sp) / 2 + i * sp; return <g key={i}><Kotak x={x + 1} y={168} w={sp - 2} /><Panah a={a} x={x + 3} y={170} s={sp - 6} /><Kata x={x + sp / 2} y={168 + sp + 4} s={5}>{i + 1}</Kata></g> })}</>
    } },
  { id: 'susunpanah', judul: 'Susun perintah panah', grup: 'Coding tanpa komputer', min: 2, perintah: 'Bantu temanmu sampai ke tujuan tanpa menginjak batu. Gambar panah di kotak kosong, satu kotak untuk satu langkah.', tujuan: 'Menyusun langkah penyelesaian masalah (algoritma) dan memeriksa kembali.', dampingi: 'Jawaban boleh beragam asalkan sampai tujuan. Minta anak menunjuk jalannya dan memperbaiki sendiri bila menabrak batu.',
    isi: ({ r, lv, gaya }) => {
      const n = lv === 3 ? 5 : 4, s = 144 / n, { a, b, halang, langkah } = papanRintangan(n, lv === 3 ? 7 : 4, r), [tokoh, tuju] = ambil([['kelinci', 'wortel'], ['kupu', 'bunga'], ['mobil', 'rumah'], ['roket', 'bulan'], ['ulat', 'daun'], ['ikan', 'bintang']], 1, r)[0]
      const slot = langkah + 1, w = Math.min(20, 176 / slot)
      return <><Papan n={n} x={18} y={2} s={s} isi={(i, x, y) => (i === a || i === b ? <Gambar n={i === a ? tokoh : tuju} x={x + s * 0.1} y={y + s * 0.1} s={s * 0.8} gaya={gaya} /> : halang.has(i) ? <Batu x={x + s * 0.12} y={y + s * 0.12} s={s * 0.76} /> : null)} />
        <Kata x={90} y={157}>Perintahku</Kata>{Array.from({ length: slot }, (_, i) => <g key={i}><Kotak x={90 - (slot * w) / 2 + i * w + 1} y={161} w={w - 2} putus={i === langkah} /></g>)}
        <Kata x={90} y={196}>Panah yang bisa dipakai</Kata>{([0, 2, 3, 1] as Arah[]).map((h, i) => <g key={h}><Panah a={h} x={26 + i * 34} y={199} s={16} /><Kata x={34 + i * 34} y={221} s={4.6}>{['Atas', 'Kanan', 'Bawah', 'Kiri'][h]}</Kata></g>)}</>
    } },
  { id: 'koderahasia', judul: 'Kode rahasia', grup: 'Coding tanpa komputer', perintah: 'Lihat kuncinya. Gambar bentuk yang sesuai di bawah setiap gambar.', tujuan: 'Memahami bahwa satu simbol dapat mewakili benda lain.', dampingi: 'Baca kuncinya bersama sebelum mulai. Sesudah selesai, ajak anak membuat kode sendiri.',
    isi: ({ r, lv, kolam, gaya }) => {
      const n = lv + 1, gb = ambil(kolam, n, r), bt = ambil(['lingkaran', 'segitiga', 'persegi', 'bintang'], n, r), k = lv === 1 ? 3 : 4, br = lv === 1 ? 2 : 3, w = 176 / k, h = (T - 52) / br, s = Math.min(w - 8, h / 2 - 4)
      const isi = acak(Array.from({ length: k * br }, (_, i) => i % n), r)
      return <><Kotak x={4} y={1} w={172} h={42} /><Kata x={90} y={9} tebal>Kunci</Kata>{gb.map((x, i) => { const u = Math.min(25, (172 / n) * 0.38), c = 4 + (172 / n) * (i + 0.5), y = 26 - u / 2; return <g key={x}><Gambar n={x} x={c - u - 3} y={y} s={u} gaya={gaya} /><Kata x={c} y={28.4} s={6}>=</Kata><Bentuk n={bt[i]} x={c + 4} y={y + u * 0.06} s={u * 0.88} /></g> })}
        {isi.map((x, i) => { const cx = 2 + (i % k) * w + w / 2, y = 50 + Math.floor(i / k) * h; return <g key={i}><Gambar n={gb[x]} x={cx - s / 2} y={y} s={s} gaya={gaya} /><Kotak x={cx - s / 2} y={y + s + 2} w={s} h={Math.min(s, h - s - 5)} /></g> })}</>
    } },
  { id: 'piksel', judul: 'Gambar kotak berkode', grup: 'Coding tanpa komputer', min: 2, perintah: 'Warnai setiap kotak sesuai angkanya. Gambar apa yang muncul?', tujuan: 'Mengikuti kode angka dan warna untuk membentuk gambar piksel.', dampingi: 'Siapkan pensil warna sesuai kunci. Anak boleh menyelesaikan satu warna dahulu.',
    isi: ({ r, lv }) => {
      const p = ambil(PIKSEL.filter((x) => lv === 3 ? x.warna.length > 2 : x.warna.length < 4), 1, r)[0], n = 8, s = 20, y0 = (166 - p.baris.length * s) / 2 + 4
      return <>{p.baris.flatMap((b, y) => [...b].map((c, x) => <g key={`${x}|${y}`}><rect x={10 + x * s} y={y0 + y * s} width={s} height={s} {...garis} stroke="#94a3b8" fill="#fff" />{c !== '.' && <Kata x={10 + x * s + s / 2} y={y0 + y * s + 13} s={8}>{c}</Kata>}</g>))}
        {p.warna.map(([t, w], i) => { const c = 10 + ((n * s) / p.warna.length) * (i + 0.5); return <g key={t}><circle cx={c} cy={187} r="9" fill={w} stroke="#334155" strokeWidth="0.6" /><text x={c} y={190.4} fontSize="9" fontWeight="700" textAnchor="middle" fill="#fff" stroke="#1f2937" strokeWidth="0.25">{i + 1}</text><Kata x={c} y={204} s={6}>{t}</Kata></g> })}</>
    } },
  { id: 'urutan', judul: 'Urutkan kejadian', grup: 'Coding tanpa komputer', perintah: 'Mana yang terjadi lebih dahulu? Tulis angka urutannya di lingkaran.', tujuan: 'Mengurutkan peristiwa dari awal sampai akhir.', dampingi: 'Anak yang belum menulis angka boleh menggunting gambarnya lalu menyusunnya. Minta anak menceritakan urutannya.',
    isi: ({ r, lv }) => {
      const u = ambil(URUTAN, 1, r)[0], pakai = lv === 1 ? [0, 1, 3] : [0, 1, 2, 3]; let a = acak(pakai, r); if (a.every((x, i) => x === pakai[i])) a = [...a.slice(1), a[0]]
      const s = lv === 1 ? 68 : 82
      return <>{a.map((i, k) => { const x = lv === 1 ? 34 : 4 + (k % 2) * 90, y = lv === 1 ? 2 + k * 75 : Math.floor(k / 2) * 112; return <g key={i}><Kotak x={x} y={y} w={s} /><g transform={`translate(${x + s * 0.06} ${y + s * 0.06}) scale(${(s * 0.88) / 100})`} {...garis} strokeWidth={80 / s}>{u.isi[i]}</g><circle cx={lv === 1 ? 128 : x + s / 2} cy={lv === 1 ? y + s / 2 : y + s + 12} r={lv === 1 ? 15 : 9} {...garis} fill="#fff" /></g> })}</>
    } },
  { id: 'warna', judul: 'Mewarnai pemandangan', grup: 'Mewarnai', perintah: 'Warnai gambar ini dengan warna kesukaanmu.', tujuan: 'Melatih kekuatan jari dan mengungkapkan gagasan lewat warna.', dampingi: 'Biarkan anak memilih warnanya sendiri. Tanyakan cerita di balik gambarnya.', isi: ({ r }) => ambil(PEMANDANGAN, 1, r)[0].isi() },
  { id: 'warnabesar', judul: 'Mewarnai satu gambar', grup: 'Mewarnai', perintah: 'Warnai gambarnya, lalu sebutkan namanya.', tujuan: 'Melatih kendali krayon dan menambah kosakata.', dampingi: 'Untuk anak yang baru belajar, isi bidang besar dengan cat jari atau sobekan kertas juga boleh.',
    isi: ({ r, kolam, lv }) => { const n = ambil(kolam, 1, r)[0], t = GAMBAR[n].nama, h = Math.min(40, (40 * 160) / lebarTulisan(t, 40)); return <><Gambar n={n} x={5} y={0} s={170} gaya="garis" tebal={1.2} />{lv > 1 ? <Tulisan t={t} x={90 - lebarTulisan(t, h) / 2} y={182} h={h} /> : <Kata x={90} y={204} s={14}>{t}</Kata>}</> } },
  { id: 'warnabentuk', judul: 'Mewarnai menurut bentuk', grup: 'Mewarnai', perintah: 'Warnai setiap bentuk sesuai contoh di atas.', tujuan: 'Mengenal nama bentuk dan mengelompokkan berdasarkan cirinya.', dampingi: 'Sebutkan nama bentuknya setiap kali anak mewarnai.',
    isi: ({ r, lv }) => {
      const b = ['lingkaran', 'segitiga', 'persegi', 'bintang'].slice(0, lv + 1), w = [['Merah', '#f87171'], ['Biru', '#60a5fa'], ['Kuning', '#fde047'], ['Hijau', '#4ade80']], k = lv === 1 ? 3 : 4, br = lv === 1 ? 3 : 4, s = 172 / k, h = (T - 46) / br
      return <>{b.map((x, i) => { const c = (180 / b.length) * (i + 0.5); return <g key={x}><Bentuk n={x} x={c - 12} y={2} s={24} isi={w[i][1]} /><Kata x={c} y={33} s={5}>{w[i][0]}</Kata></g> })}<path d="M4 39 H176" {...garis} />{acak(Array.from({ length: k * br }, (_, i) => b[i % b.length]), r).map((x, i) => { const u = Math.min(s, h) * (0.68 + r() * 0.2); return <Bentuk key={i} n={x} x={4 + (i % k) * s + (s - u) / 2} y={44 + Math.floor(i / k) * h + (h - u) / 2} s={u} /> })}</>
    } },
  { id: 'hubungsama', judul: 'Hubungkan gambar yang sama', grup: 'Menghubungkan', perintah: 'Tarik garis dari gambar di kiri ke gambar yang sama di kanan.', tujuan: 'Membandingkan gambar dan menarik garis terarah.', dampingi: 'Anak menunjuk pasangannya dengan jari dahulu, baru memakai krayon.',
    isi: ({ r, lv, kolam, gaya }) => hubung(ambil(kolam, lv + 2, r), r, (n, y, s) => <Gambar n={n} x={30 - s / 2} y={y} s={s} gaya={gaya} />, (n, y, s) => <Gambar n={n} x={150 - s / 2} y={y} s={s} gaya={gaya} />) },
  { id: 'bayangan', judul: 'Hubungkan dengan bayangannya', grup: 'Menghubungkan', perintah: 'Bayangan siapa ini? Hubungkan setiap gambar dengan bayangannya.', tujuan: 'Mengenali benda dari bentuk luarnya.', dampingi: 'Sambung dengan bermain bayangan tangan memakai senter.',
    isi: ({ r, lv, kolam, gaya }) => hubung(ambil(kolam, lv + 2, r), r, (n, y, s) => <Gambar n={n} x={30 - s / 2} y={y} s={s} gaya={gaya} />, (n, y, s) => <Gambar n={n} x={150 - s / 2} y={y} s={s} gaya="bayang" />) },
  { id: 'hubungbentuk', judul: 'Hubungkan benda dengan bentuknya', grup: 'Menghubungkan', perintah: 'Benda ini mirip bentuk apa? Hubungkan dengan garis.', tujuan: 'Menemukan bentuk geometri pada benda di sekitar.', dampingi: 'Lanjutkan dengan mencari benda berbentuk sama di dalam kelas.',
    isi: ({ r, lv, gaya }) => hubung(ambil([[ambil(['bola', 'jam', 'jeruk'], 1, r)[0], 'lingkaran'], [ambil(['topi', 'semangka'], 1, r)[0], 'segitiga'], ['hadiah', 'persegi'], ['pintu', 'panjang'], ['bintang', 'bintang']], Math.min(5, lv + 2), r), r, ([n], y, s) => <Gambar n={n} x={30 - s / 2} y={y} s={s} gaya={gaya} />, ([, b], y, s) => <><Bentuk n={b} x={150 - s * 0.41} y={y} s={s * 0.82} /><Kata x={150} y={y + s * 0.82 + 5} s={4.6}>{BENTUK[b][0]}</Kata></>) },
  { id: 'hubungjumlah', judul: 'Hubungkan jumlah dengan angka', grup: 'Menghubungkan', perintah: 'Hitung gambarnya, lalu hubungkan dengan angka yang tepat.', tujuan: 'Memasangkan banyak benda dengan lambang bilangannya.', dampingi: 'Minta anak menyentuh gambar satu per satu sambil menghitung.',
    isi: ({ r, lv, kolam, gaya }) => { const gb = ambil(kolam, lv + 2, r); return hubung(ambil(Array.from({ length: Math.min(10, banyakMaks[lv]) }, (_, i) => i + 1), lv + 2, r).map((n, i) => ({ n, g: gb[i % gb.length] })), r, (x, y, s) => <>{susun(x.n, 54, s).map((p, i) => <Gambar key={i} n={x.g} x={2 + p.x} y={y + p.y} s={p.s} gaya={gaya} tebal={0.5} />)}</>, (x, y, s) => <><Kotak x={150 - s / 2} y={y} w={s} /><Kata x={150} y={y + s * 0.7} s={s * 0.6} tebal>{x.n}</Kata></>) } },
  { id: 'titik', judul: 'Hubungkan titik', grup: 'Menghubungkan', perintah: 'Hubungkan titik mulai dari angka 1 secara berurutan, lalu kembali ke angka 1. Warnai gambarnya.', tujuan: 'Mengenal urutan bilangan dan melatih koordinasi mata dengan tangan.', dampingi: 'Sebutkan angka berikutnya bersama-sama bila anak ragu.',
    isi: ({ r, lv }) => { const [, p] = ambil(TITIK[lv], 1, r)[0], cx = p.reduce((a, [x]) => a + x, 0) / p.length, cy = p.reduce((a, [, y]) => a + y, 0) / p.length; return <>{p.map(([x, y], i) => { const d = Math.hypot(x - cx, y - cy) || 1; return <g key={i}><circle cx={x} cy={y} r="1.8" fill={i ? '#1f2937' : '#dc2626'} /><Kata x={Math.min(174, Math.max(6, x + ((x - cx) / d) * 8))} y={y + ((y - cy) / d) * 8 + 2.6} s={7.5} tebal={!i}>{i + 1}</Kata></g> })}</> } },
  { id: 'garis', judul: 'Menebalkan garis', grup: 'Menebalkan dan menulis', perintah: 'Ikuti garis putus-putus dari gambar di kiri sampai ke gambar di kanan.', tujuan: 'Menyiapkan gerakan tangan sebelum menulis huruf.', dampingi: 'Anak mengikuti garis dengan jari dahulu. Perhatikan cara memegang pensilnya.',
    isi: ({ r, lv, kolam, gaya }) => {
      const semua = ['M36 Y H144', 'M36 Y l18 -14 l18 28 l18 -28 l18 28 l18 -28 l18 14', 'M36 Y q13.5 -26 27 0 t27 0 t27 0 t27 0', 'M36 Y v-12 h18 v24 h18 v-24 h18 v24 h18 v-24 h18 v24 h18 v-12', 'M36 Y a13.5 13.5 0 0 1 27 0 a13.5 13.5 0 0 1 27 0 a13.5 13.5 0 0 1 27 0 a13.5 13.5 0 0 1 27 0', 'M36 Y c30 -30 30 30 0 8 M36 Y H144']
      const p = lv === 1 ? [semua[0], semua[2], semua[4], semua[1]] : ambil(semua.slice(0, 5), 5, r), h = T / p.length, gb = ambil(kolam, p.length, r)
      return <>{p.map((d, i) => { const y = h * i + h / 2; return <g key={i}><Gambar n={gb[i]} x={3} y={y - 14} s={28} gaya={gaya} /><path d={d.replace(/Y/g, String(y))} {...titik} strokeWidth={lv === 1 ? 1.3 : 0.9} strokeDasharray={lv === 1 ? '0 3.4' : '0 2.6'} /><Gambar n={gb[i]} x={149} y={y - 14} s={28} gaya="garis" /></g> })}</>
    } },
  { id: 'huruf', judul: 'Menebalkan huruf', grup: 'Menebalkan dan menulis', perintah: 'Tebalkan huruf titik-titik sambil menyebutkan bunyinya.', tujuan: 'Mengenal bentuk dan bunyi huruf besar dan huruf kecil.', dampingi: 'Sebutkan bunyi hurufnya. Untuk usia PAUD cukup mengikuti huruf besar dengan jari atau krayon.',
    isi: ({ r, lv, huruf, gaya }) => {
      const berGambar = Object.keys(GAMBAR), ada = [...new Set(berGambar.map((x) => GAMBAR[x].nama[0]))], b = huruf || ambil(ada, 1, r)[0], n = ambil(berGambar.filter((x) => GAMBAR[x].nama[0] === b), 1, r)[0]
      const baris = lv === 1 ? [b, b] : [b, b, b.toLowerCase(), b.toLowerCase()], h = lv === 1 ? 72 : 36, y0 = 74
      return <><Tulisan t={b} x={8} y={0} h={68} gaya="tebal" />{lv > 1 && <Tulisan t={b.toLowerCase()} x={52} y={0} h={68} gaya="tebal" />}{n && <><Gambar n={n} x={112} y={0} s={52} gaya={gaya} /><Kata x={138} y={62} s={8}>{GAMBAR[n].nama}</Kata></>}
        {baris.map((c, i) => { const y = y0 + i * (lv === 1 ? 76 : 37.5), w = lebarTulisan(c, h) + (lv === 1 ? 12 : 5), k = Math.floor(168 / w), kosong = lv > 1 && i % 2 === 1; return <g key={i}><GarisBantu y={y} h={h} />{Array.from({ length: kosong ? 1 : k }, (_, j) => <Tulisan key={j} t={c} x={7 + j * w} y={y} h={h} gaya={!j && !kosong ? 'samar' : 'titik'} />)}</g> })}</>
    } },
  { id: 'nama', judul: 'Menulis namaku', grup: 'Menebalkan dan menulis', min: 2, perintah: 'Tebalkan namamu, lalu tulis sendiri di baris kosong. Gambar dirimu di dalam bingkai.', tujuan: 'Mengenali dan menulis nama sendiri.', dampingi: 'Isi nama anak di pengaturan, atau pilih kelas agar setiap anak mendapat lembar dengan namanya.',
    isi: ({ nama }) => { const t = (nama || 'Namaku').trim().split(/\s+/)[0].slice(0, 14), h = Math.min(38, (38 * 164) / lebarTulisan(t, 38)); return <><Kotak x={50} y={1} w={80} h={62} /><Kata x={90} y={69} s={4.6}>Ini aku</Kata>{[0, 1, 2, 3].map((i) => { const y = 74 + i * 38 + (38 - h) / 2; return <g key={i}><GarisBantu y={y} h={h} />{i < 3 && <Tulisan t={t} x={8} y={y} h={h} gaya={i ? 'titik' : 'samar'} />}</g> })}</> } },
  { id: 'angka', judul: 'Menebalkan angka', grup: 'Menebalkan dan menulis', perintah: 'Hitung gambarnya, lalu tebalkan angkanya.', tujuan: 'Mengenal lambang bilangan dan cara menulisnya.', dampingi: 'Hitung gambar bersama sebelum menebalkan.',
    isi: ({ r, lv, angka, kolam, gaya }) => { const n = angka || bulat(r, 1, Math.min(10, banyakMaks[lv])), t = String(n), gb = ambil(kolam, 1, r)[0], h = lv === 1 ? 66 : 44, br = lv === 1 ? 2 : 3; return <><Tulisan t={t} x={6} y={4} h={78} gaya="tebal" /><Kotak x={80} y={2} w={96} h={72} />{susun(n, 90, 66).map((p, i) => <Gambar key={i} n={gb} x={83 + p.x} y={5 + p.y} s={p.s} gaya={gaya} />)}{Array.from({ length: br }, (_, i) => { const y = 84 + i * (h + 3), w = lebarTulisan(t, h) + 6, k = Math.floor(168 / w); return <g key={i}><GarisBantu y={y} h={h} />{Array.from({ length: i === br - 1 ? 1 : k }, (_, j) => <Tulisan key={j} t={t} x={7 + j * w} y={y} h={h} gaya={!j && !i ? 'samar' : 'titik'} />)}</g> })}</> } },
  { id: 'gunting', judul: 'Menggunting garis', grup: 'Menebalkan dan menulis', perintah: 'Gunting mengikuti garis putus-putus sampai ke gambar.', tujuan: 'Melatih kerja sama kedua tangan dan kekuatan jari.', dampingi: 'Pakai gunting anak berujung tumpul dan dampingi selama menggunting.',
    isi: ({ r, lv, kolam, gaya }) => { const p = ['M14 Y H142', 'M14 Y H142', 'M14 Y l21 -12 l21 24 l21 -24 l21 24 l21 -24 l23 12', 'M14 Y q16 -26 32 0 t32 0 t32 0 t32 0', 'M14 Y v-11 h26 v22 h26 v-22 h26 v22 h26 v-11 h24'].slice(0, lv === 1 ? 2 : 5), pakai = lv === 1 ? [...p, ...p] : p.slice(lv === 2 ? 0 : 1), h = T / pakai.length, gb = ambil(kolam, pakai.length, r); return <>{pakai.map((d, i) => { const y = h * i + h / 2; return <g key={i}>{i > 0 && <path d={`M0 ${h * i} H180`} stroke="#cbd5e1" strokeWidth=".4" />}<Gunting x={0} y={y} /><path d={d.replace(/Y/g, String(y))} {...garis} strokeWidth={lv === 1 ? 1.2 : 0.8} strokeDasharray="4 3" /><Gambar n={gb[i]} x={146} y={y - 16} s={32} gaya={gaya} /></g> })}</> } },
  { id: 'hitung', judul: 'Hitung dan tulis', grup: 'Berhitung', perintah: 'Hitung gambar di setiap kotak, lalu tulis jumlahnya.', tujuan: 'Membilang benda dan menuliskan hasilnya.', dampingi: 'Anak yang belum menulis angka boleh menempel kancing sebanyak gambar.',
    isi: ({ r, lv, kolam, gaya }) => { const gb = ambil(kolam, 6, r), br = lv === 1 ? 2 : 3, h = T / br, a = ambil(Array.from({ length: banyakMaks[lv] }, (_, i) => i + 1), br * 2, r); return <>{a.map((n, i) => { const x = 2 + (i % 2) * 90, y = Math.floor(i / 2) * h + 1; return <g key={i}><Kotak x={x} y={y} w={86} h={h - 5} />{susun(n, 80, h - 30).map((p, j) => <Gambar key={j} n={gb[i % gb.length]} x={x + 3 + p.x} y={y + 3 + p.y} s={p.s} gaya={gaya} />)}<Kotak x={x + 33} y={y + h - 25} w={20} h={17} /></g> })}</> } },
  { id: 'banding', judul: 'Lebih banyak atau lebih sedikit', grup: 'Berhitung', perintah: 'Lingkari kelompok yang lebih banyak di setiap baris.', tujuan: 'Membandingkan banyak benda pada dua kelompok.', dampingi: 'Pasangkan gambar satu lawan satu dengan garis bila anak masih bingung.',
    isi: ({ r, lv, kolam, gaya }) => { const br = lv === 1 ? 3 : 4, h = T / br, gb = ambil(kolam, br, r); return <>{gb.map((n, i) => { const mx = Math.min(10, banyakMaks[lv]), a = bulat(r, 1, mx - 1), b = bulat(r, a + 1, mx), u = r() < 0.5 ? [a, b] : [b, a]; return u.map((j, k) => <g key={`${i}${k}`}><Kotak x={2 + k * 92} y={i * h + 2} w={84} h={h - 7} />{susun(j, 78, h - 13).map((p, q) => <Gambar key={q} n={n} x={5 + k * 92 + p.x} y={i * h + 5 + p.y} s={p.s} gaya={gaya} />)}</g>) })}</> } },
  { id: 'jumlahkan', judul: 'Menjumlahkan gambar', grup: 'Berhitung', min: 3, perintah: 'Hitung semua gambar, lalu tulis hasilnya di kotak.', tujuan: 'Menggabungkan dua kelompok benda sampai sepuluh.', dampingi: 'Gunakan batu atau kancing untuk memperagakan penggabungan.',
    isi: ({ r, kolam, gaya }) => { const gb = ambil(kolam, 4, r), h = T / 4; return <>{gb.map((n, i) => { const a = bulat(r, 1, 5), b = bulat(r, 1, 5), y = i * h + 2; return <g key={i}>{[a, b].map((j, k) => <g key={k}><Kotak x={2 + k * 68} y={y} w={56} h={h - 8} />{susun(j, 50, h - 14).map((p, q) => <Gambar key={q} n={n} x={5 + k * 68 + p.x} y={y + 3 + p.y} s={p.s} gaya={gaya} />)}</g>)}<Kata x={64} y={y + h / 2} s={11} tebal>+</Kata><Kata x={134} y={y + h / 2} s={11} tebal>=</Kata><Kotak x={144} y={y + (h - 40) / 2} w={32} /></g> })}</> } },
  { id: 'pola', judul: 'Lanjutkan pola', grup: 'Mengamati dan berpikir', perintah: 'Gambar apa yang berikutnya? Gambar atau tempel di kotak kosong.', tujuan: 'Menemukan aturan yang berulang dan melanjutkannya.', dampingi: 'Bacakan polanya dengan irama, misalnya apel, bola, apel, bola.',
    isi: ({ r, lv, kolam, gaya }) => <>{POLA[lv].map((p, i, a) => { const gb = ambil(kolam, 3, r), h = T / a.length, n = lv === 1 ? 5 : lv === 2 ? 7 : 8, kosong = lv === 1 ? 1 : 2, w = 178 / n, s = Math.min(w - 3, h - 10), y = i * h + (h - s) / 2; return <g key={i}>{Array.from({ length: n }, (_, j) => (j < n - kosong ? <Gambar key={j} n={gb[p.charCodeAt(j % p.length) - 65]} x={1 + j * w + (w - s) / 2} y={y} s={s} gaya={gaya} /> : <Kotak key={j} x={1 + j * w + (w - s) / 2} y={y} w={s} putus />))}</g> })}</> },
  { id: 'beda', judul: 'Temukan yang berbeda', grup: 'Mengamati dan berpikir', perintah: 'Lingkari satu gambar yang berbeda di setiap baris.', tujuan: 'Mengamati persamaan dan perbedaan.', dampingi: 'Tanyakan alasannya: apa yang membuatnya berbeda?',
    isi: ({ r, lv, kolam, gaya }) => { const br = lv + 2, n = lv === 1 ? 3 : lv === 2 ? 4 : 5, h = T / br, w = 176 / n, s = Math.min(w, h) - 8; return <>{Array.from({ length: br }, (_, i) => { const [a, b] = ambil(kolam, 2, r), k = bulat(r, 0, n - 1); return <g key={i}><Kotak x={1} y={i * h + 1} w={178} h={h - 4} />{Array.from({ length: n }, (_, j) => <Gambar key={j} n={j === k ? b : a} x={2 + j * w + (w - s) / 2} y={i * h + (h - 2 - s) / 2} s={s} gaya={gaya} />)}</g> })}</> } },
  { id: 'kelompok', judul: 'Gunting dan kelompokkan', grup: 'Mengamati dan berpikir', perintah: 'Gunting gambar di bawah, lalu tempel di kotak yang sesuai.', tujuan: 'Mengelompokkan benda berdasarkan jenisnya.', dampingi: 'Siapkan gunting anak dan lem. Bicarakan alasan pengelompokannya sebelum menempel.',
    isi: ({ r, lv, gaya }) => { const [a, b] = ambil([['hewan', 'Hewan'], ['buah', 'Buah dan sayur'], ['benda', 'Benda']], 2, r), n = lv === 1 ? 2 : lv === 2 ? 3 : 4, isi = acak([a, b].flatMap(([t]) => ambil(Object.keys(GAMBAR).filter((x) => GAMBAR[x].tema === t), n, r)), r), w = Math.min(44, 176 / n); return <>{[a, b].map(([, t], i) => <g key={t}><Kotak x={2 + i * 90} y={1} w={86} h={116} /><Kata x={45 + i * 90} y={11} s={7} tebal>{t}</Kata></g>)}<Gunting x={0} y={124} /><path d="M14 124 H180" {...garis} strokeDasharray="4 3" />{isi.map((x, i) => { const px = 90 - (n * w) / 2 + (i % n) * w, py = 131 + Math.floor(i / n) * 47; return <g key={x}><rect x={px} y={py} width={w} height={44} {...garis} strokeDasharray="3 2" fill="#fff" /><Gambar n={x} x={px + (w - 36) / 2} y={py + 4} s={36} gaya={gaya} /></g> })}</> } },
  { id: 'labirin', judul: 'Labirin', grup: 'Mengamati dan berpikir', perintah: 'Cari jalan menuju tujuan tanpa menabrak dinding.', tujuan: 'Merencanakan jalan dan melatih ketelitian.', dampingi: 'Anak menelusuri jalan dengan jari dahulu, baru memakai pensil.',
    isi: ({ r, lv, gaya }) => { const n = lv === 1 ? 5 : lv === 2 ? 7 : 10, s = 164 / n, b = labirin(n, r), [t, u] = ambil([['kelinci', 'wortel'], ['kupu', 'bunga'], ['mobil', 'rumah'], ['roket', 'bulan'], ['ulat', 'daun']], 1, r)[0], x0 = 8, y0 = 30; const d: string[] = []; for (let i = 0; i < n * n; i++) { const x = x0 + (i % n) * s, y = y0 + Math.floor(i / n) * s; if (i % n === 0) d.push(`M${x} ${y} v${s}`); if (i < n && i !== 0) d.push(`M${x} ${y} h${s}`); if (!b.has(`${i}|1`)) d.push(`M${x + s} ${y} v${s}`); if (!b.has(`${i}|2`) && i !== n * n - 1) d.push(`M${x} ${y + s} h${s}`) } return <><Gambar n={t} x={x0 + s / 2 - 13} y={1} s={26} gaya={gaya} /><path d={d.join(' ')} {...garis} strokeWidth={lv === 1 ? 1.4 : 1} /><Gambar n={u} x={x0 + 164 - s / 2 - 14} y={196} s={28} gaya={gaya} /></> } },
  { id: 'perasaan', judul: 'Perasaanku hari ini', grup: 'Mengamati dan berpikir', perintah: 'Lingkari wajah yang sesuai dengan perasaanmu. Lalu gambar wajahmu sendiri.', tujuan: 'Mengenali dan menyebutkan perasaan sendiri.', dampingi: 'Terima semua jawaban anak. Tanyakan apa yang membuatnya merasa begitu.',
    isi: () => <>{([['Senang', 'M30 60 Q50 80 70 60'], ['Sedih', 'M32 72 Q50 56 68 72', 'M28 32 L38 28 M72 32 L62 28'], ['Marah', 'M34 70 H66', 'M26 28 L42 35 M74 28 L58 35'], ['Terkejut', 'M50 58 A8 9 0 1 1 49.9 58', 'M28 28 Q34 23 41 27 M72 28 Q66 23 59 27']] as [string, string, string?][]).map(([t, m, a], i) => <g key={t}><Wajah x={2 + i * 45} y={2} s={41} mulut={m} alis={a} /><Kata x={22.5 + i * 45} y={50} s={6}>{t}</Kata></g>)}<Wajah x={25} y={64} s={130} /><Kata x={90} y={206} s={7}>Wajahku</Kata></> },
]
