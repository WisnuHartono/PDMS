import { gabung, haluskanTp } from './bahasaRapor'
// Definisi kurikulum sebagai data + aturan hitung. Untuk menambah kurikulum baru
// (mis. kurikulum luar negeri), cukup tambahkan objek `Kurikulum` ke daftar KURIKULUM.
import { fotoDari, simpanFoto } from './fotoKegiatan'
import type { Jenjang } from './types'
import { getGayaDeskripsi, susunDeskripsi, type KonteksDeskripsi } from './deskripsiRapor'

export type Baris = Record<string, number | string | undefined>

export interface KomponenNilai {
  key: string
  label: string
  type: 'number' | 'text' | 'select'
  options?: string[]
  /** Tampilkan satu kolom per tujuan pembelajaran (key menjadi `tp0`, `tp1`, ...). */
  perTujuan?: boolean
  width?: number
}

export interface HasilAkhir {
  nilai?: number
  predikat?: string
  deskripsi?: string
  /** kolom tambahan khusus kurikulum (mis. keterampilan K13) */
  extra?: Record<string, string | number | undefined>
}

export interface KolomRapor {
  label: string
  width?: string
  align?: 'left' | 'center'
  get: (h: HasilAkhir) => string | number | undefined
}

export interface Kurikulum {
  id: string
  nama: string
  singkat: string
  asal: 'Indonesia' | 'Internasional'
  jenjang: Jenjang[]
  /** Istilah untuk tujuan pembelajaran (TP / KD / Learning Objective / Elemen). */
  istilahTujuan: string
  komponen: KomponenNilai[]
  hitung: (baris: Baris | undefined, tujuan: string[], kkm: number, konteks?: KonteksDeskripsi) => HasilAkhir
  kolomRapor: KolomRapor[]
  /** Isian naratif non-mapel di rapor (sikap, kokurikuler, dsb). */
  isianRapor: { key: string; label: string; options?: string[]; angka?: boolean; /** boleh pilih beberapa; disimpan dipisah "; " */ pilihan?: string[] }[]
  /** Keterangan skala nilai yang dicetak di bawah tabel nilai. */
  skala?: () => string
  judulRapor: string
  /** true = rapor berupa narasi per elemen (PAUD), bukan tabel angka */
  naratif?: boolean
}

const num = (v: unknown): number | undefined => {
  if (v === '' || v === undefined || v === null) return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

export const avg = (xs: (number | undefined)[]): number | undefined => {
  const v = xs.filter((x): x is number => x !== undefined)
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined
}

const round = (n: number | undefined) => (n === undefined ? undefined : Math.round(n))

export function tpScores(baris: Baris | undefined, tujuan: string[]) {
  return tujuan.map((t, i) => ({ t, v: num(baris?.[`tp${i}`]) })).filter((x) => x.v !== undefined) as { t: string; v: number }[]
}

const lcFirst = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s)

/** Deskripsi capaian kompetensi gaya Kurikulum Merdeka: TP tertinggi & terendah relatif terhadap KKTP. */
export function deskripsiMerdeka(baris: Baris | undefined, tujuan: string[], kkm: number) {
  const s = tpScores(baris, tujuan)
  if (!s.length) return ''
  const sorted = [...s].sort((a, b) => b.v - a.v)
  const rendah = sorted.filter((x) => x.v < kkm).reverse()
  const parts: string[] = []
  // Semua TP tuntas: sorot TP terkuat, dan TP terlemah sebagai ruang peningkatan.
  // Ada TP belum tuntas: sorot TP tuntas terkuat, dan TP belum tuntas sebagai perlu bimbingan.
  const tinggi = rendah.length ? sorted.filter((x) => x.v >= kkm) : sorted.slice(0, Math.max(1, Math.min(2, sorted.length - 1)))
  const sebut = (xs: typeof s) => gabung(xs.slice(0, 2).map((x) => haluskanTp(x.t)))
  if (tinggi.length) parts.push(`Sudah baik dalam ${sebut(tinggi)}.`)
  if (rendah.length) parts.push(`Perlu bimbingan dalam ${sebut(rendah)}.`)
  else if (sorted.length > 1) parts.push(`Masih dapat ditingkatkan dalam ${sebut(sorted.slice(-1))}.`)
  return parts.join(' ')
}

