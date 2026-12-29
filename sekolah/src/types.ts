// Model data inti Jejak Tumbuh. Semua entitas memakai `id` string (UUID).

export type Jenjang = 'PAUD' | 'TK' | 'SD' | 'SMP' | 'SMA' | 'SMK' | 'PKBM'
export const JENJANG: Jenjang[] = ['PAUD', 'TK', 'SD', 'SMP', 'SMA', 'SMK', 'PKBM']

/** Tingkat kelas yang lazim per jenjang (dipakai untuk pilihan di form Rombel). */
export const TINGKAT_PER_JENJANG: Record<Jenjang, string[]> = {
  PAUD: ['KB', 'TPA'],
  TK: ['A', 'B'],
  SD: ['1', '2', '3', '4', '5', '6'],
  SMP: ['7', '8', '9'],
  SMA: ['10', '11', '12'],
  SMK: ['10', '11', '12'],
  PKBM: ['Keaksaraan Dasar', 'Keaksaraan Lanjutan', 'Paket A', 'Paket B', 'Paket C'],
}

export type JenisKelamin = 'L' | 'P'
export const AGAMA = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu', 'Lainnya']

export interface Sekolah {
  id: 'profil'
  nama: string
  npsn: string
  nss?: string
  jenjang: Jenjang[]
  alamat: string
  kelurahan?: string
  kecamatan?: string
  kabupaten?: string
  provinsi?: string
  kodePos?: string
  telepon?: string
  email?: string
  website?: string
  kepalaSekolahId?: string
  yayasan?: string
  logo?: string // data URL
  tahunAjaranAktif: string // contoh "2025/2026"
  semesterAktif: 1 | 2
  kotaTtdRapor?: string
  tanggalRapor?: string // yyyy-mm-dd
  // Data satuan pendidikan: identitas, status operasional, akreditasi
  statusSekolah?: 'Negeri' | 'Swasta'
  statusOperasional?: 'Aktif' | 'Tutup sementara' | 'Tutup'
  akreditasi?: 'A' | 'B' | 'C' | 'Belum terakreditasi'
  /** Penetapan dari Dinas/Ditjen (flag) yang membuka jenis rombel khusus. */
  flag?: { kelasRangkap?: string; pjj?: string; kln?: string } // isi = nomor SK penetapan
  validasiTerakhir?: string

  // ---- Identitas & legalitas ----
  statusKepemilikan?: 'Pemerintah Pusat' | 'Pemerintah Daerah' | 'Yayasan' | 'Lainnya'
  skPendirian?: string; tglSkPendirian?: string
  skIzinOperasional?: string; tglSkIzinOperasional?: string
  skAkreditasi?: string; tglAkreditasi?: string; akreditasiBerlaku?: string
  // ---- Lokasi & kontak ----
  rt?: string; rw?: string; dusun?: string; lintang?: string; bujur?: string; fax?: string; mediaSosial?: string
  // ---- Data pelengkap ----
  npwp?: string; namaWajibPajak?: string
  bank?: string; cabangBank?: string; noRekening?: string; atasNamaRekening?: string
  luasTanahMilik?: number; sumberListrik?: string; dayaListrik?: number; aksesInternet?: string
  waktuPenyelenggaraan?: string; mbs?: 'Ya' | 'Tidak'; ketuaKomite?: string
  // ---- Pejabat penandatangan ----
  wakaKurikulumId?: string; bendaharaId?: string; kaTuId?: string; operatorId?: string
  /** Daftar pilihan tugas tambahan guru yang sudah disesuaikan; kosong = daftar bawaan. */
  tugasTambahan?: string[]
  /** Parameter penilaian kinerja milik yayasan; kosong berarti daftar bawaan. */
  perilakuKinerja?: ButirKinerja[]
  tugasKinerja?: ButirKinerja[]
  /** Tanda tangan kepala sekolah & stempel (gambar PNG transparan) untuk dicetak pada dokumen. */
  ttdKepsek?: string; stempel?: string; pakaiTtdDigital?: boolean
  // ---- Kop surat & cetak ----
  kop?: KopSetting
  /** Singkatan sekolah untuk nomor surat, mis. "SHB". Default: NPSN. */
  kodeSurat?: string
  gayaDeskripsi?: 'ringkas' | 'standar' | 'lengkap'
  /** Rapor PAUD/TK: sembunyikan bintang dan BB/MB/BSH/BSB, cetak narasi saja. */
  raporPaudTanpaSkala?: boolean
  /** Batas nilai grade kurikulum internasional; kosong = bawaan. */
  batasGrade?: { huruf?: number[]; ib?: number[] }
  ukuranKertas?: 'A3' | 'A4' | 'A5' | 'B5' | 'F4' | 'Letter' | 'Legal'
  /** Integrasi AI untuk menyusun narasi rapor. Kunci API disimpan di perangkat ini (ikut cadangan terenkripsi). */
  ai?: AiSetting
  /** Lokasi cadangan: lokal, folder sinkron (Google Drive/OneDrive/Dropbox desktop), Google Drive, atau WebDAV. */
  cloud?: CloudSetting
  /** Tampilan header: kustomisasi logo & nama sekolah. */
  tampilan?: TampilanSetting
  /** Absensi kartu: jam masuk; pindaian setelahnya tercatat terlambat. */
  jamMasuk?: string
  kartu?: KartuSetting
  perpus?: PerpusSetting
}

