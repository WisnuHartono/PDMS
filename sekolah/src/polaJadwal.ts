// Contoh jadwal mingguan tiap jenjang dan tingkat. JP SD–SMK mengikuti jumlah JP setahun pada struktur kurikulum Permendikbudristek 12/2024
// dibagi pekan efektif; PAUD mengikuti menit minimal per minggu. Waktu PKBM adalah contoh karena jam tatap mukanya diatur satuan pendidikan.
import { HARI, bacaJam, jamPelajaran, susunJadwal, tulisJam } from './jadwal'
import { MENIT_JP } from './rpp'
import type { Arsip, Jenjang, Rombel } from './types'

type Isi = Record<string, string>
type Mapel = [nama: string, jp: number]
export const TINGKAT_CONTOH: Record<Jenjang, string[]> = {
  PAUD: ['KB', 'TPA'], TK: ['A', 'B'], SD: ['1', '2', '3', '4', '5', '6'], SMP: ['7', '8', '9'], SMA: ['10', '11', '12'], SMK: ['10', '11', '12'],
  PKBM: ['Keaksaraan Dasar', 'Keaksaraan Lanjutan', 'Paket A', 'Paket B', 'Paket C'],
}
const AG = 'Pendidikan Agama dan Budi Pekerti', PP = 'Pendidikan Pancasila', BI = 'Bahasa Indonesia', MT = 'Matematika', PJ = 'PJOK', SN = 'Seni dan Budaya', EN = 'Bahasa Inggris', ML = 'Muatan Lokal', KO = 'Kokurikuler', IN = 'Informatika', SJ = 'Sejarah'

/** Mapel dan JP per minggu. PJOK ditulis pertama agar mendapat jam pagi. */
export function strukturJp(j: Jenjang, t: string): Mapel[] {
  if (j === 'SD') {
    if (t === '1') return [[PJ, 3], [BI, 6], [MT, 4], [PP, 4], [AG, 3], [SN, 3], [ML, 2], [KO, 7]]
    if (t === '2') return [[PJ, 3], [BI, 7], [MT, 5], [PP, 4], [AG, 3], [SN, 3], [ML, 2], [KO, 7]]
    return [[PJ, 3], [BI, 6], [MT, 5], ['IPAS', 5], [PP, 4], [AG, 3], [SN, 3], [EN, 2], [ML, 2], [KO, 7]]
  }
  if (j === 'SMP') return [[PJ, 2], [MT, 4], [BI, 5], ['IPA', 4], ['IPS', 3], [EN, 3], [AG, 2], [PP, 2], [IN, 2], ['Seni, Budaya, dan Prakarya', 2], [ML, 2], [KO, 10]]
  if (j === 'SMA') return t === '10'
    ? [[PJ, 2], [MT, 3], [BI, 3], ['Fisika', 2], ['Kimia', 2], ['Biologi', 2], ['Sosiologi', 2], ['Ekonomi', 2], [SJ, 2], ['Geografi', 2], [EN, 2], [AG, 2], [PP, 2], [IN, 2], ['Seni, Budaya, dan Prakarya', 2], [ML, 2], [KO, 12]]
    : [[PJ, 2], [MT, 3], [BI, 3], ['Mapel Pilihan 1', 5], ['Mapel Pilihan 2', 5], ['Mapel Pilihan 3', 5], ['Mapel Pilihan 4', 5], [EN, 2], [AG, 2], [PP, 2], [SJ, 2], [SN, 2], [ML, 2], [KO, 5]]
  if (j === 'SMK') {
    if (t === '10') return [[PJ, 3], ['Dasar-dasar Program Keahlian', 12], [MT, 4], [BI, 4], [EN, 4], [IN, 4], ['Projek IPAS', 6], [AG, 3], [PP, 2], [SJ, 2], [SN, 2], [ML, 2]]
    if (t === '11') return [[PJ, 2], ['Konsentrasi Keahlian', 18], ['Projek Kreatif dan Kewirausahaan', 5], [MT, 3], [BI, 3], [EN, 4], ['Mapel Pilihan', 4], [AG, 3], [PP, 2], [SJ, 2], [ML, 2]]
    return [['Konsentrasi Keahlian', 22], ['Projek Kreatif dan Kewirausahaan', 5], [MT, 3], [BI, 3], [EN, 4], ['Mapel Pilihan', 4], [AG, 3], [PP, 2], [ML, 2]]
  }
  if (j === 'PKBM') {
    if (t === 'Keaksaraan Dasar') return [['Membaca', 2], ['Menulis', 2], ['Berhitung', 2], ['Keterampilan', 2]]
    if (t === 'Keaksaraan Lanjutan') return [['Membaca dan Menulis', 2], ['Berhitung', 2], ['Keterampilan Usaha', 4]]
    const umum: Mapel[] = [[BI, 2], [MT, 2], [AG, 2], [PP, 1], [EN, 2]]
    if (t === 'Paket A') return [...umum, ['IPAS', 2], ['Pemberdayaan', 2], ['Keterampilan', 2]]
    if (t === 'Paket B') return [...umum, ['IPA', 2], ['IPS', 2], ['Pemberdayaan', 1], ['Keterampilan', 2]]
    return [...umum, ['Ekonomi', 2], ['Sosiologi', 2], ['Geografi', 1], [SJ, 1], ['Pemberdayaan', 1], ['Keterampilan', 2]]
  }
  return []
}

