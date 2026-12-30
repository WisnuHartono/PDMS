// Perhitungan dan susunan dashboard. Murni (tanpa UI) supaya mudah diuji.
import { getKurikulum } from './curricula'
import { daftarTunggakan, sisa, type Tunggakan } from './keuangan'
import type { Absensi, Arsip, LembarNilai, Mapel, Pembayaran, Rombel, Tagihan } from './types'

/** Lebar dalam kisi 6 kolom. */
export const LEBAR = [2, 3, 4, 6] as const
export type Lebar = (typeof LEBAR)[number]
export const NAMA_LEBAR: Record<Lebar, string> = { 2: 'Kecil (1/3)', 3: 'Sedang (1/2)', 4: 'Lebar (2/3)', 6: 'Penuh' }
export interface Kotak { id: string; w: Lebar }

/** Widget: nama dan halaman yang harus boleh dibuka agar widget tersedia (salah satu). */
export const WIDGET: Record<string, { nama: string; butuh?: string[] }> = {
  panduan: { nama: 'Panduan Awal', butuh: ['pengaturan', 'siswa'] },
  tugas: { nama: 'Perlu Dikerjakan Hari Ini' },
  jadwalKini: { nama: 'Jadwal Hari Ini' },
  agenda: { nama: 'Agenda dan Pengumuman' },
  jadwal: { nama: 'Tabel Jadwal Pembelajaran' },
  keuangan: { nama: 'Keuangan', butuh: ['keuangan'] },
  perhatian: { nama: 'Siswa Perlu Perhatian', butuh: ['absensiSiswa', 'nilai', 'keuangan'] },
  hadirSiswa: { nama: 'Kehadiran Siswa' },
  tren: { nama: 'Tren Kehadiran Siswa' },
  perKelas: { nama: 'Kehadiran per Kelas' },
  hadirPegawai: { nama: 'Kehadiran Guru & Pegawai' },
  nilai: { nama: 'Kelengkapan Nilai' },
  rpp: { nama: 'RPP / Modul Ajar', butuh: ['rpp'] },
  perpus: { nama: 'Perpustakaan', butuh: ['perpus'] },
  ringkasan: { nama: 'Komposisi Peserta Didik' },
  ultah: { nama: 'Ulang Tahun Bulan Ini' },
  kurikulum: { nama: 'Implementasi Kurikulum' },
  validasi: { nama: 'Status Validasi Data' },
  sarpras: { nama: 'Prasarana (kondisi & pengajuan)' },
  profil: { nama: 'Profil & Informasi Sekolah' },
}
const susun = (s: string): Kotak[] => s.split(' ').map((x) => { const [id, w] = x.split(':'); return { id, w: Number(w) as Lebar } })
const TATA: Record<string, Kotak[]> = {
  admin: susun('panduan:6 tugas:2 jadwalKini:2 agenda:2 hadirSiswa:2 tren:2 perhatian:2 jadwal:6 keuangan:4 rpp:2 perKelas:4 perpus:2 hadirPegawai:4 ringkasan:2 nilai:3 ultah:3 kurikulum:3 validasi:3 sarpras:6 profil:6'),
  kepsek: susun('panduan:6 tugas:2 perhatian:2 agenda:2 keuangan:4 hadirSiswa:2 hadirPegawai:4 tren:2 perKelas:4 rpp:2 jadwalKini:2 nilai:2 ringkasan:2 jadwal:6 kurikulum:3 validasi:3 sarpras:6 profil:6'),
  operator: susun('panduan:6 tugas:2 jadwalKini:2 agenda:2 perKelas:4 hadirSiswa:2 hadirPegawai:4 ringkasan:2 validasi:3 ultah:3 jadwal:6 perpus:3 kurikulum:3 sarpras:6 profil:6'),
  wali: susun('tugas:2 jadwalKini:2 agenda:2 jadwal:6 hadirSiswa:2 perhatian:2 nilai:2 tren:2 rpp:2 ultah:2'),
  guru: susun('jadwalKini:2 tugas:2 agenda:2 jadwal:6 nilai:2 rpp:2 perhatian:2'),
  bendahara: susun('keuangan:4 tugas:2 perhatian:3 agenda:3 ringkasan:3 ultah:3'),
  pustakawan: susun('perpus:4 tugas:2 agenda:3 ultah:3'),
  sarpras: susun('sarpras:6 tugas:3 agenda:3 profil:6'),
}
export const tersedia = (id: string, boleh: (h: string) => boolean) => !!WIDGET[id] && (!WIDGET[id].butuh || WIDGET[id].butuh!.some(boleh))
export const tataBawaan = (peranId: string, boleh: (h: string) => boolean) => (TATA[peranId] ?? TATA.admin).filter((k) => tersedia(k.id, boleh))
/** Susunan tersimpan yang rusak, ganda, atau tidak lagi boleh dilihat dibuang. */
export function bacaTata(teks: string | null, peranId: string, boleh: (h: string) => boolean): Kotak[] {
  try {
    const a = JSON.parse(teks ?? '') as Kotak[]
    if (Array.isArray(a)) return a.filter((k, i) => tersedia(k?.id, boleh) && LEBAR.includes(k.w) && a.findIndex((x) => x?.id === k.id) === i)
  } catch { /* belum pernah diatur */ }
  return tataBawaan(peranId, boleh)
}
/** Lebar tampil: widget terakhir di tiap baris dilebarkan agar tidak ada kolom kosong. */
export function isiBaris(k: Kotak[]): number[] {
  const w: number[] = k.map((x) => x.w)
  let pakai = 0
  for (let i = 0; i < w.length; i++) {
    if (pakai + w[i] > 6) { w[i - 1] += 6 - pakai; pakai = 0 }
    pakai = (pakai + w[i]) % 6
  }
  if (pakai) w[w.length - 1] += 6 - pakai
  return w
}