/** Tanda air di belakang dokumen cetak. */
export interface SetelanTandaAir {
  tandaAir?: boolean
  tandaAirUkuran?: number // persen sisi pendek kertas, 15-100
  tandaAirOpasitas?: number // persen, 3-80
  tandaAirIsi?: 'logo' | 'teks' | 'dua'
  tandaAirTeks?: string // kosong = nama sekolah
  tandaAirPosisi?: 'tengah' | 'atas' | 'bawah' | 'ulang'
  tandaAirPutar?: number // derajat, -90 sampai 90
  tandaAirAbu?: boolean
  tandaAirWarna?: string // warna teks
}
export interface TampilanSetting extends SetelanTandaAir {
  logoUkuran?: number // px, 32-96
  logoBentuk?: 'kotak' | 'sudut' | 'lingkaran' | 'tanpa'
  logoLatar?: 'putih' | 'kaca' | 'transparan'
  logoBingkai?: boolean
  logoBayangan?: boolean
  logoIsi?: 'contain' | 'cover'
  logoZoom?: number // persen, 50-250
  logoGeserX?: number // persen, -50..50
  logoGeserY?: number
  namaUkuran?: number // px, 13-26
  tampilLegalitas?: boolean
  tampilNama?: boolean
  dokFont?: string // kunci FONT_DOK
  dokUkuran?: number // pt, 9-14
  dokJarak?: number // tinggi baris x100, 110-180
  /** Setelan tanda air yang berbeda untuk satu jenis dokumen (kunci JENIS_TANDA_AIR); yang tidak diisi mengikuti setelan umum. */
  tandaAirDok?: Record<string, SetelanTandaAir>
  /** Latar pengaman (guilloche) untuk mempersulit pemalsuan. */
  pengamanRapor?: boolean
  pengamanKuitansi?: boolean
  pengamanWarna?: 'hijau' | 'biru' | 'emas' | 'merah' | 'abu'
  pengamanOpasitas?: number // persen, 15-80
  appFont?: string // kunci FONT_APP
  appUkuran?: number // px, 12-17
  /** Identitas aplikasi di pojok kiri atas (diatur Administrator) */
  appNama?: string
  appSub?: string
  appLogo?: string // data URL; kosong = ikon bawaan
  appLogoUkuran?: number // px, 24-64
  appLogoBentuk?: 'sudut' | 'lingkaran' | 'kotak' | 'tanpa'
  appLogoLatar?: 'kuning' | 'putih' | 'kaca' | 'transparan'
  appNamaUkuran?: number // px, 14-30
  appSubUkuran?: number // px, 9-14
  appNamaFont?: string // kunci FONT_APP
  appNamaTebal?: boolean
  appNamaWarna?: string // #rrggbb
  appNamaSpasi?: number // letter-spacing px x0,5 : 0-6
  appTampilSub?: boolean
  appTampilVersi?: boolean
  appTampilLampu?: boolean
  /** Tema aplikasi dan penyesuaiannya */
  temaPilih?: boolean; tema?: 'sekolah' | 'modern' | 'classic' | 'simple'
  temaAksen?: string // #rrggbb, kosong = bawaan tema
  temaSudut?: number // px, -1 = bawaan tema
  temaBayangan?: 'tema' | 'ada' | 'tidak'
  temaSidebar?: 'tema' | 'gelap' | 'terang'
  temaLatar?: string // warna latar halaman, kosong = bawaan tema
  /** Latar header (bilah atas) */
  headerMode?: 'tema' | 'warna' | 'gradien' | 'gambar'
  headerWarna1?: string
  headerWarna2?: string
  headerSudut?: number // derajat gradien
  headerGambar?: string // data URL
  headerRedam?: number // % lapisan peredam gambar
  headerTeks?: 'auto' | 'terang' | 'gelap'
  headerGaris?: 'tema' | 'ada' | 'tidak'
}