export function catatanContoh(j: Jenjang, t: string): string {
  if (j === 'PAUD' && t === 'KB') return 'Usia 3–4 tahun: 3 hari × 120 menit, memenuhi batas minimal 360 menit per minggu.'
  if (j === 'PAUD') return 'Layanan sehari penuh dengan makan dan tidur siang. Kegiatan inti menyesuaikan usia anak.'
  if (j === 'TK') return 'Usia 4–6 tahun: 5 hari × 180 menit, memenuhi batas minimal 900 menit per minggu.'
  if (j === 'PKBM') return 'Contoh tatap muka 3 kali seminggu. Tutorial dan belajar mandiri dijadwalkan sendiri oleh satuan pendidikan.'
  const jp = strukturJp(j, t).reduce((a, [, n]) => a + n, 0)
  return `${jp} JP per minggu × ${MENIT_JP[j]} menit${j === 'SMK' ? (t === '12' ? ', untuk semester di sekolah. Semester lainnya Praktik Kerja Lapangan' : ', sudah termasuk kokurikuler') : ', termasuk kokurikuler'}.${j === 'SMA' && t !== '10' ? ' Ganti Mapel Pilihan sesuai pilihan peserta didik.' : ''}`
}

const NA = 'Nilai Agama dan Budi Pekerti', JD = 'Jati Diri', LS = 'Dasar Literasi, Matematika, Sains, Teknologi, Rekayasa, dan Seni'
const lima = HARI.slice(0, 5)
/** [jam, kegiatan per hari atau satu untuk semua hari] */
const ANAK: Record<string, { hari: string[]; isi: [string, string | string[]][] }> = {
  KB: { hari: ['Senin', 'Rabu', 'Jumat'], isi: [['08.00–08.20', ['Penyambutan dan Ikrar', 'Penyambutan dan Senam', 'Penyambutan dan Doa Bersama']], ['08.20–09.10', [JD, LS, NA]], ['09.10–09.40', 'Cuci Tangan dan Makan Bekal'], ['09.40–10.00', ['Bernyanyi dan Berpamitan', 'Dongeng dan Berpamitan', 'Bernyanyi dan Berpamitan']]] },
  TPA: { hari: lima, isi: [['07.00–08.00', 'Penyambutan dan Bermain Bebas'], ['08.00–08.30', ['Ikrar dan Bernyanyi', 'Senam Pagi', 'Bermain di Luar', 'Senam Pagi', 'Doa Bersama']], ['08.30–09.30', [JD, LS, LS, JD, NA]], ['09.30–10.00', 'Makan Kudapan'], ['10.00–11.30', ['Bermain Balok', 'Bermain Peran', 'Melukis dan Mewarnai', 'Bermain Pasir dan Air', 'Dongeng']], ['11.30–12.30', 'Makan Siang dan Sikat Gigi'], ['12.30–14.30', 'Tidur Siang'], ['14.30–15.30', 'Mandi, Kudapan, dan Penjemputan']] },
  A: { hari: lima, isi: [['07.30–08.00', ['Upacara dan Ikrar', 'Senam Pagi', 'Jalan Pagi', 'Senam Pagi', 'Doa Bersama']], ['08.00–08.30', 'Kegiatan Pembuka dan Jurnal Pagi'], ['08.30–09.30', [JD, LS, LS, LS, NA]], ['09.30–10.00', 'Makan Bekal dan Bermain di Luar'], ['10.00–10.30', ['Bernyanyi dan Refleksi', 'Dongeng dan Refleksi', 'Seni Gerak dan Refleksi', 'Dongeng dan Refleksi', 'Berbagi Cerita dan Refleksi']]] },
}
ANAK.B = { ...ANAK.A, isi: ANAK.A.isi.map(([jam, k]) => (jam === '08.30–09.30' ? [jam, [LS, JD, LS, 'Projek Kokurikuler', NA]] : [jam, k])) }

const PAGI = ['Upacara Bendera', 'Senam Pagi Ceria', 'Literasi Pagi', 'Numerasi Pagi', 'Ibadah dan Jumat Bersih']
const arsip = (data: Isi, i: number): Arsip => ({ id: `contoh${i}`, register: 'jadwal', data, dibuat: '' })
export const sebagaiArsip = (d: Isi[]): Arsip[] => d.map(arsip)