const geserBulan = (b: string, n: number) => { const [y, m] = b.split('-').map(Number), d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` }
export function ringkasKeuangan(tagihan: Tagihan[], bayar: Pembayaran[], hariIni: string) {
  const ini = hariIni.slice(0, 7), total = (b: string) => bayar.filter((x) => x.tanggal.startsWith(b)).reduce((a, x) => a + x.jumlah, 0)
  const tunggak = daftarTunggakan(tagihan, bayar, hariIni)
  return {
    bulanIni: total(ini), bulanLalu: total(geserBulan(ini, -1)), tunggak,
    totalTunggak: tunggak.reduce((a, t) => a + t.total, 0),
    belumTempo: tagihan.filter((t) => t.jatuhTempo >= hariIni).reduce((a, t) => a + sisa(t, bayar), 0),
    enam: [-5, -4, -3, -2, -1, 0].map((n) => ({ bulan: geserBulan(ini, n), v: total(geserBulan(ini, n)) })),
  }
}
/** 1.250.000 → "1,3 jt" */
export function rpRingkas(n: number) {
  for (const [b, s] of [[1e9, 'M'], [1e6, 'jt'], [1e3, 'rb']] as const) if (n >= b) return `${(Math.round((n / b) * 10) / 10).toLocaleString('id-ID')} ${s}`
  return String(Math.round(n))
}

export interface Perhatian { siswaId: string; alpa: number; kurang: string[]; tunggak: number; turun?: { dari: number; ke: number }; bobot: number }
/** Penurunan rata-rata (poin) dari semester lalu yang dianggap perlu perhatian. */
export const BATAS_TURUN = 10
/** Siswa dengan alpa berulang dalam `hari` hari, nilai akhir di bawah KKTP/KKM, atau tunggakan. */
export function siswaPerhatian(o: { rombel: Rombel[]; absensi: Absensi[]; nilai: LembarNilai[]; mapel: Mapel[]; semester: 1 | 2; tunggak: Tunggakan[]; hariIni: string; rombelLalu?: Rombel[]; bolehMapel?: (r: Rombel, m: string) => boolean; hari?: number; minAlpa?: number }): Perhatian[] {
  const m = new Map<string, Perhatian>()
  const siswa = new Set(o.rombel.flatMap((r) => r.siswaIds))
  const p = (id: string) => { const x = m.get(id) ?? { siswaId: id, alpa: 0, kurang: [], tunggak: 0, bobot: 0 }; m.set(id, x); return x }
  const dari = new Date(Date.parse(o.hariIni) - (o.hari ?? 30) * 864e5).toISOString().slice(0, 10)
  for (const a of o.absensi) if (a.jenis === 'siswa' && a.tanggal > dari && a.tanggal <= o.hariIni) for (const [id, c] of Object.entries(a.data)) if (c.status === 'A' && siswa.has(id)) p(id).alpa++
  const kini = new Map<string, Map<string, number>>()
  for (const n of o.nilai) {
    const r = o.rombel.find((x) => x.id === n.rombelId), mp = o.mapel.find((x) => x.id === n.mapelId)
    if (!r || !mp || n.semester !== o.semester || n.tahunAjaran !== r.tahunAjaran || o.bolehMapel?.(r, mp.id) === false) continue
    const kur = getKurikulum(r.kurikulumId), kkm = mp.kkm ?? 70
    for (const id of r.siswaIds) { const v = n.data[id] && kur.hitung(n.data[id], n.tujuan, kkm).nilai; if (typeof v !== 'number') continue; if (!kini.has(id)) kini.set(id, new Map()); kini.get(id)!.set(mp.id, v); if (v < kkm) p(id).kurang.push(mp.nama) }
  }
  // Rata-rata dibandingkan hanya pada mapel yang dinilai di kedua semester.
  const lalu = new Map<string, { a: number; b: number; n: number }>()
  for (const n of o.nilai) {
    const r = (o.rombelLalu ?? o.rombel).find((x) => x.id === n.rombelId), mp = o.mapel.find((x) => x.id === n.mapelId), ta = o.rombel[0]?.tahunAjaran
    if (!r || !mp || !ta || n.tahunAjaran !== (o.semester === 2 ? ta : ta.split('/').map((y) => Number(y) - 1).join('/')) || n.semester === o.semester) continue
    const kur = getKurikulum(r.kurikulumId)
    for (const id of Object.keys(n.data)) {
      const b = kini.get(id)?.get(mp.id), a = b === undefined ? undefined : kur.hitung(n.data[id], n.tujuan, mp.kkm ?? 70).nilai
      if (b !== undefined && typeof a === 'number') { const x = lalu.get(id) ?? { a: 0, b: 0, n: 0 }; x.a += a; x.b += b; x.n++; lalu.set(id, x) }
    }
  }
  for (const [id, x] of lalu) { const dari = Math.round(x.a / x.n), ke = Math.round(x.b / x.n); if (dari - ke >= BATAS_TURUN) p(id).turun = { dari, ke } }
  // Satu tagihan terlambat sudah terlihat di widget Keuangan; di sini hanya yang menumpuk.
  for (const t of o.tunggak) if (siswa.has(t.siswaId) && (t.item.length > 1 || (m.get(t.siswaId)?.kurang.length ?? 0) > 0 || (m.get(t.siswaId)?.alpa ?? 0) >= (o.minAlpa ?? 3))) p(t.siswaId).tunggak = t.total
  return [...m.values()].map((x) => { if (x.alpa < (o.minAlpa ?? 3)) x.alpa = 0; return { ...x, bobot: x.alpa * 2 + x.kurang.length * 2 + (x.turun ? 3 : 0) + (x.tunggak ? 1 : 0) } }).filter((x) => x.bobot).sort((a, b) => b.bobot - a.bobot || b.tunggak - a.tunggak)
}

export interface Acara { id: string; mulai: string; selesai: string; nama: string; jenis: string; tempat?: string; libur: boolean }
/** Gabungan Kalender Pendidikan dan Agenda Kegiatan, urut tanggal. */
export function daftarAcara(arsip: Arsip[]): Acara[] {
  return arsip.flatMap((a): Acara[] => {
    const d = a.data, s = (k: string) => String(d[k] ?? '')
    if (a.register === 'kaldik' && d.mulai && d.jenis !== 'Hari efektif') return [{ id: a.id, mulai: s('mulai'), selesai: s('selesai') || s('mulai'), nama: s('kegiatan'), jenis: s('jenis') || 'Kegiatan', libur: s('jenis').startsWith('Libur') }]
    if (a.register === 'agenda' && d.tanggal && d.status !== 'Batal') return [{ id: a.id, mulai: s('tanggal'), selesai: s('tanggal'), nama: s('kegiatan'), jenis: s('status') === 'Ditunda' ? 'Ditunda' : 'Agenda', tempat: s('tempat') || undefined, libur: false }]
    return []
  }).sort((a, b) => a.mulai.localeCompare(b.mulai))
}
export const acaraPada = (x: Acara[], tgl: string) => x.filter((a) => a.mulai <= tgl && tgl <= a.selesai)
/** Hari sekolah: bukan Minggu, bukan Sabtu bila tidak dipakai, bukan libur di kalender. */
export const hariSekolah = (tgl: string, acara: Acara[], sabtu = true) => { const h = new Date(`${tgl}T12:00:00`).getDay(); return h !== 0 && (sabtu || h !== 6) && !acaraPada(acara, tgl).some((a) => a.libur) }