export interface AiSetting {
  aktif: boolean
  penyedia: 'anthropic' | 'openai' | 'gemini' | 'kompatibel'
  endpoint: string
  model: string
  apiKey: string
  gaya: 'ringkas' | 'standar' | 'rinci'
  /** Pesan tambahan guru, mis. "gunakan sapaan Ananda". */
  instruksi?: string
  /** Gaya tulisan alami seperti guru menulis sendiri (default aktif). */
  humanize?: boolean
}

export interface KopSetting {
  /** Logo kiri (mis. logo Pemda/yayasan). Kosong = logo sekolah. */
  logoKiri?: string
  /** Logo kanan: data URL, 'sekolah' = logo sekolah, kosong = tanpa logo. */
  logoKanan?: string
  baris1?: string // mis. PEMERINTAH KABUPATEN BANDUNG / YAYASAN ...
  baris2?: string // mis. DINAS PENDIDIKAN
  namaTampil?: string // default: nama sekolah
  alamatTampil?: string // default: alamat lengkap otomatis
  kontakTampil?: string // default: telepon, email, website otomatis
  tampilNpsn?: boolean; tampilNss?: boolean; tampilAkreditasi?: boolean
  garis?: 'ganda' | 'tebal-tipis' | 'tunggal' | 'tanpa'
  huruf?: 'Times' | 'Arial' | 'Bookman' | 'Cambria'
  ukuranNama?: number // pt
  warnaNama?: string
  ukuranLogo?: number // px — administrasi umum
  ukuranLogoRapor?: number // px, kosong = ukuranLogo
  ukuranLogoSurat?: number // px, kosong = ukuranLogo
  /** Skala logo kanan terhadap logo kiri, persen (50-150). */
  skalaLogoKanan?: number
  logoManual?: boolean // true = pakai ukuran px; default logo mengikuti tinggi teks kop
}

export type StatusSiswa = 'Aktif' | 'Lulus' | 'Mutasi Keluar' | 'Keluar' | 'Meninggal'

export interface OrangTua {
  nama?: string
  nik?: string
  /** Status hidup ayah/ibu kandung */
  statusHidup?: 'Hidup' | 'Wafat'
  pekerjaan?: string
  pendidikan?: string
  telepon?: string
  alamat?: string
  tahunLahir?: string
  penghasilan?: string
}

