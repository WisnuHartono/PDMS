// Penyusun narasi rapor PAUD/TK (Kurikulum Merdeka, fase Fondasi).
// Narasi disusun dari: elemen CP, capaian (BB/MB/BSH/BSB), kelompok usia, tujuan pembelajaran yang diisi guru,
// dan bank narasi buatan sekolah (Administrasi Guru → Bank Narasi). Guru tetap menyunting hasilnya.
import { gabung, haluskanTp, pilihTetap, sebutNama } from './bahasaRapor'
import type { Arsip } from './types'

export type ElemenPaud = 'nab' | 'jd' | 'steam' | 'p5'
export type Capaian = 'BB' | 'MB' | 'BSH' | 'BSB'

export const BINTANG: Record<Capaian, number> = { BB: 1, MB: 2, BSH: 3, BSB: 4 }
export const bintang = (c?: string) => (c && c in BINTANG ? '★'.repeat(BINTANG[c as Capaian]) + '☆'.repeat(4 - BINTANG[c as Capaian]) : '')

export function elemenDari(namaMapel: string): ElemenPaud {
  const s = namaMapel.toLowerCase()
  if (s.includes('agama') || s.includes('budi')) return 'nab'
  if (s.includes('jati')) return 'jd'
  if (s.includes('pancasila') || s.includes('p5') || s.includes('kokurikuler')) return 'p5'
  return 'steam'
}

export const LABEL_BANK: Record<ElemenPaud, string> = {
  nab: 'Nilai Agama dan Budi Pekerti', jd: 'Jati Diri', steam: 'Dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni', p5: 'Kokurikuler',
}

/** Kelompok usia (tahun) pada tanggal tertentu, mengikuti pengelompokan PAUD. */
export function kelompokUsia(tglLahir?: string, ref = new Date()): string | undefined {
  if (!tglLahir) return undefined
  const b = new Date(tglLahir)
  const bulan = (ref.getFullYear() - b.getFullYear()) * 12 + ref.getMonth() - b.getMonth() - (ref.getDate() < b.getDate() ? 1 : 0)
  const t = Math.floor(bulan / 12)
  if (t < 3) return '2-3 tahun'
  if (t < 4) return '3-4 tahun'
  if (t < 5) return '4-5 tahun'
  return '5-6 tahun'
}

/** Usia "x tahun y bulan" pada tanggal rapor. */
export function usiaTahunBulan(tglLahir?: string, ref = new Date()) {
  if (!tglLahir) return ''
  const b = new Date(tglLahir)
  let bulan = (ref.getFullYear() - b.getFullYear()) * 12 + ref.getMonth() - b.getMonth()
  if (ref.getDate() < b.getDate()) bulan--
  return bulan < 0 ? '' : `${Math.floor(bulan / 12)} tahun ${bulan % 12} bulan`
}

/** Kalimat pembuka dari tujuan pembelajaran yang diisi guru. */
export const PEMBUKA: Record<Capaian, string[]> = {
  BB: ['{nama} masih perlu ditemani dalam {tp}.', '{nama} baru mulai mengenal kegiatan {tp}.', 'Dalam {tp}, {nama} masih memerlukan bantuan guru.', '{nama} masih lebih sering mengamati saat kegiatan {tp}.', 'Guru masih mendampingi {nama} dalam {tp}.'],
  MB: ['{nama} mulai mencoba {tp}, sesekali dengan bantuan guru.', 'Kemampuan {nama} dalam {tp} mulai terlihat.', 'Dalam {tp}, {nama} sudah mau mencoba walau belum selalu berhasil.', '{nama} mulai terbiasa dengan kegiatan {tp}.', 'Dengan contoh dari guru, {nama} mulai mengikuti kegiatan {tp}.'],
  BSH: ['Kemampuan {nama} dalam {tp} sudah sesuai dengan tahap usianya.', '{nama} sudah terbiasa dengan kegiatan {tp}.', 'Dalam {tp}, {nama} sudah dapat melakukannya sendiri.', '{nama} mengikuti kegiatan {tp} dengan baik.', 'Kegiatan {tp} sudah dapat dilakukan {nama} tanpa banyak bantuan.'],
  BSB: ['{nama} sangat terampil dalam {tp}.', 'Kemampuan {nama} dalam {tp} menonjol semester ini.', 'Dalam {tp}, {nama} sudah mandiri dan sering membantu teman.', '{nama} menguasai kegiatan {tp} dengan sangat baik.', 'Kegiatan {tp} dilakukan {nama} dengan lancar dan tanpa bantuan.'],
}