/** Predikat K13 berdasarkan KKM: interval = (100 - KKM) / 3. */
export function predikatK13(n: number | undefined, kkm: number) {
  if (n === undefined) return undefined
  const i = (100 - kkm) / 3
  if (n >= kkm + 2 * i) return 'A'
  if (n >= kkm + i) return 'B'
  if (n >= kkm) return 'C'
  return 'D'
}

/** Delapan dimensi profil lulusan (Permendikdasmen No. 10 Tahun 2025). */
export const DIMENSI_LULUSAN = ['Keimanan dan ketakwaan terhadap Tuhan YME', 'Kewargaan', 'Penalaran kritis', 'Kreativitas', 'Kolaborasi', 'Kemandirian', 'Kesehatan', 'Komunikasi']
const KOKURIKULER: Kurikulum['isianRapor'] = [
  { key: 'dimensi', label: 'Dimensi profil lulusan yang dikembangkan', pilihan: DIMENSI_LULUSAN },
  { key: 'kokurikuler', label: 'Kokurikuler' },
]

const MERDEKA: Kurikulum = {
  id: 'merdeka',
  nama: 'Kurikulum Merdeka',
  singkat: 'Merdeka',
  asal: 'Indonesia',
  jenjang: ['SD', 'SMP', 'SMA', 'SMK', 'PKBM'],
  istilahTujuan: 'Tujuan Pembelajaran (TP)',
  komponen: [
    { key: 'tp', label: 'Sumatif TP', type: 'number', perTujuan: true, width: 64 },
    { key: 'sas', label: 'SAS', type: 'number', width: 64 },
    { key: 'deskripsi', label: 'Deskripsi manual (opsional)', type: 'text', width: 260 },
  ],
  hitung(b, tujuan, kkm, konteks) {
    const lm = avg(tpScores(b, tujuan).map((x) => x.v))
    const sas = num(b?.sas)
    const nilai = round(avg([lm, sas]))
    const manual = b?.modeDesk === 'otomatis' ? '' : typeof b?.deskripsi === 'string' && b.deskripsi.trim() ? b.deskripsi.trim() : ''
    const otomatis = getGayaDeskripsi() === 'ringkas' ? deskripsiMerdeka(b, tujuan, kkm) : susunDeskripsi({ ...konteks, tp: tpScores(b, tujuan), akhir: sas, nilai, kkm, variasi: num(b?.variasiDesk) })
    return { nilai, deskripsi: manual || otomatis }
  },
  kolomRapor: [
    { label: 'Nilai Akhir', width: '70px', align: 'center', get: (h) => h.nilai },
    { label: 'Capaian Kompetensi', get: (h) => h.deskripsi },
  ],
  isianRapor: KOKURIKULER,
  judulRapor: 'LAPORAN HASIL BELAJAR',
}

