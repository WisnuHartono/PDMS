// Perhitungan untuk menu Alat Bantu. Murni (tanpa UI) supaya mudah diuji.
import { acaraPada, type Acara } from './dasbor'
import { terbilang } from './keuangan'
import type { Siswa } from './types'
import { BULAN, HARI, isoDate, parseIso } from './util'

export function acak<T>(a: T[], rnd: () => number = Math.random): T[] {
  const x = [...a]
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [x[i], x[j]] = [x[j], x[i]] }
  return x
}
/** Membagi rata ke `n` kelompok; `sifat` (mis. jenis kelamin) disebar seimbang bila diisi. */
export function bagiKelompok<T>(a: T[], n: number, sifat?: (x: T) => string, rnd?: () => number): T[][] {
  const jml = Math.max(1, Math.min(n, a.length || 1)), k: T[][] = Array.from({ length: jml }, () => [])
  const urut = acak(a, rnd)
  if (sifat) urut.sort((x, y) => sifat(x).localeCompare(sifat(y)))
  urut.forEach((x, i) => k[i % jml].push(x))
  return k
}
/** Selang-seling dua kelompok sifat (mis. L dan P) sejauh jumlahnya memungkinkan. */
export function selang<T>(a: T[], sifat: (x: T) => string): T[] {
  const grup = [...new Set(a.map(sifat))].map((s) => a.filter((x) => sifat(x) === s)).sort((x, y) => y.length - x.length), out: T[] = []
  while (grup.some((g) => g.length)) for (const g of grup) { const x = g.shift(); if (x) out.push(x) }
  return out
}

export interface PesertaUjian { siswaId: string; kelas: string; nomor: string; ruang: number; meja: number }
/** Nomor peserta dan ruang ujian. `campur`: siswa antar kelas berselang agar yang duduk berdekatan berbeda kelas. */
export function pesertaUjian(kelas: { nama: string; siswaIds: string[] }[], o: { perRuang: number; campur: boolean; awalan: string }): PesertaUjian[] {
  const semua = kelas.flatMap((k) => k.siswaIds.map((siswaId) => ({ siswaId, kelas: k.nama })))
  const per = Math.max(1, o.perRuang)
  return (o.campur ? selang(semua, (x) => x.kelas) : semua).map((x, i) => {
    const ruang = Math.floor(i / per) + 1
    return { ...x, ruang, meja: (i % per) + 1, nomor: `${o.awalan}${String(ruang).padStart(2, '0')}-${String(i + 1).padStart(3, '0')}` }
  })
}

export interface Butir { no: number; kunci: string; benar: number; p: number; d: number; pilihan: Record<string, number>; kosong: number; tingkat: 'Sukar' | 'Sedang' | 'Mudah'; saran: 'Dipakai' | 'Diperbaiki' | 'Diganti' }
/** Hanya huruf A–E; tanda lain (-, ., spasi ganda) dianggap tidak dijawab. */
export const rapikanJawaban = (t: string) => t.toUpperCase().replace(/[\s,;]/g, '').replace(/[^A-E]/g, '-')
/**
 * Analisis butir soal pilihan ganda: tingkat kesukaran p, daya beda D (kelompok atas dan bawah 27%), sebaran pilihan, dan reliabilitas KR-20.
 * Batas kesukaran 0,30 dan 0,70; D di bawah 0,20 diganti, di bawah 0,30 diperbaiki.
 */
export function analisisButir(kunci: string, jawaban: string[]) {
  const k = rapikanJawaban(kunci), j = jawaban.map(rapikanJawaban), n = j.length
  const skor = j.map((x) => [...k].filter((c, i) => c !== '-' && x[i] === c).length)
  const urut = j.map((_, i) => i).sort((a, b) => skor[b] - skor[a]), g = Math.max(1, Math.round(n * 0.27)), atas = urut.slice(0, g), bawah = urut.slice(-g)
  const butir: Butir[] = [...k].map((c, i) => {
    const betul = (s: number) => c !== '-' && j[s][i] === c, benar = j.filter((_, s) => betul(s)).length, p = n ? benar / n : 0
    const d = n > 1 ? (atas.filter(betul).length - bawah.filter(betul).length) / g : 0
    const pilihan: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, E: 0 }
    let kosong = 0
    for (const x of j) if (x[i] && x[i] !== '-') pilihan[x[i]]++; else kosong++
    return { no: i + 1, kunci: c, benar, p, d, pilihan, kosong, tingkat: p < 0.3 ? 'Sukar' : p > 0.7 ? 'Mudah' : 'Sedang', saran: d < 0.2 ? 'Diganti' : d < 0.3 ? 'Diperbaiki' : 'Dipakai' }
  })
  const rata = n ? skor.reduce((a, b) => a + b, 0) / n : 0, ragam = n ? skor.reduce((a, b) => a + (b - rata) ** 2, 0) / n : 0
  const kr20 = k.length > 1 && ragam > 0 ? (k.length / (k.length - 1)) * (1 - butir.reduce((a, b) => a + b.p * (1 - b.p), 0) / ragam) : undefined
  return { butir, skor, nilai: skor.map((x) => (k.length ? Math.round((x / k.length) * 100) : 0)), rata, kr20 }
}

