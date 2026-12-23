# Penghubung SIMAS untuk aplikasi Android

Supaya APK SIMAS memakai data sekolah bersama tanpa membuka Chrome dan tanpa login Google. Dipasang sekali oleh admin, dengan akun Google yang memiliki folder **SIMAS Cadangan**.

## Memasang
1. Buka https://script.google.com → **Proyek baru**, beri nama "Penghubung SIMAS". Buat proyek terpisah, jangan digabung dengan proyek SIMAS Sekolah.
2. **Pengaturan proyek** → centang **Tampilkan berkas manifes "appsscript.json" di editor**.
3. Ganti isi `Code.gs` dengan isi `Penghubung.gs`, dan isi `appsscript.json` dengan berkas dari folder ini. Simpan.
4. Pilih fungsi **lihatKode** di atas editor → **Jalankan** → setujui izin Google Drive. Log menampilkan kode yang diawali `#`.
5. **Terapkan → Deployment baru → Aplikasi web**. Jalankan sebagai: **Saya**. Yang memiliki akses: **Siapa saja**. Salin tautan `…/exec`.
6. Gabungkan tautan dan kode tanpa spasi: `https://script.google.com/macros/s/…/exec#kode`. Inilah **kode sambungan**.

## Memakai di APK
Syarat: perangkat utama sudah menyimpan data bersama ke folder SIMAS Cadangan dan statusnya **Tersinkron**. Perangkat utama boleh memakai SIMAS Google Script (tujuan **Google Drive (Apps Script)**) atau aplikasi lain dengan tujuan **Kode sambungan sekolah**.

Di HP: buka SIMAS → **Sekolah sudah memakai SIMAS? Gabung ke data bersama** → tempel kode sambungan → isi kata sandi enkripsi → masuk dengan akun SIMAS masing-masing.

## Keamanan
- Siapa pun yang memegang kode sambungan dapat mengganti atau menimpa berkas di folder SIMAS Cadangan. Bagikan hanya ke guru dan petugas.
- Data yang disinkronkan tetap terkunci kata sandi enkripsi. Kirim kata sandi itu terpisah dari kode sambungan.
- Kode bocor atau ada guru keluar: jalankan fungsi **gantiKode**, lalu bagikan kode baru.
