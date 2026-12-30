// Definisi kolom template Excel peserta didik dan guru/karyawan. Urutan dan nama kolom mengikuti formulir isian.
import { GOLONGAN, HUBUNGAN, JABATAN, JARAK, KEBUTUHAN, PEKERJAAN, PENDIDIKAN, PENGHASILAN, TRANSPORTASI, TUGAS_TAMBAHAN } from './isian'
import { AGAMA, JENJANG } from './types'

export type JenisData = 'siswa' | 'pegawai'
export interface Kolom {
  /** Alamat nilai di dokumen, mis. "ayah.nama". "_kelas" dan "_mapel" ditangani khusus. */
  k: string
  l: string
  grup: string
  /** teks (bawaan), nomor = angka yang disimpan sebagai teks, angka, tgl, pilih = wajib dari daftar, saran = daftar boleh diabaikan */
  t?: 'nomor' | 'angka' | 'tgl' | 'pilih' | 'saran'
  /** Jumlah digit yang benar untuk t = nomor */
  n?: number
  opsi?: string[]
  wajib?: boolean
  lebar?: number
  contoh?: string
  ket?: string
  /** Nama kolom lain yang dikenali saat membaca berkas */
  alias?: string[]
}

export const PETA: Record<string, [string, unknown][]> = {
  jk: [['L', 'L'], ['P', 'P']],
  aktif: [['Aktif', true], ['Nonaktif', false]],
  pesertaKln: [['Ya', true], ['Tidak', false]],
}
const YA = ['Ya', 'Tidak']
const DARAH = ['A', 'B', 'AB', 'O']

const alamat = (grup: string): Kolom[] => [
  { k: 'alamat', l: 'Alamat', grup, lebar: 34, contoh: 'Jl. Melati No. 5 RT 02 RW 03', ket: 'Jalan, nomor rumah, RT/RW' },
  { k: 'kelurahan', l: 'Kelurahan / desa', grup, contoh: 'Sukamaju' },
  { k: 'kecamatan', l: 'Kecamatan', grup, contoh: 'Coblong' },
  { k: 'kabupaten', l: 'Kabupaten / kota', grup, contoh: 'Kota Bandung' },
  { k: 'provinsi', l: 'Provinsi', grup, contoh: 'Jawa Barat' },
  { k: 'kodePos', l: 'Kode pos', grup, t: 'nomor', n: 5, lebar: 11, contoh: '40132' },
]
const darurat: Kolom[] = [
  { k: 'daruratNama', l: 'Nama kontak darurat', grup: 'Kontak darurat', lebar: 24, contoh: 'Siti Aminah' },
  { k: 'daruratHubungan', l: 'Hubungan kontak darurat', grup: 'Kontak darurat', t: 'saran', opsi: HUBUNGAN, contoh: 'Paman / bibi' },
  { k: 'daruratTelepon', l: 'Telepon darurat', grup: 'Kontak darurat', t: 'nomor', contoh: '081234567890' },
]
const ortu = (k: 'ayah' | 'ibu' | 'wali'): Kolom[] => {
  const grup = k === 'wali' ? 'Wali' : `${k === 'ayah' ? 'Ayah' : 'Ibu'} kandung`
  return [
    { k: `${k}.nama`, l: `Nama ${k}`, grup, lebar: 24, contoh: { ayah: 'Hendra Wijaya', ibu: 'Dewi Lestari', wali: '' }[k] },
    ...(k === 'wali' ? [] : [{ k: `${k}.statusHidup`, l: `Status ${k}`, grup, t: 'pilih', opsi: ['Hidup', 'Wafat'], lebar: 12, contoh: 'Hidup' } as Kolom]),
    { k: `${k}.nik`, l: `NIK ${k}`, grup, t: 'nomor', n: 16, lebar: 20 },
    { k: `${k}.tahunLahir`, l: `Tahun lahir ${k}`, grup, t: 'nomor', n: 4, lebar: 12, contoh: '1985' },
    { k: `${k}.pendidikan`, l: `Pendidikan ${k}`, grup, t: 'saran', opsi: PENDIDIKAN, contoh: 'S1' },
    { k: `${k}.pekerjaan`, l: `Pekerjaan ${k}`, grup, t: 'saran', opsi: PEKERJAAN, contoh: 'Wiraswasta' },
    { k: `${k}.penghasilan`, l: `Penghasilan ${k}`, grup, t: 'saran', opsi: PENGHASILAN, lebar: 26 },
    { k: `${k}.telepon`, l: `Telepon ${k}`, grup, t: 'nomor', contoh: '081234567890' },
    { k: `${k}.alamat`, l: `Alamat ${k}`, grup, lebar: 30, ket: 'Kosongkan bila sama dengan alamat siswa' },
  ]
}

