// Asesmen siswa berbasis rubrik: panduan (deskriptor per level) + isian guru, dengan jejak penilai dan kunci data.
import type { Arsip, Jenjang, Rombel } from './types'

export interface Aspek { key: string; label: string; perilaku: string; level?: [string, string, string, string] }
export interface Instrumen { id: string; nama: string; ket: string; untuk: string; aspek: Aspek[]; kustom?: boolean
  /** Kosong berarti berlaku untuk semua jenjang/tingkat. */
  jenjang?: Jenjang[]; tingkat?: string[]
  /** Label skor 1-4 bila berbeda dari SKALA. */
  skala?: [string, string, string, string]
  /** Hasil akhir Kompeten bila semua aspek minimal 3. */
  kompeten?: boolean
  /** Asesmen formatif: dipakai untuk merancang pembelajaran, tidak dicetak di rapor. */
  tanpaRapor?: boolean
  /** Versi lama: hanya tampil pada kelas yang sudah memiliki datanya. */
  lama?: boolean }
export interface Riwayat { t: string; oleh: string; aspek: string; dari?: number; ke?: number }
export interface Rekam { skor: Record<string, number>; bukti: Record<string, string>; umum: string; penilai?: string; tanggal?: string; final: boolean; riwayat: Riwayat[] }

export const SKALA: { n: 1 | 2 | 3 | 4; label: string }[] = [
  { n: 1, label: 'Perlu Bimbingan' }, { n: 2, label: 'Cukup' }, { n: 3, label: 'Baik' }, { n: 4, label: 'Sangat Baik' },
]
export const skalaDari = (i?: Instrumen): typeof SKALA => (i?.skala ? SKALA.map((s) => ({ n: s.n, label: i.skala![s.n - 1] })) : SKALA)
export const labelSkor = (n?: number, i?: Instrumen) => skalaDari(i).find((s) => s.n === n)?.label ?? '-'

/** Deskriptor level untuk satu aspek: eksplisit bila diisi, jika tidak disusun dari perilaku yang diamati. */
export function deskriptor(a: Aspek, n: 1 | 2 | 3 | 4): string {
  const l = a.level?.[n - 1]?.trim()
  if (l) return l
  const p = a.perilaku.trim().replace(/\.$/, '')
  return [
    `Belum tampak ${p}; perlu bimbingan intensif.`,
    `Mulai ${p}, tetapi masih perlu pembiasaan dan pengingat.`,
    `Sering ${p}, sesekali masih perlu diingatkan.`,
    `Konsisten ${p} atas kemauan sendiri dan menjadi teladan bagi teman.`,
  ][n - 1]
}

const A = (key: string, label: string, perilaku: string): Aspek => ({ key, label, perilaku })
/** Aspek anak usia dini: rubrik menggambarkan perkembangan, bukan kekurangan anak. */
const P = (key: string, label: string, perilaku: string): Aspek => ({ key, label, perilaku, level: [
  `Anak mulai diperkenalkan untuk ${perilaku}, dengan pendampingan penuh.`, `Anak mulai dapat ${perilaku} bila diberi contoh atau diingatkan.`,
  `Anak dapat ${perilaku} secara mandiri sesuai tahap usianya.`, `Anak terbiasa ${perilaku}, juga pada situasi baru, dan membantu temannya.`] })
const DASMEN: Jenjang[] = ['SD', 'SMP', 'SMA', 'SMK', 'PKBM']
const KEAKSARAAN = ['Keaksaraan Dasar', 'Keaksaraan Lanjutan']