/** Identitas peserta didik sekaligus isi Buku Induk. */
export interface Siswa {
  id: string
  noInduk: string // NIPD, nomor induk peserta didik
  /** Nomor chip kartu RFID/NFC atau barcode kartu lain yang didaftarkan. */
  kartu?: string
  nisn?: string
  nik?: string
  nama: string
  namaPanggilan?: string
  jk: JenisKelamin
  tempatLahir?: string
  tanggalLahir?: string
  agama?: string
  kewarganegaraan?: string
  anakKe?: number
  jumlahSaudara?: number
  bahasaRumah?: string
  golDarah?: string
  tinggiBadan?: number
  beratBadan?: number
  riwayatPenyakit?: string
  alamat?: string
  telepon?: string
  tinggalDengan?: string
  statusKeluarga?: string
  kelurahan?: string
  kecamatan?: string
  kabupaten?: string
  provinsi?: string
  kodePos?: string
  jarakSekolah?: string
  transportasi?: string
  kebutuhanKhusus?: string
  ayah: OrangTua
  ibu: OrangTua
  wali: OrangTua
  // Riwayat pendidikan (Buku Induk)
  jenjang: Jenjang
  jenisPendaftaran?: 'Siswa baru' | 'Pindahan' | 'Kembali bersekolah'
  /** Kebekerjaan Luar Negeri (SMK): ditetapkan Ditjen */
  pesertaKln?: boolean
  kompetensiKeahlian?: string
  negaraTujuan?: string
  tanggalMasuk?: string
  diterimaDiKelas?: string
  asalSekolah?: string
  noIjazahAsal?: string
  pindahanDari?: string
  alasanPindah?: string
  // Meninggalkan sekolah
  status: StatusSiswa
  tanggalKeluar?: string
  alasanKeluar?: string
  noIjazah?: string
  melanjutkanKe?: string
  foto?: string // data URL
  catatan?: string
  // Data pelengkap
  noKk?: string
  noAkta?: string
  email?: string
  alergi?: string
  hobi?: string
  citaCita?: string
  penerimaKip?: 'Ya' | 'Tidak'
  noKip?: string
  daruratNama?: string
  daruratHubungan?: string
  daruratTelepon?: string
}

export type JenisPegawai = 'Guru' | 'Tenaga Kependidikan' | 'Yayasan'
export type StatusKepegawaian = 'PNS' | 'PPPK' | 'GTY/PTY' | 'GTT/PTT' | 'Honorer' | 'Kontrak' | 'Lainnya'

export interface Pegawai {
  id: string
  nama: string
  gelarDepan?: string
  gelarBelakang?: string
  jenis: JenisPegawai
  jabatan?: string // Kepala Sekolah, Guru Kelas, TU, Bendahara...
  nip?: string
  kartu?: string
  nuptk?: string
  nik?: string
  jk: JenisKelamin
  tempatLahir?: string
  tanggalLahir?: string
  agama?: string
  alamat?: string
  kelurahan?: string
  kecamatan?: string
  kabupaten?: string
  provinsi?: string
  kodePos?: string
  telepon?: string
  email?: string
  statusKepegawaian?: StatusKepegawaian
  pendidikanTerakhir?: string
  jurusan?: string
  tmt?: string // terhitung mulai tanggal
  mapelIds?: string[]
  // Sertifikasi & tugas
  noSertifikatPendidik?: string
  tahunSertifikasi?: number
  bidangSertifikasi?: string
  tugasTambahan?: string
  aktif: boolean
  foto?: string
  // Data pelengkap
  noKk?: string
  npwp?: string
  golDarah?: string
  statusKawin?: string
  jumlahAnak?: number
  golongan?: string
  noSk?: string
  perguruanTinggi?: string
  tahunLulus?: number
  bpjsKesehatan?: string
  bpjsKetenagakerjaan?: string
  bank?: string
  noRekening?: string
  daruratNama?: string
  daruratHubungan?: string
  daruratTelepon?: string
}

export type JenisRombel = 'Reguler' | 'Kelas Rangkap' | 'PJJ' | 'Keaksaraan' | 'Kebekerjaan LN' | 'Praktik'
export const JENIS_ROMBEL: JenisRombel[] = ['Reguler', 'Kelas Rangkap', 'PJJ', 'Keaksaraan', 'Kebekerjaan LN', 'Praktik']

