// Penilaian kinerja guru dan tenaga kependidikan.
// Alur dan predikat mengikuti PermenPANRB 6/2022; parameter hasil kerja dari standar kompetensi Permendikdasmen.
import type { ButirKinerja, Kinerja, NilaiEkspektasi, Pegawai, Sekolah } from './types'

export type IdInstrumen = 'guru' | 'kepsek' | 'administrasi' | 'operator' | 'perpustakaan' | 'laboratorium' | 'keuangan' | 'kebersihan' | 'keamanan' | 'pengemudi' | 'umum'
export type Butir = ButirKinerja
export interface Kelompok { nama: string; butir: Butir[] }
export interface InstrumenKinerja { id: IdInstrumen; nama: string; hasil: Kelompok[] }

export const EKSPEKTASI: { id: NilaiEkspektasi; label: string; ket: string }[] = [
  { id: 'atas', label: 'Di atas ekspektasi', ket: 'Melampaui yang diharapkan dan menjadi contoh bagi rekan kerja.' },
  { id: 'sesuai', label: 'Sesuai ekspektasi', ket: 'Terpenuhi sebagaimana yang diharapkan, dengan bukti yang cukup.' },
  { id: 'bawah', label: 'Di bawah ekspektasi', ket: 'Belum terpenuhi dan memerlukan pendampingan.' },
]
export const labelEkspektasi = (v?: NilaiEkspektasi) => EKSPEKTASI.find((x) => x.id === v)?.label ?? '-'
export const PERIODE_KINERJA = ['Tahunan', 'Triwulan I', 'Triwulan II', 'Triwulan III', 'Triwulan IV']

const kel = (nama: string, kode: string, teks: string[]): Kelompok => ({ nama, butir: teks.map((t, i) => ({ id: `${kode}${i + 1}`, teks: t })) })

const SOSIAL_TENDIK = ['Berkomunikasi dan bekerja sama dengan warga sekolah secara santun dan efektif', 'Aktif dalam komunitas profesi atau kegiatan pengembangan bersama', 'Menghormati perbedaan dan menjaga suasana kerja yang inklusif']
const PRIBADI_TENDIK = ['Menunjukkan etika dan integritas dalam memberi layanan', 'Mengembangkan diri secara berkelanjutan', 'Menjaga komitmen terhadap mutu dan akuntabilitas', 'Memberi layanan yang jujur, adil, transparan, dan responsif', 'Terbuka terhadap pembaruan cara kerja']