const K13: Kurikulum = {
  id: 'k13',
  nama: 'Kurikulum 2013',
  singkat: 'K13',
  asal: 'Indonesia',
  jenjang: ['SD', 'SMP', 'SMA', 'SMK'],
  istilahTujuan: 'Kompetensi Dasar (KD)',
  komponen: [
    { key: 'tp', label: 'NH KD', type: 'number', perTujuan: true, width: 60 },
    { key: 'pas', label: 'PAS', type: 'number', width: 60 },
    { key: 'ket', label: 'Keterampilan', type: 'number', width: 90 },
  ],
  hitung(b, tujuan, kkm, konteks) {
    const s = tpScores(b, tujuan)
    const nh = avg(s.map((x) => x.v))
    const pas = num(b?.pas)
    // bobot NH : PAS = 2 : 1
    const nilai = nh !== undefined && pas !== undefined ? Math.round((2 * nh + pas) / 3) : round(nh ?? pas)
    const ket = round(num(b?.ket))
    const sorted = [...s].sort((a, c) => c.v - a.v)
    const pred = predikatK13(nilai, kkm)
    const kata = { A: 'Sangat baik', B: 'Baik', C: 'Cukup', D: 'Perlu bimbingan' }
    let deskripsi = ''
    if (getGayaDeskripsi() !== 'ringkas') deskripsi = susunDeskripsi({ ...konteks, tp: s, akhir: pas, nilai, kkm, variasi: num(b?.variasiDesk) })
    else if (sorted.length && pred) {
      deskripsi = `${kata[pred as keyof typeof kata]} dalam ${lcFirst(sorted[0].t)}`
      if (sorted.length > 1) deskripsi += `, perlu peningkatan dalam ${lcFirst(sorted[sorted.length - 1].t)}`
      deskripsi += '.'
    }
    return {
      nilai, predikat: pred, deskripsi,
      extra: { ket, predKet: predikatK13(ket, kkm) },
    }
  },
  kolomRapor: [
    { label: 'Pengetahuan', width: '60px', align: 'center', get: (h) => h.nilai },
    { label: 'Pred.', width: '40px', align: 'center', get: (h) => h.predikat },
    { label: 'Keterampilan', width: '60px', align: 'center', get: (h) => h.extra?.ket },
    { label: 'Pred.', width: '40px', align: 'center', get: (h) => h.extra?.predKet },
    { label: 'Deskripsi', get: (h) => h.deskripsi },
  ],
  isianRapor: [
    { key: 'sikapSpiritualPredikat', label: 'Sikap Spiritual - Predikat', options: ['Sangat Baik', 'Baik', 'Cukup', 'Kurang'] },
    { key: 'sikapSpiritual', label: 'Sikap Spiritual - Deskripsi' },
    { key: 'sikapSosialPredikat', label: 'Sikap Sosial - Predikat', options: ['Sangat Baik', 'Baik', 'Cukup', 'Kurang'] },
    { key: 'sikapSosial', label: 'Sikap Sosial - Deskripsi' },
  ],
  judulRapor: 'LAPORAN HASIL BELAJAR PESERTA DIDIK',
}

export const CAPAIAN_PAUD = ['BB', 'MB', 'BSH', 'BSB']
const CAPAIAN_PAUD_LABEL: Record<string, string> = {
  BB: 'Belum Berkembang', MB: 'Mulai Berkembang', BSH: 'Berkembang Sesuai Harapan', BSB: 'Berkembang Sangat Baik',
}

const PAUD: Kurikulum = {
  id: 'paud-merdeka',
  nama: 'Kurikulum Merdeka PAUD',
  singkat: 'Merdeka PAUD',
  asal: 'Indonesia',
  jenjang: ['PAUD', 'TK'],
  istilahTujuan: 'Tujuan Pembelajaran',
  komponen: [
    { key: 'capaian', label: 'Capaian', type: 'select', options: CAPAIAN_PAUD, width: 90 },
    { key: 'deskripsi', label: 'Narasi perkembangan', type: 'text', width: 420 },
  ],
  hitung(b) {
    const c = typeof b?.capaian === 'string' ? b.capaian : undefined
    return { predikat: c ? CAPAIAN_PAUD_LABEL[c] ?? c : undefined, deskripsi: typeof b?.deskripsi === 'string' ? b.deskripsi : '', extra: { capaian: c, ...simpanFoto(fotoDari(b)) } }
  },
  kolomRapor: [
    { label: 'Capaian', width: '150px', align: 'center', get: (h) => h.predikat },
    { label: 'Narasi Perkembangan', get: (h) => h.deskripsi },
  ],
  isianRapor: [
    { key: 'bb', label: 'Berat badan (kg)', angka: true },
    { key: 'tb', label: 'Tinggi badan (cm)', angka: true },
    { key: 'lk', label: 'Lingkar kepala (cm)', angka: true },
    ...KOKURIKULER,
    { key: 'pertumbuhan', label: 'Catatan Pertumbuhan dan Kesehatan' },
    { key: 'refleksiGuru', label: 'Refleksi Guru' },
    { key: 'refleksiOrtu', label: 'Refleksi Orang Tua' },
  ],
  judulRapor: 'LAPORAN PERKEMBANGAN ANAK DIDIK',
  naratif: true,
}

