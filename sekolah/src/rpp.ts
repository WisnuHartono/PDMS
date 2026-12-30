// RPP / perencanaan pembelajaran mendalam untuk semua jenjang.
// Acuan: Permendikdasmen 1/2026 (Standar Proses: dokumen paling sedikit memuat tujuan, langkah, dan asesmen),
// Permendikdasmen 10/2025 (SKL, delapan dimensi profil lulusan), Keputusan BSKAP 046/H/KR/2025 (CP), Panduan Pembelajaran dan Asesmen 2025.
import type { Jenjang, Rpp, RppPertemuan, RppRubrik, StatusRpp } from './types'

export const REGULASI: { nama: string; tentang: string; pakai: string }[] = [
  { nama: 'Permendikdasmen Nomor 1 Tahun 2026', tentang: 'Standar Proses', pakai: 'Dokumen perencanaan paling sedikit memuat tujuan pembelajaran, langkah pembelajaran, dan penilaian/asesmen. Pembelajaran berprinsip berkesadaran, bermakna, dan menggembirakan dengan pengalaman memahami, mengaplikasi, dan merefleksi.' },
  { nama: 'Permendikdasmen Nomor 10 Tahun 2025', tentang: 'Standar Kompetensi Lulusan', pakai: 'Delapan dimensi profil lulusan yang dipilih pada bagian Identifikasi.' },
  { nama: 'Keputusan Kepala BSKAP Nomor 046/H/KR/2025', tentang: 'Capaian Pembelajaran PAUD, pendidikan dasar, dan menengah', pakai: 'Sumber kolom Capaian Pembelajaran (CP) dan pembagian fase.' },
  { nama: 'Keputusan Kepala BKPDM Nomor 020 Tahun 2026', tentang: 'Perubahan CP mata pelajaran Agama dan Budi Pekerti', pakai: 'Pakai naskah CP perubahan ini untuk Pendidikan Agama dan Budi Pekerti.' },
  { nama: 'Panduan Pembelajaran dan Asesmen (edisi 2025)', tentang: 'Panduan, tidak mengikat', pakai: 'Susunan yang dianjurkan: identifikasi, desain pembelajaran, pengalaman belajar, dan asesmen.' },
]

export const DIMENSI = ['Keimanan dan ketakwaan terhadap Tuhan YME', 'Kewargaan', 'Penalaran kritis', 'Kreativitas', 'Kolaborasi', 'Kemandirian', 'Kesehatan', 'Komunikasi']
export const ELEMEN_FONDASI = ['Nilai Agama dan Budi Pekerti', 'Jati Diri', 'Dasar-dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni']
export const LABEL_STATUS: Record<StatusRpp, [string, 'ok' | 'warn' | 'bad' | '']> = { draf: ['Draf', ''], diajukan: ['Menunggu persetujuan', 'warn'], revisi: ['Perlu revisi', 'bad'], disetujui: ['Disetujui', 'ok'] }

export const anakUsiaDini = (j: Jenjang) => j === 'PAUD' || j === 'TK'
/** Menit per jam pelajaran; PAUD memakai menit per hari kegiatan. */
export const MENIT_JP: Record<Jenjang, number> = { PAUD: 150, TK: 150, SD: 35, SMP: 40, SMA: 45, SMK: 45, PKBM: 40 }

