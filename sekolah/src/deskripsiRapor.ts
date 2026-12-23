// Deskripsi rapor otomatis SD sampai SMA/SMK dan PKBM. Kalimat dipilih dari bank menurut nilai: tingkat capaian terhadap KKM/KKTP,
// TP terkuat dan terlemah, selisih nilai harian dengan asesmen akhir, tren antar TP, jenjang, dan rumpun mata pelajaran.
// Data yang sama selalu menghasilkan deskripsi yang sama. Guru tetap dapat menyunting atau mengisi manual.
import { gabung, haluskanTp, pilihTetap, sebutNama } from './bahasaRapor'
import { KUAT, LEMAH, NAMA_RUMPUN, PADU, SARAN, SAS_NAIK, SAS_SEJALAN, SAS_TURUN, TREN_NAIK, TREN_TURUN, UMUM, UMUM_FASE, faseDari, rumpunDari, type Tingkat } from './bankMapel'
import type { Arsip } from './types'

export type GayaDeskripsi = 'ringkas' | 'standar' | 'lengkap'
export const NAMA_TINGKAT: Record<Tingkat, string> = { 5: 'Sangat Baik', 4: 'Baik', 3: 'Cukup (Tuntas)', 2: 'Perlu Bimbingan', 1: 'Perlu Bimbingan Intensif' }

let gayaAktif: GayaDeskripsi = 'lengkap'
export const setGayaDeskripsi = (g?: GayaDeskripsi) => { gayaAktif = g === 'ringkas' || g === 'standar' || g === 'lengkap' ? g : 'lengkap' }
export const getGayaDeskripsi = () => gayaAktif

/** Kalimat buatan sekolah (register Bank Narasi Rapor SD–SMA/SMK) didahulukan dari kalimat bawaan. */
export const BAGIAN_BANK = ['Paragraf lengkap', 'Pembuka', 'Kekuatan', 'Perlu dilatih', 'Saran'] as const
let bankSekolah: Arsip[] = []
export const setBankSekolah = (arsip: Arsip[]) => { bankSekolah = arsip.filter((a) => a.register === 'bank-deskripsi') }

/** Tingkat capaian relatif terhadap KKM: rentang KKM sampai 100 dibagi tiga sama besar. */
export function tingkatDari(n: number, kkm: number): Tingkat {
  const rentang = Math.max(1, 100 - kkm)
  if (n >= kkm + rentang * (2 / 3)) return 5
  if (n >= kkm + rentang * (1 / 3)) return 4
  if (n >= kkm) return 3
  if (n >= kkm - 10) return 2
  return 1
}

const rata = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

/** Siapa dan pelajaran apa; membuat kalimat menyebut nama dan memberi saran yang sesuai. */
export interface KonteksDeskripsi { nama?: string; mapel?: string; jenjang?: string }
export interface MasukanDeskripsi extends KonteksDeskripsi {
  /** nilai tiap TP yang sudah diisi */
  tp: { t: string; v: number }[]
  /** nilai asesmen akhir (SAS/PAS) bila ada */
  akhir?: number
  /** nilai akhir mapel (berbobot) */
  nilai?: number
  kkm: number
  gaya?: GayaDeskripsi
  /** geser pilihan kalimat bank (tombol Variasi); 0 = bawaan */
  variasi?: number
}

