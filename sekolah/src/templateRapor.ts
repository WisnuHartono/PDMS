// Daftar template siap pakai untuk ketiga bank kalimat rapor. Bentuk datanya sama dengan catatan bank sekolah, jadi bisa langsung disalin.
import { gabung, hash, haluskanTp, sebutNama } from './bahasaRapor'
import { KUAT, LEMAH, NAMA_FASE, NAMA_RUMPUN, SARAN, UMUM, UMUM_FASE, type Fase, type Rumpun, type Tingkat } from './bankMapel'
import { ATTITUDE, CATATAN_KHUSUS, EKSKUL, KOKUR, KOKUR_PAUD, PERTUMBUHAN, PREDIKAT, REFLEKSI_GURU, REFLEKSI_ORTU, SOSIAL, SPIRITUAL } from './bankTemplate'
import { PEMBUKA_WALI, PENUTUP_WALI } from './catatanWali'
import { NAMA_TINGKAT } from './deskripsiRapor'
import { buatNarasi, LABEL_BANK, type Capaian, type ElemenPaud } from './narasiPaud'
import type { Arsip } from './types'

export type DataTemplate = Record<string, string> & { teks: string }
export const REGISTER_BANK = ['bank-narasi', 'bank-deskripsi', 'bank-rapor']
export const BAGIAN_RAPOR = ['Catatan wali kelas', 'Kokurikuler', 'Ekstrakurikuler', 'Sikap spiritual', 'Sikap sosial', 'Pertumbuhan dan kesehatan', 'Refleksi guru', 'Refleksi orang tua', 'Keputusan', 'Attitude & Learning Habits'] as const
export type BagianRapor = (typeof BAGIAN_RAPOR)[number]
/** Kolom isian di Catatan Rapor dan bagian template yang cocok. */
export const BAGIAN_ISIAN: Record<string, BagianRapor> = { kokurikuler: 'Kokurikuler', sikapSpiritual: 'Sikap spiritual', sikapSosial: 'Sikap sosial', pertumbuhan: 'Pertumbuhan dan kesehatan', refleksiGuru: 'Refleksi guru', refleksiOrtu: 'Refleksi orang tua', attitude: 'Attitude & Learning Habits' }

const CAPAIAN: Capaian[] = ['BB', 'MB', 'BSH', 'BSB'], USIA = ['2-3 tahun', '3-4 tahun', '4-5 tahun', '5-6 tahun'], TINGKAT: Tingkat[] = [5, 4, 3, 2, 1]
const TERBILANG = ['satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas', 'dua belas']
const ke = <T,>(xs: T[], i: number) => xs[i % xs.length]

function narasiPaud(): DataTemplate[] {
  const out: DataTemplate[] = []
  for (const [i, el] of (Object.keys(LABEL_BANK) as ElemenPaud[]).entries()) for (const usia of USIA) for (const capaian of CAPAIAN) for (let v = 0; v < 3; v++)
    out.push({ elemen: LABEL_BANK[el], usia, capaian, teks: buatNarasi({ nama: '{nama}', namaMapel: ['agama', 'jati', 'literasi', 'kokurikuler'][i], capaian, usia, variasi: v, seed: usia }) })
  return out
}

