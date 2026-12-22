// Logika perpustakaan: ketersediaan, keterlambatan, denda, dan impor katalog. Murni supaya mudah diuji.
import type { LembarBaca } from './templateData'
import type { Buku, PerpusSetting, Pinjam } from './types'

export const aturan = (p?: PerpusSetting) => ({ lamaHari: p?.lamaHari ?? 7, dendaPerHari: p?.dendaPerHari ?? 500, maksBuku: p?.maksBuku ?? 3 })
export const selisihHari = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5)
export const geser = (tgl: string, n: number) => new Date(Date.parse(tgl) + n * 864e5).toISOString().slice(0, 10)
export const telat = (p: Pinjam, hariIni: string) => Math.max(0, selisihHari(p.tempo, p.kembali ?? hariIni))
export const dendaTelat = (p: Pinjam, hariIni: string, perHari: number) => telat(p, hariIni) * perHari
export const dipinjam = (bukuId: string, pinjam: Pinjam[]) => pinjam.filter((p) => p.bukuId === bukuId && !p.kembali).length
export const tersedia = (b: Buku, pinjam: Pinjam[]) => Math.max(0, b.jumlah - dipinjam(b.id, pinjam))

/** Alasan buku tidak dapat dipinjam; kosong bila boleh. */
export function halangan(b: Buku, orangId: string, pinjam: Pinjam[], maks: number): string {
  const aktif = pinjam.filter((p) => p.orangId === orangId && !p.kembali)
  if (tersedia(b, pinjam) < 1) return 'Semua eksemplar buku ini sedang dipinjam'
  if (aktif.some((p) => p.bukuId === b.id)) return 'Buku yang sama masih dipinjam orang ini'
  if (aktif.length >= maks) return `Batas ${maks} buku per peminjam sudah tercapai`
  return ''
}
export function kodeBerikut(buku: Buku[]) {
  const n = buku.map((b) => /^BK-(\d+)$/.exec(b.kode)?.[1]).filter(Boolean).map(Number)
  return `BK-${String((n.length ? Math.max(...n) : 0) + 1).padStart(4, '0')}`
}

export const KOLOM_BUKU: [keyof Buku, string][] = [['kode', 'Kode'], ['judul', 'Judul'], ['pengarang', 'Pengarang'], ['penerbit', 'Penerbit'], ['tahun', 'Tahun Terbit'], ['isbn', 'ISBN'], ['kategori', 'Kategori'], ['rak', 'Rak'], ['jumlah', 'Jumlah'], ['harga', 'Harga'], ['ket', 'Keterangan'], ['klasifikasi', 'Nomor Klasifikasi'], ['sumber', 'Asal Buku'], ['tahunMasuk', 'Tahun Masuk']]
const rapat = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
/** Baca katalog dari Excel/CSV. Kode yang sudah ada diperbarui, kode kosong diberi nomor baru. */
export function bacaKatalog(lembar: LembarBaca[], ada: Buku[], uid: () => string): { buku: Buku[]; baru: number; ubah: number; galat: string[] } {
  const l = lembar.find((x) => x.baris.some((b) => b.sel.some((s) => s && rapat(s.v) === 'judul')))
  if (!l) throw new Error('Kolom "Judul" tidak ditemukan. Gunakan template yang diunduh dari halaman ini.')
  const iJ = l.baris.findIndex((b) => b.sel.some((s) => s && rapat(s.v) === 'judul'))
  const peta = new Map<number, keyof Buku>()
  l.baris[iJ].sel.forEach((s, i) => { const k = s && KOLOM_BUKU.find(([, t]) => rapat(t) === rapat(s.v)); if (k) peta.set(i, k[0]) })
  const semua = [...ada], hasil = new Map<string, Buku>(), galat: string[] = []
  let baru = 0, ubah = 0
  for (const b of l.baris.slice(iJ + 1)) {
    const o: Record<string, string | number> = {}
    for (const [i, k] of peta) {
      const v = b.sel[i]?.v.trim()
      if (!v) continue
      if (k === 'jumlah' || k === 'harga') {
        const x = Number(v.replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'))
        if (!Number.isFinite(x) || x < 0) { galat.push(`Baris ${b.no}: ${k} "${v}" bukan angka`); continue }
        o[k] = Math.round(x)
      } else o[k] = v
    }
    if (!Object.keys(o).length) continue
    if (!o.judul) { galat.push(`Baris ${b.no}: judul kosong, dilewati`); continue }
    const lama = o.kode ? semua.find((x) => x.kode.toLowerCase() === String(o.kode).toLowerCase()) : undefined
    const d = { jumlah: 1, ...lama, ...o, id: lama?.id ?? uid(), kode: lama?.kode ?? (o.kode ? String(o.kode) : kodeBerikut(semua)) } as Buku
    if (lama) { semua[semua.indexOf(lama)] = d; if (!hasil.has(d.id)) ubah++ } else { semua.push(d); baru++ }
    hasil.set(d.id, d)
  }
  return { buku: [...hasil.values()], baru, ubah, galat }
}