/** Susun deskripsi rapor dari nilai. Mengembalikan teks kosong bila belum ada nilai TP. */
export function susunDeskripsi(m: MasukanDeskripsi): string {
  const { tp, kkm, variasi = 0 } = m
  if (!tp.length) return ''
  const ratarata = rata(tp.map((x) => x.v)), tk = tingkatDari(m.nilai ?? (m.akhir !== undefined ? rata([ratarata, m.akhir]) : ratarata), kkm)
  const fase = faseDari(m.jenjang), rumpun = rumpunDari(m.mapel)
  const benih = `${m.nama ?? ''}|${m.mapel ?? ''}|${tp.map((x) => x.v).join()}|${m.akhir ?? ''}`
  const ambil = (bagian: string, xs: string[]) => pilihTetap(xs, `${benih}|${bagian}`, variasi)
  const punya = (bagian: (typeof BAGIAN_BANK)[number], t: Tingkat) => bankSekolah
    .filter(({ data: d }) => d.bagian === bagian && String(d.teks ?? '').trim() && (!d.jenjang || d.jenjang === 'Semua' || d.jenjang === m.jenjang) && (!d.tingkat || d.tingkat === 'Semua' || d.tingkat === NAMA_TINGKAT[t]) && (!d.rumpun || d.rumpun === 'Semua' || d.rumpun === NAMA_RUMPUN[rumpun]))
    .map((a) => String(a.data.teks))
  const pakai = (bagian: (typeof BAGIAN_BANK)[number], t: Tingkat, bawaan: string[]) => { const x = punya(bagian, t); return ambil(bagian, x.length ? x : bawaan) }

  const urut = [...tp].sort((a, b) => b.v - a.v), belum = urut.filter((x) => x.v < kkm).reverse(), tuntas = urut.filter((x) => x.v >= kkm)
  const sebut = (xs: typeof tp) => gabung(xs.map((x) => haluskanTp(x.t)))
  const lemah = belum.length ? belum.slice(0, 2) : urut.length > 1 && urut[0].v - urut[urut.length - 1].v >= 3 ? [urut[urut.length - 1]] : []
  const kuat = tuntas.filter((x) => !lemah.includes(x)).slice(0, 2)
  const rapi = (kalimat: string[]) => {
    const teks = kalimat.map((k) => (/[.!?]$/.test(k.trim()) ? k.trim() : `${k.trim()}.`)).join(' ').replace(/\{mapel\}/g, () => m.mapel || 'pelajaran ini')
    return sebutNama(teks, m.nama || 'murid').replace(/(^|[.!?]\s+)murid/g, '$1Murid').replace(/pelajaran pelajaran ini/g, 'pelajaran ini')
  }
  // Paragraf utuh dari bank sekolah menggantikan susunan kalimat, asalkan data untuk penandanya ada.
  const utuh = punya('Paragraf lengkap', tk).filter((k) => (!k.includes('{tp}') || kuat.length) && (!k.includes('{tp2}') || lemah.length))
  if (utuh.length) return rapi([ambil('Paragraf lengkap', utuh).replace(/\{tp\}/g, () => sebut(kuat)).replace(/\{tp2\}/g, () => sebut(lemah))])

  const kalimat = [pakai('Pembuka', tk, [...UMUM[tk], ...UMUM_FASE[fase][tk]])]

  const tkKuat = kuat.length ? Math.max(3, tingkatDari(rata(kuat.map((x) => x.v)), kkm)) as 3 | 4 | 5 : 3
  const tkLemah = lemah.length && belum.length ? Math.min(2, tingkatDari(rata(lemah.map((x) => x.v)), kkm)) as 1 | 2 : 3
  // Satu TP kuat dan satu TP lemah kadang disatukan supaya susunan tiap murid tidak seragam.
  if (kuat.length && lemah.length && tkLemah > 1 && !punya('Kekuatan', tkKuat).length && !punya('Perlu dilatih', tkLemah).length && ambil('padu', ['ya', 'tidak']) === 'ya')
    kalimat.push(ambil('Padu', PADU[belum.length ? 'belum' : 'tuntas']).replace('{tp}', () => sebut(kuat.slice(0, 1))).replace('{tp2}', () => sebut(lemah.slice(0, 1))))
  else {
    if (kuat.length) kalimat.push(pakai('Kekuatan', tkKuat, KUAT[tkKuat]).replace(/\{tp\}/g, () => sebut(kuat)))
    if (lemah.length) kalimat.push(pakai('Perlu dilatih', tkLemah, LEMAH[tkLemah]).replace(/\{tp\}/g, () => sebut(lemah)))
  }

  if ((m.gaya ?? gayaAktif) !== 'standar') {
    const selisih = m.akhir === undefined ? 0 : m.akhir - ratarata, sep = Math.floor(tp.length / 2)
    const naik = tp.length >= 3 ? rata(tp.slice(-sep).map((x) => x.v)) - rata(tp.slice(0, sep).map((x) => x.v)) : 0
    if (Math.abs(selisih) >= 7) kalimat.push(ambil('sas', selisih > 0 ? SAS_NAIK : SAS_TURUN))
    else if (Math.abs(naik) >= 8) kalimat.push(ambil('tren', naik > 0 ? TREN_NAIK : TREN_TURUN))
    else if (m.akhir !== undefined) kalimat.push(ambil('sas', SAS_SEJALAN))
  }
  kalimat.push(pakai('Saran', tk, SARAN[rumpun][fase === 'sd' ? 'dasar' : 'lanjut'][tk >= 4 ? 0 : tk === 3 ? 1 : 2]))
  return rapi(kalimat)
}