/** Pembelajaran: mapel yang diajarkan di rombel, guru pengampu, dan jam per minggu. */
export interface Pembelajaran { mapelId: string; guruId?: string; jp: number; skMengajar?: string }

export interface Rombel {
  id: string
  nama: string // contoh "7A"
  jenjang: Jenjang
  tingkat: string
  tahunAjaran: string
  waliKelasId?: string
  kurikulumId: string
  siswaIds: string[]
  jenis?: JenisRombel // default Reguler
  /** Kelas rangkap: true = rombel induk; rombel turunan menunjuk indukId */
  rombelInduk?: boolean
  indukId?: string
  ruang?: string
  /** Keaksaraan: program/layanan dan tutor */
  program?: string
  /** Kebekerjaan Luar Negeri */
  negaraTujuan?: string
  kompetensi?: string
  kategoriMapel?: 'Bahasa Asing' | 'Produktif' | 'PJOK'
  pembelajaran?: Pembelajaran[]
}

export interface Mapel {
  id: string
  kode: string
  nama: string
  kelompok?: string // A/B/C, Umum/Muatan Lokal, dll.
  jenjang: Jenjang[]
  urutan: number
  kkm?: number // K13: KKM. Merdeka: KKTP
}

export type StatusHadir = 'H' | 'S' | 'I' | 'A' | 'T' | 'C' | 'DL'
export const STATUS_HADIR_LABEL: Record<StatusHadir, string> = {
  H: 'Hadir', S: 'Sakit', I: 'Izin', A: 'Alpa', T: 'Terlambat', C: 'Cuti', DL: 'Dinas Luar',
}
export const STATUS_HADIR_SISWA: StatusHadir[] = ['H', 'S', 'I', 'A', 'T']
export const STATUS_HADIR_PEGAWAI: StatusHadir[] = ['H', 'S', 'I', 'A', 'T', 'C', 'DL']

export interface CatatanHadir {
  status: StatusHadir
  masuk?: string // HH:MM
  pulang?: string
  /** Waktu orang tua dikabari (siswa alpa). */
  kabar?: string
  ket?: string
}

/** Satu lembar absensi: satu tanggal untuk satu rombel (siswa) atau seluruh pegawai. */
export interface Absensi {
  id: string // `${jenis}|${tanggal}|${rombelId ?? 'pegawai'}`
  jenis: 'siswa' | 'pegawai'
  tanggal: string // yyyy-mm-dd
  rombelId?: string
  data: Record<string, CatatanHadir> // key: siswaId / pegawaiId
}

/**
 * Nilai satu mapel untuk satu rombel di satu semester.
 * `data[siswaId]` berisi komponen bebas sesuai definisi kurikulum (lihat curricula.ts).
 */
export interface LembarNilai {
  id: string // `${tahunAjaran}|${semester}|${rombelId}|${mapelId}`
  tahunAjaran: string
  semester: 1 | 2
  rombelId: string
  mapelId: string
  /** Daftar tujuan pembelajaran (Merdeka) / KD (K13) / learning objective, dipakai untuk deskripsi. */
  tujuan: string[]
  data: Record<string, Record<string, number | string | undefined>>
}

/** Data rapor non-mapel per siswa per semester: sikap, ekskul, catatan wali kelas, kenaikan, dll. */
export interface CatatanRapor {
  id: string // `${tahunAjaran}|${semester}|${siswaId}`
  tahunAjaran: string
  semester: 1 | 2
  siswaId: string
  rombelId: string
  /** Isian naratif bebas sesuai kurikulum, mis. sikap spiritual, kokurikuler, elemen PAUD. */
  isian: Record<string, string>
  ekskul: { nama: string; predikat: string; ket?: string }[]
  catatanWali?: string
  keputusan?: string // Naik ke kelas ... / Lulus
  sakitManual?: number
  izinManual?: number
  alpaManual?: number
}

export interface Ekskul {
  id: string
  nama: string
  pembinaId?: string
}