export const INSTRUMEN_BAWAAN: Instrumen[] = [
  { id: 'sikap', nama: 'Sikap & Karakter', ket: 'Observasi perilaku harian selama semester', untuk: 'SD sampai SMA/SMK dan kesetaraan', jenjang: DASMEN, aspek: [
    A('religius', 'Religius', 'menjalankan ibadah dan berdoa sesuai agamanya serta menghormati pemeluk agama lain'),
    A('jujur', 'Jujur', 'berkata dan bertindak apa adanya, tidak menyontek atau mengambil milik orang lain'),
    A('disiplin', 'Disiplin', 'datang tepat waktu dan menaati tata tertib kelas dan sekolah'),
    A('tanggungjawab', 'Tanggung jawab', 'menyelesaikan tugas tepat waktu dan mengakui kesalahan yang dibuat'),
    A('santun', 'Santun', 'bertutur kata dan bersikap sopan kepada guru, teman, dan warga sekolah'),
    A('peduli', 'Peduli', 'peduli terhadap teman yang membutuhkan dan menjaga kebersihan lingkungan'),
    A('gotong', 'Gotong royong', 'bekerja sama dan berbagi tugas dalam kegiatan kelompok'),
    A('percaya', 'Percaya diri', 'berani menyampaikan pendapat dan mencoba hal baru'),
  ] },
  { id: 'dpl', nama: 'Dimensi Profil Lulusan', ket: 'Delapan dimensi; diamati melalui pembelajaran dan kokurikuler', untuk: 'SD sampai SMA/SMK dan kesetaraan', jenjang: DASMEN, aspek: [
    A('iman', 'Keimanan dan ketakwaan terhadap Tuhan YME', 'menerapkan nilai keimanan dan akhlak mulia dalam kegiatan sehari-hari'),
    A('kewargaan', 'Kewargaan', 'menghargai keberagaman, menaati aturan, dan peduli pada lingkungan sekitar'),
    A('bernalar', 'Penalaran kritis', 'mengajukan pertanyaan, menganalisis informasi, dan mengambil keputusan berdasar alasan'),
    A('kreatif', 'Kreativitas', 'menghasilkan gagasan dan karya yang orisinal serta bermakna'),
    A('kolaborasi', 'Kolaborasi', 'bekerja sama, berbagi peran, dan menghargai pendapat teman'),
    A('mandiri', 'Kemandirian', 'bertanggung jawab atas proses belajarnya dan mengatur diri sendiri'),
    A('sehat', 'Kesehatan', 'menjaga kebersihan, kebugaran, dan keseimbangan kegiatan sehari-hari'),
    A('komunikasi', 'Komunikasi', 'menyampaikan gagasan dengan jelas dan menyimak orang lain'),
  ] },
  // Dipertahankan agar asesmen lama tetap terbaca dan tercetak seperti semula.
  { id: 'p3', nama: 'Profil Pelajar Pancasila', ket: 'Versi lama, enam dimensi', untuk: 'Data lama', lama: true, aspek: [
    A('iman', 'Beriman, bertakwa kepada Tuhan YME, dan berakhlak mulia', 'menerapkan nilai keimanan dan akhlak mulia dalam kegiatan sehari-hari'),
    A('bhineka', 'Berkebinekaan global', 'menghargai perbedaan budaya dan berinteraksi dengan terbuka'),
    A('gotongroyong', 'Bergotong royong', 'berkolaborasi, peduli, dan berbagi dalam mencapai tujuan bersama'),
    A('mandiri', 'Mandiri', 'bertanggung jawab atas proses belajarnya dan mengatur diri sendiri'),
    A('bernalar', 'Bernalar kritis', 'mengajukan pertanyaan, menganalisis informasi, dan mengambil keputusan berdasar alasan'),
    A('kreatif', 'Kreatif', 'menghasilkan gagasan dan karya yang orisinal serta bermakna'),
  ] },
  { id: 'proyek', nama: 'Keterampilan / Proyek', ket: 'Rubrik penilaian kinerja, praktik, atau projek', untuk: 'SD sampai SMA/SMK dan kesetaraan', jenjang: DASMEN, aspek: [
    A('rencana', 'Perencanaan', 'menyusun rencana kerja dan menyiapkan alat serta bahan dengan runtut'),
    A('laksana', 'Pelaksanaan', 'melaksanakan langkah kerja dengan benar, aman, dan mandiri'),
    A('hasil', 'Hasil karya', 'menghasilkan karya yang sesuai kriteria dan rapi'),
    A('komunikasi', 'Presentasi', 'mempresentasikan karya dengan jelas dan percaya diri'),
    A('kolaborasi', 'Kolaborasi', 'berkontribusi dan menghargai pendapat anggota kelompok'),
  ] },
  { id: 'fondasi', nama: 'Perkembangan Anak Fase Fondasi', ket: 'Tiga elemen capaian pembelajaran, diamati lewat bermain, catatan anekdot, dan hasil karya', untuk: 'PAUD · TK', jenjang: ['PAUD', 'TK'], skala: ['Mulai muncul', 'Berkembang', 'Sesuai harapan', 'Sangat berkembang'], aspek: [
    P('ibadah', 'Nilai Agama dan Budi Pekerti: ibadah dan akhlak', 'berdoa, mengenal ibadah agamanya, dan berperilaku baik kepada sesama'),
    P('rawat', 'Nilai Agama dan Budi Pekerti: merawat diri dan alam', 'menjaga kebersihan dan keselamatan diri serta merawat makhluk hidup di sekitarnya'),
    P('emosi', 'Jati Diri: emosi dan sosial', 'mengenali dan mengelola perasaannya serta bermain bersama teman'),
    P('identitas', 'Jati Diri: mengenal diri dan lingkungan', 'mengenal dirinya, keluarga, aturan, dan budaya di sekitarnya dengan rasa bangga'),
    P('gerak', 'Jati Diri: gerak dan motorik', 'menggunakan gerak tubuh dan jari tangan untuk bermain dan berkarya'),
    P('literasi', 'Literasi', 'menyimak, mengungkapkan gagasan, dan menunjukkan minat pada buku, gambar, serta tulisan'),
    P('matematika', 'Matematika', 'mengenal pola, bentuk, ukuran, dan jumlah melalui benda nyata'),
    P('sains', 'Sains, teknologi, dan rekayasa', 'bertanya, mencoba, membuat sesuatu, dan memecahkan masalah sederhana'),
    P('seni', 'Seni', 'mengekspresikan diri melalui gambar, musik, gerak, atau peran'),
  ] },
  { id: 'pkl', nama: 'Praktik Kerja Lapangan (PKL)', ket: 'Dinilai pembimbing sekolah bersama pembimbing dunia kerja', untuk: 'SMK kelas XI dan XII', jenjang: ['SMK'], tingkat: ['11', '12', '13'], aspek: [
    A('softskill', 'Soft skills dan budaya kerja', 'bekerja jujur, disiplin, tanggung jawab, dan santun sesuai budaya kerja di tempat PKL'),
    A('k3lh', 'Norma, POS, dan K3LH', 'menerapkan prosedur operasional standar serta keselamatan, kesehatan kerja, dan lingkungan hidup'),
    A('teknis', 'Kompetensi teknis', 'menerapkan kompetensi teknis yang dipelajari di sekolah dan yang baru dipelajari di tempat kerja'),
    A('bisnis', 'Alur bisnis dan kewirausahaan', 'menjelaskan alur kerja usaha di tempat PKL dan menemukan peluang wirausaha'),
    A('laporan', 'Jurnal dan laporan', 'mengisi jurnal kegiatan serta menyusun dan menyajikan laporan PKL dengan runtut'),
  ] },
  { id: 'ukk', nama: 'Uji Kompetensi Keahlian (Latihan)', ket: 'Lembar persiapan UKK; hasil resmi ditetapkan penguji atau LSP', untuk: 'SMK kelas XII', jenjang: ['SMK'], tingkat: ['12', '13'], kompeten: true, aspek: [
    A('persiapan', 'Persiapan kerja', 'menyiapkan alat, bahan, dan alat pelindung diri sesuai kebutuhan pekerjaan'),
    A('proses', 'Proses kerja', 'mengerjakan langkah kerja secara sistematis sesuai prosedur'),
    A('hasil', 'Hasil kerja', 'menghasilkan produk atau layanan yang memenuhi spesifikasi'),
    A('sikap', 'Sikap kerja', 'bekerja teliti, aman, dan bertanggung jawab'),
    A('waktu', 'Waktu', 'menyelesaikan pekerjaan dalam waktu yang ditentukan'),
  ] },
  { id: 'aksara', nama: 'Penilaian Keaksaraan', ket: 'Kemampuan dasar warga belajar pendidikan keaksaraan', untuk: 'PKBM keaksaraan', jenjang: ['PKBM'], tingkat: KEAKSARAAN, aspek: [
    A('membaca', 'Membaca', 'membaca kata dan kalimat sederhana dalam kehidupan sehari-hari serta memahami isinya'),
    A('menulis', 'Menulis', 'menulis identitas diri, kata, dan kalimat sederhana dengan jelas'),
    A('berhitung', 'Berhitung', 'membilang dan melakukan perhitungan sederhana, misalnya saat memakai uang'),
    A('komunikasi', 'Komunikasi dan penerapan', 'menyampaikan informasi dalam bahasa Indonesia dan menerapkan keaksaraan untuk kebutuhan sehari-hari'),
  ] },
  { id: 'paud', nama: 'Observasi Perkembangan Anak', ket: 'Versi lama, enam aspek perkembangan', untuk: 'Data lama', lama: true, aspek: [
    A('agama', 'Nilai agama dan moral', 'berdoa, menirukan ibadah sederhana, dan berperilaku baik'),
    A('motorik', 'Fisik motorik', 'mengendalikan gerak tubuh dan menggunakan tangan untuk berkarya'),
    A('kognitif', 'Kognitif', 'mengenal warna, bentuk, bilangan, dan memecahkan masalah sederhana'),
    A('bahasa', 'Bahasa', 'memahami pesan dan mengungkapkan keinginan dengan kata-kata'),
    A('sosem', 'Sosial emosional', 'mengelola emosi, bermain bersama, dan menaati aturan'),
    A('seni', 'Seni', 'mengekspresikan diri melalui gambar, musik, dan gerak'),
  ] },
  { id: 'diagnostik', nama: 'Asesmen Awal', ket: 'Formatif: memetakan kesiapan belajar untuk merancang pembelajaran, tidak masuk rapor', untuk: 'SD sampai SMA/SMK dan kesetaraan', jenjang: DASMEN, tanpaRapor: true, aspek: [
    A('literasi', 'Literasi', 'membaca dan memahami teks sesuai tingkat kelasnya'),
    A('numerasi', 'Numerasi', 'memahami bilangan dan memecahkan soal berhitung sesuai tingkat kelasnya'),
    A('kesiapan', 'Kesiapan belajar', 'fokus, membawa perlengkapan, dan mengikuti instruksi guru'),
  ] },
]

