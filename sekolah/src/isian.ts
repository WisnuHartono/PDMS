// Bantuan isian formulir siswa & pegawai: baca NIK/NIP, usia, masa kerja, IMT, nomor induk berikutnya.
import type { Jenjang, JenisKelamin } from './types'
import { isoDate, parseIso } from './util'

export const angka = (s: string | undefined, maks: number) => (s ?? '').replace(/\D/g, '').slice(0, maks)

const tanggalSah = (y: number, m: number, d: number) => {
  const t = new Date(y, m - 1, d)
  return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d && t <= new Date() ? isoDate(t) : undefined
}

export interface HasilNomor { tanggalLahir: string; jk: JenisKelamin; tmt?: string }

/** NIK: digit 7-12 = ddmmyy, tanggal perempuan ditambah 40. `usiaMin` menentukan abad (pegawai minimal 17 tahun). */
export function bacaNik(nik: string | undefined, usiaMin = 0, ref = new Date()): HasilNomor | undefined {
  if (!/^\d{16}$/.test(nik ?? '')) return undefined
  const n = nik!
  let d = Number(n.slice(6, 8)); const m = Number(n.slice(8, 10)); const yy = Number(n.slice(10, 12))
  const jk: JenisKelamin = d > 40 ? 'P' : 'L'
  if (d > 40) d -= 40
  const y = 2000 + yy <= ref.getFullYear() - usiaMin ? 2000 + yy : 1900 + yy
  const tanggalLahir = tanggalSah(y, m, d)
  return tanggalLahir ? { tanggalLahir, jk } : undefined
}

/** NIP: 8 digit tanggal lahir, 6 digit tahun-bulan pengangkatan, 1 digit jenis kelamin, 3 digit urut. */
export function bacaNip(nip: string | undefined): HasilNomor | undefined {
  if (!/^\d{18}$/.test(nip ?? '')) return undefined
  const n = nip!
  const tanggalLahir = tanggalSah(+n.slice(0, 4), +n.slice(4, 6), +n.slice(6, 8))
  if (!tanggalLahir || !/[12]/.test(n[14])) return undefined
  // PPPK memakai kode 21 dst. pada digit bulan, jadi TMT hanya diambil bila bulannya sah.
  return { tanggalLahir, jk: n[14] === '1' ? 'L' : 'P', tmt: tanggalSah(+n.slice(8, 12), +n.slice(12, 14), 1) }
}

/** Selisih waktu sampai hari ini, mis. "10 tahun 4 bulan". */
export function lama(tgl: string | undefined, ref = new Date()): string | undefined {
  if (!tgl) return undefined
  const d = parseIso(tgl)
  const b = (ref.getFullYear() - d.getFullYear()) * 12 + ref.getMonth() - d.getMonth() - (ref.getDate() < d.getDate() ? 1 : 0)
  if (!(b >= 0) || b > 1440) return undefined
  return [b >= 12 && `${Math.floor(b / 12)} tahun`, (b % 12 || b < 12) && `${b % 12} bulan`].filter(Boolean).join(' ')
}

const USIA: Partial<Record<Jenjang, [number, number]>> = { PAUD: [2, 6], TK: [4, 7], SD: [6, 13], SMP: [11, 16], SMA: [14, 21], SMK: [14, 21] }
/** Rentang usia yang lazim; undefined bila usia sesuai atau tidak diatur. */
export function usiaTidakLazim(jenjang: Jenjang, usia: number | undefined): string | undefined {
  const r = USIA[jenjang]
  return r && usia !== undefined && (usia < r[0] || usia > r[1]) ? `Usia ${usia} tahun di luar rentang lazim ${jenjang} (${r[0]}–${r[1]} tahun)` : undefined
}

export const imt = (cm?: number, kg?: number) => (cm && kg && cm >= 40 && cm <= 250 ? kg / (cm / 100) ** 2 : undefined)

/** Nomor induk terbesar + 1, panjang digit dipertahankan. Nomor yang memuat huruf atau tanda baca diabaikan. */
export function nisBerikut(semua: string[]): string | undefined {
  const n = semua.map((x) => x.trim()).filter((x) => /^\d{1,15}$/.test(x))
  if (!n.length) return undefined
  const maks = n.reduce((a, b) => (Number(b) > Number(a) ? b : a))
  return String(Number(maks) + 1).padStart(maks.length, '0')
}

