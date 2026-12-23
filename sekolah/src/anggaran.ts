// Anggaran (RKAS) dibandingkan dengan pengeluaran di Buku Kas Umum. Murni (tanpa UI) supaya mudah diuji.
import type { Arsip } from './types'

const n = (v: unknown) => Number(v) || 0, s = (v: unknown) => String(v ?? '').trim()
const kunci = (v: unknown) => s(v).toLowerCase()
/** Pos dikenali dari kode; pos tanpa kode memakai nama kegiatannya. */
export const kodePos = (a: Arsip) => s(a.data.kode) || s(a.data.kegiatan)
export const tahunPos = (a: Arsip) => n(a.data.tahun) || Number(a.dibuat.slice(0, 4))
export const jumlahPos = (a: Arsip) => n(a.data.volume) * n(a.data.harga)

export type StatusPos = 'aman' | 'hampir' | 'lebih' | 'belum'
export interface Pos { kode: string; kegiatan: string; sumber: string; anggaran: number; realisasi: number; sisa: number; persen: number; status: StatusPos; transaksi: Arsip[] }
export interface Anggaran { pos: Pos[]; lepas: Arsip[]; anggaran: number; realisasi: number; totalLepas: number; sumber: { nama: string; anggaran: number; realisasi: number }[] }
export const BATAS_HAMPIR = 90

export function realisasiAnggaran(arsip: Arsip[], tahun: number, sumber = ''): Anggaran {
  const m = new Map<string, Pos>()
  for (const a of arsip) {
    if (a.register !== 'rkas' || tahunPos(a) !== tahun || (sumber && s(a.data.sumber) !== sumber)) continue
    const k = kunci(kodePos(a)), p = m.get(k)
    if (p) { p.anggaran += jumlahPos(a); if (!p.kegiatan.includes(s(a.data.kegiatan))) p.kegiatan += `, ${s(a.data.kegiatan)}` }
    else m.set(k, { kode: kodePos(a), kegiatan: s(a.data.kegiatan), sumber: s(a.data.sumber), anggaran: jumlahPos(a), realisasi: 0, sisa: 0, persen: 0, status: 'belum', transaksi: [] })
  }
  const keluar = arsip.filter((a) => a.register === 'bku' && n(a.data.keluar) > 0 && s(a.data.tanggal).startsWith(`${tahun}-`) && (!sumber || s(a.data.sumber) === sumber))
  const lepas: Arsip[] = []
  for (const a of keluar) { const p = m.get(kunci(a.data.kode)); if (p && s(a.data.kode)) { p.realisasi += n(a.data.keluar); p.transaksi.push(a) } else lepas.push(a) }
  const pos = [...m.values()].map((p): Pos => {
    const persen = p.anggaran ? Math.round((p.realisasi / p.anggaran) * 100) : p.realisasi ? 100 : 0
    return { ...p, sisa: p.anggaran - p.realisasi, persen, status: p.realisasi > p.anggaran ? 'lebih' : persen >= BATAS_HAMPIR ? 'hampir' : p.realisasi ? 'aman' : 'belum' }
  }).sort((a, b) => a.kode.localeCompare(b.kode, 'id', { numeric: true }))
  const jml = <T,>(l: T[], f: (x: T) => number) => l.reduce((a, x) => a + f(x), 0)
  return {
    pos, lepas: lepas.sort((a, b) => s(b.data.tanggal).localeCompare(s(a.data.tanggal))), anggaran: jml(pos, (p) => p.anggaran), realisasi: jml(pos, (p) => p.realisasi), totalLepas: jml(lepas, (a) => n(a.data.keluar)),
    sumber: [...new Set(pos.map((p) => p.sumber || '(tanpa sumber)'))].map((nama) => { const l = pos.filter((p) => (p.sumber || '(tanpa sumber)') === nama); return { nama, anggaran: jml(l, (p) => p.anggaran), realisasi: jml(l, (p) => p.realisasi) } }),
  }
}
/** Saran kode untuk isian Buku Kas Umum. */
export const saranKode = (arsip: Arsip[]) => [...new Set(arsip.filter((a) => a.register === 'rkas').map(kodePos).filter(Boolean))]
