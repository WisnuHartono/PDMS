// Ide kegiatan main TK dan PAUD. Baris: Judul | usia awal-akhir | elemen | alat | langkah; langkah | yang diamati
import type { Usia } from './lembarKerja'

export const ELEMEN = { agama: 'Nilai agama dan budi pekerti', diri: 'Jati diri', steam: 'Dasar literasi, matematika, sains, teknologi, rekayasa, dan seni' }
export type Elemen = keyof typeof ELEMEN
export interface IdeMain { judul: string; awal: Usia; akhir: Usia; elemen: Elemen; alat: string; langkah: string[]; amati: string }
const TEKS = `
Robot dan pemrogram | 2-3 | steam | Kartu panah, lakban untuk membuat kotak di lantai, boneka | Buat papan 4 x 4 kotak di lantai; Satu anak menjadi robot, satu anak memberi perintah dengan kartu panah; Robot berjalan sesuai kartu sampai menemukan boneka; Tukar peran dan perbaiki perintah yang keliru | Menyusun perintah berurutan dan mencoba lagi saat keliru
Jalan panah di lantai | 1-2 | steam | Panah besar dari kertas, lakban | Tempel panah di lantai; Anak melangkah sesuai arah panah; Ganti arah satu panah lalu coba lagi | Mengikuti satu arahan demi satu arahan
Gelang berpola | 2-3 | steam | Manik besar dua atau tiga warna, tali | Tunjukkan pola merah, kuning, merah, kuning; Anak meronce mengikuti pola; Anak membuat polanya sendiri dan menceritakannya | Melanjutkan dan membuat pola
Tepuk berulang | 1-3 | steam | Tidak perlu alat | Guru memberi contoh tepuk, tepuk, hentak; Anak menirukan tiga kali; Anak bergantian membuat rangkaian gerak | Mengingat dan mengulang urutan gerak
Kode warna rahasia | 3-3 | steam | Kertas kotak, krayon, kartu kunci warna | Sepakati kunci, misalnya merah berarti melompat; Susun lima warna di papan; Anak membaca kode dengan gerakan | Mengubah simbol menjadi tindakan
Berburu bentuk | 1-3 | steam | Kartu lingkaran, segitiga, dan persegi | Bagikan satu kartu kepada setiap anak; Anak mencari benda dengan bentuk yang sama; Kumpulkan dan sebutkan nama bendanya | Mengenali bentuk pada benda nyata
Tenggelam atau terapung | 2-3 | steam | Baskom air, daun, batu, sendok, gabus | Anak menebak lebih dahulu; Masukkan benda satu per satu; Kelompokkan hasilnya dan bandingkan dengan tebakan | Menebak, mencoba, dan menyampaikan hasil
Mencampur warna | 1-3 | steam | Cat air merah, kuning, biru, dan kuas | Teteskan dua warna di piring; Anak mengaduk dan menyebut warna yang muncul; Lukis bebas dengan warna baru | Rasa ingin tahu dan menyebut perubahan warna
Menanam kacang hijau | 2-3 | steam | Kacang hijau, kapas, gelas bening, air | Basahi kapas dan letakkan biji; Taruh di tempat terang; Gambar pertumbuhannya setiap dua hari | Merawat tanaman dan mengamati perubahan
Pasar kecil | 2-3 | steam | Buah mainan, uang kertas mainan, keranjang | Atur meja jualan; Anak bergantian menjadi penjual dan pembeli; Hitung barang dan uang mainannya | Membilang dan bercakap dengan santun
Menara gelas | 1-3 | steam | Gelas kertas | Anak menyusun gelas setinggi mungkin; Bicarakan mengapa menara roboh; Coba susunan lain | Mencari cara lain ketika gagal
Cap daun | 1-3 | steam | Daun, cat air, kertas | Olesi daun dengan cat; Tempelkan ke kertas lalu tekan; Bandingkan bentuk tulang daunnya | Mengamati ciri daun dan berkreasi
Bercerita dari gambar | 1-3 | steam | Buku bergambar tanpa teks | Buka halaman satu per satu; Anak menceritakan yang dilihatnya; Guru mencatat kata-kata anak | Bercerita dengan kalimatnya sendiri
Kotak bunyi huruf | 2-3 | steam | Kotak, benda kecil, kartu huruf | Ambil satu benda dan sebutkan namanya; Dengarkan bunyi awalnya; Letakkan pada kartu huruf yang sesuai | Mengenali bunyi awal kata
Meronce nama | 2-3 | diri | Kartu huruf berlubang, tali, kartu nama | Tunjukkan kartu nama anak; Anak mencari huruf yang sama; Ronce huruf sesuai urutan nama | Mengenali nama sendiri
Cermin perasaan | 1-3 | diri | Cermin kecil, kartu wajah | Anak memilih kartu wajah; Tirukan di depan cermin; Ceritakan kapan pernah merasa begitu | Menyebutkan perasaan sendiri dan teman
Jalur rintangan | 1-3 | diri | Tali, bantal, kardus, kursi | Susun jalur merangkak, melompat, dan meniti; Beri contoh gerakannya; Anak mencoba bergantian dengan pendampingan | Keseimbangan dan keberanian mencoba
Memindahkan pompom | 1-2 | diri | Pompom besar, penjepit, dua mangkuk | Letakkan pompom di satu mangkuk; Anak memindahkan dengan penjepit; Hitung bersama setelah selesai | Kekuatan jari dan kesabaran
Memakai baju sendiri | 1-2 | diri | Rompi berkancing, sepatu berperekat | Guru memperagakan pelan-pelan; Anak mencoba sendiri; Beri bantuan bila anak meminta | Kemandirian merawat diri
Kapten kebersihan | 1-3 | diri | Sapu kecil, lap, label gambar rak | Bagi tugas kecil; Anak mengembalikan alat ke rak bergambar; Periksa bersama hasilnya | Tanggung jawab terhadap tugas
Berbagi bekal | 1-3 | agama | Buah potong, piring | Cuci tangan dan berdoa menurut agama masing-masing; Anak menawarkan buah kepada teman; Ucapkan tolong dan terima kasih | Kebiasaan berdoa dan berbagi
Pohon kebaikan | 2-3 | agama | Gambar pohon besar, kertas bentuk daun | Anak menceritakan satu kebaikan hari itu; Guru menulisnya di daun; Tempel di pohon kelas | Mengenali perbuatan baik
Merawat ciptaan Tuhan | 1-3 | agama | Penyiram, pot tanaman | Kelilingi halaman dan amati tanaman; Siram tanaman bergantian; Ucapkan syukur menurut agama masing-masing | Rasa syukur dan sikap menyayangi
Kartu untuk keluarga | 2-3 | agama | Kertas lipat, krayon, lem | Bicarakan siapa yang merawat anak di rumah; Anak menghias kartu; Bawa pulang dan sampaikan terima kasih | Menghargai anggota keluarga
`
export const IDE_MAIN: IdeMain[] = TEKS.trim().split('\n').map((b) => {
  const [judul, u, elemen, alat, langkah, amati] = b.split(' | '), [a, z] = u.split('-').map(Number) as [Usia, Usia]
  return { judul, awal: a, akhir: z, elemen: elemen as Elemen, alat, langkah: langkah.split('; '), amati }
})