/** Contoh perilaku: `u` untuk semua usia, `k` untuk usia 2 sampai 4 tahun, `b` untuk usia 4 sampai 6 tahun. */
type Perilaku = Record<'u' | 'k' | 'b', string[]>
export const PERILAKU: Record<ElemenPaud, Record<Capaian, Perilaku>> = {
  nab: {
    BB: {
      u: ['Saat berdoa bersama, {nama} lebih sering memperhatikan teman-temannya.', 'Mencuci tangan dan membuang sampah masih perlu diingatkan guru.', 'Ucapan terima kasih dan maaf muncul setelah guru memberi contoh.', '{nama} masih perlu diajak pelan-pelan saat tiba waktu berdoa.'],
      k: ['{nama} sesekali menirukan gerakan tangan saat berdoa.', '{nama} masih menggenggam erat mainannya ketika teman ingin meminjam.'],
      b: ['{nama} belum hafal doa pendek yang dibaca setiap hari.', 'Bergantian memakai mainan masih memerlukan bantuan guru.'],
    },
    MB: {
      u: ['{nama} mulai ikut berdoa sebelum makan, walaupun belum lengkap.', 'Setelah diingatkan, {nama} mau merapikan mainan.', '{nama} mulai mengucapkan terima kasih saat menerima sesuatu.', 'Sesekali {nama} berbagi makanan dengan teman di sebelahnya.'],
      k: ['{nama} mulai menirukan kata terakhir dalam doa pendek.', '{nama} mau mengelus tanaman atau hewan dengan lembut setelah diberi contoh.'],
      b: ['{nama} hafal sebagian doa harian dan melanjutkannya bersama teman.', '{nama} mulai meminta maaf ketika tidak sengaja menyenggol teman.'],
    },
    BSH: {
      u: ['{nama} berdoa sebelum dan sesudah kegiatan dengan tenang.', 'Mencuci tangan sebelum makan sudah menjadi kebiasaannya.', '{nama} mau berbagi bekal dan mainan dengan teman.', 'Sampah bekas makanannya dibuang sendiri ke tempat sampah.'],
      k: ['{nama} menyebut beberapa hewan dan tumbuhan sebagai ciptaan Tuhan.', '{nama} memberi salam kepada guru saat datang dan pulang.'],
      b: ['{nama} hafal doa-doa pendek yang dibaca di kelas.', '{nama} dapat menyebutkan contoh perbuatan baik dari cerita yang didengarnya.', '{nama} mau meminta maaf dan memaafkan teman.'],
    },
    BSB: {
      u: ['{nama} sering mengajak teman berdoa bersama.', 'Ketika ada teman yang sedih, {nama} mendekat dan menghiburnya.', '{nama} menyiram tanaman kelas tanpa diminta.', 'Teman yang lupa mencuci tangan sering diingatkannya dengan sopan.'],
      k: ['{nama} sudah dapat mengucapkan doa pendek dengan jelas.', '{nama} memberikan mainannya lebih dulu saat teman meminta.'],
      b: ['{nama} dapat memimpin doa di depan kelas.', '{nama} menceritakan kembali kisah teladan secara runtut.', '{nama} dapat menjelaskan mengapa kita perlu bersikap jujur.'],
    },
  },
  jd: {
    BB: {
      u: ['{nama} memerlukan waktu sebelum mau ikut kegiatan baru.', 'Saat kesal, {nama} masih perlu ditenangkan guru.', '{nama} lebih sering bermain sendiri di dekat teman-temannya.', 'Memakai sepatu dan membereskan tas masih dibantu guru.'],
      k: ['{nama} masih menangis sebentar ketika berpisah dengan orang tua.', 'Naik turun tangga masih dilakukan sambil dipegang guru.'],
      b: ['Menggunting dan melipat kertas masih memerlukan bantuan.', '{nama} belum terbiasa menunggu giliran saat bermain.'],
    },
    MB: {
      u: ['{nama} mulai menyebutkan perasaannya, misalnya senang atau sedih.', '{nama} mulai mau bermain dengan satu atau dua teman.', 'Dengan sedikit bantuan, {nama} dapat memakai sepatunya.', '{nama} mulai berani menjawab ketika ditanya guru.'],
      k: ['{nama} mulai dapat melompat dengan dua kaki.', '{nama} mulai makan sendiri walaupun masih tumpah sedikit.'],
      b: ['{nama} mulai dapat menggunting mengikuti garis lurus.', '{nama} mau menunggu giliran bila diingatkan.'],
    },
    BSH: {
      u: ['{nama} dapat menyampaikan keinginannya dengan kalimat yang jelas.', '{nama} mengikuti aturan permainan bersama teman.', 'Sepatu dan tasnya sudah dirapikan sendiri.', '{nama} berlari dan melompat dengan keseimbangan yang baik.'],
      k: ['{nama} makan dan minum sendiri dengan cukup rapi.', '{nama} mau melepas orang tua dengan tenang saat tiba di sekolah.'],
      b: ['{nama} dapat menggunting dan menempel dengan rapi.', '{nama} mau menunggu giliran tanpa diingatkan.', '{nama} dapat memakai baju dan mengancingkannya sendiri.'],
    },
    BSB: {
      u: ['{nama} berani tampil di depan kelas.', '{nama} mengurus barang miliknya tanpa diingatkan.', 'Saat bermain bersama, {nama} sering memberi usul permainan.', '{nama} dapat menenangkan dirinya sendiri ketika kesal.'],
      k: ['{nama} dapat bercerita tentang keluarganya dalam beberapa kalimat.', '{nama} dapat memanjat dan meniti papan rendah tanpa dipegang.'],
      b: ['{nama} membantu teman menyelesaikan perselisihan kecil.', '{nama} dapat memimpin barisan atau permainan kelompok.', 'Hasil menggunting dan menggambarnya rapi serta terperinci.'],
    },
  },
  steam: {
    BB: {
      u: ['{nama} mulai tertarik melihat gambar di buku cerita.', 'Mengenal warna dan bentuk dasar masih dibimbing guru.', '{nama} masih perlu diajak sebelum mau memegang alat gambar.', 'Saat bermain balok, {nama} masih meniru susunan yang dibuat guru.'],
      k: ['{nama} mulai membuat coretan bebas di kertas.', '{nama} masih menunjuk gambar ketika ditanya dan belum menyebut namanya.'],
      b: ['Membilang benda sampai lima masih perlu dibantu.', '{nama} belum mengenal huruf awal namanya.'],
    },
    MB: {
      u: ['{nama} mengelompokkan benda menurut warna dengan sedikit bantuan.', '{nama} senang mencoba bermain air, pasir, dan balok.', '{nama} mulai menjawab pertanyaan sederhana tentang cerita yang dibacakan.', 'Gambarnya mulai memiliki bentuk yang dapat dikenali.'],
      k: ['{nama} mulai menyebutkan dua atau tiga warna.', '{nama} mulai menyusun balok ke atas sebelum merobohkannya.'],
      b: ['{nama} mulai mengenal beberapa huruf dan angka.', '{nama} mulai membilang benda satu per satu, kadang masih terlewat.'],
    },
    BSH: {
      u: ['{nama} dapat menceritakan kembali isi cerita pendek.', '{nama} membuat bangunan balok sesuai rencananya.', '{nama} senang mengamati benda dan bertanya tentang yang dilihatnya.', '{nama} menggambar dan mewarnai dengan pilihan warnanya sendiri.'],
      k: ['{nama} dapat membilang sampai lima dengan benda.', '{nama} menyebutkan warna dan bentuk dasar dengan benar.', '{nama} menyanyikan lagu pendek bersama teman.'],
      b: ['{nama} dapat membilang dan mencocokkan jumlah benda sampai sepuluh.', '{nama} dapat menulis namanya sendiri.', '{nama} mengenal bunyi huruf awal pada kata yang sering didengar.'],
    },
    BSB: {
      u: ['{nama} sering bertanya "mengapa" lalu mencoba mencari jawabannya.', '{nama} dapat menjelaskan karya yang dibuatnya.', 'Permainan puzzle diselesaikan {nama} dengan lancar.', '{nama} menemukan cara lain ketika susunan baloknya roboh.'],
      k: ['{nama} dapat bercerita dengan kalimat yang cukup panjang.', '{nama} dapat membilang lebih dari sepuluh benda.'],
      b: ['{nama} dapat membaca beberapa kata sederhana.', '{nama} dapat menjumlahkan benda dalam permainan sehari-hari.', '{nama} dapat meneruskan pola yang cukup rumit.', '{nama} mencoba menulis kata atau kalimat pendek sendiri.'],
    },
  },
  p5: {
    BB: { u: ['Saat kegiatan bersama, {nama} lebih banyak mengamati dan perlu diajak bergabung.', '{nama} masih perlu ditemani ketika bekerja dalam kelompok.', 'Bagian tugas {nama} masih dikerjakan bersama guru.'], k: ['{nama} masih memilih bermain sendiri saat teman membuat karya bersama.', '{nama} memegang bahan karya setelah tangannya dituntun guru.'], b: ['{nama} belum terbiasa membagi alat saat membuat karya bersama.', '{nama} masih perlu dijelaskan kembali tentang bagian tugasnya.'] },
    MB: { u: ['{nama} mulai ikut bekerja dengan teman dalam kelompok kecil.', '{nama} mau mencoba bagian tugasnya setelah diberi contoh.', '{nama} mulai menyebutkan apa yang dikerjakan kelompoknya.'], k: ['{nama} mulai mau menempel bagian kecil pada karya bersama.', '{nama} mulai memberikan alat kepada teman bila diminta guru.'], b: ['{nama} mulai memilih sendiri bagian tugas yang ingin dikerjakan.', '{nama} mulai memberi pendapat ketika kelompoknya memilih warna atau bahan.'] },
    BSH: { u: ['{nama} bekerja sama dan berbagi alat dengan teman.', 'Bagian tugasnya dalam karya bersama diselesaikan sampai akhir.', '{nama} dapat menceritakan hasil karya kelompoknya.', '{nama} ikut merapikan alat setelah kegiatan selesai.'], k: ['{nama} mau menempel dan mewarnai bagiannya di karya bersama.', '{nama} menyebutkan nama benda pada karya kelompoknya.'], b: ['{nama} mengikuti urutan kerja kelompok dari awal sampai selesai.', '{nama} mau menerima usul teman saat membuat karya bersama.'] },
    BSB: { u: ['{nama} sering mengajukan ide untuk karya kelompok.', 'Setelah tugasnya selesai, {nama} membantu teman lain.', '{nama} dapat menjelaskan karya kelompok di depan teman-teman.', '{nama} mengajak teman yang masih ragu untuk ikut bergabung.'], k: ['{nama} memilih bahan untuk karya bersama dan menyebutkan alasannya dengan sederhana.', '{nama} mengingatkan teman untuk bergantian memakai alat.'], b: ['{nama} membagi tugas kelompok dan memastikan semua teman mendapat bagian.', '{nama} mengusulkan cara memperbaiki karya kelompok yang belum berhasil.'] },
  },
}