const SISWA: Kolom[] = [
  { k: 'nama', l: 'Nama lengkap', grup: 'Data utama', wajib: true, lebar: 30, contoh: 'Raka Nugroho', alias: ['Nama', 'Nama siswa', 'Nama peserta didik'] },
  { k: 'noInduk', l: 'NIPD', grup: 'Identitas', t: 'nomor', contoh: '260001', alias: ['No Induk (NIS)', 'No Induk', 'NIS', 'Nomor induk', 'Nomor Induk Peserta Didik'] },
  { k: 'kartu', l: 'Nomor kartu', grup: 'Identitas', lebar: 18, ket: 'Nomor chip RFID/NFC atau barcode kartu lama' },
  { k: 'nisn', l: 'NISN', grup: 'Identitas', t: 'nomor', n: 10, contoh: '0123456789' },
  { k: 'nik', l: 'NIK', grup: 'Identitas', t: 'nomor', n: 16, lebar: 20, contoh: '3273010101150001', alias: ['NIK siswa'] },
  { k: 'namaPanggilan', l: 'Nama panggilan', grup: 'Identitas', contoh: 'Raka' },
  { k: 'jk', l: 'Jenis kelamin', grup: 'Identitas', t: 'pilih', opsi: ['L', 'P'], wajib: true, lebar: 14, contoh: 'L', ket: 'L = laki-laki, P = perempuan', alias: ['JK', 'L/P'] },
  { k: 'tempatLahir', l: 'Tempat lahir', grup: 'Identitas', contoh: 'Bandung' },
  { k: 'tanggalLahir', l: 'Tanggal lahir', grup: 'Identitas', t: 'tgl', contoh: '01/01/2015', alias: ['Tgl lahir'] },
  { k: 'agama', l: 'Agama', grup: 'Identitas', t: 'pilih', opsi: AGAMA, contoh: 'Islam' },
  { k: 'kewarganegaraan', l: 'Kewarganegaraan', grup: 'Identitas', t: 'saran', opsi: ['WNI', 'WNA'], contoh: 'WNI' },
  { k: 'noAkta', l: 'No. akta kelahiran', grup: 'Identitas', lebar: 22 },
  { k: 'hobi', l: 'Hobi', grup: 'Identitas', contoh: 'Membaca' },
  { k: 'citaCita', l: 'Cita-cita', grup: 'Identitas', contoh: 'Dokter' },
  { k: 'jenjang', l: 'Jenjang', grup: 'Sekolah', t: 'pilih', opsi: JENJANG, wajib: true, lebar: 11, contoh: 'SD' },
  { k: '_kelas', l: 'Kelas', grup: 'Sekolah', t: 'pilih', lebar: 13, contoh: '4A', ket: 'Nama kelas / rombel tahun ajaran aktif yang sudah dibuat di Jejak Tumbuh', alias: ['Rombel', 'Kelas / rombel'] },
  { k: 'status', l: 'Status siswa', grup: 'Sekolah', t: 'pilih', opsi: ['Aktif', 'Lulus', 'Mutasi Keluar', 'Keluar', 'Meninggal'], contoh: 'Aktif', ket: 'Kosong pada data baru berarti Aktif', alias: ['Status'] },
  { k: 'jenisPendaftaran', l: 'Jenis pendaftaran', grup: 'Sekolah', t: 'pilih', opsi: ['Siswa baru', 'Pindahan', 'Kembali bersekolah'], lebar: 19, contoh: 'Siswa baru' },
  { k: 'tanggalMasuk', l: 'Tanggal diterima', grup: 'Sekolah', t: 'tgl', contoh: '13/07/2026' },
  { k: 'diterimaDiKelas', l: 'Diterima di kelas', grup: 'Sekolah', contoh: '1' },
  { k: 'asalSekolah', l: 'Asal sekolah', grup: 'Sekolah', lebar: 24, contoh: 'TK Harapan' },
  { k: 'noIjazahAsal', l: 'No ijazah / STTB asal', grup: 'Sekolah', lebar: 22 },
  { k: 'pindahanDari', l: 'Pindahan dari', grup: 'Sekolah', lebar: 22 },
  { k: 'alasanPindah', l: 'Alasan pindah', grup: 'Sekolah', lebar: 22 },
  { k: 'noKk', l: 'No. Kartu Keluarga', grup: 'Keluarga', t: 'nomor', n: 16, lebar: 20, alias: ['No KK'] },
  { k: 'statusKeluarga', l: 'Status dalam keluarga', grup: 'Keluarga', t: 'pilih', opsi: ['Anak kandung', 'Anak tiri', 'Anak angkat', 'Lainnya'], contoh: 'Anak kandung' },
  { k: 'anakKe', l: 'Anak ke-', grup: 'Keluarga', t: 'angka', lebar: 10, contoh: '1' },
  { k: 'jumlahSaudara', l: 'Jumlah saudara', grup: 'Keluarga', t: 'angka', lebar: 11, contoh: '2' },
  { k: 'bahasaRumah', l: 'Bahasa di rumah', grup: 'Keluarga', contoh: 'Indonesia' },
  { k: 'tinggalDengan', l: 'Tinggal dengan', grup: 'Keluarga', t: 'pilih', opsi: ['Orang tua', 'Wali', 'Asrama', 'Lainnya'], contoh: 'Orang tua' },
  { k: 'penerimaKip', l: 'Penerima KIP / PIP', grup: 'Keluarga', t: 'pilih', opsi: YA, lebar: 13, contoh: 'Tidak' },
  { k: 'noKip', l: 'No. KIP', grup: 'Keluarga' },
  ...ortu('ayah'), ...ortu('ibu'), ...ortu('wali'), ...darurat,
  ...alamat('Alamat & kontak siswa'),
  { k: 'telepon', l: 'Telepon', grup: 'Alamat & kontak siswa', t: 'nomor', contoh: '081234567890', alias: ['Telepon siswa', 'No HP'] },
  { k: 'email', l: 'Email', grup: 'Alamat & kontak siswa', lebar: 26, contoh: 'nama@contoh.sch.id' },
  { k: 'jarakSekolah', l: 'Jarak ke sekolah', grup: 'Alamat & kontak siswa', t: 'saran', opsi: JARAK, contoh: '1–3 km' },
  { k: 'transportasi', l: 'Transportasi', grup: 'Alamat & kontak siswa', t: 'saran', opsi: TRANSPORTASI, contoh: 'Sepeda motor' },
  { k: 'golDarah', l: 'Golongan darah', grup: 'Kesehatan', t: 'pilih', opsi: DARAH, lebar: 11, contoh: 'O' },
  { k: 'tinggiBadan', l: 'Tinggi badan (cm)', grup: 'Kesehatan', t: 'angka', lebar: 12, contoh: '132' },
  { k: 'beratBadan', l: 'Berat badan (kg)', grup: 'Kesehatan', t: 'angka', lebar: 12, contoh: '29,5' },
  { k: 'kebutuhanKhusus', l: 'Kebutuhan khusus', grup: 'Kesehatan', t: 'saran', opsi: KEBUTUHAN, contoh: 'Tidak ada' },
  { k: 'alergi', l: 'Alergi', grup: 'Kesehatan' },
  { k: 'riwayatPenyakit', l: 'Riwayat penyakit', grup: 'Kesehatan', lebar: 24 },
  { k: 'kompetensiKeahlian', l: 'Kompetensi keahlian', grup: 'Khusus SMK', lebar: 24 },
  { k: 'pesertaKln', l: 'Peserta Kebekerjaan LN', grup: 'Khusus SMK', t: 'pilih', opsi: YA, lebar: 14 },
  { k: 'negaraTujuan', l: 'Negara tujuan', grup: 'Khusus SMK' },
  { k: 'tanggalKeluar', l: 'Tanggal keluar / lulus', grup: 'Lulus / keluar', t: 'tgl' },
  { k: 'noIjazah', l: 'No ijazah', grup: 'Lulus / keluar', lebar: 22 },
  { k: 'alasanKeluar', l: 'Alasan keluar / pindah ke', grup: 'Lulus / keluar', lebar: 24 },
  { k: 'melanjutkanKe', l: 'Melanjutkan ke', grup: 'Lulus / keluar', lebar: 22 },
  { k: 'catatan', l: 'Catatan', grup: 'Lulus / keluar', lebar: 30 },
]

