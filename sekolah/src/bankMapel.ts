// Bank kalimat deskripsi rapor SD, SMP, SMA, SMK, dan PKBM. Setiap kalimat hanya menyatakan hal yang tampak dari nilai;
// sisanya berupa saran. Penanda: {nama} murid, {mapel} mata pelajaran, {tp} dan {tp2} tujuan pembelajaran.
export type Tingkat = 1 | 2 | 3 | 4 | 5
export type Fase = 'sd' | 'smp' | 'sma' | 'smk' | 'pkbm'
export type Rumpun = 'agama' | 'pancasila' | 'indonesia' | 'matematika' | 'ipa' | 'ips' | 'asing' | 'daerah' | 'seni' | 'pjok' | 'informatika' | 'kejuruan' | 'umum'

export const NAMA_FASE: Record<Fase, string> = { sd: 'SD', smp: 'SMP', sma: 'SMA', smk: 'SMK', pkbm: 'PKBM' }
export const NAMA_RUMPUN: Record<Rumpun, string> = {
  agama: 'Pendidikan Agama', pancasila: 'Pendidikan Pancasila', indonesia: 'Bahasa Indonesia', matematika: 'Matematika', ipa: 'IPA (fisika, kimia, biologi, IPAS)', ips: 'IPS (sejarah, geografi, ekonomi, sosiologi)',
  asing: 'Bahasa Inggris dan bahasa asing', daerah: 'Bahasa daerah dan muatan lokal', seni: 'Seni dan prakarya', pjok: 'PJOK', informatika: 'Informatika', kejuruan: 'Kejuruan dan keterampilan', umum: 'Mata pelajaran lain',
}
const ATURAN: [RegExp, Rumpun][] = [
  [/agama|akidah|fikih|qur|hadis|ibadah/i, 'agama'], [/pancasila|ppkn|pkn|kewarganegaraan/i, 'pancasila'], [/lokal|mulok|daerah|jawa|sunda|bali|madura|minang|batak|bugis/i, 'daerah'],
  [/bahasa indonesia|literasi|sastra indonesia/i, 'indonesia'], [/inggris|english|arab|mandarin|jepang|jerman|korea|prancis|asing/i, 'asing'], [/matematika|numerasi|berhitung/i, 'matematika'],
  [/ipas|^ipa\b|pengetahuan alam|fisika|kimia|biologi|sains/i, 'ipa'], [/kejuruan|keahlian|keterampilan|vokasi|kewirausahaan|akuntansi|praktik kerja|pemberdayaan/i, 'kejuruan'],
  [/^ips\b|pengetahuan sosial|sejarah|geografi|ekonomi|sosiologi|antropologi/i, 'ips'], [/pjok|jasmani|olahraga/i, 'pjok'], [/informatika|koding|komputer|tik\b/i, 'informatika'], [/seni|musik|rupa|tari|teater|prakarya|budaya/i, 'seni'],
]
export const rumpunDari = (mapel = ''): Rumpun => ATURAN.find(([p]) => p.test(mapel))?.[1] ?? 'umum'
export const faseDari = (jenjang?: string): Fase => (({ SD: 'sd', SMP: 'smp', SMA: 'sma', SMK: 'smk', PKBM: 'pkbm' }) as Record<string, Fase>)[jenjang ?? ''] ?? 'smp'

