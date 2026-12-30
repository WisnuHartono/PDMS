// Hari libur nasional, cuti bersama, dan kalender pendidikan provinsi. Murni data dan perhitungan (tanpa UI).
import { isoDate, parseIso } from './util'

export interface Entri { mulai: string; selesai: string; kegiatan: string; jenis: string }
export const JENIS_KALDIK = ['Hari efektif', 'Libur nasional', 'Libur cuti bersama', 'Libur semester', 'Libur sekolah', 'Asesmen', 'Pembagian rapor', 'MPLS', 'Kegiatan sekolah', 'Hari besar']

/** Sumber: setneg.go.id, SKB 3 Menteri. Baris berawalan * adalah cuti bersama. Tahun baru ditambahkan setelah SKB-nya terbit. */
export const SKB: Record<number, { nomor: string; isi: string }> = {
  2026: { nomor: 'SKB 3 Menteri Nomor 1497, 2, dan 5 Tahun 2025, 19 September 2025', isi: `01-01 Tahun Baru 2026 Masehi
01-16 Isra Mikraj Nabi Muhammad saw.
*02-16 Tahun Baru Imlek
02-17 Tahun Baru Imlek 2577 Kongzili
*03-18 Hari Suci Nyepi
03-19 Hari Suci Nyepi (Tahun Baru Saka 1948)
*03-20 Idulfitri 1447 H
03-21 Idulfitri 1447 H
03-22 Idulfitri 1447 H
*03-23 Idulfitri 1447 H
*03-24 Idulfitri 1447 H
04-03 Wafat Yesus Kristus
04-05 Kebangkitan Yesus Kristus (Paskah)
05-01 Hari Buruh Internasional
05-14 Kenaikan Yesus Kristus
*05-15 Kenaikan Yesus Kristus
05-27 Iduladha 1447 H
*05-28 Iduladha 1447 H
05-31 Hari Raya Waisak 2570 BE
06-01 Hari Lahir Pancasila
06-16 Tahun Baru Islam 1448 H
08-17 Proklamasi Kemerdekaan
08-25 Maulid Nabi Muhammad saw.
*12-24 Kelahiran Yesus Kristus (Natal)
12-25 Kelahiran Yesus Kristus (Natal)` },
  2027: { nomor: 'SKB 3 Menteri Nomor 1205, 3, dan 2 Tahun 2026, 15 September 2026', isi: `01-01 Tahun Baru 2027 Masehi
01-05 Isra Mikraj Nabi Muhammad saw.
*02-05 Tahun Baru Imlek
02-06 Tahun Baru Imlek 2578 Kongzili
03-08 Hari Suci Nyepi (Tahun Baru Saka 1949)
*03-09 Idulfitri 1448 H
03-10 Idulfitri 1448 H
03-11 Idulfitri 1448 H
*03-12 Idulfitri 1448 H
*03-15 Idulfitri 1448 H
*03-25 Wafat Yesus Kristus
03-26 Wafat Yesus Kristus
03-28 Kebangkitan Yesus Kristus (Paskah)
05-01 Hari Buruh Internasional
05-06 Kenaikan Yesus Kristus
05-17 Iduladha 1448 H
*05-18 Iduladha 1448 H
*05-19 Hari Raya Waisak
05-20 Hari Raya Waisak 2571 BE
06-01 Hari Lahir Pancasila
06-06 Tahun Baru Islam 1449 H
08-15 Maulid Nabi Muhammad saw.
08-17 Proklamasi Kemerdekaan
*12-24 Kelahiran Yesus Kristus (Natal)
12-25 Kelahiran Yesus Kristus (Natal)
12-26 Isra Mikraj Nabi Muhammad saw.` },
}
/** Hanya libur yang tanggalnya tetap; libur keagamaan menunggu SKB tahun itu. */
const TETAP = `01-01 Tahun Baru Masehi
05-01 Hari Buruh Internasional
06-01 Hari Lahir Pancasila
08-17 Proklamasi Kemerdekaan
12-25 Kelahiran Yesus Kristus (Natal)`
const BESAR = `05-02 Hari Pendidikan Nasional
05-20 Hari Kebangkitan Nasional
04-21 Hari Kartini
07-23 Hari Anak Nasional
08-14 Hari Pramuka
09-08 Hari Aksara Internasional
09-09 Hari Olahraga Nasional
10-01 Hari Kesaktian Pancasila
10-02 Hari Batik Nasional
10-22 Hari Santri
10-28 Hari Sumpah Pemuda
11-10 Hari Pahlawan
11-25 Hari Guru Nasional
12-22 Hari Ibu`

