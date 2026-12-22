// Label inventaris dan label punggung buku. Murni supaya mudah diuji.
import type { Arsip, Buku } from './types'

export interface ButirBuku { id: string; kode: string; judul: string; kelompok: string; jumlah: number; rinci: [string, string][]; punggung: string[] }
const huruf = (s: string) => s.normalize('NFD').replace(/[^A-Za-z]/g, '')

/** Tiga huruf nama utama pengarang: "Andrea Hirata" dan "Hirata, Andrea" sama-sama HIR. Tanpa pengarang memakai judul. */
export function sandiPengarang(pengarang: string | undefined, judul: string) {
  const utama = (pengarang ?? '').split(/;|&|\bdan\b|\bdkk\b/)[0].split(',')[0].trim().split(/\s+/).filter((k) => huruf(k)).pop()
  return huruf(utama || judul).slice(0, 3).toUpperCase()
}
export const butirPustaka = (buku: Buku[]): ButirBuku[] => buku.map((b) => ({
  id: b.id, kode: b.kode, judul: b.judul, kelompok: b.kategori || 'Tanpa kategori', jumlah: b.jumlah,
  rinci: ([['Pengarang', b.pengarang], ['Penerbit', [b.penerbit, b.tahun].filter(Boolean).join(', ')], ['Asal', [b.sumber, b.tahunMasuk].filter(Boolean).join(', ')], ['Rak', b.rak]] as [string, string | undefined][]).filter((r): r is [string, string] => !!r[1]),
  punggung: [b.klasifikasi || b.kategori || '', sandiPengarang(b.pengarang, b.judul), huruf(b.judul).slice(0, 1).toLowerCase()].filter(Boolean),
}))
export const butirTeks = (arsip: Arsip[]): ButirBuku[] => arsip.filter((a) => a.register === 'buku-teks').map((a) => {
  const s = (k: string) => String(a.data[k] ?? '').trim(), kelas = s('kelas') && (/kelas/i.test(s('kelas')) ? s('kelas') : `Kelas ${s('kelas')}`)
  return {
    id: a.id, kode: s('kode'), judul: s('judul'), kelompok: s('mapel') || 'Tanpa mata pelajaran', jumlah: Number(a.data.jumlah) || 0,
    rinci: ([['Mapel', s('mapel')], ['Kelas', s('kelas')], ['Jenis', s('jenis')], ['Penerbit', [s('penerbit'), s('tahun')].filter(Boolean).join(', ')]] as [string, string][]).filter((r) => r[1]),
    punggung: [s('mapel'), kelas, s('jenis')].filter(Boolean),
  }
})
/** Nomor urut berikutnya untuk buku teks yang belum berkode. */
export function kodeTeksBerikut(arsip: Pick<Arsip, 'register' | 'data'>[]) {
  const n = arsip.map((a) => (a.register === 'buku-teks' ? Number(/^BT-(\d+)$/i.exec(String(a.data.kode ?? ''))?.[1] ?? 0) : 0))
  return Math.max(0, ...n) + 1
}
export const formatKodeTeks = (n: number) => `BT-${String(n).padStart(4, '0')}`

export interface LembarLabel { b: ButirBuku; kode: string; ke?: number }
/** Satu label tiap eksemplar (BK-0001/02) mulai dari eksemplar `dari`, atau satu tiap judul. */
export const susunLabel = (butir: ButirBuku[], tiapEksemplar: boolean, dari = 1): LembarLabel[] => butir.flatMap((b) => tiapEksemplar
  ? Array.from({ length: Math.max(0, b.jumlah - dari + 1) }, (_, i) => ({ b, kode: `${b.kode}/${String(dari + i).padStart(2, '0')}`, ke: dari + i })) : [{ b, kode: b.kode }])
/** Cari buku dari hasil pindai: kode persis dahulu, lalu tanpa nomor eksemplar. */
export function cariKodeBuku<T extends { kode: string }>(buku: T[], hasil: string): T | undefined {
  const k = hasil.trim().toLowerCase(), d = k.replace(/\/\d+$/, '')
  return buku.find((b) => b.kode.toLowerCase() === k) ?? buku.find((b) => b.kode.toLowerCase() === d)
}