export type TujuanCadangan = 'lokal' | 'folder' | 'gdrive' | 'webdav' | 'appsscript' | 'hub'
export interface CloudSetting {
  tujuan: TujuanCadangan
  /** Google Drive: OAuth Client ID milik sekolah (bukan rahasia). */
  gClientId?: string
  /** WebDAV (Nextcloud, ownCloud, Synology, Box, dll.) */
  /** Tautan sekolah di Google Script (…/exec). */
  hub?: string
  davUrl?: string; davUser?: string; davSandi?: string
  /** Folder di perangkat (aplikasi Windows). */
  folder?: string
  /** Subfolder di dalam folder tujuan (opsional) dan awalan nama berkas cadangan. */
  subfolder?: string
  awalan?: string
  otomatis?: 'mati' | 'harian' | 'mingguan'
  /** Sinkronisasi otomatis: data terbaru diunggah saat online, perubahan saat offline menunggu. */
  sinkron?: boolean
  /** Kata sandi cadangan untuk cadangan otomatis (disimpan di perangkat ini). */
  sandiOto?: string
  /** Salinan harian di perangkat ini: aktif kecuali dimatikan. Jam (HH:MM) juga dipakai cadangan harian ke cloud. */
  harianMati?: boolean
  jamCadangan?: string
  simpanHarian?: number
  terakhir?: string
  hasilTerakhir?: string
  /** Waktu cadangan terakhir kali berhasil diuji. */
  diuji?: string
  /** Jumlah cadangan otomatis yang disimpan di folder atau Google Drive sekolah sebelum yang lama dihapus. */
  simpanTerbaru?: number
}

export interface JenisBayar { id: string; nama: string; nominal: number; periode: 'bulanan' | 'sekali'; jenjang?: Jenjang; tanggalTempo: number; aktif: boolean; /** sumber dana di Buku Kas Umum */ sumber?: string }
export interface Tagihan { id: string; siswaId: string; jenisId: string; nama: string; periode: string; tahunAjaran: string; jumlah: number; potongan?: number; jatuhTempo: string; catatan?: string; /** tanggal pengingat terakhir dibuka untuk orang tua */ diingatkan?: string }
export const METODE_BAYAR = ['Tunai', 'Transfer', 'QRIS', 'Lainnya'] as const
export interface Pembayaran { id: string; tagihanId: string; siswaId: string; tanggal: string; jumlah: number; metode: (typeof METODE_BAYAR)[number]; noKuitansi: string; catatan?: string }

export interface Buku {
  id: string; kode: string; judul: string; pengarang?: string; penerbit?: string; tahun?: string; isbn?: string; kategori?: string; rak?: string
  /** Nomor klasifikasi (DDC) untuk label punggung; `sumber` dan `tahunMasuk` untuk label inventaris. */
  klasifikasi?: string; sumber?: string; tahunMasuk?: string
  /** Jumlah eksemplar yang dimiliki (yang hilang sudah dikurangi). */
  jumlah: number; harga?: number; ket?: string
}
export interface Pinjam {
  id: string; bukuId: string; peminjam: 'siswa' | 'pegawai'; orangId: string; tanggal: string; tempo: string
  kembali?: string; denda?: number; dendaLunas?: boolean; hilang?: boolean; ket?: string
}
export interface KartuSetting { arah: 'potret' | 'lanskap'; siswa: string; pegawai: string; belakang: boolean; ketentuan?: string; tata?: 'bersih' | 'bingkai' | 'gelombang'; latar?: string; palet?: string; warnaSatu?: string; warnaBebas?: string[]; gradasi?: string; gambar?: string; pekat?: number }
export interface PerpusSetting { lamaHari?: number; dendaPerHari?: number; maksBuku?: number }