export function hariLibur(tahun: number): Entri[] {
  return (SKB[tahun]?.isi ?? TETAP).split('\n').map((l) => {
    const cuti = l.startsWith('*'), t = cuti ? l.slice(1) : l, tgl = `${tahun}-${t.slice(0, 5)}`
    return { mulai: tgl, selesai: tgl, kegiatan: cuti ? `Cuti bersama ${t.slice(6)}` : t.slice(6), jenis: cuti ? 'Libur cuti bersama' : 'Libur nasional' }
  })
}

type Baris = [string, string, string, string]
interface Provinsi { nama: string; dasar: string; catatan?: string; isi: (enam: boolean) => Baris[] }
const L = 'Libur semester', LS = 'Libur sekolah', R = 'Pembagian rapor', A = 'Asesmen', K = 'Kegiatan sekolah'
/** Kalender 2026/2027. Tanggal yang tidak ditetapkan dinas provinsi (misalnya PTS) sengaja tidak diisi. */
export const PROVINSI: Provinsi[] = [
  { nama: 'Jawa Barat', dasar: 'Surat Kepala Dinas Pendidikan Provinsi Jawa Barat Nomor 30234/PK.02.01.05/PSMA, 18 Juni 2026', catatan: 'Sebagian kabupaten/kota mulai masuk 13 Juli.', isi: () => [
    ['2026-07-15', '2026-07-15', 'Hari pertama masuk sekolah', K], ['2026-07-15', '2026-07-21', 'Masa Pengenalan Lingkungan Sekolah (MPLS)', 'MPLS'], ['2026-11-30', '2026-12-11', 'Asesmen sumatif akhir semester 1', A], ['2026-12-23', '2026-12-23', 'Pembagian rapor semester 1', R], ['2026-12-28', '2027-01-08', 'Libur semester 1', L],
    ['2027-01-11', '2027-01-11', 'Hari pertama semester 2', K], ['2027-02-08', '2027-02-12', 'Libur awal Ramadan (perkiraan)', LS], ['2027-03-08', '2027-03-19', 'Libur sekolah Idulfitri (perkiraan)', LS], ['2027-06-07', '2027-06-18', 'Asesmen sumatif akhir tahun', A], ['2027-06-25', '2027-06-25', 'Pembagian rapor semester 2', R], ['2027-06-28', '2027-07-09', 'Libur akhir tahun ajaran', L]] },
  { nama: 'DKI Jakarta', dasar: 'Keputusan Kepala Dinas Pendidikan Provinsi DKI Jakarta Nomor 346 Tahun 2026, 23 Juni 2026', catatan: 'Jadwal asesmen ditetapkan sekolah.', isi: () => [
    ['2026-07-13', '2026-07-13', 'Hari pertama masuk sekolah', K], ['2026-07-13', '2026-07-17', 'Masa Pengenalan Lingkungan Sekolah (MPLS)', 'MPLS'], ['2026-12-18', '2026-12-18', 'Pembagian rapor semester 1', R], ['2026-12-19', '2027-01-02', 'Libur semester 1', L],
    ['2027-01-04', '2027-01-04', 'Hari pertama semester 2', K], ['2027-06-25', '2027-06-25', 'Pembagian rapor semester 2', R], ['2027-06-26', '2027-07-10', 'Libur akhir tahun ajaran', L]] },
  { nama: 'Jawa Tengah', dasar: 'Peraturan Kepala Dinas Pendidikan Provinsi Jawa Tengah Nomor 400.3/23862/2026, 29 Mei 2026', catatan: 'Asesmen semester 1 pada minggu ke-4 November sampai minggu ke-1 Desember; tanggalnya ditetapkan sekolah.', isi: (enam) => [
    ['2026-07-13', '2026-07-13', 'Hari pertama masuk sekolah', K], ['2026-07-13', '2026-07-17', 'Masa Pengenalan Lingkungan Sekolah (MPLS)', 'MPLS'], enam ? ['2026-12-19', '2026-12-19', 'Pembagian rapor semester 1', R] : ['2026-12-18', '2026-12-18', 'Pembagian rapor semester 1', R], ['2026-12-21', enam ? '2027-01-02' : '2027-01-01', 'Libur semester 1', L],
    ['2027-01-04', '2027-01-04', 'Hari pertama semester 2', K], ['2027-02-10', '2027-02-10', 'Libur awal Ramadan (perkiraan)', LS], ['2027-03-09', '2027-03-13', 'Libur sekolah Idulfitri', LS], enam ? ['2027-06-19', '2027-06-19', 'Pembagian rapor semester 2', R] : ['2027-06-18', '2027-06-18', 'Pembagian rapor semester 2', R], ['2027-06-21', enam ? '2027-07-10' : '2027-07-09', 'Libur akhir tahun ajaran', L]] },
  { nama: 'Jawa Timur', dasar: 'Keputusan Kepala Dinas Pendidikan Provinsi Jawa Timur Nomor 400.3/2876/101.1/2026, 19 Mei 2026', catatan: 'Berlaku untuk SMA, SMK, dan SLB. TK, SD, dan SMP mengikuti kalender kabupaten/kota.', isi: (enam) => [
    ['2026-07-13', '2026-07-13', 'Hari pertama masuk sekolah', K], ['2026-07-13', '2026-07-15', 'Masa Pengenalan Lingkungan Sekolah (MPLS)', 'MPLS'], ['2026-10-01', '2026-10-03', 'Kegiatan tengah semester', K], ['2026-12-23', '2026-12-23', 'Pembagian rapor semester 1', R], ['2026-12-24', '2027-01-03', 'Libur semester 1', L],
    ['2027-01-04', '2027-01-04', 'Hari pertama semester 2', K], ['2027-02-08', '2027-02-10', 'Belajar mandiri awal Ramadan', K], ['2027-03-08', '2027-03-17', 'Libur sekolah Idulfitri', LS], enam ? ['2027-06-19', '2027-06-19', 'Pembagian rapor semester 2', R] : ['2027-06-18', '2027-06-18', 'Pembagian rapor semester 2', R], ['2027-06-21', '2027-07-10', 'Libur akhir tahun ajaran', L]] },
  { nama: 'Banten', dasar: 'Keputusan Kepala Dinas Pendidikan dan Kebudayaan Provinsi Banten Nomor 86 Tahun 2026, 29 April 2026', catatan: 'Berlaku untuk SMA, SMK, dan SKh. TK, SD, dan SMP mengikuti kalender kabupaten/kota.', isi: () => [
    ['2026-07-13', '2026-07-13', 'Hari pertama masuk sekolah', K], ['2026-07-13', '2026-07-17', 'Masa Pengenalan Lingkungan Sekolah (MPLS)', 'MPLS'], ['2026-11-30', '2026-12-05', 'Asesmen sumatif akhir semester 1', A], ['2026-12-18', '2026-12-18', 'Pembagian rapor semester 1', R], ['2026-12-19', '2027-01-02', 'Libur semester 1', L],
    ['2027-01-04', '2027-01-04', 'Hari pertama semester 2', K], ['2027-02-08', '2027-02-10', 'Libur awal Ramadan (perkiraan)', LS], ['2027-03-08', '2027-03-19', 'Libur sekolah Idulfitri (perkiraan)', LS], ['2027-05-31', '2027-06-07', 'Asesmen sumatif akhir tahun', A], ['2027-06-18', '2027-06-18', 'Pembagian rapor semester 2', R], ['2027-06-19', '2027-07-10', 'Libur akhir tahun ajaran', L]] },
]
export const UMUM = 'Pola umum'
/** Hari `hari` (0 Minggu) pertama pada atau sesudah tanggal, lalu digeser `tambah` hari. */
const cari = (t: string, hari: number, tambah = 0) => { const d = parseIso(t); d.setDate(d.getDate() + ((hari - d.getDay() + 7) % 7) + tambah); return isoDate(d) }
function polaUmum(y: number): Baris[] {
  const masuk = cari(`${y}-07-08`, 1), r1 = cari(`${y}-12-15`, 5), r2 = cari(`${y + 1}-06-15`, 5), masuk2 = cari(`${y + 1}-07-08`, 1)
  return [
    [masuk, masuk, 'Hari pertama masuk sekolah', K], [masuk, cari(masuk, 5), 'Masa Pengenalan Lingkungan Sekolah (MPLS)', 'MPLS'], [cari(r1, 5, -18), cari(r1, 5, -7), 'Asesmen sumatif akhir semester 1', A], [r1, r1, 'Pembagian rapor semester 1', R], [cari(r1, 1), cari(r1, 1, 12), 'Libur semester 1', L],
    [cari(r1, 1, 14), cari(r1, 1, 14), 'Hari pertama semester 2', K], [cari(r2, 5, -18), cari(r2, 5, -7), 'Asesmen sumatif akhir tahun', A], [r2, r2, 'Pembagian rapor semester 2', R], [cari(r2, 1), cari(masuk2, 1, -2), 'Libur akhir tahun ajaran', L],
  ]
}
export const provinsiUntuk = (ta: string, nama?: string) => (ta.startsWith('2026') ? PROVINSI.find((p) => nama && p.nama.toLowerCase().includes(nama.toLowerCase().replace(/^(provinsi|dki|d\.k\.i\.?)\s+/, '').trim())) : undefined)