type Bank = Record<Tingkat, string[]>
/** Kalimat pembuka yang cocok untuk semua jenjang. */
export const UMUM: Bank = {
  5: [
    '{nama} menguasai materi {mapel} dengan sangat baik.', 'Hasil belajar {nama} di {mapel} semester ini sangat baik.', 'Semester ini {nama} meraih hasil yang sangat baik di {mapel}.',
    'Nilai {mapel} {nama} jauh di atas batas ketuntasan.', '{nama} sudah sangat memahami materi {mapel} semester ini.', 'Di {mapel}, pemahaman {nama} sudah sangat kuat.',
  ],
  4: [
    '{nama} memahami materi {mapel} dengan baik.', 'Hasil belajar {nama} di {mapel} semester ini baik.', 'Semester ini {nama} mengikuti {mapel} dengan hasil yang baik.',
    'Nilai {mapel} {nama} sudah di atas batas ketuntasan.', 'Sebagian besar materi {mapel} sudah dipahami {nama} dengan baik.', 'Di {mapel}, {nama} memperoleh hasil yang baik.',
  ],
  3: [
    '{nama} sudah mencapai batas ketuntasan di {mapel}.', 'Hasil belajar {nama} di {mapel} semester ini cukup.', '{nama} memahami materi pokok {mapel} yang dipelajari semester ini.',
    'Materi pokok {mapel} sudah dipahami {nama}, tetapi belum semuanya kuat.', '{nama} tuntas di {mapel}, dengan beberapa bagian yang masih perlu dilatih.', 'Di {mapel}, {nama} sudah tuntas dan masih bisa memperoleh hasil yang lebih baik.',
  ],
  2: [
    '{nama} belum mencapai batas ketuntasan di {mapel}, tetapi jaraknya sudah dekat.', 'Hasil belajar {nama} di {mapel} masih sedikit di bawah batas ketuntasan.', 'Sebagian materi {mapel} sudah dipahami {nama}, sebagian lagi masih perlu diulang.',
    '{nama} masih memerlukan bimbingan di {mapel}.', 'Di {mapel}, {nama} perlu sedikit lagi latihan untuk mencapai ketuntasan.', 'Pemahaman {nama} di {mapel} belum merata dan nilainya belum tuntas.',
  ],
  1: [
    '{nama} masih kesulitan mengikuti materi {mapel}.', 'Hasil belajar {nama} di {mapel} masih jauh dari batas ketuntasan.', 'Materi {mapel} perlu dipelajari kembali oleh {nama} dari awal.',
    '{nama} memerlukan pendampingan khusus di {mapel}.', 'Di {mapel}, {nama} perlu memulai lagi dari materi yang paling dasar.', 'Banyak bagian {mapel} yang belum dipahami {nama} dan perlu diulang bertahap.',
  ],
}
/** Pembuka tambahan dengan sudut pandang tiap jenjang. */
export const UMUM_FASE: Record<Fase, Bank> = {
  sd: {
    5: ['{nama} dapat mengerjakan pelajaran {mapel} dengan sangat baik.', 'Pelajaran {mapel} sudah dikuasai {nama} dengan sangat baik.'],
    4: ['{nama} dapat mengikuti pelajaran {mapel} dengan baik.', 'Pelajaran {mapel} dapat dipahami {nama} dengan baik.'],
    3: ['{nama} dapat mengerjakan bagian dasar pelajaran {mapel}.', '{nama} cukup memahami pelajaran {mapel} dan masih perlu dibiasakan berlatih.'],
    2: ['{nama} masih perlu ditemani saat mempelajari {mapel}.', 'Beberapa pelajaran {mapel} masih membingungkan bagi {nama}.'],
    1: ['{nama} perlu belajar {mapel} pelan-pelan dari bagian yang paling mudah.', 'Pelajaran {mapel} masih terasa berat bagi {nama}.'],
  },
  smp: {
    5: ['{nama} memahami konsep utama {mapel} dengan sangat baik.', 'Konsep yang dipelajari di {mapel} sudah dikuasai {nama} dengan mantap.'],
    4: ['{nama} memahami konsep utama {mapel} dengan baik.', 'Konsep yang dipelajari di {mapel} sebagian besar sudah dikuasai {nama}.'],
    3: ['{nama} memahami konsep dasar {mapel}, sedangkan soal yang lebih sulit masih perlu dilatih.', 'Konsep dasar {mapel} sudah cukup dipahami {nama}.'],
    2: ['Beberapa konsep {mapel} belum dipahami {nama} dengan utuh.', '{nama} perlu mengulang beberapa konsep {mapel} sebelum melanjutkan ke materi berikutnya.'],
    1: ['{nama} belum memahami konsep dasar {mapel}.', 'Konsep dasar {mapel} masih perlu dijelaskan ulang kepada {nama}.'],
  },
  sma: {
    5: ['{nama} menguasai konsep {mapel} dan siap mempelajari materi yang lebih menantang.', 'Penguasaan {mapel} {nama} sangat baik dan dapat menjadi bekal untuk studi lanjut.'],
    4: ['{nama} menguasai sebagian besar konsep {mapel} yang dipelajari.', 'Penguasaan {mapel} {nama} baik, dan soal analisis dapat menjadi latihan berikutnya.'],
    3: ['{nama} memahami konsep pokok {mapel}, tetapi penerapannya masih perlu dilatih.', 'Penguasaan {mapel} {nama} cukup dan masih perlu diperdalam.'],
    2: ['Beberapa konsep {mapel} belum dikuasai {nama} dan perlu dipelajari ulang.', '{nama} perlu memperkuat konsep pokok {mapel} sebelum masuk ke materi lanjutan.'],
    1: ['Konsep pokok {mapel} belum dikuasai {nama}.', '{nama} perlu menata ulang pemahaman {mapel} dari konsep dasarnya.'],
  },
  smk: {
    5: ['{nama} menguasai kompetensi {mapel} dengan sangat baik.', 'Kompetensi {mapel} {nama} sangat baik dan siap diuji lewat tugas yang lebih sulit.'],
    4: ['{nama} menguasai sebagian besar kompetensi {mapel}.', 'Kompetensi {mapel} {nama} baik dan sudah memenuhi standar kelulusan materi.'],
    3: ['{nama} sudah memenuhi kompetensi dasar {mapel}.', 'Kompetensi {mapel} {nama} cukup dan perlu dimantapkan sebelum praktik kerja.'],
    2: ['Beberapa kompetensi {mapel} belum dipenuhi {nama}.', '{nama} masih perlu bimbingan untuk memenuhi kompetensi {mapel}.'],
    1: ['Kompetensi dasar {mapel} belum dikuasai {nama}.', '{nama} perlu mengulang kompetensi dasar {mapel} dengan pendampingan.'],
  },
  pkbm: {
    5: ['{nama} menyelesaikan materi {mapel} dengan hasil yang sangat baik.', 'Modul {mapel} semester ini dikuasai {nama} dengan sangat baik.'],
    4: ['{nama} menyelesaikan materi {mapel} dengan hasil yang baik.', 'Modul {mapel} semester ini sebagian besar sudah dikuasai {nama}.'],
    3: ['{nama} sudah menuntaskan materi pokok {mapel}.', 'Modul {mapel} sudah tuntas, dan {nama} masih dapat memperkuat beberapa bagian.'],
    2: ['Beberapa bagian modul {mapel} belum dituntaskan {nama}.', '{nama} masih perlu bimbingan tutor di beberapa bagian {mapel}.'],
    1: ['Modul {mapel} masih perlu dipelajari kembali oleh {nama} bersama tutor.', '{nama} memerlukan bimbingan tutor sejak bagian dasar {mapel}.'],
  },
}

