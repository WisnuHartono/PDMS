// Bank catatan wali kelas untuk semua jenjang. Isinya diambil dari data rapor: rata-rata, mapel tertinggi dan terendah,
// kehadiran, ekstrakurikuler, dan capaian PAUD. Hal yang tidak tercatat tidak disebut.
import { gabung, pilihTetap, sebutNama } from './bahasaRapor'
import { faseDari, type Fase, type Tingkat } from './bankMapel'
import { tingkatDari } from './deskripsiRapor'

export interface DataCatatan {
  nama: string
  jenjang: string
  mapel: { nama: string; nilai?: number; kkm: number }[]
  /** kode capaian PAUD per elemen: BB, MB, BSH, BSB */
  capaian?: { nama: string; kode: string }[]
  hadir: { sakit: number; izin: number; alpa: number; /** jumlah hari hadir yang tercatat */ masuk?: number }
  ekskul?: { nama: string; predikat: string }[]
  benih: string
  variasi?: number
}

export const PEMBUKA_WALI: Record<Tingkat, string[]> = {
  5: ['Hasil belajar {nama} semester ini sangat baik.', '{nama} menutup semester ini dengan nilai yang sangat baik.', 'Rata-rata nilai {nama} semester ini jauh di atas batas ketuntasan.', 'Selamat kepada {nama} atas hasil belajar yang sangat baik.'],
  4: ['Hasil belajar {nama} semester ini baik.', '{nama} menyelesaikan semester ini dengan nilai yang baik.', 'Secara umum, {nama} memahami pelajaran semester ini dengan baik.', 'Selamat kepada {nama} atas hasil belajar yang baik.'],
  3: ['{nama} sudah menuntaskan pelajaran semester ini dengan hasil cukup.', 'Hasil belajar {nama} semester ini cukup dan masih dapat naik.', 'Rata-rata nilai {nama} sudah mencapai batas ketuntasan.', '{nama} melewati semester ini dengan hasil yang cukup.'],
  2: ['Hasil belajar {nama} semester ini masih sedikit di bawah batas ketuntasan.', '{nama} masih memerlukan bimbingan di beberapa pelajaran.', 'Rata-rata nilai {nama} belum mencapai batas ketuntasan, tetapi sudah dekat.', 'Semester ini belum mudah bagi {nama}, dan beberapa pelajaran perlu diulang.'],
  1: ['{nama} memerlukan pendampingan belajar yang lebih banyak.', 'Hasil belajar {nama} semester ini masih jauh dari batas ketuntasan.', 'Banyak pelajaran semester ini yang masih sulit bagi {nama}.', '{nama} perlu mengulang beberapa pelajaran dasar bersama guru.'],
}
const TINGGI = ['Nilai tertingginya ada di {a}.', 'Pelajaran yang paling dikuasai adalah {a}.', '{nama} paling menonjol di {a}.', 'Hasil terbaiknya diperoleh di {a}.']
const RENDAH = ['Pelajaran yang perlu didahulukan untuk remedial adalah {b}.', '{nama} masih perlu mengejar ketuntasan di {b}.', 'Perhatian lebih diperlukan di {b}, karena nilainya belum tuntas.', 'Yang belum tuntas adalah {b}.']
const DUA = ['Nilai tertingginya ada di {a}, sedangkan {b} masih bisa ditingkatkan.', '{nama} paling kuat di {a} dan dapat menambah latihan di {b}.', 'Pelajaran yang paling dikuasai adalah {a}, sementara nilai terendahnya ada di {b}.', 'Setelah hasil baik di {a}, latihan berikutnya dapat diarahkan ke {b}.']
const HADIR_PENUH = ['Selama semester ini tidak ada ketidakhadiran yang tercatat.', 'Kehadirannya penuh sepanjang semester.', '{nama} hadir setiap hari sekolah yang tercatat.']
const ALPA = ['Ada {x} hari tanpa keterangan, dan ini perlu dibicarakan bersama.', 'Tercatat {x} hari tanpa keterangan, jadi kehadirannya perlu diperhatikan.', 'Mohon kabari sekolah bila {nama} berhalangan, karena ada {x} hari tanpa keterangan.']
const SAKIT = ['Tercatat {x} hari sakit, jadi kesehatannya perlu dijaga.', '{nama} tidak masuk {x} hari karena sakit, sehingga beberapa materi mungkin perlu dikejar.', 'Karena {x} hari sakit, materi yang tertinggal sebaiknya diperiksa kembali.']
const EKSKUL = ['Di kegiatan {e}, hasilnya {p}.', '{nama} juga mengikuti {e} dengan predikat {p}.', 'Kegiatan {e} diikuti dengan predikat {p}.']
export const PENUTUP_WALI: Record<Fase, [string[], string[]]> = {
  sd: [['Tetap rajin membaca dan jangan ragu bertanya.', 'Pertahankan kebiasaan belajarnya, dan sisihkan waktu untuk bermain.', 'Terima kasih kepada orang tua yang mendampingi belajar di rumah.', 'Ibu dan Bapak guru senang melihat hasil ini.'], ['Belajar sebentar setiap hari bersama orang tua akan sangat membantu.', 'Mari kita dampingi pelan-pelan, mulai dari pelajaran yang paling mudah.', 'Orang tua dapat menghubungi wali kelas untuk menyusun jadwal belajar di rumah.', 'Jangan berkecil hati, kita belajar lagi bersama.']],
  smp: [['Pertahankan cara belajar yang sudah berjalan.', 'Cobalah target yang sedikit lebih tinggi untuk pelajaran yang disukai.', 'Bagikan cara belajarmu kepada teman yang membutuhkan.', 'Jaga waktu istirahat dan tetap teratur belajar.'], ['Buat jadwal belajar yang tetap dan manfaatkan waktu remedial.', 'Tanyakan bagian yang belum jelas sejak awal, tanpa menunggu ujian.', 'Wali kelas siap membantu menyusun rencana belajar bersama orang tua.', 'Mulailah dari satu pelajaran dulu, lalu lanjutkan ke yang lain.']],
  sma: [['Pertahankan, dan mulai kaitkan hasil ini dengan rencana studi.', 'Cobalah mendalami bidang yang paling diminati lewat bacaan atau lomba.', 'Hasil ini menjadi modal yang baik untuk pilihan studi berikutnya.', 'Jaga keseimbangan antara belajar, kegiatan, dan istirahat.'], ['Susun urutan pelajaran yang harus dikejar dan bahas dengan guru mapel.', 'Manfaatkan jam konsultasi guru, terutama untuk konsep yang belum dipahami.', 'Kurangi belajar mendadak dan ganti dengan latihan singkat setiap hari.', 'Diskusikan rencana belajar dengan wali kelas dan orang tua.']],
  smk: [['Pertahankan, dan kumpulkan hasil praktik terbaik dalam portofolio.', 'Hasil ini menjadi bekal yang baik untuk praktik kerja.', 'Cobalah uji sertifikasi atau lomba keterampilan bila ada kesempatan.', 'Jaga ketelitian dan kebiasaan bekerja dengan aman.'], ['Manfaatkan waktu praktik tambahan dan jangan ragu meminta contoh ulang.', 'Tuntaskan kompetensi dasar lebih dulu sebelum praktik kerja.', 'Susun jadwal remedial bersama guru produktif dan wali kelas.', 'Catat kesulitan setiap kali praktik agar mudah dibahas dengan guru.']],
  pkbm: [['Pertahankan, dan lanjutkan modul berikutnya sesuai jadwal.', 'Hasil ini baik, apalagi bila belajar dilakukan di sela kegiatan lain.', 'Keterampilan yang dipelajari dapat mulai diterapkan dalam pekerjaan atau usaha.', 'Tetap hadir di tutorial agar kemajuan ini terjaga.'], ['Sampaikan kendala waktu belajar kepada tutor agar jadwal dapat disesuaikan.', 'Selesaikan modul sedikit demi sedikit, mulai dari bagian yang tertinggal.', 'Tutor siap membantu pada jam tutorial atau lewat pesan.', 'Pilih waktu belajar yang tetap, walaupun hanya sebentar.']],
}
export const PAUD_WALI = {
  baik: ['{nama} berkembang baik semester ini, terutama pada {a}.', 'Semester ini perkembangan {nama} paling terlihat pada {a}.', 'Perkembangan {nama} pada {a} sudah baik.', 'Hal yang paling menonjol dari {nama} semester ini adalah {a}.'],
  mulai: ['Untuk {b}, {nama} masih perlu ditemani dan dibiasakan.', 'Pendampingan masih diperlukan pada {b}.', 'Kegiatan bermain di rumah dapat diarahkan pada {b}.', 'Perkembangan pada {b} masih berjalan bertahap.'],
  tutup: ['Terima kasih kepada Ayah dan Bunda yang mendampingi {nama} di rumah.', 'Ayah dan Bunda dapat membacakan buku sebelum tidur setiap malam.', 'Ajak {nama} bercerita tentang kegiatannya setiap pulang sekolah.', 'Beri {nama} kesempatan mengerjakan hal kecil sendiri, misalnya merapikan mainan.', 'Bermain bersama tanpa gawai setengah jam sehari sudah sangat berarti.'],
}