// Batas nilai terendah tiap grade. Bawaan aplikasi, bukan ketetapan Cambridge/IB; sekolah dapat mengubahnya di Pengaturan.
export const GRADE_HURUF = ['A*', 'A', 'B', 'C', 'D', 'E'] // di bawah E = U
export const GRADE_IB = ['7', '6', '5', '4', '3', '2'] // di bawah 2 = 1
export interface BatasGrade { huruf: number[]; ib: number[] }
export const BATAS_BAWAAN: BatasGrade = { huruf: [90, 80, 70, 60, 50, 40], ib: [85, 75, 65, 55, 40, 25] }
/** Sah bila 6 angka 1-100 yang selalu menurun. */
export const batasSah = (b: unknown): b is number[] => Array.isArray(b) && b.length === 6 && b.every((n, i) => Number.isFinite(n) && n >= 1 && n <= 100 && (i === 0 || n < b[i - 1]))
let batas = BATAS_BAWAAN
export const setBatasGrade = (b?: Partial<BatasGrade>) => { batas = { huruf: batasSah(b?.huruf) ? b.huruf : BATAS_BAWAAN.huruf, ib: batasSah(b?.ib) ? b.ib : BATAS_BAWAAN.ib } }

const gradeDari = (n: number | undefined, b: number[], nama: string[], bawah: string) => (n === undefined ? undefined : nama[b.findIndex((x) => n >= x)] ?? bawah)
export const gradeHuruf = (n: number | undefined) => gradeDari(n, batas.huruf, GRADE_HURUF, 'U')
export const gradeIb = (n: number | undefined) => gradeDari(n, batas.ib, GRADE_IB, '1')
const teksSkala = (b: number[], nama: string[], bawah: string) => `${nama.map((g, i) => `${g} = ${b[i]}–${i ? b[i - 1] - 1 : 100}`).join(', ')}, ${bawah} = below ${b[5]}`

export const EFFORT = ['Excellent', 'Good', 'Satisfactory', 'Needs improvement']

const internasional = (id: string, nama: string, singkat: string, grade: (n: number | undefined) => string | undefined, skala: () => string): Kurikulum => ({
  id, nama, singkat,
  asal: 'Internasional',
  jenjang: ['SD', 'SMP', 'SMA', 'SMK'],
  istilahTujuan: 'Learning Objective',
  komponen: [
    { key: 'tp', label: 'Assessment', type: 'number', perTujuan: true, width: 64 },
    { key: 'exam', label: 'Exam', type: 'number', width: 64 },
    { key: 'effort', label: 'Effort', type: 'select', options: EFFORT, width: 130 },
    { key: 'comment', label: 'Teacher comment', type: 'text', width: 300 },
  ],
  hitung(b, tujuan) {
    const cw = avg(tpScores(b, tujuan).map((x) => x.v))
    const exam = num(b?.exam)
    // coursework 40%, exam 60%
    const nilai = cw !== undefined && exam !== undefined ? Math.round(cw * 0.4 + exam * 0.6) : round(cw ?? exam)
    return { nilai, predikat: grade(nilai), deskripsi: typeof b?.comment === 'string' ? b.comment : '', extra: { effort: b?.effort } }
  },
  kolomRapor: [
    { label: 'Score', width: '55px', align: 'center', get: (h) => h.nilai },
    { label: 'Grade', width: '55px', align: 'center', get: (h) => h.predikat },
    { label: 'Effort', width: '100px', align: 'center', get: (h) => h.extra?.effort },
    { label: 'Comment', width: '40%', get: (h) => h.deskripsi },
  ],
  isianRapor: [{ key: 'attitude', label: 'Attitude & Learning Habits' }],
  skala: () => `Grading scale (school-defined): ${skala()}. Score = coursework 40% + exam 60%. Effort: ${EFFORT.join(', ')}.`,
  judulRapor: 'STUDENT PROGRESS REPORT',
})

const INTERNASIONAL = internasional('intl-letter', 'International (Letter Grade A*-U)', 'International', gradeHuruf, () => teksSkala(batas.huruf, GRADE_HURUF, 'U'))
const INTERNASIONAL_IB = internasional('intl-ib', 'International (Scale 1-7, IB style)', 'International 1-7', gradeIb, () => teksSkala(batas.ib, GRADE_IB, '1'))

export const KURIKULUM: Kurikulum[] = [MERDEKA, K13, PAUD, INTERNASIONAL, INTERNASIONAL_IB]

export function getKurikulum(id: string | undefined): Kurikulum {
  return KURIKULUM.find((k) => k.id === id) ?? MERDEKA
}

export function kurikulumDefault(j: string): string {
  return j === 'PAUD' || j === 'TK' ? 'paud-merdeka' : 'merdeka'
}