// ---------- Kolom isian: menjadi sumber formulir, pemeriksaan kelengkapan, dan cetakan ----------
export interface KolomRpp { k: string; l: string; k13?: string; baris: number; ph?: string; ket?: string; anjuran?: boolean; hanya?: Jenjang[]; tidak?: Jenjang[] }
const UD: Jenjang[] = ['PAUD', 'TK']
export const KOLOM: Record<'identifikasi' | 'desain' | 'asesmen' | 'lanjut' | 'lampiran', KolomRpp[]> = {
  identifikasi: [
    { k: 'kesiapan', l: 'Kesiapan peserta didik', baris: 3, anjuran: true, ph: 'Pengetahuan awal, minat, latar belakang, dan kebutuhan belajar' },
    { k: 'materi', l: 'Karakteristik materi', baris: 3, anjuran: true, ph: 'Jenis pengetahuan, relevansi dengan kehidupan nyata, tingkat kesulitan, dan struktur materi' },
    { k: 'subtema', l: 'Subtopik / gagasan kegiatan', baris: 2, hanya: UD },
    { k: 'konsentrasi', l: 'Program dan konsentrasi keahlian', baris: 1, anjuran: true, hanya: ['SMK'] },
    { k: 'k3', l: 'K3LH dan budaya kerja', baris: 2, anjuran: true, hanya: ['SMK'] },
    { k: 'moda', l: 'Moda layanan dan SKK', baris: 1, anjuran: true, hanya: ['PKBM'], ph: 'mis. Tatap muka 2 SKK, tutorial 1 SKK, mandiri 1 SKK' },
  ],
  desain: [
    { k: 'cp', l: 'Capaian Pembelajaran (CP)', k13: 'Kompetensi Dasar (KD)', baris: 4, anjuran: true, ket: 'Salin dari naskah CP yang berlaku sesuai fase dan elemen.' },
    { k: 'tujuan', l: 'Tujuan pembelajaran', k13: 'Tujuan pembelajaran dan indikator (IPK)', baris: 4, ket: 'Satu tujuan per baris.' },
    { k: 'lintas', l: 'Lintas disiplin ilmu', baris: 2, tidak: UD },
    { k: 'pemantik', l: 'Pertanyaan pemantik', baris: 2 },
    { k: 'pedagogis', l: 'Praktik pedagogis', baris: 2, anjuran: true, ket: 'Model, strategi, dan metode yang dipakai.' },
    { k: 'kemitraan', l: 'Kemitraan pembelajaran', baris: 2, anjuran: true },
    { k: 'lingkungan', l: 'Lingkungan pembelajaran', baris: 2, anjuran: true, ket: 'Ruang fisik, ruang virtual, dan budaya belajar.' },
    { k: 'digital', l: 'Pemanfaatan digital', baris: 2 },
    { k: 'sarana', l: 'Alat, bahan, dan media', baris: 2, anjuran: true },
    { k: 'sumber', l: 'Sumber belajar', baris: 2, anjuran: true },
  ],
  asesmen: [
    { k: 'asAwal', l: 'Asesmen awal', baris: 3, anjuran: true, ph: 'Teknik dan instrumen sebelum pembelajaran' },
    { k: 'asProses', l: 'Asesmen proses', baris: 3, anjuran: true, ph: 'Teknik dan instrumen selama pembelajaran' },
    { k: 'asAkhir', l: 'Asesmen akhir', baris: 3, anjuran: true, ph: 'Teknik dan instrumen di akhir pembelajaran' },
  ],
  lanjut: [
    { k: 'diferensiasi', l: 'Diferensiasi dan akomodasi', baris: 2, anjuran: true, ket: 'Termasuk penyesuaian bagi peserta didik berkebutuhan khusus.' },
    { k: 'remedial', l: 'Tindak lanjut bagi yang belum mencapai tujuan', baris: 2, anjuran: true },
    { k: 'pengayaan', l: 'Pengayaan', baris: 2 },
    { k: 'refleksiMurid', l: 'Refleksi peserta didik', baris: 2 },
    { k: 'refleksiGuru', l: 'Refleksi pendidik', baris: 2, ket: 'Dilengkapi setelah pembelajaran berlangsung.' },
  ],
  lampiran: [
    { k: 'lkpd', l: 'Lembar kerja peserta didik (LKPD)', baris: 6, ket: 'Tulis "Tabel: Kolom 1 | Kolom 2" untuk mencetak tabel isian.' },
    { k: 'soal', l: 'Instrumen asesmen dan kunci jawaban', baris: 6, tidak: UD },
    { k: 'bacaan', l: 'Bahan bacaan', baris: 4 },
    { k: 'glosarium', l: 'Glosarium', baris: 3 },
    { k: 'pustaka', l: 'Daftar pustaka', baris: 3 },
  ],
}
export const kolomUntuk = (b: keyof typeof KOLOM, j: Jenjang) => KOLOM[b].filter((f) => (!f.hanya || f.hanya.includes(j)) && !f.tidak?.includes(j))
export const labelKolom = (f: KolomRpp, kurikulumId?: string) => (kurikulumId === 'k13' && f.k13) || f.l

export const TAHAP: { k: keyof Pick<RppPertemuan, 'awal' | 'memahami' | 'mengaplikasi' | 'merefleksi' | 'penutup'>; l: string; inti?: boolean; bagian: number }[] = [
  { k: 'awal', l: 'Kegiatan awal', bagian: 0.1 },
  { k: 'memahami', l: 'Memahami', inti: true, bagian: 0.25 },
  { k: 'mengaplikasi', l: 'Mengaplikasi', inti: true, bagian: 0.4 },
  { k: 'merefleksi', l: 'Merefleksi', inti: true, bagian: 0.15 },
  { k: 'penutup', l: 'Kegiatan penutup', bagian: 0.1 },
]
/** Membagi waktu ke lima tahap dalam kelipatan 5 menit; selisih pembulatan masuk ke tahap mengaplikasi. Jumlahnya selalu sama dengan total. */
export function bagiWaktu(total: number): number[] {
  const m = TAHAP.map((t) => Math.max(1, total >= 50 ? Math.round((total * t.bagian) / 5) * 5 : Math.floor(total * t.bagian)))
  m[2] += total - m.reduce((a, b) => a + b, 0)
  return m
}
export const totalMenit = (r: Pick<Rpp, 'jp' | 'menitJp'>) => Math.max(5, (r.jp || 1) * (r.menitJp || 35))
export const pertemuanKosong = (total: number): RppPertemuan => ({ topik: '', awal: '', memahami: '', mengaplikasi: '', merefleksi: '', penutup: '', menit: bagiWaktu(total) })