export const INSTRUMEN_KINERJA: InstrumenKinerja[] = [
  { id: 'guru', nama: 'Guru', hasil: [
    kel('Kompetensi pedagogik', 'pd', ['Merancang dan memfasilitasi pengalaman belajar: memahami, mengaplikasi, dan merefleksi', 'Melaksanakan pembelajaran yang responsif terhadap keragaman murid', 'Mewujudkan pembelajaran yang berkesadaran, bermakna, dan menggembirakan', 'Mengintegrasikan teknologi dan literasi digital secara kritis dan kreatif', 'Memilih strategi yang sesuai dengan murid, sumber daya, dan kearifan lokal', 'Melakukan asesmen, memberi umpan balik, dan mengukur hasil belajar secara berkesinambungan']),
    kel('Kompetensi kepribadian', 'kp', ['Menjadi teladan dalam etika, ketuhanan, dan kebinekaan', 'Melakukan refleksi dan belajar sepanjang hayat', 'Mengambil keputusan yang konsisten untuk perkembangan murid dan budaya belajar']),
    kel('Kompetensi sosial', 'ks', ['Berkomunikasi secara inklusif, empatik, dan efektif', 'Berkolaborasi dengan murid, rekan kerja, orang tua, dan masyarakat', 'Aktif dalam organisasi profesi dan komunitas belajar']),
    kel('Kompetensi profesional', 'pr', ['Menguasai tujuan pendidikan pada satuan pendidikan', 'Menguasai materi mata pelajaran atau bidang yang diampu', 'Memahami potensi, karakteristik, dan kebutuhan murid', 'Menerapkan dan mengembangkan kurikulum secara adaptif', 'Mengembangkan praktik profesional sebagai pendidik']),
  ] },
  { id: 'kepsek', nama: 'Kepala sekolah', hasil: [
    kel('Kompetensi kepribadian', 'kp', ['Menunjukkan integritas dan etika kepemimpinan', 'Mengembangkan diri secara terencana dan reflektif', 'Memimpin budaya mutu yang berorientasi pada murid']),
    kel('Kompetensi sosial', 'ks', ['Membangun komunikasi dan kolaborasi yang harmonis', 'Menjalin kemitraan strategis dengan berbagai pihak', 'Mewujudkan lingkungan yang inklusif, aman, dan saling menghormati']),
    kel('Kompetensi profesional', 'pr', ['Mengembangkan visi, misi, tujuan, dan budaya belajar sekolah', 'Mengelola lingkungan belajar yang inklusif, aman, nyaman, dan sehat', 'Memimpin pengembangan kurikulum dan pembelajaran yang berpusat pada murid', 'Melaksanakan supervisi, refleksi, dan pendampingan guru berbasis data', 'Mengelola program dan sumber daya secara terencana dan akuntabel', 'Mengelola kerja sama dengan orang tua dan masyarakat', 'Mendorong inovasi dan jiwa kewirausahaan di sekolah']),
  ] },
  { id: 'administrasi', nama: 'Tenaga administrasi', hasil: [
    kel('Kompetensi kepribadian', 'kp', PRIBADI_TENDIK), kel('Kompetensi sosial', 'ks', SOSIAL_TENDIK),
    kel('Kompetensi profesional', 'pr', ['Memahami kebijakan dan ketentuan administrasi sekolah', 'Menyelesaikan pekerjaan secara akurat, efisien, dan tepat waktu', 'Memberi layanan administrasi yang sistematis dan responsif', 'Memanfaatkan teknologi informasi dalam pekerjaan administrasi', 'Mengevaluasi mutu layanan secara berkala', 'Mengembangkan inovasi layanan administrasi']),
  ] },
  { id: 'operator', nama: 'Operator data', hasil: [
    kel('Kompetensi kepribadian', 'kp', PRIBADI_TENDIK), kel('Kompetensi sosial', 'ks', SOSIAL_TENDIK),
    kel('Kompetensi profesional', 'pr', ['Memahami kebijakan dan petunjuk teknis pendataan', 'Mengelola data secara sistematis dan akuntabel', 'Memutakhirkan, memverifikasi, dan menyinkronkan data', 'Menguasai aplikasi pendataan pendidikan', 'Mendokumentasikan hasil pengelolaan data', 'Memanfaatkan teknologi informasi dan komunikasi', 'Mengembangkan kemampuan pendataan secara berkelanjutan', 'Menjaga perlindungan data pribadi dan keamanan informasi']),
  ] },
  { id: 'perpustakaan', nama: 'Tenaga perpustakaan', hasil: [
    kel('Kompetensi kepribadian', 'kp', PRIBADI_TENDIK.slice(0, 3)), kel('Kompetensi sosial', 'ks', SOSIAL_TENDIK),
    kel('Kompetensi profesional', 'pr', ['Mengintegrasikan sumber daya perpustakaan dengan kurikulum', 'Merencanakan, mengelola, dan memantau operasional perpustakaan', 'Mengembangkan koleksi sesuai kebutuhan', 'Melakukan pengatalogan sesuai standar', 'Menyusun promosi dan program layanan perpustakaan', 'Mengembangkan inovasi layanan', 'Merawat dan melestarikan koleksi', 'Melaksanakan program literasi informasi dan minat baca', 'Mengoptimalkan teknologi informasi di perpustakaan']),
  ] },
  { id: 'laboratorium', nama: 'Tenaga laboratorium', hasil: [
    kel('Kompetensi kepribadian', 'kp', PRIBADI_TENDIK.slice(0, 3)), kel('Kompetensi sosial', 'ks', SOSIAL_TENDIK),
    kel('Kompetensi profesional', 'pr', ['Menyusun rencana pengelolaan laboratorium', 'Menggunakan bahan, alat, dan metode sesuai prosedur keselamatan', 'Memelihara alat dan bahan secara berkala', 'Mengatur jadwal layanan laboratorium secara adil', 'Memanfaatkan teknologi untuk data, simulasi, dan catatan digital', 'Menerapkan keselamatan dan kesehatan kerja', 'Mengembangkan sarana dan layanan laboratorium', 'Mengevaluasi pengelolaan laboratorium secara berkala']),
  ] },
  { id: 'keuangan', nama: 'Bendahara dan keuangan', hasil: [
    kel('Pelaksanaan tugas', 'pr', ['Mencatat penerimaan dan pengeluaran secara lengkap dan tepat waktu', 'Menyimpan bukti transaksi dengan rapi dan mudah ditelusuri', 'Mencocokkan saldo kas dan bank secara berkala', 'Menyusun laporan keuangan sesuai jadwal', 'Mematuhi anggaran dan batas kewenangan yang disetujui', 'Memenuhi kewajiban pajak dan pembayaran tepat waktu']),
    kel('Layanan', 'ks', ['Melayani pembayaran orang tua dengan ramah dan jelas', 'Menindaklanjuti tunggakan dengan santun dan tertib', 'Menjaga kerahasiaan data keuangan']),
  ] },
  { id: 'kebersihan', nama: 'Penjaga dan kebersihan', hasil: [
    kel('Pelaksanaan tugas', 'pr', ['Menjaga kebersihan kelas, kantor, dan halaman sesuai jadwal', 'Menjaga kebersihan toilet dan ketersediaan air serta sabun', 'Mengelola sampah dengan benar', 'Merawat taman, peralatan, dan bahan kebersihan', 'Melaporkan kerusakan sarana dengan segera', 'Membuka, menutup, dan mengunci gedung sesuai ketentuan']),
    kel('Keselamatan dan layanan', 'ks', ['Menyimpan bahan kimia dan alat kerja di tempat aman bagi murid', 'Membantu persiapan ruang untuk kegiatan sekolah', 'Bersikap ramah kepada murid, orang tua, dan tamu']),
  ] },
  { id: 'keamanan', nama: 'Petugas keamanan', hasil: [
    kel('Pelaksanaan tugas', 'pr', ['Menjaga pintu masuk dan memeriksa tamu sesuai prosedur', 'Berpatroli dan mengisi buku jaga secara tertib', 'Mengawasi penjemputan agar murid pulang dengan orang yang berhak', 'Mengatur lalu lintas dan parkir di lingkungan sekolah', 'Menangani kejadian darurat dan melaporkannya segera', 'Menjaga aset sekolah dari kehilangan dan kerusakan']),
    kel('Sikap bertugas', 'ks', ['Berpenampilan rapi dan siaga selama bertugas', 'Tegas dan santun kepada murid, orang tua, dan tamu', 'Melakukan serah terima tugas dengan lengkap']),
  ] },
  { id: 'pengemudi', nama: 'Pengemudi', hasil: [
    kel('Pelaksanaan tugas', 'pr', ['Mengemudi dengan aman dan mematuhi peraturan lalu lintas', 'Menjemput dan mengantar sesuai jadwal dan rute', 'Memeriksa kelayakan kendaraan sebelum berangkat', 'Menjaga kebersihan dan perawatan kendaraan', 'Memastikan SIM dan surat kendaraan masih berlaku', 'Mencatat perjalanan, bahan bakar, dan biaya secara jujur']),
    kel('Keselamatan murid', 'ks', ['Memastikan murid naik, duduk, dan turun dengan aman', 'Memeriksa kendaraan agar tidak ada murid atau barang tertinggal', 'Berkomunikasi dengan sekolah dan orang tua bila terlambat atau ada kendala']),
  ] },
  { id: 'umum', nama: 'Tenaga kependidikan lainnya', hasil: [
    kel('Kompetensi kepribadian', 'kp', PRIBADI_TENDIK), kel('Kompetensi sosial', 'ks', SOSIAL_TENDIK),
    kel('Kompetensi profesional', 'pr', ['Memahami kebijakan sekolah yang berkaitan dengan tugasnya', 'Merencanakan pekerjaan secara sistematis dan terukur', 'Melaksanakan tugas secara optimal sesuai prosedur kerja', 'Menggunakan sumber daya secara efisien dan bertanggung jawab', 'Mencatat dan melaporkan pekerjaan secara transparan dan akuntabel', 'Mencari cara kerja yang kreatif dan lebih baik', 'Memanfaatkan teknologi yang mendukung tugas', 'Menambah pengetahuan dan keterampilan kerja secara berkelanjutan']),
  ] },
]
export const instrumenKinerja = (id?: string) => INSTRUMEN_KINERJA.find((x) => x.id === id) ?? INSTRUMEN_KINERJA[0]