export const KUAT: Record<3 | 4 | 5, string[]> = {
  5: ['Hasil terbaiknya ada pada {tp}.', 'Kemampuannya paling menonjol dalam {tp}.', '{nama} sangat baik dalam {tp}.', 'Bagian yang paling dikuasai adalah {tp}.', 'Nilai tertingginya diperoleh dalam {tp}.', 'Kekuatan utamanya terletak pada {tp}.'],
  4: ['{nama} sudah baik dalam {tp}.', 'Bagian yang sudah dikuasai dengan baik adalah {tp}.', 'Hasil yang baik terlihat dalam {tp}.', 'Kemampuannya dalam {tp} sudah baik.', 'Nilai yang paling baik diperoleh dalam {tp}.', '{nama} dapat diandalkan dalam {tp}.'],
  3: ['{nama} sudah tuntas dalam {tp}.', 'Bagian yang sudah tuntas adalah {tp}.', 'Kemampuannya dalam {tp} sudah cukup.', 'Hasil yang paling baik sejauh ini ada pada {tp}.', '{nama} sudah cukup mampu dalam {tp}.', 'Ketuntasan sudah dicapai dalam {tp}.'],
}
/** Tingkat 3: semua TP tuntas, ini yang nilainya paling rendah. */
export const LEMAH: Record<1 | 2 | 3, string[]> = {
  3: ['Yang masih bisa ditingkatkan adalah {tp}.', 'Latihan berikutnya sebaiknya diarahkan pada {tp}.', '{nama} masih dapat berlatih lebih banyak dalam {tp}.', 'Nilai terendahnya, meski sudah tuntas, ada pada {tp}.', 'Bagian yang perlu dimantapkan adalah {tp}.', 'Kemampuannya dalam {tp} masih dapat dipertajam.'],
  2: ['{nama} belum tuntas dalam {tp} dan perlu mengulang bagian ini.', 'Bimbingan masih diperlukan dalam {tp}.', 'Bagian yang belum tuntas adalah {tp}.', 'Kemampuannya dalam {tp} belum mencapai batas ketuntasan.', '{nama} perlu dibantu lagi dalam {tp}.', 'Remedial sebaiknya dimulai dari {tp}.'],
  1: ['{nama} masih banyak mengalami kesulitan dalam {tp}.', 'Pendampingan paling diperlukan dalam {tp}.', 'Kemampuannya dalam {tp} masih jauh dari tuntas.', '{nama} perlu belajar kembali dari awal dalam {tp}.', 'Bagian yang paling sulit baginya adalah {tp}.', 'Remedial perlu dilakukan bertahap, terutama dalam {tp}.'],
}
/** Kekuatan dan bagian yang perlu dilatih dalam satu kalimat. */
export const PADU: Record<'tuntas' | 'belum', string[]> = {
  tuntas: ['Kekuatannya ada pada {tp}, sedangkan yang masih bisa ditingkatkan adalah {tp2}.', '{nama} paling baik dalam {tp} dan masih dapat berlatih lagi dalam {tp2}.', 'Nilai tertingginya diperoleh dalam {tp}, sementara yang terendah ada pada {tp2}.', 'Setelah kuat dalam {tp}, langkah berikutnya adalah {tp2}.'],
  belum: ['{nama} sudah tuntas dalam {tp}, tetapi masih perlu bimbingan dalam {tp2}.', 'Hasilnya baik dalam {tp}, sedangkan yang belum tuntas adalah {tp2}.', 'Bagian yang sudah dikuasai adalah {tp}, dan yang perlu diulang adalah {tp2}.', 'Kemampuannya cukup dalam {tp}, tetapi belum dalam {tp2}.'],
}