// ---------- Kelengkapan ----------
const isi = (v?: string) => !!v?.trim()
export function periksaRpp(r: Rpp) {
  const pokok: string[] = [], anjuran: string[] = []
  if (!isi(r.topik)) pokok.push('Topik / materi')
  if (!r.rombelIds.length) pokok.push('Kelas')
  if (!r.guruId) pokok.push('Penyusun')
  if (!anakUsiaDini(r.jenjang) && !r.mapelId) pokok.push('Mata pelajaran')
  if (!isi(r.isi.tujuan)) pokok.push('Tujuan pembelajaran')
  if (!r.pertemuan.length || r.pertemuan.some((p) => TAHAP.some((t) => !isi(p[t.k])))) pokok.push('Langkah pembelajaran')
  if (!['asAwal', 'asProses', 'asAkhir'].some((k) => isi(r.isi[k]))) pokok.push('Asesmen')
  if (!r.dimensi.length) anjuran.push('Dimensi profil lulusan')
  if (anakUsiaDini(r.jenjang) && !r.elemen?.length) anjuran.push('Elemen CP fase Fondasi')
  for (const b of Object.keys(KOLOM) as (keyof typeof KOLOM)[]) for (const f of kolomUntuk(b, r.jenjang)) if (f.anjuran && !isi(r.isi[f.k])) anjuran.push(labelKolom(f, r.kurikulumId))
  if (!r.rubrik.some((x) => isi(x.aspek))) anjuran.push('Kriteria ketercapaian (KKTP)')
  const nAnjuran = (Object.keys(KOLOM) as (keyof typeof KOLOM)[]).reduce((n, b) => n + kolomUntuk(b, r.jenjang).filter((f) => f.anjuran).length, 0) + (anakUsiaDini(r.jenjang) ? 3 : 2)
  const nPokok = anakUsiaDini(r.jenjang) ? 6 : 7
  return { pokok, anjuran, persen: Math.round((100 * (nPokok + nAnjuran - pokok.length - anjuran.length)) / (nPokok + nAnjuran)) }
}