export interface OpsiKaldik { provinsi?: string; enam: boolean; cuti: boolean; sekolah: boolean; besar: boolean }
/** Isi kalender satu tahun ajaran (Juli sampai Juni), urut tanggal. */
export function isiKaldik(ta: string, o: OpsiKaldik): Entri[] {
  const y = Number(ta.slice(0, 4)), p = provinsiUntuk(ta, o.provinsi)
  const nasional = [y, y + 1].flatMap((t) => [...hariLibur(t).filter((e) => o.cuti || e.jenis === 'Libur nasional'), ...(o.besar ? BESAR.split('\n').map((l) => ({ mulai: `${t}-${l.slice(0, 5)}`, selesai: `${t}-${l.slice(0, 5)}`, kegiatan: l.slice(6), jenis: 'Hari besar' })) : [])])
  const sekolah = o.sekolah ? (p?.isi(o.enam) ?? polaUmum(y)).map(([mulai, selesai, kegiatan, jenis]) => ({ mulai, selesai, kegiatan, jenis })) : []
  // Awal Juli sebelum hari pertama masuk masih libur, supaya tidak terhitung sebagai hari efektif.
  if (sekolah.length) { const d = parseIso(sekolah[0].mulai); d.setDate(d.getDate() - 1); sekolah.push({ mulai: `${y}-07-01`, selesai: isoDate(d), kegiatan: 'Libur sebelum tahun ajaran baru', jenis: L }) }
  return [...nasional.filter((e) => e.mulai >= `${y}-07-01` && e.mulai <= `${y + 1}-06-30`), ...sekolah].sort((a, b) => a.mulai.localeCompare(b.mulai) || b.selesai.localeCompare(a.selesai))
}
export const AWAL_ID = 'kaldik|'
export const idKaldik = (e: Entri) => `${AWAL_ID}${e.mulai}|${e.kegiatan.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
/** Yang benar-benar perlu ditambah: catatan yang sudah diisi sekolah menang atas isian otomatis. */
export function saringKaldik(baru: Entri[], ada: (Entri & { id: string })[]) {
  const tunggal = ['MPLS', 'Asesmen', 'Pembagian rapor', 'Libur semester']
  return baru.filter((e) => !ada.some((a) => a.id === idKaldik(e) || (a.mulai === e.mulai && a.kegiatan.toLowerCase() === e.kegiatan.toLowerCase()) || (tunggal.includes(e.jenis) && a.jenis === e.jenis && a.mulai <= e.selesai && a.selesai >= e.mulai)))
}