/** Perilaku kerja bawaan untuk sekolah yayasan. Yayasan dapat menggantinya. */
export const PERILAKU_YAYASAN: Butir[] = [
  { id: 'y1', teks: 'Integritas', ket: 'Jujur, menepati janji, dan tidak menyalahgunakan jabatan, uang, atau fasilitas sekolah.' },
  { id: 'y2', teks: 'Disiplin', ket: 'Hadir dan pulang tepat waktu, memberi kabar bila berhalangan, dan mematuhi tata tertib kerja.' },
  { id: 'y3', teks: 'Tanggung jawab', ket: 'Menuntaskan tugas sesuai tenggat dan berani mengakui serta memperbaiki kesalahan.' },
  { id: 'y4', teks: 'Pelayanan', ket: 'Ramah, tanggap, dan membantu murid, orang tua, serta tamu sekolah.' },
  { id: 'y5', teks: 'Keteladanan dan perlindungan murid', ket: 'Santun dalam ucapan dan tindakan, tidak melakukan kekerasan atau diskriminasi, dan segera melaporkan hal yang membahayakan murid.' },
  { id: 'y6', teks: 'Kerja sama', ket: 'Menghargai rekan kerja, berbagi informasi, dan membantu tugas bersama.' },
  { id: 'y7', teks: 'Komitmen pada yayasan', ket: 'Memahami visi dan nilai yayasan, mendukung program sekolah, dan menjaga nama baik lembaga.' },
  { id: 'y8', teks: 'Inisiatif dan kemauan belajar', ket: 'Mencari cara kerja yang lebih baik, terbuka terhadap masukan, dan mengikuti pelatihan.' },
  { id: 'y9', teks: 'Menjaga kerahasiaan dan aset', ket: 'Menjaga data pribadi murid dan pegawai serta merawat barang milik sekolah.' },
]
/** Tugas sekolah yang dinilai pada guru yayasan di luar empat kompetensi. */
export const TUGAS_YAYASAN: Butir[] = ['Menyelesaikan administrasi mengajar dan nilai tepat waktu', 'Melaksanakan piket, tugas wali kelas, atau tugas tambahan', 'Mendampingi kegiatan murid di luar jam pelajaran', 'Menyampaikan perkembangan murid kepada orang tua secara berkala', 'Berperan dalam kegiatan sekolah dan penerimaan murid baru'].map((teks, i) => ({ id: `t${i + 1}`, teks }))
export const REKOMENDASI = ['Dipertahankan pada tugas sekarang', 'Kontrak diperpanjang', 'Diangkat menjadi pegawai tetap', 'Diberi penghargaan atau promosi', 'Mengikuti pelatihan atau pendampingan', 'Dipindahkan ke tugas lain', 'Diberi pembinaan tertulis', 'Kontrak tidak diperpanjang']