// ---------- Model pembelajaran dan penyusun otomatis (tanpa internet) ----------
export interface ModelBelajar { id: string; nama: string; jenjang?: Jenjang[]; metode: string; memahami: string; mengaplikasi: string; merefleksi: string }
const DASMEN: Jenjang[] = ['SD', 'SMP', 'SMA', 'SMK', 'PKBM']
export const MODEL: ModelBelajar[] = [
  { id: 'bermain', nama: 'Belajar melalui bermain', jenjang: UD, metode: 'bercerita, bercakap-cakap, demonstrasi, dan bermain bebas terarah',
    memahami: '- Anak mengamati benda, gambar, atau cerita tentang {topik}.\n- Pendidik mengajak anak bercakap-cakap: apa yang dilihat, didengar, dan dirasakan.\n- Anak mengenal kosakata baru dan aturan main yang disepakati bersama.',
    mengaplikasi: '- Anak memilih kegiatan main yang tersedia tentang {topik}: main peran, main pembangunan, atau main sensori.\n- Anak mencoba, membuat karya, dan bekerja sama dengan teman.\n- Pendidik mendampingi, memberi pertanyaan terbuka, dan mencatat perkembangan anak.',
    merefleksi: '- Anak menunjukkan dan menceritakan karyanya.\n- Anak menyebutkan kegiatan yang disukai serta perasaannya.\n- Pendidik menguatkan pengalaman belajar anak hari ini.' },
  { id: 'proyekpaud', nama: 'Proyek sederhana PAUD', jenjang: UD, metode: 'pengamatan, percobaan sederhana, dan kerja kelompok kecil',
    memahami: '- Anak menyampaikan hal yang sudah diketahui dan ingin diketahui tentang {topik}.\n- Anak mengamati contoh nyata di sekitar sekolah.\n- Pendidik bersama anak menentukan karya yang akan dibuat.',
    mengaplikasi: '- Anak memilih alat dan bahan, lalu membuat karya tentang {topik} dalam kelompok kecil.\n- Anak mencoba cara lain saat menemui kesulitan.\n- Pendidik memotret proses dan mencatat ucapan anak.',
    merefleksi: '- Anak memajang karya dan menceritakan cara membuatnya.\n- Teman memberi apresiasi.\n- Anak mengungkapkan hal yang ingin dicoba lagi.' },
  { id: 'pbl', nama: 'Problem Based Learning', jenjang: DASMEN, metode: 'diskusi kelompok, penyelidikan, tanya jawab, dan presentasi',
    memahami: '- Orientasi masalah: peserta didik mencermati masalah nyata yang berkaitan dengan {topik}.\n- Peserta didik merumuskan hal yang sudah diketahui dan yang perlu dicari.\n- Pendidik menguatkan konsep kunci {topik} melalui contoh dan tanya jawab.',
    mengaplikasi: '- Peserta didik berbagi peran dalam kelompok dan menyusun rencana penyelidikan.\n- Kelompok mengumpulkan informasi, mengolah data, dan merancang solusi atas masalah {topik}.\n- Kelompok menyajikan solusi dan menanggapi masukan kelompok lain.',
    merefleksi: '- Peserta didik menilai kekuatan dan kelemahan solusi yang dibuat.\n- Peserta didik menuliskan pemahaman baru dan strategi belajar yang berhasil.\n- Pendidik memberi umpan balik dan meluruskan miskonsepsi.' },
  { id: 'pjbl', nama: 'Project Based Learning', jenjang: DASMEN, metode: 'proyek kelompok, konsultasi, dan pameran karya',
    memahami: '- Peserta didik membahas pertanyaan mendasar tentang {topik}.\n- Peserta didik mempelajari konsep dan contoh produk yang relevan.\n- Peserta didik menyepakati kriteria produk yang baik.',
    mengaplikasi: '- Kelompok menyusun rancangan dan jadwal proyek {topik}.\n- Kelompok membuat produk; pendidik memantau kemajuan dan memberi bimbingan.\n- Kelompok menguji, memperbaiki, dan memamerkan produknya.',
    merefleksi: '- Peserta didik mengevaluasi proses dan hasil proyek berdasarkan kriteria.\n- Peserta didik menuliskan kontribusi diri dan hal yang akan diperbaiki.\n- Pendidik memberi umpan balik terhadap proses dan produk.' },
  { id: 'discovery', nama: 'Discovery Learning', jenjang: DASMEN, metode: 'pengamatan, eksperimen, diskusi, dan tanya jawab',
    memahami: '- Peserta didik mengamati gejala, data, atau contoh tentang {topik}.\n- Peserta didik mengidentifikasi pertanyaan dan menyusun dugaan.\n- Pendidik mengaitkan dugaan dengan pengetahuan awal peserta didik.',
    mengaplikasi: '- Peserta didik mengumpulkan data melalui percobaan, bacaan, atau wawancara.\n- Peserta didik mengolah data dan membuktikan dugaan tentang {topik}.\n- Peserta didik menerapkan temuan pada contoh atau soal baru.',
    merefleksi: '- Peserta didik menarik kesimpulan dengan bahasa sendiri.\n- Peserta didik membandingkan dugaan awal dengan hasil temuan.\n- Pendidik memberi penguatan dan umpan balik.' },
  { id: 'inkuiri', nama: 'Inkuiri Terbimbing', jenjang: DASMEN, metode: 'penyelidikan terbimbing, diskusi, dan presentasi',
    memahami: '- Peserta didik mengajukan pertanyaan penyelidikan tentang {topik}.\n- Peserta didik menelaah sumber belajar untuk membangun pemahaman awal.\n- Pendidik memberi contoh langkah penyelidikan.',
    mengaplikasi: '- Peserta didik merancang dan melaksanakan penyelidikan sederhana.\n- Peserta didik mencatat bukti, menganalisis, dan menyusun penjelasan tentang {topik}.\n- Peserta didik menyajikan hasil disertai bukti.',
    merefleksi: '- Peserta didik menilai kecukupan bukti dan ketepatan kesimpulan.\n- Peserta didik menyebutkan pertanyaan lanjutan.\n- Pendidik memberi umpan balik atas proses berpikir.' },
  { id: 'kooperatif', nama: 'Pembelajaran Kooperatif', jenjang: DASMEN, metode: 'kerja kelompok heterogen, tutor sebaya, dan kuis',
    memahami: '- Pendidik menjelaskan tujuan dan konsep inti {topik} dengan contoh.\n- Peserta didik membaca bahan dan menandai bagian penting.\n- Peserta didik saling menjelaskan secara berpasangan.',
    mengaplikasi: '- Kelompok heterogen mengerjakan tugas tentang {topik} dengan peran yang jelas.\n- Anggota yang sudah paham membantu temannya.\n- Perwakilan kelompok menyampaikan hasil, kelompok lain menanggapi.',
    merefleksi: '- Peserta didik mengerjakan kuis singkat secara mandiri.\n- Kelompok menilai kerja samanya.\n- Pendidik mengapresiasi kemajuan dan memberi umpan balik.' },
  { id: 'langsung', nama: 'Pembelajaran Langsung (Eksplisit)', jenjang: DASMEN, metode: 'penjelasan, pemodelan, latihan terbimbing, dan latihan mandiri',
    memahami: '- Pendidik mengaitkan pengetahuan awal dengan {topik}.\n- Pendidik menjelaskan dan memodelkan langkah secara bertahap.\n- Peserta didik menjawab pertanyaan pengecekan pemahaman.',
    mengaplikasi: '- Peserta didik berlatih dengan bimbingan, lalu mengerjakan latihan {topik} secara mandiri.\n- Pendidik berkeliling, mengamati, dan memberi umpan balik langsung.\n- Peserta didik menerapkan keterampilan pada situasi sehari-hari.',
    merefleksi: '- Peserta didik memeriksa hasil kerja dengan kunci atau kriteria.\n- Peserta didik menandai bagian yang sudah dan belum dikuasai.\n- Pendidik memberi umpan balik dan penguatan.' },
  { id: 'tefa', nama: 'Teaching Factory', jenjang: ['SMK'], metode: 'demonstrasi, praktik kerja sesuai prosedur industri, dan pemeriksaan mutu',
    memahami: '- Peserta didik mencermati pesanan atau kebutuhan pelanggan yang berkaitan dengan {topik}.\n- Peserta didik mempelajari gambar kerja, spesifikasi, dan prosedur operasional standar.\n- Pendidik memperagakan prosedur dan aspek K3LH.',
    mengaplikasi: '- Peserta didik menyiapkan alat pelindung diri, alat, dan bahan.\n- Peserta didik mengerjakan produk atau layanan {topik} sesuai prosedur dan target waktu.\n- Peserta didik melakukan pemeriksaan mutu dan memperbaiki hasil yang belum sesuai.',
    merefleksi: '- Peserta didik membandingkan hasil dengan standar industri.\n- Peserta didik mencatat kendala, penyebab, dan cara perbaikannya.\n- Pendidik atau mitra industri memberi umpan balik.' },
]
export const modelUntuk = (j: Jenjang) => MODEL.filter((m) => !m.jenjang || m.jenjang.includes(j))