/** Instrumen yang sesuai jenjang dan tingkat kelas; butir pertama menjadi pilihan awal. */
export function instrumenUntuk(insts: Instrumen[], r: Pick<Rombel, 'jenjang' | 'tingkat' | 'kurikulumId'>, adaData: (id: string) => boolean = () => false): Instrumen[] {
  const utama = r.jenjang === 'PAUD' || r.jenjang === 'TK' ? 'fondasi' : KEAKSARAAN.includes(r.tingkat) ? 'aksara' : r.kurikulumId.startsWith('merdeka') ? 'dpl' : 'sikap'
  return insts.filter((i) => adaData(i.id) || (!i.lama && (!i.jenjang || i.jenjang.includes(r.jenjang)) && (!i.tingkat || i.tingkat.includes(r.tingkat)))).sort((a, b) => Number(b.id === utama) - Number(a.id === utama))
}
export const adaRekam = (arsip: Arsip[], r: Pick<Rombel, 'id'>, sem: number) => (id: string) => arsip.some((a) => a.register === REG_ASESMEN && a.data.rombel === r.id && a.data.sem === sem && a.data.instrumen === id)

/** Ketentuan penilaian yang perlu diketahui guru, ringkas per jenjang. */
export function ketentuanAsesmen(r: Pick<Rombel, 'jenjang' | 'tingkat' | 'kurikulumId'>): string[] {
  const umum = ['Asesmen formatif (awal dan selama pembelajaran) dipakai untuk memperbaiki pembelajaran, bukan untuk menentukan nilai rapor. Asesmen sumatif menjadi dasar rapor.', 'Hasil belajar dibandingkan dengan kriteria ketercapaian tujuan pembelajaran (KKTP). Kriteria kenaikan kelas dan kelulusan ditetapkan satuan pendidikan.']
  if (r.jenjang === 'PAUD' || r.jenjang === 'TK') return ['Penilaian berupa pengamatan, catatan anekdot, hasil karya, dan foto berseri. Tidak ada tes, angka, atau peringkat.', 'Laporan ditulis naratif per elemen capaian dan memuat pertumbuhan anak (berat badan, tinggi badan, lingkar kepala).']
  if (r.kurikulumId === 'k13') return ['Kurikulum 2013 menilai sikap, pengetahuan, dan keterampilan secara terpisah.', 'Kurikulum 2013 sedang dalam masa peralihan. Pastikan jadwal pindah ke Kurikulum Merdeka kepada dinas pendidikan setempat.']
  if (r.jenjang === 'SMK') return [...umum, 'PKL dinilai pembimbing sekolah bersama pembimbing dunia kerja. UKK untuk kelas XII; hasil resminya ditetapkan penguji atau LSP.']
  if (KEAKSARAAN.includes(r.tingkat)) return ['Penilaian keaksaraan mencakup membaca, menulis, berhitung, dan komunikasi dalam kehidupan sehari-hari.']
  return umum
}