function deskripsi(): DataTemplate[] {
  const out: DataTemplate[] = [], tulis = (jenjang: string, rumpun: string, bagian: string, tingkat: string, xs: string[]) => { for (const teks of xs) out.push({ jenjang, rumpun, bagian, tingkat, teks }) }
  for (const f of Object.keys(NAMA_FASE) as Fase[]) for (const r of Object.keys(NAMA_RUMPUN) as Rumpun[]) for (const t of TINGKAT) {
    const buka = [...UMUM_FASE[f][t], ...UMUM[t]], saran = SARAN[r][f === 'sd' ? 'dasar' : 'lanjut'][t >= 4 ? 0 : t === 3 ? 1 : 2], n = hash(`${r}${t}`)
    tulis(NAMA_FASE[f], NAMA_RUMPUN[r], 'Paragraf lengkap', NAMA_TINGKAT[t], [0, 1, 2].map((i) =>
      sebutNama([ke(buka, n + i), ke(KUAT[t >= 3 ? (t as 3 | 4 | 5) : 3], n + i), ke(LEMAH[t >= 3 ? 3 : (t as 1 | 2)], n + i + 1).replace(/\{tp\}/g, '{tp2}'), ke(saran, i)].join(' '), '{nama}')))
  }
  for (const t of TINGKAT) {
    tulis('Semua', 'Semua', 'Pembuka', NAMA_TINGKAT[t], UMUM[t])
    for (const f of Object.keys(NAMA_FASE) as Fase[]) tulis(NAMA_FASE[f], 'Semua', 'Pembuka', NAMA_TINGKAT[t], UMUM_FASE[f][t])
    if (t >= 3) tulis('Semua', 'Semua', 'Kekuatan', NAMA_TINGKAT[t], KUAT[t as 3 | 4 | 5])
    if (t <= 3) tulis('Semua', 'Semua', 'Perlu dilatih', NAMA_TINGKAT[t], LEMAH[t as 1 | 2 | 3])
    for (const r of Object.keys(NAMA_RUMPUN) as Rumpun[]) for (const [jenjang, k] of [['SD', 'dasar'], ['Semua', 'lanjut']] as const) tulis(jenjang, NAMA_RUMPUN[r], 'Saran', NAMA_TINGKAT[t], SARAN[r][k][t >= 4 ? 0 : t === 3 ? 1 : 2])
  }
  return out
}

function lainnya(): DataTemplate[] {
  const out: DataTemplate[] = [], tulis = (bagian: BagianRapor, jenjang: string, topik: string, capaian: string, teks: string) => { for (const x of teks.split('|')) out.push({ bagian, jenjang, topik, capaian, teks: x }) }
  for (const f of Object.keys(NAMA_FASE) as Fase[]) for (const t of TINGKAT) for (let i = 0; i < 3; i++) {
    const tutup = PENUTUP_WALI[f][t <= 2 ? 1 : 0]
    tulis('Catatan wali kelas', NAMA_FASE[f], 'Hasil belajar', NAMA_TINGKAT[t], sebutNama([ke(PEMBUKA_WALI[t], i), ke(tutup, i), ke(tutup, i + 1)].join(' '), '{nama}'))
  }
  for (const [j, topik, teks] of CATATAN_KHUSUS) tulis('Catatan wali kelas', j, topik, 'Semua', teks)
  for (const [topik, e] of Object.entries(KOKUR)) e.forEach((x, i) => tulis('Kokurikuler', 'Semua', topik, PREDIKAT[i], x))
  for (const [topik, e] of Object.entries(KOKUR_PAUD)) e.forEach((x, i) => tulis('Kokurikuler', 'PAUD', topik, CAPAIAN[3 - i], x))
  for (const [topik, e] of Object.entries(EKSKUL)) e.forEach((x, i) => tulis('Ekstrakurikuler', 'Semua', topik, PREDIKAT[i], x))
  SPIRITUAL.forEach((x, i) => tulis('Sikap spiritual', 'Semua', 'Sikap', PREDIKAT[i], x))
  SOSIAL.forEach((x, i) => tulis('Sikap sosial', 'Semua', 'Sikap', PREDIKAT[i], x))
  ATTITUDE.forEach((x, i) => tulis('Attitude & Learning Habits', 'Semua', 'Attitude', PREDIKAT[i], x))
  for (const [bagian, isi] of [['Pertumbuhan dan kesehatan', PERTUMBUHAN], ['Refleksi guru', REFLEKSI_GURU], ['Refleksi orang tua', REFLEKSI_ORTU]] as const) for (const [topik, teks] of isi) tulis(bagian, 'PAUD', topik, 'Semua', teks)
  for (const [j, dari, sampai] of [['SD', 1, 6], ['SMP', 7, 9], ['SMA', 10, 12], ['SMK', 10, 12]] as const) {
    for (let k = dari + 1; k <= sampai; k++) tulis('Keputusan', j, 'Naik kelas', 'Semua', `Naik ke kelas ${k} (${TERBILANG[k - 1]})`)
    for (let k = dari; k <= sampai; k++) tulis('Keputusan', j, 'Tinggal kelas', 'Semua', `Tinggal di kelas ${k} (${TERBILANG[k - 1]})`)
    tulis('Keputusan', j, 'Kelulusan', 'Semua', `Lulus dari ${j}`)
  }
  tulis('Keputusan', 'PAUD', 'Naik kelompok', 'Semua', 'Melanjutkan ke Kelompok B|Melanjutkan ke Sekolah Dasar')
  tulis('Keputusan', 'PKBM', 'Kesetaraan', 'Semua', 'Melanjutkan ke tingkat berikutnya|Lulus program kesetaraan Paket A|Lulus program kesetaraan Paket B|Lulus program kesetaraan Paket C')
  return out
}