/** Saran untuk di rumah: untuk capaian BB dan MB, lalu BSH dan BSB. */
export const PENUTUP: Record<ElemenPaud, [string[], string[]]> = {
  nab: [
    ['Di rumah, Ayah dan Bunda dapat berdoa bersama {nama} sebelum makan dan tidur.', 'Contoh dari Ayah dan Bunda saat mengucapkan tolong, maaf, dan terima kasih akan mudah ditiru.', 'Cuci tangan bersama sebelum makan dapat dijadikan kebiasaan di rumah.', 'Bacakan cerita tentang berbagi, lalu bicarakan tokohnya.'],
    ['Beri {nama} kesempatan memimpin doa di rumah.', 'Ajak {nama} merawat tanaman atau hewan peliharaan.', 'Ayah dan Bunda dapat mengajak {nama} berbagi dengan tetangga atau saudara.', 'Minta {nama} menceritakan kembali kisah yang didengarnya di sekolah.'],
  ],
  jd: [
    ['Beri waktu lebih lama agar {nama} mencoba memakai sepatunya sendiri.', 'Ayah dan Bunda dapat membantu {nama} menyebutkan perasaannya saat senang atau kesal.', 'Bermain dengan satu atau dua teman di rumah akan membantu {nama} bergaul.', 'Kegiatan meremas, merobek, dan menempel kertas baik untuk melatih jarinya.'],
    ['Beri {nama} tugas kecil di rumah, misalnya menata sendok sebelum makan.', 'Ajak {nama} bermain di luar rumah setiap akhir pekan.', 'Biarkan {nama} memilih bajunya sendiri.', 'Tanyakan perasaan {nama} setiap pulang sekolah dan dengarkan ceritanya.'],
  ],
  steam: [
    ['Bacakan buku bergambar setiap malam dan minta {nama} menunjuk gambarnya.', 'Ajak {nama} menghitung anak tangga atau buah saat berbelanja.', 'Sediakan kertas dan krayon di tempat yang mudah dijangkau.', 'Sebutkan warna dan bentuk benda saat bermain bersama.'],
    ['Ajak {nama} memasak dan mengukur bahan bersama.', 'Sediakan bahan bekas yang aman untuk dibuat menjadi mainan.', 'Setelah membaca buku, minta {nama} menebak kelanjutan ceritanya.', 'Jawab pertanyaan {nama} dengan mencoba mencari tahu bersama.'],
  ],
  p5: [
    ['Ajak {nama} mengerjakan sesuatu bersama keluarga, misalnya menata meja.', 'Permainan bergiliran di rumah akan membantu {nama} bekerja sama.', 'Beri {nama} satu tugas kecil saat keluarga membersihkan rumah.'],
    ['Ajak {nama} membuat karya bersama kakak, adik, atau teman.', 'Beri {nama} kesempatan memilih kegiatan keluarga di akhir pekan.', 'Tanyakan karya apa yang sedang dibuat kelompoknya di sekolah.'],
  ],
}