const REG_INSTRUMEN = 'asesmen-instrumen'
export const REG_ASESMEN = 'asesmen'

export function instrumenKustom(arsip: Arsip[]): Instrumen[] {
  return arsip.filter((a) => a.register === REG_INSTRUMEN).map((a) => {
    let aspek: Aspek[] = []
    try { aspek = JSON.parse(String(a.data.aspek ?? '[]')) } catch { /* abaikan */ }
    return { id: a.id, nama: String(a.data.nama ?? 'Instrumen'), ket: String(a.data.ket ?? ''), untuk: 'Kustom', aspek, kustom: true }
  })
}
export const semuaInstrumen = (arsip: Arsip[]) => [...INSTRUMEN_BAWAAN, ...instrumenKustom(arsip)]
export function simpanInstrumen(i: Instrumen, lama?: Arsip, oleh?: string): Arsip {
  const now = new Date().toISOString()
  return { id: i.id, register: REG_INSTRUMEN, data: { nama: i.nama, ket: i.ket, aspek: JSON.stringify(i.aspek) }, dibuat: lama?.dibuat ?? now, diubah: now, oleh }
}

export const idRekam = (ta: string, sem: number, instrumenId: string, siswaId: string) => `asm|${ta}|${sem}|${instrumenId}|${siswaId}`
export const REKAM_KOSONG = (): Rekam => ({ skor: {}, bukti: {}, umum: '', final: false, riwayat: [] })

