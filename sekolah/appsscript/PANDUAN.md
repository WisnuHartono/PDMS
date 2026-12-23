# Jejak Tumbuh di Google Apps Script

Isi paket: `Code.gs`, `Index.html` (aplikasi Jejak Tumbuh satu berkas), `Wilayah.html` (data kelurahan dan kode pos), `appsscript.json`.

Satu proyek ini melayani web, APK Android, dan aplikasi Windows lewat tautan `.../exec` yang sama. Penghubung SIMAS tidak dipakai lagi.

## Memperbarui pemasangan lama
1. Buka proyek sekolah (mungkin masih bernama "SIMAS Sekolah") di https://script.google.com.
2. Ganti seluruh isi `Code.gs`, `appsscript.json`, dan `Index` dengan berkas dari paket ini.
3. **Terapkan** → **Kelola deployment** → ikon pensil (Edit), lalu atur:
   - Versi: **Versi baru**
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja** (tanpa kata "dengan Akun Google")
4. Tekan **Terapkan** dan setujui izin Google Drive bila diminta. Tautan `.../exec` tidak berubah.
5. Buka Jejak Tumbuh di perangkat utama dan tunggu statusnya **Tersinkron**. Langkah ini mengaktifkan akses untuk perangkat lain.

Bila dulu memasang Penghubung SIMAS, proyek itu boleh dihapus setelah semua HP memakai APK v3.

## Memasang pertama kali
1. Buka https://script.google.com → **Proyek baru**. Beri nama "Jejak Tumbuh".
2. Buka **Setelan proyek** (ikon roda gigi) → centang **Tampilkan file manifes "appsscript.json" di editor**.
3. Ganti isi `Code.gs` dan `appsscript.json` dengan berkas dari paket ini.
4. Klik **+** → **HTML** → beri nama persis `Index` → tempel seluruh isi `Index.html`.
5. Ulangi langkah 4 untuk `Wilayah.html` dengan nama persis `Wilayah`. Tanpa berkas ini Jejak Tumbuh tetap jalan, hanya pencarian kelurahan dan kode pos yang tidak tersedia.
6. **Terapkan** → **Deployment baru** → jenis **Aplikasi web**. Jalankan sebagai **Saya**, akses **Siapa saja**.
7. Setujui izin Google Drive, lalu buka tautan `.../exec`.

## Mengaktifkan data bersama
1. Di perangkat utama buka **Pengaturan → Data & Cadangan**, pilih tujuan **Google Drive (Apps Script)**, isi kata sandi enkripsi (min. 12 karakter), centang **Gabungkan otomatis**, lalu **Simpan**.
2. Buat akun guru di **Akun & Keamanan** dan tunggu status **Tersinkron**.
3. Di perangkat guru pilih **Gabung ke data bersama**, isi kata sandi enkripsi, lalu masuk dengan akun Jejak Tumbuh masing-masing. Guru tidak perlu login Google.

Lisensi cukup dimasukkan sekali di perangkat utama. Perangkat lain ikut berlisensi setelah bergabung.

## Aplikasi Android (APK)
1. Pasang APK, lalu tekan **Gabung ke data bersama**.
2. Tempel tautan `.../exec` sekolah dan isi kata sandi enkripsi.
3. Masuk dengan akun Jejak Tumbuh.

| Pesan di HP | Yang perlu dilakukan |
| --- | --- |
| masih meminta login Google | Ulangi langkah 3 pada "Memperbarui pemasangan lama". Akses harus **Siapa saja**. |
| Google Script belum diperbarui | Ganti `Code.gs`, lalu terapkan **Versi baru**. |
| Data bersama belum aktif | Buka Jejak Tumbuh di perangkat utama sampai **Tersinkron**. |
| Kata sandi enkripsi tidak cocok | Samakan dengan kata sandi enkripsi di perangkat utama. |
| Tautan tidak ditemukan | Salin ulang tautan yang berakhiran `/exec`. |

## Keamanan
- Siapa pun yang tahu tautannya bisa membuka halaman Jejak Tumbuh, tetapi data sekolah hanya bisa diambil dengan kata sandi enkripsi. Pakai kata sandi yang panjang dan jangan ditulis di tempat umum.
- Data disimpan terenkripsi di folder **SIMAS Cadangan** pada Google Drive pemilik skrip. Kata sandinya tidak pernah dikirim ke Google.
- Cadangan harian ke Google Drive: di satu perangkat admin buka **Pengaturan › Data & Cadangan**, pilih **Cadangan berkala ke cloud: Harian**, lalu Simpan. Berkas bertanggal masuk ke folder "SIMAS Cadangan"; yang melewati batas "Simpan terbaru" dipindah ke Sampah Drive (perlu `Code.gs` terbaru).
- Mengganti kata sandi enkripsi di perangkat utama memutus perangkat lain sampai sandi barunya diisi.
- Bila kata sandi enkripsi terdaftar salah atau lupa: di editor hapus garis bawah pada nama fungsi `resetKunci_`, simpan, pilih fungsi itu, tekan **Jalankan**, lalu kembalikan garis bawahnya. Setelah itu buka Jejak Tumbuh di perangkat utama sampai **Tersinkron**.
- Akun Google Workspace sekolah kadang melarang akses **Siapa saja**. Bila pilihannya tidak ada, minta admin Workspace mengizinkannya atau pasang proyek ini dengan akun Gmail biasa.