/** Pegawai negeri dan sekolah negeri memakai BerAKHLAK; selain itu memakai parameter yayasan. */
export const pakaiAsn = (p: Pick<Pegawai, 'statusKepegawaian'>, s?: Pick<Sekolah, 'statusSekolah'>) => s?.statusSekolah === 'Negeri' || p.statusKepegawaian === 'PNS' || p.statusKepegawaian === 'PPPK'
export const parameterYayasan = (s?: Pick<Sekolah, 'perilakuKinerja' | 'tugasKinerja'>) => ({ perilaku: s?.perilakuKinerja ?? PERILAKU_YAYASAN, tugas: s?.tugasKinerja ?? TUGAS_YAYASAN })
export const perilakuDari = (k: Pick<Kinerja, 'perilaku'>) => k.perilaku ?? PERILAKU
export const hasilDari = (k: Pick<Kinerja, 'instrumen' | 'tugas'>): Kelompok[] => [...instrumenKinerja(k.instrumen).hasil, ...(k.instrumen === 'guru' && k.tugas?.length ? [{ nama: 'Tugas sekolah', butir: k.tugas }] : [])]

/** Tujuh nilai dasar BerAKHLAK beserta panduan perilakunya (PermenPANRB 6/2022 Pasal 10 ayat 3). */
export const PERILAKU: Butir[] = [
  { id: 'b1', teks: 'Berorientasi pelayanan', ket: 'Memahami dan memenuhi kebutuhan masyarakat; ramah, cekatan, solutif, dan dapat diandalkan; melakukan perbaikan tiada henti.' },
  { id: 'b2', teks: 'Akuntabel', ket: 'Jujur, bertanggung jawab, cermat, disiplin, dan berintegritas tinggi; memakai barang milik negara atau lembaga secara bertanggung jawab; tidak menyalahgunakan kewenangan jabatan.' },
  { id: 'b3', teks: 'Kompeten', ket: 'Meningkatkan kompetensi diri; membantu orang lain belajar; melaksanakan tugas dengan kualitas terbaik.' },
  { id: 'b4', teks: 'Harmonis', ket: 'Menghargai setiap orang apa pun latar belakangnya; suka menolong; membangun lingkungan kerja yang kondusif.' },
  { id: 'b5', teks: 'Loyal', ket: 'Memegang teguh Pancasila, UUD 1945, dan NKRI; menjaga nama baik rekan, pimpinan, dan instansi; menjaga rahasia jabatan.' },
  { id: 'b6', teks: 'Adaptif', ket: 'Cepat menyesuaikan diri menghadapi perubahan; terus berinovasi dan mengembangkan kreativitas; bertindak proaktif.' },
  { id: 'b7', teks: 'Kolaboratif', ket: 'Memberi kesempatan berbagai pihak untuk berkontribusi; terbuka dalam bekerja sama; menggerakkan sumber daya untuk tujuan bersama.' },
]