export interface BulanEfektif { bulan: string; hari: number; efektif: number; libur: number; pekan: number; ket: string[] }
/** Hari efektif per bulan: hari kerja sekolah dikurangi libur di Kalender Pendidikan. Pekan efektif = pekan dengan minimal 3 hari efektif. */
export function hariEfektif(dari: string, sampai: string, sabtu: boolean, acara: Acara[]): BulanEfektif[] {
  const out: BulanEfektif[] = [], pekan = new Map<string, { n: number; b: BulanEfektif }>()
  for (const d = parseIso(dari), z = parseIso(sampai); d <= z && out.length < 25; d.setDate(d.getDate() + 1)) {
    const t = isoDate(d), nama = `${BULAN[d.getMonth()]} ${d.getFullYear()}`
    let b = out[out.length - 1]
    if (b?.bulan !== nama) out.push((b = { bulan: nama, hari: 0, efektif: 0, libur: 0, pekan: 0, ket: [] }))
    b.hari++
    if (d.getDay() === 0 || (!sabtu && d.getDay() === 6)) continue
    const l = acaraPada(acara, t).find((a) => a.libur)
    if (l) { b.libur++; if (!b.ket.includes(l.nama)) b.ket.push(l.nama); continue }
    b.efektif++
    const s = new Date(d); s.setDate(d.getDate() - ((d.getDay() + 6) % 7))
    const k = isoDate(s), p = pekan.get(k) ?? { n: 0, b }
    p.n++; pekan.set(k, p)
  }
  for (const p of pekan.values()) if (p.n >= 3) p.b.pekan++
  return out
}
/** Usia pada tanggal tertentu dalam tahun dan bulan penuh. */
export function usiaPada(lahir: string, pada: string) {
  const a = parseIso(lahir), b = parseIso(pada)
  let n = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth()
  if (b.getDate() < a.getDate()) n--
  return n < 0 ? undefined : { tahun: Math.floor(n / 12), bulan: n % 12, total: n }
}
export const isiPesan = (t: string, d: Record<string, string>) => t.replace(/\{(\w+)\}/g, (m, k) => d[k] ?? m)

/** Nilai 0 sampai 100 dari jumlah benar; `salah` = pengurangan tiap jawaban salah. Dibulatkan 2 angka. */
export const nilaiSkor = (benar: number, soal: number, salah = 0) => Math.max(0, Math.round(((benar - (soal - benar) * salah) / soal) * 10000) / 100)

/** Kalimat pembuka berita acara: "Pada hari ini Senin tanggal ... bulan ... tahun ...". */
export function tanggalKata(tgl: string) {
  const d = parseIso(tgl), k = (n: number) => terbilang(n)
  return `Pada hari ini ${HARI[d.getDay()]} tanggal ${k(d.getDate())} bulan ${BULAN[d.getMonth()]} tahun ${k(d.getFullYear())}`
}

interface BarisRekap { nama: string; l: number; p: number; isi: Record<string, number> }
export function tabelRekap(kelas: { nama: string; siswa: Siswa[] }[], per: 'agama' | 'usia', hari: string): { kolom: string[]; baris: BarisRekap[]; total: BarisRekap } {
  const kunci = (s: Siswa) => (per === 'agama' ? s.agama || 'Belum diisi' : (() => { const u = s.tanggalLahir && usiaPada(s.tanggalLahir, hari); return u ? `${u.tahun} th` : 'Belum diisi' })())
  const total: BarisRekap = { nama: 'Jumlah', l: 0, p: 0, isi: {} }
  const baris = kelas.map((k) => {
    const b: BarisRekap = { nama: k.nama, l: 0, p: 0, isi: {} }
    for (const s of k.siswa) for (const x of [b, total]) { if (s.jk === 'L') x.l++; else x.p++; const i = kunci(s); x.isi[i] = (x.isi[i] ?? 0) + 1 }
    return b
  })
  const kolom = Object.keys(total.isi).sort((a, b) => (a === 'Belum diisi' ? 1 : b === 'Belum diisi' ? -1 : a.localeCompare(b, 'id', { numeric: true })))
  return { kolom, baris, total }
}
