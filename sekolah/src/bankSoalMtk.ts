// Bank soal bawaan Matematika: pola soal per kelas dengan angka berbeda-beda. Kunci dihitung oleh program, bukan ditulis tangan.
import { pengacak } from './bankSoal'
import type { SoalBawaan } from './bankSoalBawaan'

type R = (a: number, b: number) => number
/** [pertanyaan, jawaban benar, calon pengecoh]. Jawaban tanpa pengecoh menjadi isian singkat. */
type Hasil = [string, number | string, (number | string)[]?]
type Pola = [kelas: number, materi: string, tujuan: string, nilai: string, buat: (r: R) => Hasil]

const f = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 2 }).replace('-', '−')
const fpb = (a: number, b: number): number => (b ? fpb(b, a % b) : a), kpk = (a: number, b: number) => (a * b) / fpb(a, b)
const pec = (a: number, b: number) => { const g = fpb(Math.abs(a), b); return b / g === 1 ? `${a / g}` : `${a / g}/${b / g}` }
const rp = (n: number) => `Rp${f(n)}`
const suku = (n: number, v = '') => (n < 0 ? `− ${Math.abs(n) === 1 && v ? '' : Math.abs(n)}${v}` : `+ ${n === 1 && v ? '' : n}${v}`)
const NAMA = ['Ani', 'Budi', 'Citra', 'Dimas', 'Eka', 'Fajar', 'Gita', 'Hasan'], BENDA = ['kelereng', 'buku', 'permen', 'pensil', 'stiker', 'jeruk']
const dari = <T,>(r: R, a: T[]) => a[r(0, a.length - 1)]
const PIT = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [7, 24, 25], [12, 16, 20], [10, 24, 26]]
const T_CACAH = 'Membaca, membandingkan, dan menghitung bilangan cacah', T_UKUR = 'Mengukur dan menghitung besaran dalam kehidupan sehari-hari', T_PEC = 'Memahami dan mengoperasikan pecahan', T_BANGUN = 'Menghitung keliling, luas, dan volume bangun', T_DATA = 'Mengolah dan menafsirkan data'
const T_BUL = 'Mengoperasikan bilangan bulat dan rasional', T_ALJ = 'Menyederhanakan bentuk aljabar dan menyelesaikan persamaan', T_RAS = 'Menyelesaikan masalah rasio dan aritmetika sosial', T_PEL = 'Menentukan peluang suatu kejadian', T_BRS = 'Menentukan suku dan jumlah barisan dan deret'