export const DASAR_KINERJA = [
  { l: 'PermenPANRB Nomor 6 Tahun 2022', k: 'Pengelolaan kinerja pegawai ASN: rating hasil kerja, rating perilaku kerja, dan predikat.' },
  { l: 'Permendikdasmen Nomor 28 Tahun 2026', k: 'Pengelolaan kinerja jabatan fungsional guru: evaluasi bulanan atau triwulanan, evaluasi tahunan paling lambat pertengahan Januari, dan lima predikat.' },
  { l: 'Permendikdasmen Nomor 23 Tahun 2026', k: 'Standar tenaga kependidikan, sumber kelompok kompetensi yang dinilai.' },
  { l: 'Kepmendikdasmen Nomor 271/O/2025', k: 'Pedoman pengelolaan kinerja pendidik dan tenaga kependidikan.' },
]

export const DASAR_YAYASAN = [
  { l: 'Undang-Undang Nomor 14 Tahun 2005', k: 'Guru dan Dosen: empat kompetensi dan kewajiban guru, perjanjian kerja dengan penyelenggara pendidikan, serta pembinaan guru oleh sekolah yang diselenggarakan masyarakat.' },
  { l: 'Undang-Undang Nomor 27 Tahun 2026', k: 'Pelindungan Ketenagakerjaan, pengganti UU 13/2003: perjanjian kerja dan hubungan kerja.' },
  { l: 'Permendikdasmen Nomor 23 Tahun 2026', k: 'Standar tenaga kependidikan, sumber kelompok kompetensi yang dinilai.' },
  { l: 'Permendikdasmen Nomor 6 Tahun 2026', k: 'Budaya sekolah aman dan nyaman: keteladanan dan perlindungan murid oleh pendidik dan tenaga kependidikan.' },
  { l: 'Peraturan yayasan dan perjanjian kerja', k: 'Tata tertib, sasaran, dan nilai lembaga. Sesuaikan daftar parameter dengan dokumen ini.' },
]