const simpan = new Map<string, DataTemplate[]>()
export function templateBank(register: string): DataTemplate[] {
  if (!simpan.has(register)) {
    const lihat = new Set<string>(), xs = register === 'bank-narasi' ? narasiPaud() : register === 'bank-deskripsi' ? deskripsi() : register === 'bank-rapor' ? lainnya() : []
    simpan.set(register, xs.filter((x) => { const k = idTemplate(register, x); return !lihat.has(k) && !!lihat.add(k) }))
  }
  return simpan.get(register)!
}
/** Id tetap, supaya template yang sama tidak tersalin dua kali. */
export const idTemplate = (register: string, d: DataTemplate) => { const k = JSON.stringify(Object.entries(d).sort()); return `tpl|${register}|${hash(k).toString(36)}${hash(`${k}#`).toString(36)}` }
export const salinTemplate = (register: string, d: DataTemplate): Arsip => ({ id: idTemplate(register, d), register, data: { ...d }, dibuat: new Date().toISOString() })

/** Nilai kosong atau "Semua" cocok dengan pilihan apa pun. */
export const cocokTemplate = (d: Record<string, unknown>, f: Record<string, string>, cari = '') =>
  Object.entries(f).every(([k, v]) => !v || v === 'Semua' || !d[k] || d[k] === 'Semua' || d[k] === v) && (!cari || String(d.teks ?? '').toLowerCase().includes(cari.toLowerCase()))

/** Isi penanda. Kalimat yang penandanya tidak punya data dibuang, jadi tidak ada kurung kurawal di rapor. */
export function isiTemplate(teks: string, x: { nama: string; mapel?: string; ekskul?: string; tp?: string[]; tp2?: string[] }) {
  const isi: Record<string, string | undefined> = { nama: x.nama, mapel: x.mapel, ekskul: x.ekskul, tp: x.tp?.length ? gabung(x.tp.map(haluskanTp)) : undefined, tp2: x.tp2?.length ? gabung(x.tp2.map(haluskanTp)) : undefined }
  return teks.replace(/([.!?])\s+/g, '$1\n').split('\n').filter((k) => [...k.matchAll(/\{(\w+)\}/g)].every((m) => isi[m[1]])).map((k) => k.replace(/\{(\w+)\}/g, (_, p: string) => isi[p]!)).join(' ')
}

/** Keputusan yang menyebut kelas hanya cocok untuk kelas itu: naik ke kelas berikutnya atau tinggal di kelas sekarang. */
export function keputusanCocok(teks: string, tingkat: string) {
  const k = /^(Naik|Tinggal)\D*(\d+)/.exec(teks), g = parseInt(tingkat, 10)
  return !k || !g || +k[2] === (k[1] === 'Naik' ? g + 1 : g)
}