const kecil = (s: string) => s.trim().replace(/[.\s]+$/, '')
export interface KonteksRpp { mapel?: string; tujuan?: string[] }
/** Tujuan dari menu Penilaian yang menyebut kata pada topik; satu semester memuat banyak topik. */
export const tujuanTerkait = (topik: string, tujuan: string[]) => { const kata = topik.toLowerCase().split(/[^\p{L}\d]+/u).filter((x) => x.length > 3); return tujuan.filter((t) => kata.some((k) => t.toLowerCase().includes(k))) }

/** Langkah satu pertemuan sesuai model yang dipilih. */
export function langkahModel(r: Rpp, ke: number, total: number): Omit<RppPertemuan, 'menit'> {
  const m = MODEL.find((x) => x.id === r.model) ?? modelUntuk(r.jenjang)[0], ud = anakUsiaDini(r.jenjang)
  const topik = kecil(r.pertemuan[ke]?.topik || r.topik) || 'materi', T = (s: string) => s.replace(/\{topik\}/g, topik)
  return {
    topik: r.pertemuan[ke]?.topik ?? '',
    awal: ud
      ? T('- Penyambutan, salam, doa, dan menanyakan kabar anak.\n- Kegiatan fisik motorik atau bernyanyi bersama.\n- Pendidik mengenalkan {topik} melalui cerita atau benda nyata dan menyepakati aturan main.')
      : T(`- Salam, doa, dan pemeriksaan kehadiran serta kesiapan belajar.\n- ${ke ? 'Mengulas hasil pertemuan sebelumnya' : 'Asesmen awal singkat dan apersepsi'} yang dikaitkan dengan {topik}.\n- Menyampaikan tujuan, manfaat, dan alur kegiatan; mengajukan pertanyaan pemantik.`),
    memahami: T(m.memahami), mengaplikasi: T(m.mengaplikasi), merefleksi: T(m.merefleksi),
    penutup: ud
      ? '- Anak merapikan alat main bersama.\n- Pendidik dan anak mengingat kembali kegiatan hari ini serta menyampaikan rencana esok hari.\n- Doa, salam, dan penjemputan.'
      : `- Peserta didik bersama pendidik menyimpulkan pembelajaran.\n- ${ke === total - 1 ? 'Asesmen akhir dan penyampaian tindak lanjut' : 'Pemeriksaan pemahaman singkat dan informasi pertemuan berikutnya'}.\n- Doa dan salam penutup.`,
  }
}