const json = <T,>(v: unknown, d: T): T => { try { return v ? (JSON.parse(String(v)) as T) : d } catch { return d } }

export function bacaRekam(a?: Arsip): Rekam {
  if (!a) return REKAM_KOSONG()
  return {
    skor: json(a.data.skor, {}), bukti: json(a.data.bukti, {}), umum: String(a.data.umum ?? ''),
    penilai: a.data.penilai ? String(a.data.penilai) : undefined, tanggal: a.data.tanggal ? String(a.data.tanggal) : undefined,
    final: a.data.final === 1, riwayat: json(a.data.riwayat, []),
  }
}

export function tulisRekam(id: string, meta: { ta: string; sem: number; rombelId: string; instrumenId: string; siswaId: string }, r: Rekam, lama?: Arsip): Arsip {
  const now = new Date().toISOString()
  return {
    id, register: REG_ASESMEN, dibuat: lama?.dibuat ?? now, diubah: now, oleh: r.penilai,
    data: {
      ta: meta.ta, sem: meta.sem, rombel: meta.rombelId, instrumen: meta.instrumenId, siswa: meta.siswaId,
      skor: JSON.stringify(r.skor), bukti: JSON.stringify(r.bukti), umum: r.umum, penilai: r.penilai, tanggal: r.tanggal,
      final: r.final ? 1 : 0, riwayat: JSON.stringify(r.riwayat.slice(-60)),
    },
  }
}

