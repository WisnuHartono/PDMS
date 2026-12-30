// Isi notifikasi di luar keuangan: ajuan, izin dan ketidakhadiran hari ini, tugas mengganti, buku, dan pendaftar.
import { bolehSahkan, type Ajuan } from './aturanPersetujuan'
import { guruAbsen, REG_PENGGANTI } from './cariPengganti'
import type { Sesi } from './security/akun'
import { STATUS_HADIR_LABEL, type Absensi, type Arsip, type Pegawai, type Sekolah, type Siswa } from './types'
import type { PageId } from './ui'
import { fmtTanggal, namaPegawai } from './util'

export interface Notif {
  id: string; judul: string; ket: string; icon: string; nada: 'bad' | 'warn' | 'ok' | 'info'; halaman: PageId; tab?: string
  /** Jumlah hal di dalamnya. Muncul lagi hanya bila jumlahnya bertambah. */
  n: number
  /** Sekadar kabar: boleh ditandai sudah dibaca. */
  kabar?: boolean
  /** Ajuan yang bisa diputuskan pengguna ini. */
  ajuan?: Ajuan
}

const daftar = (nama: string[]) => nama.slice(0, 3).join(', ') + (nama.length > 3 ? `, dan ${nama.length - 3} lainnya` : '')
const mundur = (iso: string, hari: number) => new Date(Date.parse(`${iso}T00:00:00Z`) - hari * 864e5).toISOString().slice(0, 10)

export function notifAjuan(ajuan: Ajuan[], sesi: Pick<Sesi, 'akun' | 'peran'> | null, sekolah: Sekolah, hari: string): Notif[] {
  const batas = mundur(hari, 7)
  return ajuan.flatMap((x): Notif[] => {
    const dasar = { n: 1, halaman: 'persetujuan' as PageId, icon: 'setuju' }
    if (x.status === 'diajukan') return bolehSahkan(x.jenis, sesi, sekolah) ? [{ ...dasar, id: `ajuan|${x.kunci}`, nada: 'warn', judul: x.jenis === 'Cuti' ? x.judul : `${x.jenis} menunggu persetujuan`, ket: [x.jenis !== 'Cuti' && x.judul, x.ket, x.jenis !== 'Cuti' && x.pengaju].filter(Boolean).join(' · '), ajuan: x }] : []
    if (!x.milik) return []
    const id = `putusan|${x.kunci}|${x.status}|${x.tglPutusan ?? ''}`, ket = [x.judul, x.catatan].filter(Boolean).join(' · ')
    if (x.status === 'revisi') return [{ ...dasar, id, nada: 'bad', judul: `${x.jenis} Anda perlu direvisi`, ket, ...(x.rpp ? { halaman: 'rpp' as PageId } : { tab: 'riwayat' }) }]
    return x.tglPutusan && x.tglPutusan >= batas ? [{ ...dasar, id, nada: x.status === 'disetujui' ? 'ok' : 'bad', judul: `${x.jenis === 'Cuti' ? 'Cuti atau izin' : x.jenis} Anda ${x.status}`, ket, tab: 'riwayat', kabar: true }] : []
  })
}

export function notifHarian(o: { hari: string; absensi: Absensi[]; arsip: Arsip[]; siswa: Map<string, Siswa>; pegawai: Pegawai[]; pegawaiId?: string; bolehSiswa?: (id: string) => boolean; lihatPegawai: boolean }): Notif[] {
  const out: Notif[] = [], { hari } = o
  if (o.bolehSiswa) {
    const c = o.absensi.filter((a) => a.jenis === 'siswa' && a.tanggal === hari).flatMap((a) => Object.entries(a.data)).filter(([id]) => o.siswa.has(id) && o.bolehSiswa!(id))
    const alpa = c.filter(([, x]) => x.status === 'A' && !x.kabar), izin = c.filter(([, x]) => x.status === 'I' || x.status === 'S')
    if (alpa.length) out.push({ id: `alpa|${hari}`, n: alpa.length, nada: 'bad', icon: 'siswa', halaman: 'absensiSiswa', tab: 'alpa', judul: `${alpa.length} siswa alpa hari ini`, ket: `Orang tua belum dikabari: ${daftar(alpa.map(([id]) => o.siswa.get(id)!.nama))}` })
    if (izin.length) out.push({ id: `izin|${hari}`, n: izin.length, nada: 'info', icon: 'absensi', halaman: 'absensiSiswa', tab: 'harian', kabar: true, judul: `${izin.length} siswa izin atau sakit`, ket: daftar(izin.map(([id, x]) => `${o.siswa.get(id)!.nama} (${STATUS_HADIR_LABEL[x.status].toLowerCase()})`)) })
  }
  if (o.lihatPegawai) {
    const absen = [...guruAbsen(hari, o.absensi, o.arsip)].flatMap(([id, sebab]) => { const p = o.pegawai.find((x) => x.id === id && x.aktif); return p ? [`${namaPegawai(p)} (${sebab.toLowerCase()})`] : [] })
    if (absen.length) out.push({ id: `pegawai|${hari}`, n: absen.length, nada: 'warn', icon: 'absenPegawai', halaman: 'absensiPegawai', tab: 'pengganti', kabar: true, judul: `${absen.length} guru atau pegawai tidak hadir`, ket: daftar(absen) })
  }
  const ganti = o.pegawaiId ? o.arsip.filter((a) => a.register === REG_PENGGANTI && a.data.tanggal === hari && a.data.pengganti === o.pegawaiId).length : 0
  if (ganti) out.push({ id: `ganti|${hari}`, n: ganti, nada: 'bad', icon: 'absenPegawai', halaman: 'dashboard', kabar: true, judul: 'Anda menjadi guru pengganti', ket: `${ganti} jam pelajaran, ${fmtTanggal(hari)}` })
  return out
}

export type Jejak = Record<string, number>
/** Yang belum pernah ditampilkan, atau jumlahnya bertambah sejak terakhir. */
export const yangBaru = (kini: Notif[], jejak: Jejak) => kini.filter((n) => n.n > (jejak[n.id] ?? 0))
/** Catat yang sudah tampil. Yang sudah selesai dilupakan supaya muncul lagi bila diajukan ulang. */
export const catat = (kini: Notif[]): Jejak => Object.fromEntries(kini.map((n) => [n.id, n.n]))