const rubrikBawaan = (ud: boolean): RppRubrik[] => ud
  ? [
    { aspek: 'Keterlibatan dalam kegiatan', a: 'Mengikuti kegiatan dengan banyak bantuan', b: 'Mengikuti kegiatan bila diingatkan', c: 'Mengikuti kegiatan sampai selesai secara mandiri', d: 'Mandiri dan mengajak teman ikut serta' },
    { aspek: 'Mengungkapkan gagasan', a: 'Menunjuk atau meniru', b: 'Menjawab dengan kata sederhana', c: 'Menceritakan dengan kalimat sederhana', d: 'Menceritakan runtut dan bertanya lebih lanjut' },
  ]
  : [
    { aspek: 'Pemahaman konsep', a: 'Belum dapat menjelaskan konsep', b: 'Menjelaskan sebagian konsep dengan bantuan', c: 'Menjelaskan konsep dengan tepat', d: 'Menjelaskan dengan tepat dan memberi contoh sendiri' },
    { aspek: 'Penerapan', a: 'Belum dapat menerapkan', b: 'Menerapkan pada contoh yang mirip', c: 'Menerapkan pada situasi baru dengan benar', d: 'Menerapkan dan menjelaskan alasan pilihannya' },
    { aspek: 'Komunikasi dan kerja sama', a: 'Belum terlibat dalam diskusi', b: 'Terlibat bila diminta', c: 'Aktif dan menghargai pendapat teman', d: 'Aktif, membantu teman, dan menyampaikan hasil dengan jelas' },
  ]

