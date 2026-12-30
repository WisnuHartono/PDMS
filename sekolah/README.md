# Jejak Tumbuh — Sistem Informasi Manajemen Administrasi Sekolah

Aplikasi administrasi sekolah untuk **PAUD, TK, SD, SMP, SMA/SMK** yang berjalan sebagai **aplikasi web** dan
**aplikasi Windows (.exe)** dari satu kode sumber.

## Fitur (MVP v0.1)

| Modul | Isi |
| --- | --- |
| Dashboard | Kartu widget yang bisa ditampilkan/disembunyikan: ringkasan sekolah, kehadiran siswa hari ini, tren kehadiran, kehadiran per kelas, kehadiran guru & pegawai, siswa per jenjang, kelengkapan nilai, ulang tahun |
| Peserta Didik | Identitas lengkap, orang tua/wali, riwayat masuk, mutasi/lulus, foto, impor & ekspor CSV |
| Guru & Pegawai | Guru, tenaga kependidikan, pegawai yayasan; NIP/NUPTK, status kepegawaian, mapel yang diampu |
| Buku Induk | Register buku induk (termasuk alumni & mutasi) dan lembar buku induk per siswa, siap cetak |
| Kelas / Rombel | Rombel per tahun ajaran, wali kelas, kurikulum per rombel, anggota kelas, kenaikan kelas otomatis |
| Mata Pelajaran & Ekskul | Mapel per jenjang dengan KKM/KKTP, elemen CP PAUD, daftar ekstrakurikuler |
| Absensi | Input harian siswa (H/S/I/A/T) per rombel dan guru/pegawai (termasuk jam masuk/pulang, cuti, dinas luar); rekap bulanan, cetak & CSV |
| Penilaian | Berbasis definisi kurikulum: **Kurikulum Merdeka** (sumatif per TP + SAS, deskripsi capaian otomatis), **K13** (pengetahuan, keterampilan, predikat A–D), **Merdeka PAUD** (capaian BB/MB/BSH/BSB + narasi), dan contoh **kurikulum internasional** (skala A*–U) |
| Rapor | Cetak rapor per siswa atau satu kelas sekaligus; ketidakhadiran otomatis dari absensi; catatan wali kelas, sikap/kokurikuler, ekskul, keputusan kenaikan |
| Prasarana (Sarpras) | Data tanah, bangunan, ruang; validasi ketentuan pengisian; klasifikasi kerusakan otomatis; pengajuan penambahan/perbaikan/penghapusan dengan matriks dokumen wajib (PDF ≤ 2 MB), daftar periksa, status verifikasi, pembatasan pengajuan aktif, realisasi, dan lembar pemeriksaan cetak |
| Administrasi Sekolah (v0.3) | 8 bidang: Anak Didik, Guru/Perangkat Pembelajaran, SDM & Humas, Umum/Kelembagaan, Kepala Sekolah, Keuangan, Sarana Prasarana, TU/Persuratan. Berisi 40 buku/register (SPMB, mutasi, catatan anekdot, pertumbuhan BB/TB, BK, prestasi, kalender pendidikan, ATP, prota/promes, modul ajar, jurnal mengajar, SK tugas, cuti, diklat, PKG, buku tamu, MoU, notulen, agenda, supervisi akademik, BKU dengan saldo berjalan per sumber dana, pajak, RKAS, pembayaran siswa + kuitansi, honor, inventaris + KIR, peminjaman, pemeliharaan, persediaan, surat masuk + lembar disposisi, surat keluar dengan nomor otomatis, surat keterangan siswa, register SK, daftar arsip) dan 37 dokumen wajib dengan masa berlaku dan lampiran PDF. Hak akses per bidang per jenis akun |
| Rapor PAUD | Capaian BB/MB/BSH/BSB dengan bintang, penyusun narasi otomatis per elemen, kelompok usia, dan tujuan pembelajaran (bisa memakai bank narasi sekolah), foto kegiatan per elemen, usia anak saat rapor, tabel BB/TB/lingkar kepala, refleksi guru dan orang tua |
| Cetak & simpan dokumen (v0.4) | Semua cetakan (rapor, buku induk, surat, register, laporan) dibuka dulu di pratinjau A4 dengan tombol Cetak, Simpan PDF (langsung ke file di aplikasi Windows; di browser lewat "Simpan sebagai PDF"), Simpan Word (.doc), dan Simpan ke Arsip digital (masuk ke Daftar Arsip bidang TU) |
| Data akademik lanjutan (v0.4) | Status hidup ayah/ibu kandung (wajib), NIK orang tua, jenis pendaftaran; guru dengan sertifikasi, tugas tambahan, dan beban kerja (JP) otomatis dari pembelajaran; jenis rombel Reguler, Praktik, Kelas Rangkap (rombel induk + anggota), PJJ, Keaksaraan (jenjang PKBM), Kebekerjaan Luar Negeri (satu mapel per rombel, 46 JP, Bahasa Asing ≥ 60%, Produktif + PJOK ≤ 40%, maks. 36 siswa) yang dibuka dengan penetapan sekolah; pembelajaran per rombel (mapel, guru, JP, SK mengajar); status sekolah, status operasional, akreditasi |
| Validasi Data (v0.4) | Validasi lokal Valid / Peringatan / Invalid (NPSN, NIK, NISN ganda, NIP/NUPTK, status hidup, siswa di dua rombel, ketentuan rombel khusus, prasarana, dokumen kedaluwarsa) dengan tombol Perbaiki, lencana jumlah invalid di menu, dan laporan cetak. Beranda menampilkan implementasi kurikulum (dihitung dari rombel) dan status validasi |
| Sarana & buku (v0.4) | Inventaris dengan kelompok alat (APE Sensori Motorik, Bermain Pembangunan, Bermain Peran, Bermain Keaksaraan, Bahan dari Lingkungan, APE Outdoor, dan kelompok umum) serta status kepemilikan; register Buku Teks & Pendamping. Register PIP berfungsi sebagai catatan internal |
| Pengaturan | Profil sekolah/yayasan & logo (kop surat), tahun ajaran & semester aktif, cadangan/pulihkan data (JSON), data contoh |