export const SAS_NAIK = ['Nilai asesmen akhirnya lebih tinggi daripada nilai harian.', 'Pada asesmen akhir semester hasilnya naik dibandingkan nilai harian.', 'Asesmen akhir semester dikerjakan lebih baik daripada penilaian harian.', 'Hasil akhirnya membaik dibandingkan penilaian sepanjang semester.']
export const SAS_TURUN = ['Nilai asesmen akhirnya lebih rendah daripada nilai harian, jadi materi awal semester perlu diulang.', 'Pada asesmen akhir semester hasilnya turun, dan persiapan ujian dapat dimulai lebih awal.', 'Hasil asesmen akhir belum setinggi nilai harian. Mengulang materi secara berkala akan membantu.', 'Nilai hariannya lebih baik daripada asesmen akhir, jadi latihan soal campuran perlu ditambah.']
export const SAS_SEJALAN = ['Nilai harian dan asesmen akhirnya seimbang.', 'Hasil asesmen akhir semester sesuai dengan nilai hariannya.', 'Hasilnya stabil dari penilaian harian sampai asesmen akhir.', 'Asesmen akhir memberi hasil yang setara dengan nilai harian.']
export const TREN_NAIK = ['Nilainya naik dari awal ke akhir semester.', 'Materi di akhir semester dikuasai lebih baik daripada materi di awal.', 'Ada kemajuan yang jelas sejak awal semester.', 'Hasil belajarnya membaik dari satu materi ke materi berikutnya.']
export const TREN_TURUN = ['Nilainya menurun pada materi akhir semester.', 'Materi di akhir semester belum dikuasai sebaik materi di awal.', 'Hasil pada materi terakhir lebih rendah dan perlu diperhatikan di semester berikutnya.', 'Awal semester berjalan baik, lalu nilainya turun pada materi berikutnya.']