/** Mengisi kolom yang masih kosong; tulisan pendidik tidak pernah ditimpa. */
export function susunOtomatis(r: Rpp, c: KonteksRpp = {}): Rpp {
  const ud = anakUsiaDini(r.jenjang), smk = r.jenjang === 'SMK', topik = kecil(r.topik) || 'materi'
  const m = MODEL.find((x) => x.id === r.model) ?? modelUntuk(r.jenjang)[0]
  const tp = tujuanTerkait(topik, c.tujuan ?? [])
  const mapel = c.mapel ?? (ud ? 'kegiatan bermain' : 'mata pelajaran ini')
  const usul: Record<string, string> = {
    kesiapan: ud ? `Anak pernah melihat atau mendengar tentang ${topik} di rumah dan lingkungan sekitar. Rentang perhatian, bahasa, dan kemandirian anak beragam sehingga kegiatan main disediakan lebih dari satu pilihan.`
      : `Sebagian peserta didik telah mengenal konsep dasar yang berkaitan dengan ${topik}. Kesiapan, minat, dan cara belajar beragam; hasil asesmen awal dipakai untuk mengelompokkan kebutuhan belajar.`,
    materi: ud ? `${topik} dikenalkan melalui benda nyata, cerita, dan permainan, dari hal yang dekat dengan anak menuju hal baru.`
      : `Memuat pengetahuan faktual, konseptual, dan prosedural tentang ${topik}, dekat dengan kehidupan sehari-hari, dan disajikan bertahap dari sederhana ke kompleks.`,
    k3: 'Memakai alat pelindung diri, mengikuti prosedur kerja aman, menerapkan 5R (ringkas, rapi, resik, rawat, rajin), disiplin waktu, dan tanggung jawab terhadap alat.',
    moda: 'Tatap muka, tutorial, dan belajar mandiri dengan modul; SKK disesuaikan dengan struktur program.',
    tujuan: tp.length ? tp.join('\n') : ud
      ? `Anak mengenal dan menyebutkan hal-hal tentang ${topik}.\nAnak mengungkapkan gagasan tentang ${topik} melalui ucapan, gerak, atau karya.\nAnak bekerja sama dan menyelesaikan kegiatan sampai tuntas.`
      : `Menjelaskan konsep utama ${topik} dengan bahasa sendiri secara tepat.\nMenerapkan ${topik} untuk menyelesaikan ${smk ? 'pekerjaan sesuai prosedur dan standar mutu' : 'masalah dalam kehidupan sehari-hari'}.\nMenyajikan hasil belajar tentang ${topik} secara runtut dan bertanggung jawab.`,
    lintas: `Bahasa Indonesia (membaca dan menyajikan hasil), Matematika (mengolah data), serta bidang lain yang relevan dengan ${topik}.`,
    pemantik: ud ? `Apa yang kamu ketahui tentang ${topik}? Di mana kamu pernah melihatnya?` : `Mengapa ${topik} penting dalam kehidupan kita?\nApa yang terjadi apabila kita tidak memahami ${topik}?`,
    pedagogis: `Model: ${m.nama}. Metode: ${m.metode}.`,
    kemitraan: ud ? 'Orang tua mendampingi kegiatan lanjutan di rumah dan berbagi cerita tentang pengalaman anak.' : smk ? 'Dunia usaha dan dunia industri sebagai narasumber, penyedia standar kerja, atau penilai; guru produktif lain dan orang tua.'
      : 'Orang tua, guru mata pelajaran lain, perpustakaan sekolah, serta narasumber atau komunitas setempat.',
    lingkungan: ud ? 'Ruang kelas dan halaman yang aman dengan sudut kegiatan main; suasana hangat, bebas ancaman, dan memberi anak kesempatan memilih.'
      : `Ruang fisik: ${smk ? 'bengkel/laboratorium dan kelas' : 'kelas dan lingkungan sekolah'}. Budaya belajar: aman, saling menghargai, dan terbuka terhadap pertanyaan. Ruang virtual dipakai bila tersedia.`,
    digital: ud ? 'Pendidik memakai gambar atau video pendek seperlunya; waktu layar anak dibatasi.' : 'Video pembelajaran, bahan ajar di Rumah Pendidikan, dan kuis digital; tersedia lembar cetak bila perangkat terbatas.',
    sarana: ud ? `Benda nyata atau gambar tentang ${topik}, buku cerita, kertas, alat warna, dan bahan alam yang aman.` : smk ? 'Alat dan bahan praktik, alat pelindung diri, lembar kerja (jobsheet), dan proyektor.' : 'Papan tulis, proyektor, LKPD, alat tulis, dan benda atau gambar pendukung.',
    sumber: ud ? 'Buku panduan guru PAUD, buku cerita anak, dan lingkungan sekitar.' : `Buku teks utama ${mapel} yang ditetapkan Kementerian, bahan bacaan pendukung, dan lingkungan sekitar.`,
    asAwal: ud ? 'Teknik: percakapan dan pengamatan. Instrumen: catatan awal minat serta pengetahuan anak.' : `Teknik: tanya jawab atau kuis singkat. Instrumen: 3–5 pertanyaan prasyarat tentang ${topik}. Hasil dipakai untuk menyesuaikan kegiatan.`,
    asProses: ud ? 'Teknik: observasi, catatan anekdot, dan foto berseri. Instrumen: ceklis perkembangan sesuai tujuan kegiatan.' : 'Teknik: observasi, diskusi, dan penilaian diri/teman sebaya. Instrumen: lembar observasi dan LKPD disertai umpan balik.',
    asAkhir: ud ? 'Teknik: hasil karya dan percakapan. Instrumen: dokumentasi karya beserta keterangan ucapan anak.' : smk ? 'Teknik: unjuk kerja dan produk. Instrumen: lembar penilaian praktik (persiapan, proses, hasil, sikap kerja, waktu).' : 'Teknik: tes tertulis dan/atau produk atau kinerja. Instrumen: soal sesuai tujuan pembelajaran serta rubrik.',
    diferensiasi: ud ? 'Pilihan kegiatan main dengan tingkat kesulitan berbeda; pendampingan lebih dekat bagi anak yang memerlukan.' : 'Bahan dan tugas bertingkat, pilihan bentuk penyajian hasil, serta pengelompokan luwes. Bagi peserta didik berkebutuhan khusus: waktu tambahan, instruksi sederhana, dan alat bantu sesuai kebutuhan.',
    remedial: ud ? 'Mengulang kegiatan dengan benda nyata dan pendampingan individual, serta berkomunikasi dengan orang tua.' : 'Bimbingan kelompok kecil atau tutor sebaya pada tujuan yang belum tercapai, lalu asesmen ulang.',
    pengayaan: ud ? 'Kegiatan main yang lebih menantang sesuai minat anak.' : `Tugas lanjutan yang lebih menantang tentang ${topik} atau menjadi tutor sebaya.`,
    refleksiMurid: ud ? 'Kegiatan apa yang paling kamu suka hari ini? Apa yang ingin kamu coba lagi?' : 'Apa hal terpenting yang saya pelajari?\nBagian mana yang masih sulit, dan apa rencana saya?',
  }
  if (!r.isi.lkpd?.trim() && !ud) usul.lkpd = `Judul: ${topik}\nPetunjuk: Kerjakan secara berkelompok, lalu siapkan penyajian hasil.\n1. Tuliskan hal yang sudah kalian ketahui tentang ${topik}.\n2. Amati contoh atau masalah yang diberikan, lalu catat informasi penting.\n3. Selesaikan masalah tersebut dan jelaskan langkahnya.\n4. Tuliskan kesimpulan kelompok.\n5. Tuliskan satu hal yang masih ingin kalian tanyakan.`
  const boleh = new Set((Object.keys(KOLOM) as (keyof typeof KOLOM)[]).flatMap((b) => kolomUntuk(b, r.jenjang).map((f) => f.k)))
  const isiBaru = { ...r.isi }
  for (const [k, v] of Object.entries(usul)) if (boleh.has(k) && !isi(isiBaru[k])) isiBaru[k] = v
  return {
    ...r, model: m.id, isi: isiBaru,
    dimensi: r.dimensi.length ? r.dimensi : ud ? ['Kemandirian', 'Kreativitas', 'Komunikasi'] : ['Penalaran kritis', 'Kolaborasi', 'Komunikasi'],
    elemen: ud && !r.elemen?.length ? [...ELEMEN_FONDASI] : r.elemen,
    pertemuan: r.pertemuan.map((p, i) => { const l = langkahModel(r, i, r.pertemuan.length); return { ...p, ...Object.fromEntries(TAHAP.map((t) => [t.k, isi(p[t.k]) ? p[t.k] : l[t.k]])) } }),
    rubrik: r.rubrik.some((x) => isi(x.aspek)) ? r.rubrik : rubrikBawaan(ud),
  }
}