export const emailSah = (s: string | undefined) => !s || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)

/** Tahun pensiun menurut batas usia: guru 60, tenaga kependidikan 58. Hanya untuk ASN. */
export const tahunPensiun = (lahir: string | undefined, guru: boolean) => (lahir ? parseIso(lahir).getFullYear() + (guru ? 60 : 58) : undefined)

export const PENDIDIKAN = ['Tidak sekolah', 'SD / sederajat', 'SMP / sederajat', 'SMA / sederajat', 'D1', 'D2', 'D3', 'D4', 'S1', 'S2', 'S3']
export const PEKERJAAN = ['Tidak bekerja', 'Ibu rumah tangga', 'Petani', 'Nelayan', 'Peternak', 'Buruh', 'Pedagang', 'Wiraswasta', 'Karyawan swasta', 'PNS', 'PPPK', 'TNI', 'Polri', 'Guru / dosen', 'Tenaga kesehatan', 'Sopir', 'Pekerja migran', 'Pensiunan']
export const PENGHASILAN = ['Tidak berpenghasilan', 'Kurang dari Rp500.000', 'Rp500.000 – Rp999.999', 'Rp1.000.000 – Rp1.999.999', 'Rp2.000.000 – Rp4.999.999', 'Rp5.000.000 – Rp20.000.000', 'Lebih dari Rp20.000.000']
export const TRANSPORTASI = ['Jalan kaki', 'Sepeda', 'Sepeda motor', 'Mobil pribadi', 'Antar jemput sekolah', 'Angkutan umum', 'Ojek', 'Kereta', 'Perahu']
export const JARAK = ['Kurang dari 1 km', '1–3 km', '3–5 km', '5–10 km', 'Lebih dari 10 km']
export const KEBUTUHAN = ['Tidak ada', 'Tunanetra', 'Tunarungu', 'Tunagrahita', 'Tunadaksa', 'Tunalaras', 'Autisme', 'ADHD', 'Kesulitan belajar', 'Lambat belajar', 'Cerdas istimewa / berbakat istimewa']
export const HUBUNGAN = ['Ayah', 'Ibu', 'Suami', 'Istri', 'Kakek / nenek', 'Paman / bibi', 'Kakak', 'Tetangga']
export const JABATAN: Record<string, string[]> = {
  Guru: ['Kepala Sekolah', 'Guru Kelas', 'Guru Mata Pelajaran', 'Guru BK', 'Guru Pendamping Khusus'],
  'Tenaga Kependidikan': ['Kepala Tata Usaha', 'Staf Tata Usaha', 'Bendahara', 'Operator Sekolah', 'Pustakawan', 'Laboran', 'Penjaga Sekolah', 'Petugas Kebersihan', 'Satpam', 'Sopir'],
  Yayasan: ['Ketua Yayasan', 'Sekretaris Yayasan', 'Bendahara Yayasan', 'Pengawas Yayasan'],
}
export const TUGAS_TAMBAHAN = ['Wakasek Kurikulum', 'Wakasek Kesiswaan', 'Wakasek Sarana Prasarana', 'Wakasek Humas', 'Kepala Perpustakaan', 'Kepala Laboratorium', 'Pembina OSIS', 'Pembina Pramuka', 'Koordinator PKB', 'Operator Sekolah']
/** Satu kolom teks memuat beberapa tugas, dipisah koma. */
export const pisahTugas = (v?: string) => [...new Set((v ?? '').split(',').map((x) => x.trim()).filter(Boolean))]
/** Pilihan tugas: daftar sekolah (atau bawaan) ditambah tugas yang sudah dipakai guru lain. */
export const pilihanTugas = (sekolah: string[] | undefined, dipakai: (string | undefined)[]) => [...new Set([...(sekolah ?? TUGAS_TAMBAHAN), ...dipakai.flatMap(pisahTugas)])]
export const GOLONGAN = ['II/a', 'II/b', 'II/c', 'II/d', 'III/a', 'III/b', 'III/c', 'III/d', 'IV/a', 'IV/b', 'IV/c', 'IV/d', 'IV/e', 'V', 'VII', 'IX', 'X', 'XI']