/** Catat perubahan skor ke riwayat (siapa, kapan, dari-ke) sebagai jejak pertanggungjawaban. */
export function catatRiwayat(lama: Rekam, baru: Rekam, oleh: string, aspek: Aspek[]): Riwayat[] {
  const t = new Date().toISOString()
  const out = [...baru.riwayat]
  for (const a of aspek) if (lama.skor[a.key] !== baru.skor[a.key]) out.push({ t, oleh, aspek: a.label, dari: lama.skor[a.key], ke: baru.skor[a.key] })
  return out
}

export const predikat = (rata: number) => (rata >= 3.5 ? 'Sangat Baik' : rata >= 2.75 ? 'Baik' : rata >= 1.75 ? 'Cukup' : 'Perlu Bimbingan')

export function kelengkapan(inst: Instrumen, r: Rekam) {
  const terisi = inst.aspek.filter((a) => r.skor[a.key] >= 1).length
  // Skor ekstrem (1 atau 4) wajib disertai bukti/catatan observasi agar dapat dipertanggungjawabkan.
  const butuhBukti = inst.aspek.filter((a) => (r.skor[a.key] === 1 || r.skor[a.key] === 4) && !(r.bukti[a.key] ?? '').trim()).map((a) => a.label)
  return { terisi, total: inst.aspek.length, butuhBukti, bisaFinal: terisi === inst.aspek.length && inst.aspek.length > 0 && butuhBukti.length === 0 }
}

export function ringkasan(inst: Instrumen, r: Rekam) {
  const baris = inst.aspek.filter((a) => r.skor[a.key] >= 1).map((a) => {
    const n = r.skor[a.key] as 1 | 2 | 3 | 4
    return { aspek: a.label, skor: n, label: labelSkor(n, inst), deskripsi: deskriptor(a, n), bukti: (r.bukti[a.key] ?? '').trim() }
  })
  const rata = baris.length ? baris.reduce((x, b) => x + b.skor, 0) / baris.length : undefined
  const kategori = rata === undefined ? undefined
    : inst.kompeten ? (baris.length < inst.aspek.length ? undefined : baris.every((b) => b.skor >= 3) ? 'Kompeten' : 'Belum Kompeten')
    : inst.skala ? inst.skala[SKALA.findIndex((s) => s.label === predikat(rata))] : predikat(rata)
  const maks = Math.max(...baris.map((b) => b.skor)), min = Math.min(...baris.map((b) => b.skor))
  const kuat = baris.filter((b) => b.skor === maks).slice(0, 2).map((b) => b.aspek.toLowerCase().replace(/^.*: /, ''))
  const lemah = baris.filter((b) => b.skor === min && min < 3).slice(0, 2).map((b) => b.aspek.toLowerCase().replace(/^.*: /, ''))
  const narasi = baris.length ? [
    kategori && `Secara keseluruhan berkategori ${kategori.toLowerCase()}.`,
    maks >= 3 && (maks > min || baris.length === 1) && `Menonjol pada ${kuat.join(' dan ')}.`,
    lemah.length && `Perlu ${inst.skala ? 'pendampingan' : 'pembinaan'} pada ${lemah.join(' dan ')}.`,
  ].filter(Boolean).join(' ') : ''
  return { baris, rata, predikat: kategori, narasi }
}

/** Asesmen satu siswa untuk rapor; asesmen formatif (tanpaRapor) tidak ikut. */
export function asesmenSiswa(arsip: Arsip[], ta: string, sem: number, siswaId: string) {
  const insts = semuaInstrumen(arsip)
  return arsip.filter((a) => a.register === REG_ASESMEN && a.data.ta === ta && a.data.sem === sem && a.data.siswa === siswaId).map((a) => {
    const inst = insts.find((i) => i.id === a.data.instrumen)
    return inst && !inst.tanpaRapor ? { inst, rekam: bacaRekam(a) } : null
  }).filter((x): x is { inst: Instrumen; rekam: Rekam } => !!x).map((x) => ({ ...x, ringkas: ringkasan(x.inst, x.rekam) }))
}
/** Yang sudah dikunci (final); hanya ini yang dicetak di rapor. */
export const asesmenFinal = (arsip: Arsip[], ta: string, sem: number, siswaId: string) => asesmenSiswa(arsip, ta, sem, siswaId).filter((x) => x.rekam.final)
