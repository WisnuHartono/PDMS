// Data siswa dengan susunan kolom daftar peserta didik Dapodik, untuk mencocokkan dan menyalin data.
import type { OrangTua, Rombel, Siswa } from './types'

const ORTU = ['Nama', 'Tahun Lahir', 'Jenjang Pendidikan', 'Pekerjaan', 'Penghasilan', 'NIK']
export const KOLOM_DAPODIK = ['No', 'Nama', 'NIPD', 'JK', 'NISN', 'Tempat Lahir', 'Tanggal Lahir', 'NIK', 'Agama', 'Alamat', 'RT', 'RW', 'Dusun', 'Kelurahan', 'Kecamatan', 'Kode Pos', 'Jenis Tinggal', 'Alat Transportasi', 'Telepon', 'HP', 'E-Mail', 'SKHUN', 'Penerima KPS', 'No. KPS',
  ...['Ayah', 'Ibu', 'Wali'].flatMap((o) => ORTU.map((x) => `${x} ${o}`)), 'Rombel Saat Ini', 'No Peserta Ujian Nasional', 'No Seri Ijazah', 'Penerima KIP', 'Nomor KIP', 'Nama di KIP', 'Nomor KKS', 'No Registrasi Akta Lahir', 'Bank', 'Nomor Rekening Bank', 'Rekening Atas Nama', 'Layak PIP', 'Alasan Layak PIP',
  'Kebutuhan Khusus', 'Sekolah Asal', 'Anak ke-berapa', 'Lintang', 'Bujur', 'No KK', 'Berat Badan', 'Tinggi Badan', 'Lingkar Kepala', 'Jml. Saudara Kandung', 'Jarak Rumah ke Sekolah (KM)']

/** RT dan RW dari teks alamat, misalnya "RT 03/05", "RT/RW 003/005", atau "RT 3 RW 5". */
export function rtRw(alamat = ''): [string, string] {
  const g = /\bRT\.?\s*(?:\/\s*RW\.?)?\s*:?\s*(\d{1,3})\s*\/\s*(?:RW\.?\s*)?(\d{1,3})/i.exec(alamat)
  return g ? [g[1], g[2]] : [/\bRT\.?\s*(\d{1,3})/i.exec(alamat)?.[1] ?? '', /\bRW\.?\s*(\d{1,3})/i.exec(alamat)?.[1] ?? '']
}
const ortu = (o?: OrangTua) => [o?.nama, o?.tahunLahir, o?.pendidikan, o?.pekerjaan, o?.penghasilan, o?.nik]

export function barisDapodik(s: Siswa, no: number, kelas?: Rombel): (string | number)[] {
  const [rt, rw] = rtRw(s.alamat)
  return [no, s.nama, s.noInduk, s.jk, s.nisn, s.tempatLahir, s.tanggalLahir, s.nik, s.agama, s.alamat, rt, rw, '', s.kelurahan, s.kecamatan, s.kodePos, s.tinggalDengan, s.transportasi, '', s.telepon, s.email, '', '', '',
    ...ortu(s.ayah), ...ortu(s.ibu), ...ortu(s.wali), kelas?.nama, '', s.noIjazah, s.penerimaKip, s.noKip, s.penerimaKip === 'Ya' ? s.nama : '', '', s.noAkta, '', '', '', '', '',
    s.kebutuhanKhusus, s.asalSekolah, s.anakKe, '', '', s.noKk, s.beratBadan, s.tinggiBadan, '', s.jumlahSaudara, s.jarakSekolah].map((x) => x ?? '')
}

/** Data pokok yang kosong atau salah panjang. */
export function kurangDapodik(s: Siswa): string[] {
  const angka = (v: string | undefined, n: number) => new RegExp(`^\\d{${n}}$`).test((v ?? '').trim())
  return ([['NISN 10 angka', angka(s.nisn, 10)], ['NIK 16 angka', angka(s.nik, 16)], ['tempat lahir', s.tempatLahir], ['tanggal lahir', s.tanggalLahir], ['jenis kelamin', s.jk], ['agama', s.agama], ['nama ibu', s.ibu?.nama], ['alamat', s.alamat], ['kelurahan', s.kelurahan], ['kecamatan', s.kecamatan]] as [string, unknown][])
    .filter(([, v]) => !v).map(([n]) => n)
}