export type StatusRpp = 'draf' | 'diajukan' | 'revisi' | 'disetujui'
/** Satu pertemuan; `menit` berurutan: awal, memahami, mengaplikasi, merefleksi, penutup. */
export interface RppPertemuan { topik: string; awal: string; memahami: string; mengaplikasi: string; merefleksi: string; penutup: string; menit: number[] }
/** Kriteria ketercapaian tujuan: a = perlu bimbingan … d = sangat baik. */
export interface RppRubrik { aspek: string; a: string; b: string; c: string; d: string }
export interface Rpp {
  id: string; tahunAjaran: string; semester: 1 | 2; jenjang: Jenjang; tingkat: string; fase?: string; kurikulumId?: string
  /** Kelas yang memakai RPP ini (kelas paralel pada tingkat yang sama). */
  rombelIds: string[]
  mapelId?: string; guruId?: string; topik: string; tanggal?: string
  /** Jam pelajaran per pertemuan dan menit per JP. */
  jp: number; menitJp: number
  model?: string; dimensi: string[]; elemen?: string[]
  /** Kolom teks menurut KOLOM di rpp.ts. */
  isi: Record<string, string>
  pertemuan: RppPertemuan[]; rubrik: RppRubrik[]
  status: StatusRpp; catatan?: string; pemeriksa?: string; tanggalStatus?: string; diubah?: string
}

/** Dokumen yang dihapus pengguna; `grup` menyatukan yang terhapus oleh satu tindakan. */
export interface Sampah { id: string; grup: string; waktu: string; oleh?: string; col: CollectionName; isi: { id: string } }

export interface ButirKinerja { id: string; teks: string; ket?: string }
export type NilaiEkspektasi = 'atas' | 'sesuai' | 'bawah'
/** Penilaian kinerja satu pegawai untuk satu periode. */
export interface Kinerja {
  id: string // pegawaiId|tahun|periode
  pegawaiId: string
  tahun: number
  periode: string
  instrumen: string
  tanggal: string
  penilai: string
  penilaiNip?: string
  penilaiJabatan?: string
  sasaran?: { uraian: string; ukuran?: string; realisasi?: string; nilai?: NilaiEkspektasi }[]
  /** Salinan parameter yayasan saat lembar dibuat; kosong berarti memakai BerAKHLAK (ASN). */
  perilaku?: ButirKinerja[]
  tugas?: ButirKinerja[]
  skor: Record<string, NilaiEkspektasi>
  bukti?: Record<string, string>
  /** Diisi hanya bila penilai menetapkan rating yang berbeda dari saran. */
  ratingHasil?: NilaiEkspektasi
  ratingPerilaku?: NilaiEkspektasi
  alasan?: string
  umpanBalik?: string
  rekomendasi?: string
  tindakLanjut?: string
  refleksi?: string
  final?: boolean
}

export interface Collections {
  kinerja: Kinerja
  rpp: Rpp
  buku: Buku
  pinjam: Pinjam
  jenisBayar: JenisBayar
  tagihan: Tagihan
  pembayaran: Pembayaran
  sekolah: Sekolah
  siswa: Siswa
  pegawai: Pegawai
  rombel: Rombel
  mapel: Mapel
  absensi: Absensi
  nilai: LembarNilai
  rapor: CatatanRapor
  ekskul: Ekskul
  tanah: Tanah
  bangunan: Bangunan
  ruang: Ruang
  pengajuan: PengajuanPrasarana
  arsip: Arsip
  sampah: Sampah
}
export type CollectionName = keyof Collections
export const COLLECTIONS: CollectionName[] = ['sekolah', 'siswa', 'pegawai', 'rombel', 'mapel', 'absensi', 'nilai', 'rapor', 'ekskul', 'tanah', 'bangunan', 'ruang', 'pengajuan', 'arsip', 'jenisBayar', 'tagihan', 'pembayaran', 'buku', 'pinjam', 'rpp', 'sampah', 'kinerja']

// ---------- Prasarana ----------

export type StatusKepemilikan = 'Milik' | 'Sewa' | 'Pinjam' | 'Pinjam Pakai' | 'Bukan Milik'
export type AlasanPenghapusan = 'Bencana' | 'Dibongkar' | 'Dipindahtangankan' | 'Disita' | 'Koreksi Data'