export interface OpsiContoh { /** Mapel di aplikasi yang sepadan dengan nama ini. */ mapel?: (nama: string) => string | undefined; guru?: (mapelId: string | undefined) => string | undefined; ada?: Arsip[] }
/** Isi jadwal seminggu untuk satu kelas. Guru tidak ditempatkan pada jam yang sudah terpakai di jadwal `ada`. */
export function contohJadwal(r: Pick<Rombel, 'id' | 'jenjang' | 'tingkat'>, o: OpsiContoh = {}): { isi: Isi[]; sisa: number } {
  const lengkapi = (hari: string, jam: string, nama: string): Isi => {
    const m = o.mapel?.(nama), g = o.guru?.(m)
    return { hari, jam, rombel: r.id, ...(m ? { mapel: m } : { kegiatan: nama }), ...(g ? { guru: g } : {}) }
  }
  const anak = r.jenjang === 'PAUD' || r.jenjang === 'TK' ? ANAK[r.tingkat] ?? ANAK[r.jenjang === 'TK' ? 'B' : 'KB'] : undefined
  if (anak) return { isi: anak.isi.flatMap(([jam, k]) => anak.hari.map((h, i) => lengkapi(h, jam, typeof k === 'string' ? k : k[i]))), sisa: 0 }

  const pkbm = r.jenjang === 'PKBM', struktur = strukturJp(r.jenjang, r.tingkat), jp = struktur.reduce((a, [, n]) => a + n, 0)
  const dasar = r.jenjang === 'SD', hari = pkbm ? ['Selasa', 'Kamis', 'Sabtu'] : lima
  const guru = new Map(struktur.map(([n]) => [n, o.guru?.(o.mapel?.(n))]))
  const kelas = { id: r.id, pembelajaran: struktur.map(([n, x]) => ({ mapelId: n, jp: x, guruId: guru.get(n) })) } as Rombel
  let coba: { isi: Isi[]; sisa: number } = { isi: [], sisa: jp }
  for (let jpHari = Math.ceil(jp / hari.length); jpHari <= 12 && coba.sisa; jpHari++) {
    const opsi = { mulai: pkbm ? 14 * 60 : 7 * 60 + 30, menitJp: MENIT_JP[r.jenjang], jpHari, hari, istirahat: pkbm ? [] : dasar ? [{ setelahJp: 4, menit: 20 }] : [{ setelahJp: 4, menit: 20 }, { setelahJp: 6, menit: 30 }] }
    const tetap: Isi[] = pkbm ? [] : hari.map((h, i) => ({ hari: h, jam: '07.00–07.30', rombel: r.id, kegiatan: PAGI[i] }))
    // Jumat: jam yang mengenai waktu salat Jumat dikosongkan; SD dan SMP langsung pulang.
    const jam = jamPelajaran(opsi), kena = pkbm ? [] : jam.filter((s) => s.selesai > 11 * 60 + 40 && (dasar || r.jenjang === 'SMP' || s.mulai < 12 * 60 + 45))
    const blok = kena.length ? [{ hari: 'Jumat', jam: tulisJam({ mulai: kena[0].mulai, selesai: kena[kena.length - 1].selesai }), rombel: r.id }] : []
    if (kena.length && !dasar && r.jenjang !== 'SMP') tetap.push({ ...blok[0], kegiatan: 'Salat Jumat dan Istirahat' })
    const s = susunJadwal([kelas], opsi, [...(o.ada ?? []), ...sebagaiArsip([...tetap, ...blok])])
    coba = { isi: [...tetap, ...s.hasil.map((x) => { const m = o.mapel?.(x.mapel), g = guru.get(x.mapel); return { hari: x.hari, jam: x.jam, rombel: r.id, ...(m ? { mapel: m } : { kegiatan: x.mapel }), ...(g ? { guru: g } : {}) } })], sisa: s.sisa.reduce((a, x) => a + x.jp, 0) }
  }
  return coba
}

const POLA: [RegExp, RegExp][] = [
  [/^Pendidikan Agama/, /agama/i], [/^Pendidikan Pancasila/, /pancasila|ppkn/i], [/^Bahasa Indonesia/, /bahasa indonesia/i], [/^Matematika/, /^matematika(?! tingkat)/i], [/^PJOK/, /pjok|jasmani/i],
  [/^Seni/, /^seni/i], [/^Bahasa Inggris/, /^bahasa inggris(?! tingkat)/i], [/^Muatan Lokal/, /muatan lokal|mulok/i], [/^(IPAS|Projek IPAS)/, /ipas|alam dan sosial/i], [/^IPA$/, /^ipa$|pengetahuan alam/i], [/^IPS$/, /^ips$|pengetahuan sosial/i],
  [/^Nilai Agama/, /agama/i], [/^Jati Diri/, /jati diri/i], [/^Dasar Literasi/, /literasi/i],
]
/** Mapel di aplikasi yang sepadan dengan nama pada contoh. */
export function cariMapel<T extends { nama: string }>(nama: string, daftar: T[]): T | undefined {
  const p = POLA.find(([a]) => a.test(nama))?.[1]
  return daftar.find((m) => (p ? p.test(m.nama) : m.nama.toLowerCase() === nama.toLowerCase()))
}
export const menitMinggu = (d: { jam?: unknown }[]) => d.reduce((a, x) => { const j = bacaJam(String(x.jam)); return a + (j ? j.selesai - j.mulai : 0) }, 0)