/** Instrumen yang disarankan dari jenis dan jabatan. Penilai tetap boleh menggantinya. */
export function saranInstrumen(p: Pick<Pegawai, 'id' | 'jenis' | 'jabatan'>, kepsekId?: string): IdInstrumen {
  const j = (p.jabatan ?? '').toLowerCase()
  if (p.id === kepsekId || /^(plt\.? )?kepala (sekolah|madrasah|satuan|tk|paud|sd|smp|sma|smk)/.test(j)) return 'kepsek'
  if (p.jenis === 'Guru') return 'guru'
  if (/operator|dapodik/.test(j)) return 'operator'
  if (/pustaka/.test(j)) return 'perpustakaan'
  if (/labor/.test(j)) return 'laboratorium'
  if (/bendahara|keuangan|kasir/.test(j)) return 'keuangan'
  if (/satpam|keamanan|security/.test(j)) return 'keamanan'
  if (/sopir|supir|pengemudi|driver/.test(j)) return 'pengemudi'
  if (/kebersihan|penjaga|cleaning|office boy|pesuruh/.test(j)) return 'kebersihan'
  if (/tata usaha|\btu\b|administrasi|sekretaris|staf/.test(j)) return 'administrasi'
  return 'umum'
}

const BOBOT = { atas: 2, sesuai: 1, bawah: 0 }
/**
 * Saran rating dari butir yang sudah dinilai. Peraturan menyerahkan rating pada pertimbangan penilai,
 * jadi ambang ini milik aplikasi: rata-rata 1,5 ke atas = di atas; di bawah 0,75 = di bawah.
 */
export function saranRating(v: (NilaiEkspektasi | undefined)[]): NilaiEkspektasi | undefined {
  if (!v.length || v.some((x) => !x)) return undefined
  const r = v.reduce((n, x) => n + BOBOT[x!], 0) / v.length
  return r >= 1.5 ? 'atas' : r < 0.75 ? 'bawah' : 'sesuai'
}

export const PREDIKAT_KINERJA = ['Sangat Baik', 'Baik', 'Butuh Perbaikan', 'Kurang', 'Sangat Kurang'] as const
export type PredikatKinerja = (typeof PREDIKAT_KINERJA)[number]
export function predikatKinerja(hasil?: NilaiEkspektasi, perilaku?: NilaiEkspektasi): PredikatKinerja | undefined {
  if (!hasil || !perilaku) return undefined
  if (perilaku === 'bawah') return hasil === 'bawah' ? 'Sangat Kurang' : 'Kurang'
  if (hasil === 'bawah') return 'Butuh Perbaikan'
  return hasil === 'atas' && perilaku === 'atas' ? 'Sangat Baik' : 'Baik'
}
/** Persentase koefisien angka kredit tahunan guru PNS (Permendikdasmen 28/2026 Pasal 44). */
export const KONVERSI: Record<PredikatKinerja, number> = { 'Sangat Baik': 150, Baik: 100, 'Butuh Perbaikan': 75, Kurang: 50, 'Sangat Kurang': 25 }

export function hitungKinerja(k: Pick<Kinerja, 'instrumen' | 'perilaku' | 'tugas' | 'skor' | 'sasaran' | 'ratingHasil' | 'ratingPerilaku'>) {
  const butir = hasilDari(k).flatMap((g) => g.butir)
  const sasaran = (k.sasaran ?? []).filter((s) => s.uraian.trim())
  const nHasil = [...sasaran.map((s) => s.nilai), ...butir.map((b) => k.skor[b.id])]
  const nPerilaku = perilakuDari(k).map((b) => k.skor[b.id])
  const sHasil = saranRating(nHasil), sPerilaku = saranRating(nPerilaku)
  const semua = [...nHasil, ...nPerilaku], terisi = semua.filter(Boolean).length, total = semua.length
  // Rating pilihan penilai baru berlaku setelah semua butir terisi.
  const hasil = sHasil && (k.ratingHasil ?? sHasil), perilaku = sPerilaku && (k.ratingPerilaku ?? sPerilaku)
  return { sHasil, sPerilaku, hasil, perilaku, terisi, total, predikat: predikatKinerja(hasil, perilaku), beda: !!((sHasil && hasil !== sHasil) || (sPerilaku && perilaku !== sPerilaku)) }
}

export const idKinerja = (pegawaiId: string, tahun: number, periode: string) => `${pegawaiId}|${tahun}|${periode}`
export function rentangKinerja(tahun: number, periode: string): [string, string] {
  const q = PERIODE_KINERJA.indexOf(periode)
  if (q < 1) return [`${tahun}-01-01`, `${tahun}-12-31`]
  const a = q * 3 - 2
  return [`${tahun}-${String(a).padStart(2, '0')}-01`, `${tahun}-${String(a + 2).padStart(2, '0')}-${q === 1 || q === 4 ? 31 : 30}`]
}