## Keamanan akun (v0.2)

| Lapisan | Implementasi |
| --- | --- |
| Kata sandi | Argon2id (m=64 MiB, t=3, p=1), cadangan PBKDF2-SHA-256 600.000 iterasi; kebijakan min. 12 karakter, 3 dari 4 jenis karakter |
| Data di perangkat | AES-256-GCM per dokumen (AAD `koleksi|id`), kunci data (DEK) acak dibungkus per akun dengan kunci turunan kata sandi |
| Verifikasi 2 langkah | TOTP RFC 6238 (Google/Microsoft Authenticator), anti-replay, dapat diwajibkan per jenis akun |
| Proteksi login | Kunci akun setelah 5 gagal (15 menit), logout otomatis saat idle, log aktivitas |
| Pemulihan | Kode pemulihan 25 karakter yang juga membungkus DEK |
| Cadangan | Berkas cadangan terenkripsi dengan kata sandi cadangan (Argon2id + AES-GCM) |

Jenis akun bawaan: Administrator, Kepala Sekolah, Operator, Wali Kelas, Guru, Sarpras. Jenis akun baru bisa dibuat dengan hak akses per menu.

## Arsitektur

```
sekolah/
├─ src/
│  ├─ types.ts        Model data (Siswa, Pegawai, Rombel, Mapel, Absensi, LembarNilai, CatatanRapor, …)
│  ├─ db.ts           Interface Backend + adaptor IndexedDB (lokal)
│  ├─ store.ts        State di memori + hook React; cadangan/pulihkan
│  ├─ curricula.ts    Definisi kurikulum (komponen nilai, rumus, kolom rapor) — titik perluasan kurikulum
│  ├─ rapor.tsx       Penyusunan & dokumen cetak rapor
│  ├─ print.tsx       Kop surat, tanda tangan, rekap absensi bulanan
│  ├─ App.tsx         Kerangka: top bar, sidebar ikon, tab halaman
│  └─ pages/          Halaman per modul
├─ electron/main.cjs  Pembungkus desktop (Windows .exe)
└─ tests/             Uji unit (vitest)
```

- **Frontend:** React 18 + TypeScript + Vite, tanpa pustaka UI eksternal (ikon & grafik SVG sendiri).
- **Penyimpanan:** IndexedDB di perangkat (browser atau aplikasi Windows) sehingga bisa dipakai **offline**.
  Semua akses data lewat interface `Backend`, sehingga tahap berikutnya dapat menambah adaptor server
  (mis. REST API + PostgreSQL) untuk pemakaian **multi-pengguna** tanpa mengubah halaman.
- **Desktop:** Electron memuat hasil build lewat protokol `app://` (data tersimpan di profil aplikasi).
- **Kurikulum:** setiap kurikulum adalah objek `Kurikulum` (komponen nilai, rumus nilai akhir/predikat/deskripsi,
  kolom rapor, isian non-mapel, judul rapor). Menambah kurikulum luar negeri (Cambridge, IB, dll.) cukup dengan
  menambah satu definisi di `src/curricula.ts`, lalu memilihnya pada rombel.

## Menjalankan

```bash
cd sekolah
npm install
npm run dev          # mode pengembangan web: http://localhost:5173
npm test             # uji unit
npm run build        # build web statis ke dist/ (bisa di-host di server mana pun)
npm run electron:dev # jalankan sebagai aplikasi desktop
npm run dist:win     # buat installer & portable .exe (jalankan di Windows)
```