export interface OpsiNarasi {
  nama: string
  namaMapel: string
  capaian: Capaian
  tujuan?: string[]
  usia?: string
  bank?: Arsip[]
  /** angka variasi: berbeda menghasilkan susunan kalimat lain */
  variasi?: number
  seed?: string
}

export function buatNarasi(o: OpsiNarasi): string {
  const el = elemenDari(o.namaMapel), v = o.variasi ?? 0
  const benih = `${o.seed ?? o.nama}|${el}|${o.capaian}`
  const ambil = <T,>(bagian: string, xs: T[]) => pilihTetap(xs, `${benih}|${bagian}`, v)
  // 1. Bank narasi sekolah didahulukan bila ada yang cocok
  const cocok = (o.bank ?? []).filter((b) => b.register === 'bank-narasi' && b.data.capaian === o.capaian && b.data.elemen === LABEL_BANK[el] && (!b.data.usia || b.data.usia === 'Semua' || b.data.usia === o.usia))
  if (cocok.length) return String(ambil('sekolah', cocok).data.teks ?? '').replace(/\{nama\}/g, () => o.nama)
  // 2. Susun dari bank bawaan dan tujuan pembelajaran yang diisi guru
  const tp = (o.tujuan ?? []).map(haluskanTp).filter(Boolean)
  const p = PERILAKU[el][o.capaian], usia = o.usia ? (/^[23]-/.test(o.usia) ? p.k : p.b) : []
  const satu = ambil('perilaku', tp.length ? p.u : p.u.filter((x) => x.includes('{nama}'))), sisa = [...p.u.filter((x) => x !== satu), ...usia]
  const dua = ambil('perilaku2', usia.length ? usia : sisa), tiga = sisa.filter((x) => x !== dua)
  const kal = [tp.length ? ambil('buka', PEMBUKA[o.capaian]).replace('{tp}', () => gabung(tp.slice(0, 2))) : '', satu, dua, tp.length ? '' : ambil('perilaku3', tiga), ambil('tutup', PENUTUP[el][o.capaian === 'BB' || o.capaian === 'MB' ? 0 : 1])]
  return sebutNama(kal.filter(Boolean).join(' '), o.nama)
}