/** Susun catatan wali kelas; teks kosong bila belum ada nilai atau capaian. */
export function buatCatatanWali(d: DataCatatan): string {
  const v = d.variasi ?? 0, ambil = (bagian: string, xs: string[]) => pilihTetap(xs, `${d.benih}|wali|${bagian}`, v), k: string[] = []
  const isi = (t: string, x: Record<string, string>) => t.replace(/\{([abxep])\}/g, (s, c: string) => x[c] ?? s)
  const cap = (d.capaian ?? []).filter((c) => c.kode)
  if (cap.length) {
    const urut = ['BB', 'MB', 'BSH', 'BSB'], tinggi = Math.max(...cap.map((c) => urut.indexOf(c.kode)))
    const a = cap.filter((c) => urut.indexOf(c.kode) === tinggi && tinggi >= 2).slice(0, 2).map((c) => c.nama), b = cap.filter((c) => urut.indexOf(c.kode) < 2).slice(0, 2).map((c) => c.nama)
    if (a.length) k.push(isi(ambil('baik', PAUD_WALI.baik), { a: gabung(a) }))
    if (b.length) k.push(isi(ambil('mulai', PAUD_WALI.mulai), { b: gabung(b) }))
  } else {
    const n = d.mapel.filter((m): m is { nama: string; nilai: number; kkm: number } => m.nilai !== undefined).sort((x, y) => y.nilai - x.nilai)
    if (!n.length) return ''
    const rata = (f: (m: (typeof n)[number]) => number) => n.reduce((s, m) => s + f(m), 0) / n.length
    const tk = tingkatDari(rata((m) => m.nilai), rata((m) => m.kkm)), belum = n.filter((m) => m.nilai < m.kkm).reverse(), a = n[0].nilai >= n[0].kkm ? n[0].nama : ''
    k.push(ambil('buka', PEMBUKA_WALI[tk]))
    if (belum.length) { if (a) k.push(isi(ambil('tinggi', TINGGI), { a })); k.push(isi(ambil('rendah', RENDAH), { b: gabung(belum.slice(0, 3).map((m) => m.nama)) })) }
    else if (n.length > 1 && n[0].nilai > n[n.length - 1].nilai) k.push(isi(ambil('dua', DUA), { a, b: n[n.length - 1].nama }))
  }
  const { sakit, izin, alpa, masuk } = d.hadir
  if (alpa > 0) k.push(isi(ambil('alpa', ALPA), { x: String(alpa) }))
  else if (sakit >= 3) k.push(isi(ambil('sakit', SAKIT), { x: String(sakit) }))
  else if (masuk && !sakit && !izin) k.push(ambil('hadir', HADIR_PENUH))
  const e = (d.ekskul ?? []).find((x) => x.nama && /baik/i.test(x.predikat))
  if (e) k.push(isi(ambil('ekskul', EKSKUL), { e: e.nama, p: e.predikat.toLowerCase() }))
  const perlu = d.mapel.some((m) => m.nilai !== undefined && m.nilai < m.kkm)
  k.push(cap.length ? ambil('tutup', PAUD_WALI.tutup) : ambil('tutup', PENUTUP_WALI[faseDari(d.jenjang)][perlu ? 1 : 0]))
  return sebutNama(k.join(' '), d.nama)
}