const PEGAWAI: Kolom[] = [
  { k: 'nama', l: 'Nama lengkap', grup: 'Data utama', wajib: true, lebar: 30, contoh: 'Agus Salim', ket: 'Tanpa gelar', alias: ['Nama', 'Nama guru', 'Nama pegawai'] },
  { k: 'gelarDepan', l: 'Gelar depan', grup: 'Identitas', lebar: 11, contoh: 'Drs.' },
  { k: 'gelarBelakang', l: 'Gelar belakang', grup: 'Identitas', contoh: 'S.Pd.' },
  { k: 'nik', l: 'NIK', grup: 'Identitas', t: 'nomor', n: 16, lebar: 20, contoh: '3273010810770001' },
  { k: 'noKk', l: 'No. Kartu Keluarga', grup: 'Identitas', t: 'nomor', n: 16, lebar: 20, alias: ['No KK'] },
  { k: 'jk', l: 'Jenis kelamin', grup: 'Identitas', t: 'pilih', opsi: ['L', 'P'], wajib: true, lebar: 14, contoh: 'L', ket: 'L = laki-laki, P = perempuan', alias: ['JK', 'L/P'] },
  { k: 'tempatLahir', l: 'Tempat lahir', grup: 'Identitas', contoh: 'Yogyakarta' },
  { k: 'tanggalLahir', l: 'Tanggal lahir', grup: 'Identitas', t: 'tgl', contoh: '08/10/1977', alias: ['Tgl lahir'] },
  { k: 'agama', l: 'Agama', grup: 'Identitas', t: 'pilih', opsi: AGAMA, contoh: 'Islam' },
  { k: 'golDarah', l: 'Golongan darah', grup: 'Identitas', t: 'pilih', opsi: DARAH, lebar: 11, contoh: 'O' },
  { k: 'statusKawin', l: 'Status perkawinan', grup: 'Identitas', t: 'pilih', opsi: ['Belum kawin', 'Kawin', 'Cerai hidup', 'Cerai mati'], contoh: 'Kawin' },
  { k: 'jumlahAnak', l: 'Jumlah anak', grup: 'Identitas', t: 'angka', lebar: 11, contoh: '2' },
  { k: 'jenis', l: 'Jenis pegawai', grup: 'Kepegawaian', t: 'pilih', opsi: ['Guru', 'Tenaga Kependidikan', 'Yayasan'], wajib: true, lebar: 21, contoh: 'Guru', ket: 'Karyawan diisi Tenaga Kependidikan atau Yayasan', alias: ['Jenis'] },
  { k: 'jabatan', l: 'Jabatan', grup: 'Kepegawaian', t: 'saran', opsi: [...new Set(Object.values(JABATAN).flat())], lebar: 24, contoh: 'Guru Mata Pelajaran' },
  { k: 'aktif', l: 'Status aktif', grup: 'Kepegawaian', t: 'pilih', opsi: ['Aktif', 'Nonaktif'], lebar: 12, contoh: 'Aktif', ket: 'Kosong pada data baru berarti Aktif' },
  { k: 'statusKepegawaian', l: 'Status kepegawaian', grup: 'Kepegawaian', t: 'pilih', opsi: ['PNS', 'PPPK', 'GTY/PTY', 'GTT/PTT', 'Honorer', 'Kontrak', 'Lainnya'], contoh: 'GTY/PTY' },
  { k: 'tmt', l: 'TMT', grup: 'Kepegawaian', t: 'tgl', contoh: '01/07/2010', ket: 'Terhitung mulai tanggal' },
  { k: 'nip', l: 'NIP', grup: 'Kepegawaian', t: 'nomor', n: 18, lebar: 22 },
  { k: 'nuptk', l: 'NUPTK', grup: 'Kepegawaian', t: 'nomor', n: 16, lebar: 20 },
  { k: 'kartu', l: 'Nomor kartu', grup: 'Kepegawaian', lebar: 18, ket: 'Nomor chip RFID/NFC atau barcode kartu lama' },
  { k: 'golongan', l: 'Golongan', grup: 'Kepegawaian', t: 'saran', opsi: GOLONGAN, lebar: 11, contoh: 'III/b' },
  { k: 'noSk', l: 'No. SK pengangkatan', grup: 'Kepegawaian', lebar: 24 },
  { k: 'tugasTambahan', l: 'Tugas tambahan', grup: 'Kepegawaian', t: 'saran', opsi: TUGAS_TAMBAHAN, lebar: 24 },
  { k: '_mapel', l: 'Kode mapel diampu', grup: 'Kepegawaian', lebar: 24, ket: 'Kode mata pelajaran, pisahkan dengan koma. Daftar kode ada di lembar Pilihan' },
  { k: 'pendidikanTerakhir', l: 'Pendidikan terakhir', grup: 'Pendidikan & sertifikasi', t: 'saran', opsi: PENDIDIKAN, contoh: 'S1', alias: ['Pendidikan'] },
  { k: 'jurusan', l: 'Jurusan', grup: 'Pendidikan & sertifikasi', lebar: 24, contoh: 'Pendidikan Matematika' },
  { k: 'perguruanTinggi', l: 'Perguruan tinggi / sekolah', grup: 'Pendidikan & sertifikasi', lebar: 26, contoh: 'Universitas Negeri Yogyakarta' },
  { k: 'tahunLulus', l: 'Tahun lulus', grup: 'Pendidikan & sertifikasi', t: 'angka', lebar: 11, contoh: '2001' },
  { k: 'noSertifikatPendidik', l: 'No. sertifikat pendidik', grup: 'Pendidikan & sertifikasi', lebar: 24 },
  { k: 'tahunSertifikasi', l: 'Tahun sertifikasi', grup: 'Pendidikan & sertifikasi', t: 'angka', lebar: 12 },
  { k: 'bidangSertifikasi', l: 'Bidang sertifikasi', grup: 'Pendidikan & sertifikasi', lebar: 24 },
  ...alamat('Alamat & kontak'),
  { k: 'telepon', l: 'Telepon', grup: 'Alamat & kontak', t: 'nomor', contoh: '081234567890', alias: ['No HP'] },
  { k: 'email', l: 'Email', grup: 'Alamat & kontak', lebar: 26, contoh: 'nama@contoh.sch.id' },
  ...darurat,
  { k: 'npwp', l: 'NPWP', grup: 'Pajak, BPJS & rekening', t: 'nomor', lebar: 20 },
  { k: 'bpjsKesehatan', l: 'BPJS Kesehatan', grup: 'Pajak, BPJS & rekening', t: 'nomor', lebar: 18 },
  { k: 'bpjsKetenagakerjaan', l: 'BPJS Ketenagakerjaan', grup: 'Pajak, BPJS & rekening', t: 'nomor', lebar: 20 },
  { k: 'bank', l: 'Bank', grup: 'Pajak, BPJS & rekening', t: 'saran', opsi: ['BRI', 'BNI', 'Mandiri', 'BTN', 'BSI', 'BCA', 'Bank daerah (BPD)'], contoh: 'BRI' },
  { k: 'noRekening', l: 'No. rekening', grup: 'Pajak, BPJS & rekening', t: 'nomor', lebar: 20 },
]

export const KOLOM: Record<JenisData, Kolom[]> = { siswa: SISWA, pegawai: PEGAWAI }
export const KOLOM_ID = 'Kode Jejak Tumbuh'
export const NAMA_LEMBAR: Record<JenisData, string> = { siswa: 'Peserta Didik', pegawai: 'Guru & Karyawan' }