/** Penanda objek yang sudah dihapus dari pencatatan (setelah pengajuan penghapusan disetujui). */
export interface Penghapusan {
  tanggal: string
  alasan: AlasanPenghapusan
}

export interface Tanah {
  id: string
  nama: string
  noSertifikat?: string
  panjang?: number
  lebar?: number
  luas?: number
  luasTersedia?: number
  nilaiPerolehan?: number
  statusKepemilikan?: StatusKepemilikan
  keterangan?: string
  samaDenganSekolah: boolean
  provinsi?: string
  kabupaten?: string
  kecamatan?: string
  desa?: string
  alamatJalan?: string
  rt?: string
  rw?: string
  dusun?: string
  kodePos?: string
  lintang?: number
  bujur?: number
  dihapus?: Penghapusan
}

export interface Bangunan {
  id: string
  tanahId?: string
  jenisPrasarana: string
  nama: string
  panjang?: number
  lebar?: number
  luasTapak?: number
  statusKepemilikan?: StatusKepemilikan
  nilaiPerolehan?: number
  jumlahLantai?: number
  tahunPembangunan?: number
  tanggalSk?: string
  keterangan?: string
  bobotKerusakan?: number
  dihapus?: Penghapusan
}

export interface Ruang {
  id: string
  bangunanId?: string
  jenisPrasarana: string
  kode: string
  nama: string
  registrasi?: string
  lantaiKe?: number
  panjang?: number
  lebar?: number
  luas?: number
  kapasitas?: number
  bobotKerusakan?: number
  dihapus?: Penghapusan
}

export type ObjekPrasarana = 'Tanah' | 'Bangunan' | 'Ruang'
export type JenisPengajuan = 'Penambahan' | 'Perbaikan' | 'Penghapusan'
export type StatusPengajuan = 'Draf' | 'Diajukan' | 'Proses Verifikasi' | 'Disetujui' | 'Ditolak' | 'Dibatalkan'
export type JenisDokumen = 'Sertifikat tanah' | 'Foto lahan' | 'Foto bangunan' | 'Denah sekolah' | 'Surat BPKAD/yayasan' | 'Surat keterangan kepala sekolah' | 'Dokumen lain'

export interface DokumenPengajuan {
  id: string
  jenis: JenisDokumen
  namaBerkas: string
  ukuran: number
  data?: string // data URL PDF
}

export interface PengajuanPrasarana {
  id: string
  nama: string // Nama Ajuan
  objek: ObjekPrasarana
  jenis: JenisPengajuan
  objekId: string // tanah/bangunan/ruang yang diajukan (untuk penambahan: data baru yang sudah diisi)
  alasan: string
  tanggalPenghapusan?: string
  alasanPenghapusan?: AlasanPenghapusan
  dokumen: DokumenPengajuan[]
  periksa: boolean[] // daftar periksa mandiri sebelum pengiriman
  status: StatusPengajuan
  dibuat: string
  diajukan?: string
  catatanVerifikasi?: string
  tarikData?: boolean // perubahan sudah direalisasikan & data diperiksa
}

// ---------- Administrasi sekolah (8 bidang) ----------

export interface Lampiran { nama: string; ukuran: number; tipe: string; data: string }
export type NilaiArsip = string | number | undefined

/** Satu baris buku/register administrasi (BKU, surat masuk, inventaris, notulen, dll.) atau status dokumen wajib. */
export interface Setuju { status: 'diajukan' | 'revisi' | 'ditolak' | 'disetujui'; pengaju?: string; namaPengaju?: string; diajukan?: string; pemeriksa?: string; tanggal?: string; catatan?: string; /** sidik isi rapor saat disetujui */ sidik?: string }
export interface Arsip {
  id: string
  register: string // id register, atau '_dok' untuk daftar dokumen kelembagaan
  /** Persetujuan kepala sekolah untuk surat, cuti, dan rapor. */
  setuju?: Setuju
  data: Record<string, NilaiArsip>
  lampiran?: Lampiran[]
  dibuat: string
  diubah?: string
  oleh?: string
}