// ---------- Bantuan AI ----------
export function promptRpp(r: Rpp, c: KonteksRpp) {
  const kol = (Object.keys(KOLOM) as (keyof typeof KOLOM)[]).filter((b) => b !== 'lampiran').flatMap((b) => kolomUntuk(b, r.jenjang)).filter((f) => !isi(r.isi[f.k]) && !['cp', 'refleksiGuru', 'konsentrasi'].includes(f.k))
  const sistem = 'Anda guru Indonesia berpengalaman yang menyusun perencanaan pembelajaran mendalam (berkesadaran, bermakna, menggembirakan) sesuai Standar Proses. Tulis bahasa Indonesia baku, konkret, dan dapat dilaksanakan di kelas. Jangan mengutip atau mengarang bunyi Capaian Pembelajaran, nomor peraturan, judul buku, atau nama orang. Balas HANYA satu objek JSON yang sah tanpa markdown. Semua nilai berupa string; pisahkan butir dengan baris baru diawali "- ".'
  const user = [
    `Jenjang: ${r.jenjang}, kelas ${r.tingkat}, fase ${r.fase || '-'}`, c.mapel && `Mata pelajaran: ${c.mapel}`, `Topik: ${r.topik}`, `Model: ${MODEL.find((m) => m.id === r.model)?.nama ?? '-'}`,
    `Alokasi: ${r.pertemuan.length} pertemuan, masing-masing ${totalMenit(r)} menit`, r.isi.cp?.trim() && `CP dari guru: ${r.isi.cp.slice(0, 1200)}`, r.isi.tujuan?.trim() && `Tujuan dari guru: ${r.isi.tujuan.slice(0, 800)}`, '',
    `Kunci JSON "isi" berisi: ${kol.map((f) => `"${f.k}" (${labelKolom(f, r.kurikulumId)})`).join(', ') || 'objek kosong'}.`,
    `Kunci JSON "pertemuan" berisi larik ${r.pertemuan.length} objek dengan kunci "awal", "memahami", "mengaplikasi", "merefleksi", "penutup", masing-masing 2-4 butir singkat.`,
  ].filter((x) => x !== undefined).join('\n')
  return { sistem, user }
}
/** Menggabungkan jawaban AI ke kolom kosong saja. Melempar galat bila jawabannya bukan JSON. */
export function terapkanAi(r: Rpp, teks: string): Rpp {
  const a = teks.indexOf('{'), z = teks.lastIndexOf('}')
  let j: { isi?: Record<string, unknown>; pertemuan?: Record<string, unknown>[] }
  try { j = JSON.parse(teks.slice(a, z + 1)) } catch { throw new Error('Jawaban AI tidak lengkap atau tidak dapat dibaca. Coba lagi, atau kurangi jumlah pertemuan.') }
  const str = (v: unknown) => (Array.isArray(v) ? v.map((x) => `- ${String(x).replace(/^-\s*/, '')}`).join('\n') : typeof v === 'string' ? v.trim() : '')
  const isiBaru = { ...r.isi }
  const kenal = new Set(Object.values(KOLOM).flat().map((f) => f.k))
  for (const [k, v] of Object.entries(j.isi ?? {})) if (kenal.has(k) && !isi(isiBaru[k]) && str(v)) isiBaru[k] = str(v)
  const larik = Array.isArray(j.pertemuan) ? j.pertemuan : []
  return { ...r, isi: isiBaru, pertemuan: r.pertemuan.map((p, i) => ({ ...p, ...Object.fromEntries(TAHAP.map((t) => [t.k, isi(p[t.k]) ? p[t.k] : str(larik[i]?.[t.k])])) })) }
}