File **.exe** juga dibuat otomatis oleh GitHub Actions (workflow *Jejak Tumbuh*, job `windows-exe`) dan bisa
diunduh dari tab **Actions → artifact `simas-windows`**.

## Rencana iterasi berikutnya

1. Login & peran pengguna (admin, operator, wali kelas, guru mapel) dengan hak akses per modul.
2. Server multi-pengguna (REST API + database) dan sinkronisasi dari aplikasi Windows.
3. Impor/ekspor data (CSV/Excel) dan impor nilai dari Excel.
4. Absensi QR code / kartu siswa, notifikasi ke orang tua.
5. Modul tambahan: mutasi, kelulusan & SKL, jadwal pelajaran, keuangan/SPP yayasan.
6. Template rapor yang bisa diatur (logo dinas, ukuran F4, bahasa Inggris/bilingual).

## Integrasi AI untuk narasi rapor

Pengaturan → **Integrasi AI**: pilih penyedia (Anthropic, Google Gemini, OpenAI, atau yang kompatibel OpenAI seperti OpenRouter/Ollama), isi kunci API, model, dan gaya narasi.

- Tombol **Narasi AI** muncul di Penilaian (per baris dan massal untuk baris kosong) dan **Susun catatan dengan AI** di Catatan Rapor.
- Kategori ketuntasan dihitung lokal terhadap KKM/KKTP sehingga narasi selaras dengan nilai; AI hanya merangkai kalimat.
- Nama murid tidak dikirim (penanda `{NAMA}` diisi kembali di perangkat); NIPD/NIK tidak pernah dikirim.
- Aplikasi Windows memanggil API lewat proses utama (tanpa batasan CORS); versi web bergantung pada izin CORS penyedia.
- Opsi **Humanize** (aktif secara default): narasi ditulis dengan gaya guru yang alami, kalimat bervariasi, pembuka berbeda per murid, tanpa frasa klise; sisa tanda pisah panjang dan kata klise dibersihkan otomatis.

## Tampilan

- **Pengaturan → Tampilan & Logo**: ukuran, bentuk, latar, bingkai, bayangan, zoom dan geser logo di header, serta ukuran nama dan baris legalitas, dengan pratinjau langsung.
- Dashboard: sapaan, ringkasan prioritas (rombel belum diabsen, nilai belum lengkap, data invalid), aksi cepat, angka berhitung, dan animasi halus (mengikuti pengaturan "kurangi gerak" browser). Pintasan **Ctrl K** untuk pencarian cepat.

## Asesmen siswa

Menu **Asesmen Siswa** (grup Penilaian): instrumen berrubrik skala 1–4 (Sikap & Karakter, Profil Pelajar Pancasila, Keterampilan/Proyek, Observasi Perkembangan Anak, Diagnostik Awal) plus instrumen buatan sendiri.

- **Panduan**: tiap aspek menampilkan deskriptor level 1–4 yang jelas; guru memilih dan menulis bukti observasi. **Isian cepat**: matriks siswa × aspek.
- **Dapat dipertanggungjawabkan**: skor 1 dan 4 wajib berbukti, penilai dan tanggal tercatat, riwayat perubahan tersimpan, dan asesmen yang sudah **dikunci** hanya dapat dibuka oleh Administrator/Kepala Sekolah.
- **Rapor**: hanya asesmen terkunci yang dicetak sebagai lampiran (aspek, capaian, deskripsi, bukti, penilai, tanggal) dan ikut menjadi bahan catatan wali kelas AI.

## Inventaris: QR/barcode, label, dan stok opname

Administrasi → Perlengkapan/Sarpras → **Buku Inventaris Barang**:

- Setiap barang mendapat **No. inventaris** otomatis (`KODE-INV-001`, urut aman terhadap data yang dihapus).
- **Label QR / barcode**: pilih barang (semua, per ruang, atau yang belum bernomor), ukuran 50×30 sampai 100×60 mm, isi QR / Barcode Code 128 / keduanya, warna, logo, lokasi, tahun, kondisi, dan opsi satu label per unit. Cetak atau simpan PDF.
- **Stok opname**: pindai QR dengan kamera, pemindai USB (keyboard), atau ketik nomor. Barang yang belum ditemukan, ditemukan di ruang lain, dan kondisi temuan tercatat; hasil tersimpan di Riwayat dan dapat dicetak sebagai **Berita Acara Stok Opname**; kondisi di buku inventaris dapat diperbarui otomatis.
- Encoder Code 128 diverifikasi terhadap pustaka acuan dan QR diuji baca ulang (jsQR) pada tes otomatis.

- **Huruf**: Pengaturan → Tampilan & Logo memuat jenis, ukuran dasar, dan jarak baris huruf dokumen cetak (seragam di rapor, buku induk, surat, administrasi) serta jenis dan ukuran huruf aplikasi.