const POLA: Pola[] = [
  // Kelas 1
  [1, 'Penjumlahan sampai 20', T_CACAH, '1M', (r) => { const a = r(3, 11), b = r(2, 8); return [`Hasil dari ${a} + ${b} adalah ...`, a + b, [a + b + 1, a + b - 1, a + b + 2]] }],
  [1, 'Pengurangan sampai 20', T_CACAH, '1M', (r) => { const a = r(10, 20), b = r(2, 9); return [`Hasil dari ${a} − ${b} adalah ...`, a - b, [a - b + 1, a - b - 1, a - b + 2]] }],
  [1, 'Soal cerita penjumlahan', T_CACAH, '2S', (r) => { const a = r(4, 11), b = r(2, 8), n = dari(r, NAMA), x = dari(r, BENDA); return [`${n} punya ${a} ${x}. Ibu memberi ${b} ${x} lagi. Banyak ${x} ${n} sekarang adalah ...`, a + b, [a + b - 1, a + b + 1, Math.abs(a - b)]] }],
  [1, 'Urutan bilangan', T_CACAH, '1M', (r) => { const a = r(3, 95); return [`Bilangan setelah ${a} adalah ...`, a + 1] }],
  [1, 'Membandingkan bilangan', T_CACAH, '2S', (r) => { const a = r(2, 8), b = r(1, 4); const x = [a * 10 + b, a * 10 + b + 2, a * 10 + b + 4, a * 10 - b]; return [`Perhatikan bilangan ${x.slice().sort((p, q) => (p * 7) % 11 - (q * 7) % 11).join(', ')}. Bilangan yang paling besar adalah ...`, x[2], [x[0], x[1], x[3]]] }],
  // Kelas 2
  [2, 'Penjumlahan bersusun', T_CACAH, '1M', (r) => { const a = r(125, 480), b = r(115, 390); return [`Hasil dari ${a} + ${b} adalah ...`, a + b, [a + b + 10, a + b - 10, a + b + 100]] }],
  [2, 'Pengurangan bersusun', T_CACAH, '1S', (r) => { const a = r(520, 960), b = r(115, 490); return [`Hasil dari ${a} − ${b} adalah ...`, a - b, [a - b + 10, a - b - 10, a - b + 100]] }],
  [2, 'Perkalian dasar', T_CACAH, '1M', (r) => { const a = r(2, 9), b = r(2, 9); return [`Hasil dari ${a} × ${b} adalah ...`, a * b, [a * b + a, a * b - b, a + b]] }],
  [2, 'Pembagian dasar', T_CACAH, '2S', (r) => { const a = r(2, 6), b = r(3, 9), n = dari(r, NAMA), x = dari(r, BENDA); return [`${n} membagikan ${a * b} ${x} kepada ${a} teman sama banyak. Setiap teman mendapat ... ${x}.`, b, [b + 1, b - 1, a]] }],
  [2, 'Satuan panjang', T_UKUR, '1M', (r) => { const a = r(2, 9); return [`${a} meter sama dengan ... sentimeter.`, a * 100, [a * 10, a * 1000, a * 100 + 10]] }],
  // Kelas 3
  [3, 'Nilai tempat ribuan', T_CACAH, '1M', (r) => { const a = r(2, 9), b = r(1, 9), c = r(1, 9), d = r(1, 9); return [`Nilai angka ${a} pada bilangan ${f(a * 1000 + b * 100 + c * 10 + d)} adalah ...`, a * 1000, [a, a * 10, a * 100]] }],
  [3, 'Perkalian dua angka', T_CACAH, '1S', (r) => { const a = r(12, 48), b = r(3, 9); return [`Hasil dari ${a} × ${b} adalah ...`, a * b, [a * b + 10, a * b - b, a * b + b]] }],
  [3, 'Keliling persegi panjang', T_BANGUN, '2S', (r) => { const l = r(4, 12), p = l + r(3, 9); return [`Sebuah persegi panjang memiliki panjang ${p} cm dan lebar ${l} cm. Kelilingnya adalah ... cm.`, 2 * (p + l), [p + l, p * l, 2 * p + l]] }],
  [3, 'Lama waktu', T_UKUR, '2S', (r) => { const a = r(7, 10), m = r(1, 5) * 5, d = r(2, 7) * 5 + 30; const t = m + d; return [`${dari(r, NAMA)} mulai belajar pukul ${String(a).padStart(2, '0')}.${String(m).padStart(2, '0')} dan selesai pukul ${String(a + Math.floor(t / 60)).padStart(2, '0')}.${String(t % 60).padStart(2, '0')}. Lama belajarnya adalah ... menit.`, d, [d + 5, d - 5, d + 10]] }],
  [3, 'Uang belanja', T_UKUR, '3K', (r) => { const a = r(3, 9) * 500, n = r(2, 5), u = 50000; return [`${dari(r, NAMA)} membeli ${n} buku seharga ${rp(a)} per buku dan membayar dengan uang ${rp(u)}. Uang kembaliannya adalah ...`, rp(u - a * n), [rp(u - a), rp(u - a * n + 1000), rp(a * n)]] }],
  // Kelas 4
  [4, 'Pecahan senilai', T_PEC, '1M', (r) => { const b = r(3, 7), a = r(1, b - 1), k = r(2, 5); return [`Pecahan yang senilai dengan ${a}/${b} adalah ...`, `${a * k}/${b * k}`, [`${a * k + 1}/${b * k}`, `${a + k}/${b + k}`, `${a * k}/${b * k + 1}`]] }],
  [4, 'Penjumlahan pecahan', T_PEC, '1S', (r) => { const b = r(5, 11), a = r(1, 2), c = r(1, b - a - 1); return [`Hasil dari ${a}/${b} + ${c}/${b} adalah ...`, pec(a + c, b), [`${a + c}/${2 * b}`, pec(a + c + 1, b), pec(Math.abs(a - c) || 1, b)]] }],
  [4, 'Faktor persekutuan terbesar', T_CACAH, '2S', (r) => { const g = r(3, 8), x = g * dari(r, [2, 4]), y = g * dari(r, [3, 5]); return [`FPB dari ${x} dan ${y} adalah ...`, fpb(x, y), [fpb(x, y) * 2, 1, kpk(x, y)]] }],
  [4, 'Luas persegi panjang', T_BANGUN, '2S', (r) => { const l = r(5, 12), p = l + r(2, 10); return [`Kebun berbentuk persegi panjang berukuran ${p} m × ${l} m. Luas kebun itu adalah ... m².`, p * l, [2 * (p + l), p * l + p, p + l]] }],
  [4, 'Pembulatan', T_CACAH, '1M', (r) => { const a = r(12, 98), b = dari(r, [1, 2, 3, 4, 6, 7, 8, 9]), n = a * 100 + b * 10 + r(1, 9); const v = Math.round(n / 100) * 100; return [`${f(n)} dibulatkan ke ratusan terdekat menjadi ...`, v, [b >= 5 ? v - 100 : v + 100, Math.round(n / 10) * 10, v + 1000]] }],
  // Kelas 5
  [5, 'Penjumlahan pecahan berbeda penyebut', T_PEC, '1S', (r) => { const b = r(2, 5), d = b + r(1, 3); return [`Hasil dari 1/${b} + 1/${d} adalah ...`, pec(b + d, b * d), [`2/${b + d}`, pec(b + d + 1, b * d), pec(1, b * d)]] }],
  [5, 'Perkalian pecahan', T_PEC, '1S', (r) => { const b = r(3, 7), a = r(1, b - 1), d = r(3, 8), c = r(1, d - 1); return [`Hasil dari ${a}/${b} × ${c}/${d} adalah ...`, pec(a * c, b * d), [pec(a + c, b + d), pec(a * d, b * c), pec(a * c + 1, b * d)]] }],
  [5, 'Kecepatan', T_UKUR, '2S', (r) => { const v = r(8, 16) * 5, t = r(2, 5); return [`Sebuah mobil menempuh jarak ${v * t} km dalam ${t} jam. Kecepatan rata-ratanya adalah ... km/jam.`, v, [v + 5, v - 5, v * t - t]] }],
  [5, 'Volume balok', T_BANGUN, '2S', (r) => { const p = r(6, 12), l = r(3, 6), t = r(2, 7); return [`Volume balok dengan panjang ${p} cm, lebar ${l} cm, dan tinggi ${t} cm adalah ... cm³.`, p * l * t, [p * l + t, 2 * (p * l + p * t + l * t), p * l * t + p]] }],
  [5, 'Pecahan desimal dan persen', T_PEC, '1M', (r) => { const a = r(1, 19) * 5; return [`Bentuk persen dari ${f(a / 100)} adalah ...`, `${a}%`, [`${f(a / 10)}%`, `${a * 10}%`, `${a + 5}%`]] }],
  [5, 'Skala', T_UKUR, '3K', (r) => { const s = dari(r, [100000, 200000, 500000]), c = r(3, 9); return [`Jarak dua kota pada peta berskala 1 : ${f(s)} adalah ${c} cm. Jarak sebenarnya adalah ... km.`, c * s / 100000, [c * s / 10000, c * s / 1000000, c * s / 100000 + 5]] }],
  // Kelas 6
  [6, 'Operasi bilangan bulat', T_BUL, '1S', (r) => { const a = r(5, 25), b = r(6, 30); return [`Hasil dari ${f(-a)} + ${b} adalah ...`, b - a, [a + b, a - b, -a - b]] }],
  [6, 'Operasi hitung campuran', T_BUL, '2S', (r) => { const a = r(12, 40), b = r(3, 9), c = r(4, 9), d = r(2, 10); return [`Hasil dari ${a} + ${b} × ${c} − ${d} adalah ...`, a + b * c - d, [(a + b) * c - d, a + b * (c - d), a + b * c + d]] }],
  [6, 'Luas lingkaran', T_BANGUN, '2S', (r) => { const R = 7 * r(1, 9); return [`Luas lingkaran dengan jari-jari ${R} cm adalah ... cm². (π = 22/7)`, 22 * R * R / 7, [44 * R / 7, 22 * R * R / 7 + 22, 22 * R * R * 2 / 7]] }],
  [6, 'Rata-rata', T_DATA, '2S', (r) => { const m = r(70, 85), a = r(1, 6), b = r(1, 6); return [`Nilai ulangan lima siswa adalah ${m - a}, ${m + a}, ${m - b}, ${m + b}, dan ${m}. Rata-rata nilainya adalah ...`, m, [m + 1, m - 1, m + 2]] }],
  [6, 'Perbandingan', T_RAS, '3K', (r) => { const [a, b] = dari(r, [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5]]), k = r(3, 9); return [`Perbandingan kelereng ${NAMA[r(0, 3)]} dan ${NAMA[r(4, 7)]} adalah ${a} : ${b}. Jumlah kelereng mereka ${k * (a + b)} butir. Banyak kelereng yang lebih sedikit adalah ... butir.`, k * a, [k * b, k * (b - a), k * a + a]] }],
  // Kelas 7
  [7, 'Operasi bilangan bulat', T_BUL, '1S', (r) => { const a = r(3, 12), b = r(2, 9), c = r(4, 20); return [`Hasil dari ${f(-a)} × ${b} − (${f(-c)}) adalah ...`, -a * b + c, [-a * b - c, a * b + c, a * b - c]] }],
  [7, 'Bentuk aljabar', T_ALJ, '1M', (r) => { const a = r(3, 9), b = r(2, 8), c = r(2, 7), d = r(1, 9); return [`Bentuk sederhana dari ${a}x + ${b}y + ${c}x − ${d}y adalah ...`, `${a + c}x${b === d ? '' : ` ${suku(b - d, 'y')}`}`, [`${a + c}x + ${b + d}y`, `${Math.abs(a - c) + 1}x + ${b + d}y`, `${a + c + b + d}xy`]] }],
  [7, 'Persamaan linear satu variabel', T_ALJ, '2S', (r) => { const a = r(2, 8), x = r(2, 12), b = r(3, 20); return [`Nilai x yang memenuhi ${a}x + ${b} = ${a * x + b} adalah ...`, x, [x + 1, x - 1, a * x]] }],
  [7, 'Untung dan rugi', T_RAS, '2S', (r) => { const h = r(2, 18) * 10000, p = dari(r, [10, 15, 20, 25, 30]); return [`Pedagang membeli barang seharga ${rp(h)} dan ingin untung ${p}%. Harga jualnya adalah ...`, rp(h * (100 + p) / 100), [rp(h * p / 100), rp(h * (100 - p) / 100), rp(h * (100 + p) / 100 + 5000)]] }],
  [7, 'Perbandingan berbalik nilai', T_RAS, '3K', (r) => { const a = r(4, 10), k = r(2, 3), h = r(3, 8) * k; return [`Sebuah pekerjaan selesai dalam ${h} hari oleh ${a} orang. Jika dikerjakan ${a * k} orang dengan kemampuan sama, pekerjaan selesai dalam ... hari.`, h / k, [h * k, h / k + 1, h - k]] }],
  // Kelas 8
  [8, 'Teorema Pythagoras', T_BANGUN, '1S', (r) => { const [a, b, c] = dari(r, PIT); return [`Segitiga siku-siku memiliki sisi siku-siku ${a} cm dan ${b} cm. Panjang sisi miringnya adalah ... cm.`, c, [a + b, c + 1, c - 1]] }],
  [8, 'Gradien garis', 'Menentukan gradien dan persamaan garis lurus', '2S', (r) => { const m = dari(r, [-4, -3, -2, 2, 3, 4, 5]), x = r(1, 5), y = r(-4, 6), d = r(2, 4); return [`Gradien garis yang melalui titik (${x}, ${f(y)}) dan (${x + d}, ${f(y + m * d)}) adalah ...`, m, [-m, `1/${Math.abs(m)}`, m + 1]] }],
  [8, 'Sistem persamaan linear dua variabel', T_ALJ, '2S', (r) => { const y = r(2, 9), x = y + r(1, 9); return [`Diketahui x + y = ${x + y} dan x − y = ${x - y}. Nilai x adalah ...`, x, [y, x + y, x + 1]] }],
  [8, 'Fungsi', T_ALJ, '1M', (r) => { const a = r(2, 7), b = r(-9, 9) || 4, x = r(2, 8); return [`Diketahui f(x) = ${a}x ${suku(b)}. Nilai f(${x}) adalah ...`, a * x + b, [a * x - b, a + x + b, a * (x + b)]] }],
  [8, 'Peluang', T_PEL, '2S', (r) => { const m = r(2, 7), b = r(2, 7), k = r(1, 5), n = m + b + k; return [`Sebuah kotak berisi ${m} bola merah, ${b} bola biru, dan ${k} bola kuning. Peluang terambil satu bola merah adalah ...`, pec(m, n), [pec(b, n), pec(m, b + k), pec(1, n)]] }],
  // Kelas 9
  [9, 'Bilangan berpangkat', T_BUL, '1M', (r) => { const a = dari(r, [2, 3, 5, 7]), m = r(3, 9), n = r(2, 6); return [`Bentuk sederhana dari ${a}^${m} × ${a}^${n} adalah ...`, `${a}^${m + n}`, [`${a}^${m * n}`, `${a * a}^${m + n}`, `${a}^${Math.abs(m - n) || m + n + 1}`]] }],
  [9, 'Persamaan kuadrat', T_ALJ, '2S', (r) => { const p = r(1, 6), q = p + r(1, 5); return [`Akar-akar persamaan x² − ${p + q}x + ${p * q} = 0 adalah ...`, `${p} dan ${q}`, [`−${p} dan −${q}`, `${p} dan −${q}`, `−${p} dan ${q}`]] }],
  [9, 'Volume tabung', T_BANGUN, '2S', (r) => { const R = dari(r, [7, 14]), t = r(3, 15); return [`Volume tabung dengan jari-jari ${R} cm dan tinggi ${t} cm adalah ... cm³. (π = 22/7)`, 22 * R * R * t / 7, [44 * R * t / 7, 22 * R * R * t / 21, 22 * R * t / 7]] }],
  [9, 'Kesebangunan', 'Menyelesaikan masalah kesebangunan', '3K', (r) => { const o = r(12, 18) / 10, k = r(3, 8), b = 2; return [`Tongkat setinggi ${f(o)} m memiliki bayangan ${b} m. Pada saat yang sama bayangan pohon ${b * k} m. Tinggi pohon itu adalah ... m.`, Math.round(o * k * 100) / 100, [b * k, Math.round((o * k + 1) * 100) / 100, Math.round((o + b * k) * 100) / 100]] }],
  // Kelas 10
  [10, 'Eksponen', 'Menggunakan sifat eksponen dan logaritma', '2S', (r) => { const a = dari(r, [2, 3, 5]), n = r(2, 5), k = r(1, 6); return [`Nilai x yang memenuhi ${a}^(x ${suku(-k)}) = ${f(a ** n)} adalah ...`, n + k, [n - k, n, n + k + 1]] }],
  [10, 'Logaritma', 'Menggunakan sifat eksponen dan logaritma', '1S', (r) => { const a = dari(r, [2, 3, 5]), m = r(1, 4), n = r(1, 3); return [`Nilai dari log ${f(a ** m)} + log ${f(a ** n)} dengan basis ${a} adalah ...`, m + n, [m * n + 5, m + n + 1, m + n - 1]] }],
  [10, 'Barisan aritmetika', T_BRS, '1M', (r) => { const a = r(2, 12), b = r(3, 9), n = r(10, 25); return [`Suku pertama barisan aritmetika adalah ${a} dan bedanya ${b}. Suku ke-${n} adalah ...`, a + (n - 1) * b, [a + n * b, a + (n - 2) * b, n * b]] }],
  [10, 'Barisan geometri', T_BRS, '2S', (r) => { const a = r(2, 6), q = r(2, 3), n = r(4, 6); return [`Suku pertama barisan geometri adalah ${a} dan rasionya ${q}. Suku ke-${n} adalah ...`, a * q ** (n - 1), [a * q ** n, a * q ** (n - 2), a + (n - 1) * q]] }],
  [10, 'Fungsi kuadrat', 'Menganalisis grafik fungsi kuadrat', '3K', (r) => { const p = r(1, 6), c = r(1, 12); return [`Nilai minimum fungsi f(x) = x² − ${2 * p}x + ${p * p + c} adalah ...`, c, [p, p * p + c, c + 1]] }],
  [10, 'Trigonometri', 'Menggunakan perbandingan trigonometri', '1S', (r) => { const [a, b, c] = dari(r, PIT.filter((_, i) => ![2, 4, 6, 7].includes(i))); return [`Pada segitiga siku-siku, sisi depan sudut A ${a} cm, sisi samping ${b} cm, dan sisi miring ${c} cm. Nilai cos A adalah ...`, `${b}/${c}`, [`${a}/${c}`, `${a}/${b}`, `${c}/${b}`]] }],
  // Kelas 11
  [11, 'Komposisi fungsi', 'Menentukan komposisi dan invers fungsi', '2S', (r) => { const a = r(2, 6), b = r(1, 9), c = r(1, 8), x = r(2, 6); return [`Diketahui f(x) = ${a}x + ${b} dan g(x) = x − ${c}. Nilai (f ∘ g)(${x + c}) adalah ...`, a * x + b, [a * (x + c) + b - c, a * x - b, a * (x + c) + b]] }],
  [11, 'Invers fungsi', 'Menentukan komposisi dan invers fungsi', '1S', (r) => { const a = r(2, 9), b = r(1, 9); return [`Invers dari f(x) = ${a}x + ${b} adalah ...`, `(x − ${b})/${a}`, [`(x + ${b})/${a}`, `x/${a} − ${b}`, `${a}x − ${b}`]] }],
  [11, 'Matriks', 'Mengoperasikan matriks dan menentukan determinan', '1S', (r) => { const a = r(3, 9), b = r(1, 5), c = r(1, 5), d = r(2, 8); return [`Matriks A memiliki baris pertama (${a}, ${b}) dan baris kedua (${c}, ${d}). Determinan A adalah ...`, a * d - b * c, [a * d + b * c, a * b - c * d, a * c - b * d]] }],
  [11, 'Suku banyak', T_ALJ, '2S', (r) => { const a = r(1, 5), b = r(1, 9), k = r(1, 4); return [`Sisa pembagian x² + ${a}x + ${b} oleh (x − ${k}) adalah ...`, k * k + a * k + b, [k * k - a * k + b, b, k * k + a * k]] }],
  // Kelas 12
  [12, 'Turunan', 'Menentukan turunan fungsi dan penerapannya', '1S', (r) => { const a = r(2, 6), n = r(3, 5), b = r(2, 9); return [`Turunan pertama dari f(x) = ${a}x^${n} + ${b}x adalah ...`, `${a * n}x^${n - 1} + ${b}`, [`${a * n}x^${n} + ${b}`, `${a}x^${n - 1} + ${b}`, `${a * n}x^${n - 1} + ${b}x`]] }],
  [12, 'Integral', 'Menentukan integral fungsi aljabar', '2S', (r) => { const a = r(1, 5), b = r(1, 9), k = r(1, 4); return [`Nilai integral tentu dari (${2 * a}x + ${b}) terhadap x pada batas 0 sampai ${k} adalah ...`, a * k * k + b * k, [2 * a * k + b, a * k * k + b, 2 * a * k * k + b * k]] }],
  [12, 'Kombinasi', T_PEL, '2S', (r) => { const n = r(5, 12); return [`Dari ${n} siswa akan dipilih 2 orang sebagai wakil kelas tanpa membedakan jabatan. Banyak cara memilihnya adalah ...`, n * (n - 1) / 2, [n * (n - 1), 2 * n, n * n]] }],
  [12, 'Permutasi', T_PEL, '2S', (r) => { const n = r(5, 12); return [`Dari ${n} calon akan dipilih seorang ketua dan seorang sekretaris. Banyak susunan yang mungkin adalah ...`, n * (n - 1), [n * (n - 1) / 2, 2 * n, n * n]] }],
  [12, 'Limit fungsi', 'Menentukan limit fungsi aljabar', '2S', (r) => { const a = r(2, 12); return [`Nilai limit (x² − ${a * a})/(x − ${a}) untuk x mendekati ${a} adalah ...`, 2 * a, [a, 0, a * a]] }],
]

const VARIASI = 8
export function soalMatematika(): SoalBawaan[] {
  return POLA.flatMap(([kelas, materi, tp, nilai, buat], i) => {
    const rnd = pengacak(1000 + i), r: R = (a, b) => a + Math.floor(rnd() * (b - a + 1)), sudah = new Set<string>(), hasil: SoalBawaan[] = []
    for (let coba = 0; coba < 60 && hasil.length < VARIASI; coba++) {
      const [teks, benar, salah] = buat(r), t = (x: number | string) => (typeof x === 'number' ? f(x) : x)
      const beda = [...new Set((salah ?? []).map(t))].filter((x) => x !== t(benar))
      // Angka yang menghasilkan pengecoh kembar dilewati, diganti angka lain.
      if (sudah.has(teks) || (salah && beda.length < 3)) continue
      sudah.add(teks); hasil.push({ kunciMapel: 'mtk', awal: kelas, akhir: kelas, materi, tp, bentuk: salah ? 'pg' : 'isian', level: `L${nilai[0]}`, sukar: { M: 'Mudah', S: 'Sedang', K: 'Sukar' }[nilai[1]]!, teks, jawab: t(benar), salah: beda.slice(0, 3), bahas: '' })
    }
    return hasil
  })
}