/** Saran per rumpun mapel: [sudah baik, cukup, perlu bimbingan]. `dasar` untuk SD, `lanjut` untuk jenjang di atasnya. */
type Saran = Record<'dasar' | 'lanjut', [string[], string[], string[]]>
export const SARAN: Record<Rumpun, Saran> = {
  agama: {
    dasar: [
      ['Di rumah, beri {nama} kesempatan memimpin doa keluarga.', 'Ajak {nama} menceritakan kembali kisah teladan yang dipelajari di kelas.', 'Kebiasaan ibadah yang sudah dipelajari dapat diteruskan bersama keluarga.'],
      ['Ulangi bacaan doa bersama keluarga beberapa menit setiap hari.', 'Kisah teladan sebelum tidur dapat membantu {nama} mengingat pelajaran.', 'Biasakan {nama} beribadah tepat waktu bersama keluarga.'],
      ['Dampingi {nama} menghafal doa pendek satu per satu.', 'Mulailah dari bacaan yang paling sering dipakai sehari-hari.', 'Contoh langsung dari orang tua saat beribadah akan sangat membantu.'],
    ],
    lanjut: [
      ['Bacaan tentang tokoh dan sejarah agama dapat memperluas pemahamannya.', 'Kegiatan keagamaan di sekolah dapat menjadi tempat berbagi ilmu dengan teman.', 'Langkah berikutnya adalah mengaitkan ajaran yang dipelajari dengan persoalan sehari-hari.'],
      ['Catatan singkat tentang makna ayat atau ajaran yang dipelajari akan memudahkan saat mengulang.', 'Materi akan lebih mudah diingat bila langsung dihubungkan dengan kebiasaan sehari-hari.', 'Diskusi dengan guru tentang bagian yang belum jelas perlu lebih sering dilakukan.'],
      ['Pelajari kembali istilah dan bacaan dasar bersama guru.', 'Bacaan pendek yang diulang rutin lebih membantu daripada belajar banyak sekaligus.', 'Pendampingan guru agama sekali seminggu dapat membantu mengejar materi.'],
    ],
  },
  pancasila: {
    dasar: [
      ['Beri {nama} tugas memimpin dalam kelompok kecil, misalnya membagi giliran.', 'Ajak {nama} berdiskusi tentang aturan di rumah dan alasannya.', 'Bacaan tentang pahlawan dan keberagaman daerah dapat menambah wawasannya.'],
      ['Hubungkan pelajaran dengan aturan yang berlaku di rumah dan di kelas.', 'Beri {nama} satu tanggung jawab tetap di rumah, lalu bicarakan hasilnya.', 'Cerita bergambar tentang hidup rukun dapat membantu {nama} memahami materi.'],
      ['Jelaskan hak dan kewajiban lewat contoh dekat, seperti giliran bermain.', 'Dampingi {nama} membaca materi, lalu minta ia menyebutkan satu contoh.', 'Mulailah dari sila dan contoh sikapnya yang mudah dilihat di rumah.'],
    ],
    lanjut: [
      ['Mengikuti berita dan membahasnya di kelas dapat mempertajam pendapatnya.', 'Pengalaman di organisasi siswa atau kegiatan warga cocok untuk menerapkan materi ini.', 'Menulis pendapat tentang satu masalah di lingkungan sekitar dapat menjadi latihan berikutnya.'],
      ['Contoh kasus dari lingkungan sekitar akan memudahkan pemahaman materi.', 'Biasakan memberi alasan ketika menjawab, meskipun singkat.', 'Peta konsep tentang lembaga negara dan aturan dapat membantu saat mengulang.'],
      ['Mulailah dari istilah pokok, lalu cari satu contoh untuk setiap istilah.', 'Materi dapat diulang melalui tanya jawab singkat dengan guru atau teman.', 'Ringkasan satu halaman per bab akan lebih mudah dipelajari kembali.'],
    ],
  },
  indonesia: {
    dasar: [
      ['Sediakan bacaan yang sedikit lebih panjang dan minta {nama} menceritakan isinya.', 'Menulis buku harian beberapa kalimat sehari akan mengasah tulisannya.', 'Ajak {nama} menulis cerita pendek dari pengalamannya sendiri.'],
      ['Membaca bersama sepuluh menit setiap hari akan membantu.', 'Setelah membaca, tanyakan siapa tokohnya dan apa yang terjadi.', 'Biasakan {nama} memeriksa huruf kapital dan titik setelah menulis.'],
      ['Temani {nama} membaca teks pendek dengan suara keras setiap hari.', 'Mulailah dari kalimat sederhana, lalu tambah panjangnya sedikit demi sedikit.', 'Menyalin dan membaca ulang dua atau tiga kalimat sehari dapat menjadi awal yang baik.'],
    ],
    lanjut: [
      ['Menulis ulasan buku atau artikel pendek dapat menjadi latihan berikutnya.', 'Cobalah membaca teks opini dan menilai kuat lemahnya alasan penulis.', 'Tulisannya layak dikirim ke mading atau majalah sekolah.'],
      ['Setelah membaca, biasakan menulis gagasan utama setiap paragraf.', 'Tulisan akan lebih rapi bila dibuat kerangkanya lebih dulu.', 'Membaca ulang tulisan sendiri sebelum dikumpulkan akan mengurangi kesalahan.'],
      ['Mulailah dari teks pendek dan tandai kata yang belum dipahami.', 'Latihan menulis satu paragraf seminggu, lalu diperiksa guru, akan membantu.', 'Kemampuan memahami bacaan perlu didahulukan karena dipakai di semua pelajaran.'],
    ],
  },
  matematika: {
    dasar: [
      ['Beri {nama} soal cerita yang memerlukan dua langkah penyelesaian.', 'Permainan teka-teki angka dapat menjadi tantangan yang menyenangkan.', 'Minta {nama} menjelaskan cara menghitungnya.'],
      ['Lima soal sehari lebih baik daripada banyak soal sekaligus.', 'Ajak {nama} menghitung uang belanja atau mengukur bahan saat memasak.', 'Biasakan {nama} memeriksa hitungan sekali lagi sebelum selesai.'],
      ['Gunakan benda nyata seperti kancing atau sedotan saat berhitung.', 'Ulangi penjumlahan dan perkalian dasar sebentar setiap hari.', 'Kerjakan satu contoh bersama, lalu biarkan {nama} mencoba soal yang mirip.'],
    ],
    lanjut: [
      ['Soal olimpiade atau soal penalaran dapat menjadi tantangan berikutnya.', 'Cobalah menyelesaikan satu soal dengan dua cara, lalu bandingkan.', 'Menjelaskan penyelesaian kepada teman akan memperkuat pemahamannya.'],
      ['Tulis setiap langkah penyelesaian agar letak kesalahan mudah ditemukan.', 'Soal yang salah sebaiknya dikerjakan ulang beberapa hari kemudian.', 'Latihan soal campuran akan membantu mengenali rumus yang tepat.'],
      ['Perkuat dulu operasi hitung dan aljabar dasar.', 'Pelajari satu contoh sampai paham, lalu kerjakan soal yang serupa.', 'Jadwal remedial singkat setiap minggu lebih efektif daripada belajar menjelang ujian.'],
    ],
  },
  ipa: {
    dasar: [
      ['Ajak {nama} mencoba percobaan sederhana dan mencatat hasilnya.', 'Beri {nama} kesempatan mencari jawaban sendiri dari buku pengetahuan.', 'Mengamati tanaman atau cuaca selama seminggu dapat menjadi proyek kecil di rumah.'],
      ['Hubungkan pelajaran dengan hal di rumah, misalnya air yang mendidih.', 'Gambar berlabel akan membantu {nama} mengingat bagian dan fungsinya.', 'Minta {nama} menceritakan satu hal baru yang dipelajari setiap pulang sekolah.'],
      ['Gunakan benda asli, gambar, atau video pendek saat mengulang materi.', 'Mulailah dari nama dan kegunaan benda di sekitar rumah.', 'Dampingi {nama} membaca materi sedikit demi sedikit, lalu ajukan satu pertanyaan.'],
    ],
    lanjut: [
      ['Rancangan percobaan sendiri dapat menjadi tantangan berikutnya.', 'Membaca artikel sains populer akan memperluas pemahamannya.', 'Karya ilmiah sederhana layak dicoba bersama guru pembimbing.'],
      ['Diagram alur dapat membantu memahami proses yang panjang.', 'Pahami dulu arti besaran dan satuannya sebelum memakai rumus.', 'Laporan praktikum yang ditulis lengkap akan memudahkan saat mengulang.'],
      ['Mulailah dari istilah dasar dan gambar, baru kemudian hitungan.', 'Mengulang praktikum bersama guru akan membantu memahami konsepnya.', 'Pelajari satu konsep setiap pertemuan remedial agar tidak tertumpuk.'],
    ],
  },
  ips: {
    dasar: [
      ['Ajak {nama} mewawancarai anggota keluarga tentang masa kecil mereka.', 'Peta dan atlas dapat menjadi bacaan yang menarik baginya.', 'Beri {nama} tugas mencatat kegiatan jual beli yang dilihatnya di pasar.'],
      ['Gunakan peta saat bepergian agar {nama} mengenal nama tempat.', 'Bicarakan pekerjaan orang di sekitar rumah dan kegunaannya.', 'Garis waktu sederhana dapat membantu {nama} mengurutkan peristiwa.'],
      ['Mulailah dari lingkungan terdekat, seperti rumah, RT, dan sekolah.', 'Gambar dan cerita pendek akan lebih mudah dipahami {nama}.', 'Ulangi satu istilah setiap hari dengan contoh yang pernah dilihatnya.'],
    ],
    lanjut: [
      ['Membandingkan dua sumber tentang peristiwa yang sama dapat menjadi latihan berikutnya.', 'Data sederhana tentang lingkungan sekitar dapat diolah menjadi laporan pendek.', 'Ikuti berita ekonomi dan sosial, lalu hubungkan dengan materi di kelas.'],
      ['Peta konsep sebab dan akibat akan membantu memahami rangkaian peristiwa.', 'Biasakan membaca tabel dan grafik sebelum menjawab soal.', 'Rangkuman dengan kalimat sendiri lebih mudah diingat daripada salinan buku.'],
      ['Mulailah dari istilah pokok dan urutan peristiwa.', 'Video atau gambar dapat dipakai sebelum membaca teks yang panjang.', 'Tanya jawab singkat dengan guru dapat menunjukkan bagian yang belum dipahami.'],
    ],
  },
  asing: {
    dasar: [
      ['Lagu dan cerita berbahasa asing dapat menambah kosakatanya.', 'Beri {nama} kesempatan bercakap sederhana di rumah.', 'Ajak {nama} menulis beberapa kalimat tentang kegiatannya sehari-hari.'],
      ['Tiga kata baru sehari sudah cukup, asalkan dipakai dalam kalimat.', 'Tempelkan nama benda di rumah dalam bahasa yang dipelajari.', 'Mendengarkan lagu yang sama berulang kali akan membantu pelafalannya.'],
      ['Mulailah dari salam, angka, dan nama benda di sekitar.', 'Gunakan kartu bergambar untuk mengingat kosakata.', 'Dampingi {nama} mengucapkan kata baru dan jangan khawatir bila masih salah.'],
    ],
    lanjut: [
      ['Membaca artikel pendek tanpa terjemahan dapat menjadi latihan berikutnya.', 'Klub bahasa atau lomba pidato dapat menjadi tempat berlatih bicara.', 'Cobalah menulis jurnal mingguan dalam bahasa yang dipelajari.'],
      ['Catat kosakata baru bersama contoh kalimatnya.', 'Beranilah berbicara lebih sering di kelas meskipun tata bahasanya belum sempurna.', 'Dengarkan percakapan pendek, lalu tirukan pengucapannya.'],
      ['Perkuat kosakata dasar dan pola kalimat sederhana lebih dulu.', 'Percakapan pendek yang diulang bersama teman akan menambah keberanian.', 'Terjemahkan teks pendek sedikit demi sedikit dengan bantuan kamus.'],
    ],
  },
  daerah: {
    dasar: [
      ['Ajak {nama} memakai bahasa daerah saat berbicara dengan kakek dan nenek.', 'Cerita rakyat setempat dapat menjadi bacaan berikutnya.', 'Beri {nama} kesempatan menampilkan lagu atau pantun daerah.'],
      ['Pakai bahasa daerah dalam percakapan ringan di rumah.', 'Lagu daerah dapat membantu {nama} mengingat kosakata.', 'Kenalkan satu kebiasaan atau makanan khas daerah setiap minggu.'],
      ['Mulailah dari sapaan dan nama anggota keluarga.', 'Dampingi {nama} membaca teks pendek sambil menjelaskan artinya.', 'Ulangi beberapa kata yang sering dipakai setiap hari.'],
    ],
    lanjut: [
      ['Menulis cerita pendek dalam bahasa daerah dapat menjadi latihan berikutnya.', 'Kegiatan budaya di lingkungan sekitar dapat memperkaya pemahamannya.', 'Dokumentasi tradisi setempat cocok dijadikan proyek sederhana.'],
      ['Percakapan dengan keluarga akan membantu membiasakan tingkat tutur yang tepat.', 'Baca satu teks pendek seminggu dan catat kata yang belum dipahami.', 'Latihan menulis dan membaca aksara, bila dipelajari, perlu dilakukan bertahap.'],
      ['Mulailah dari kosakata sehari-hari dan ungkapan yang sopan.', 'Belajar bersama teman yang lancar berbahasa daerah akan membantu.', 'Materi dapat diulang melalui rekaman cerita atau lagu daerah.'],
    ],
  },
  seni: {
    dasar: [
      ['Sediakan alat gambar atau musik agar {nama} dapat berkarya di rumah.', 'Pajang karya {nama} dan minta ia menceritakannya.', 'Beri {nama} kesempatan mencoba bahan dan teknik yang baru.'],
      ['Sediakan waktu berkarya tanpa mengejar hasil yang sempurna.', 'Ajak {nama} melihat pertunjukan atau pameran di sekitar rumah.', 'Latihan pendek yang rutin akan membuat gerak dan nadanya lebih luwes.'],
      ['Mulailah dari kegiatan sederhana seperti menggambar bebas atau bertepuk irama.', 'Beri contoh langkahnya satu per satu, lalu biarkan {nama} meniru.', 'Hargai setiap percobaan agar {nama} mau mencoba lagi.'],
    ],
    lanjut: [
      ['Pameran atau pentas sekolah dapat menjadi ajang berikutnya.', 'Kumpulkan karya dalam portofolio untuk melihat perkembangannya.', 'Cobalah memadukan dua teknik dalam satu karya.'],
      ['Buat sketsa atau rencana sebelum mulai berkarya.', 'Amati karya orang lain dan catat teknik yang menarik untuk dicoba.', 'Beri waktu lebih untuk menyelesaikan bagian akhir karya.'],
      ['Mulailah dari teknik dasar dan ulangi sampai terbiasa.', 'Selesaikan karya kecil lebih dulu agar tahapannya mudah diikuti.', 'Mintalah contoh langsung dari guru pada tahap yang terasa sulit.'],
    ],
  },
  pjok: {
    dasar: [
      ['Beri {nama} kesempatan mencoba cabang olahraga baru.', 'Kegiatan olahraga di luar sekolah dapat menyalurkan kemampuannya.', 'Ajak {nama} memimpin pemanasan bersama keluarga.'],
      ['Ajak {nama} bersepeda atau bermain bola di akhir pekan.', 'Latihan lompat tali beberapa menit sehari baik untuk kelincahannya.', 'Biasakan {nama} melakukan pemanasan sebelum bergerak.'],
      ['Mulailah dari gerak dasar seperti melempar dan menangkap bola.', 'Bermain di luar rumah setiap sore dapat membantu geraknya.', 'Dampingi {nama} berlatih pelan-pelan dan utamakan keselamatan.'],
    ],
    lanjut: [
      ['Ekstrakurikuler olahraga atau pertandingan antarkelas dapat menjadi tantangan berikutnya.', 'Susunlah program latihan pribadi dan catat hasilnya setiap minggu.', 'Kemampuan ini dapat dilengkapi dengan belajar menjadi wasit atau pelatih kecil.'],
      ['Olahraga ringan tiga kali seminggu akan menjaga kebugaran.', 'Latih kembali teknik dasar sebelum masuk ke permainan.', 'Tidur cukup dan minum air sama pentingnya dengan latihan.'],
      ['Mulailah dengan jalan cepat atau lari ringan secara teratur.', 'Pelajari gerakan per tahap dan minta guru mengoreksi sikap tubuh.', 'Teori kesehatan dan aturan permainan juga perlu dibaca kembali.'],
    ],
  },
  informatika: {
    dasar: [
      ['Permainan koding balok dapat menjadi tantangan berikutnya.', 'Ajak {nama} membuat gambar atau cerita sederhana di komputer.', 'Minta {nama} menjelaskan langkah kerja yang dipakainya.'],
      ['Latih {nama} menyusun langkah kegiatan sehari-hari secara urut.', 'Gunakan komputer untuk tugas nyata, misalnya mengetik cerita pendek.', 'Bicarakan aturan aman memakai internet di rumah.'],
      ['Mulailah dari cara memakai tetikus, papan ketik, dan menyimpan berkas.', 'Dampingi {nama} saat memakai gawai dan ulangi langkahnya pelan-pelan.', 'Permainan mengurutkan gambar dapat menjadi awal belajar algoritma.'],
    ],
    lanjut: [
      ['Membuat aplikasi atau situs kecil dapat menjadi proyek berikutnya.', 'Cobalah mengerjakan soal algoritma dari kompetisi informatika.', 'Proyek bersama teman akan melatih cara membagi pekerjaan.'],
      ['Tulis langkah penyelesaian di kertas sebelum mulai mengetik program.', 'Uji program sedikit demi sedikit agar kesalahan cepat ditemukan.', 'Latihan mengolah data di lembar kerja akan berguna untuk mata pelajaran lain.'],
      ['Mulailah dari program pendek, lalu ubah satu bagian setiap kali mencoba.', 'Pahami dulu urutan, percabangan, dan pengulangan dengan contoh sehari-hari.', 'Waktu praktik di laboratorium perlu ditambah dengan pendampingan guru.'],
    ],
  },
  kejuruan: {
    dasar: [
      ['Beri {nama} proyek kecil yang hasilnya dapat dipakai di rumah.', 'Ajak {nama} menghitung biaya dan hasil dari karyanya.', 'Kesempatan berjualan di bazar sekolah dapat menjadi pengalaman baru.'],
      ['Biasakan {nama} menyiapkan dan merapikan alat sendiri.', 'Ulangi satu keterampilan sampai lancar sebelum mencoba yang lain.', 'Libatkan {nama} dalam pekerjaan rumah yang sesuai usianya.'],
      ['Tunjukkan langkahnya satu per satu dan awasi penggunaan alat.', 'Mulailah dari pekerjaan sederhana dengan bahan yang aman.', 'Beri waktu lebih lama agar {nama} dapat menyelesaikan tugasnya.'],
    ],
    lanjut: [
      ['Pekerjaan pesanan nyata atau uji sertifikasi dapat menjadi tantangan berikutnya.', 'Dokumentasikan hasil kerja dalam portofolio untuk melamar kerja atau melanjutkan studi.', 'Kesempatan membimbing adik kelas saat praktik akan memperdalam keterampilannya.'],
      ['Periksa hasil kerja dengan daftar standar sebelum diserahkan.', 'Latih kembali tahap yang masih sering keliru sampai hasilnya tetap.', 'Catat ukuran, bahan, dan kendala setiap kali praktik.'],
      ['Ulangi prosedur dasar dan keselamatan kerja sebelum memakai alat.', 'Praktik tambahan dengan pendamping perlu dijadwalkan setiap minggu.', 'Kerjakan satu tahap sampai benar sebelum pindah ke tahap berikutnya.'],
    ],
  },
  umum: {
    dasar: [
      ['Beri {nama} bacaan atau tugas yang sedikit lebih menantang.', 'Minta {nama} menceritakan kembali pelajaran dengan kata-katanya sendiri.', 'Dukung rasa ingin tahunya dengan kegiatan di luar buku pelajaran.'],
      ['Mengulang pelajaran lima belas menit setiap malam akan membantu.', 'Tanyakan bagian yang belum jelas sebelum {nama} berangkat sekolah.', 'Biasakan {nama} memeriksa kembali pekerjaannya.'],
      ['Dampingi {nama} belajar sebentar setiap hari pada jam yang tetap.', 'Ulangi pelajaran dari bagian yang paling mudah.', 'Orang tua dan guru perlu saling memberi kabar tentang kemajuannya.'],
    ],
    lanjut: [
      ['Tugas proyek yang lebih sulit dapat menjadi tantangan berikutnya.', 'Bacaan tambahan di luar buku pelajaran akan memperluas pengetahuannya.', 'Belajar dengan menjelaskan kepada teman akan memperkuat pemahaman.'],
      ['Jadwal belajar yang tetap akan membantu menjaga hasilnya.', 'Buat catatan ringkas setelah setiap pertemuan.', 'Bagian yang belum jelas sebaiknya segera ditanyakan kepada guru.'],
      ['Susun daftar materi yang belum dipahami, lalu pelajari satu per satu.', 'Kesempatan remedial perlu dimanfaatkan sejak awal semester.', 'Belajar dalam kelompok kecil dapat membantu mengejar materi.'],
    ],
  },
}
