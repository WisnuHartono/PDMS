// Logika keuangan siswa: tagihan, tunggakan, nomor kuitansi, pesan pengingat. Murni (tanpa UI) supaya mudah diuji.
import type { JenisBayar, Pembayaran, Siswa, Tagihan } from './types'

export const rp = (n = 0) => `Rp ${Math.round(n).toLocaleString('id-ID')}`
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
export const namaPeriode = (p: string) => (/^\d{4}-\d{2}$/.test(p) ? `${BULAN[Number(p.slice(5)) - 1]} ${p.slice(0, 4)}` : p === 'sekali' ? '' : p)

export const tagihanBersih = (t: Tagihan) => Math.max(0, t.jumlah - (t.potongan ?? 0))
export const terbayar = (t: Tagihan, bayar: Pembayaran[]) => bayar.filter((b) => b.tagihanId === t.id).reduce((a, b) => a + b.jumlah, 0)
export const sisa = (t: Tagihan, bayar: Pembayaran[]) => Math.max(0, tagihanBersih(t) - terbayar(t, bayar))

export type StatusTagihan = 'Lunas' | 'Sebagian' | 'Belum bayar' | 'Menunggak'
export function status(t: Tagihan, bayar: Pembayaran[], hariIni: string): StatusTagihan {
  const s = sisa(t, bayar)
  if (s === 0) return 'Lunas'
  if (t.jatuhTempo < hariIni) return 'Menunggak'
  return terbayar(t, bayar) > 0 ? 'Sebagian' : 'Belum bayar'
}

const pad = (n: number) => String(n).padStart(2, '0')
/** Tanggal jatuh tempo dalam bulan periode; hari dipotong ke akhir bulan (mis. 31 → 28 Februari). */
export function tempoBulan(periode: string, hari: number) {
  const [y, m] = periode.split('-').map(Number)
  return `${y}-${pad(m)}-${pad(Math.min(Math.max(hari, 1), new Date(y, m, 0).getDate()))}`
}

/** Buat tagihan untuk daftar siswa; melewati yang sudah ada (siswa + jenis + periode). */
export function buatTagihan(jenis: JenisBayar, siswaIds: string[], periode: string, tahunAjaran: string, ada: Tagihan[], uid: () => string, tempoSekali = ''): Tagihan[] {
  const kunci = new Set(ada.filter((t) => t.jenisId === jenis.id && t.periode === periode).map((t) => t.siswaId))
  return siswaIds.filter((s) => !kunci.has(s)).map((siswaId) => ({
    id: uid(), siswaId, jenisId: jenis.id, nama: jenis.nama, periode, tahunAjaran, jumlah: jenis.nominal,
    jatuhTempo: jenis.periode === 'bulanan' ? tempoBulan(periode, jenis.tanggalTempo) : tempoSekali || `${tahunAjaran.slice(0, 4)}-07-${pad(Math.min(jenis.tanggalTempo, 31))}`,
  }))
}

export function nomorKuitansi(ada: Pembayaran[], tanggal: string) {
  const [y, m] = tanggal.split('-')
  const awal = `KW/${y}/${m}/`
  const n = ada.filter((b) => b.noKuitansi.startsWith(awal)).map((b) => Number(b.noKuitansi.slice(awal.length)) || 0)
  return awal + String((n.length ? Math.max(...n) : 0) + 1).padStart(4, '0')
}

export interface Tunggakan { siswaId: string; item: Tagihan[]; total: number; hariTerlambat: number }
const selisihHari = (a: string, b: string) => Math.floor((Date.parse(b) - Date.parse(a)) / 864e5)
/** Siswa dengan tagihan lewat jatuh tempo yang belum lunas, diurutkan dari tunggakan terbesar. */
export function daftarTunggakan(tagihan: Tagihan[], bayar: Pembayaran[], hariIni: string): Tunggakan[] {
  const per = new Map<string, Tunggakan>()
  for (const t of tagihan) {
    const s = sisa(t, bayar)
    if (!s || t.jatuhTempo >= hariIni) continue
    const x = per.get(t.siswaId) ?? { siswaId: t.siswaId, item: [], total: 0, hariTerlambat: 0 }
    x.item.push(t); x.total += s; x.hariTerlambat = Math.max(x.hariTerlambat, selisihHari(t.jatuhTempo, hariIni))
    per.set(t.siswaId, x)
  }
  return [...per.values()].sort((a, b) => b.total - a.total)
}

export interface RingkasPengingat { tunggak: Tunggakan[]; segera: { siswa: number; total: number }; belumDibuat: string[] }
/** Bahan notifikasi: siswa menunggak, tagihan yang jatuh tempo dalam `hari` hari, dan iuran bulanan yang tagihan bulan ini belum dibuat. */
export function ringkasPengingat(tagihan: Tagihan[], bayar: Pembayaran[], jenis: JenisBayar[], hariIni: string, hari = 3): RingkasPengingat {
  const lunas = new Map<string, number>()
  for (const b of bayar) lunas.set(b.tagihanId, (lunas.get(b.tagihanId) ?? 0) + b.jumlah)
  const terbuka = tagihan.filter((t) => tagihanBersih(t) > (lunas.get(t.id) ?? 0))
  const segera = terbuka.filter((t) => t.jatuhTempo >= hariIni && selisihHari(hariIni, t.jatuhTempo) <= hari)
  const bulan = hariIni.slice(0, 7)
  return {
    tunggak: daftarTunggakan(terbuka, bayar, hariIni),
    segera: { siswa: new Set(segera.map((t) => t.siswaId)).size, total: segera.reduce((a, t) => a + sisa(t, bayar), 0) },
    belumDibuat: jenis.filter((j) => j.aktif && j.periode === 'bulanan' && !tagihan.some((t) => t.jenisId === j.id && t.periode === bulan)).map((j) => j.nama),
  }
}

/** Nomor telepon orang tua/wali untuk dikirimi pengingat (urutan: wali, ibu, ayah, siswa). */
export const teleponOrtu = (s: Siswa) => [s.wali?.telepon, s.ibu?.telepon, s.ayah?.telepon, s.telepon].find((x) => x && x.replace(/\D/g, '').length >= 8)
export function linkWa(telepon: string, pesan: string) {
  let d = telepon.replace(/\D/g, '')
  if (d.startsWith('0')) d = '62' + d.slice(1)
  else if (d.startsWith('8')) d = '62' + d
  return `https://wa.me/${d}?text=${encodeURIComponent(pesan)}`
}

export function pesanPengingat(o: { sekolah: string; siswa: string; kelas?: string; t: Tunggakan; bayar: Pembayaran[]; hariIni: string; kontak?: string }) {
  const baris = o.t.item.map((i) => `• ${[i.nama, namaPeriode(i.periode)].filter(Boolean).join(' ')}: ${rp(sisa(i, o.bayar))} (jatuh tempo ${i.jatuhTempo.split('-').reverse().join('-')})`)
  return [
    `Yth. Orang Tua/Wali dari ${o.siswa}${o.kelas ? ` (Kelas ${o.kelas})` : ''},`,
    '',
    `Kami dari ${o.sekolah} menginformasikan bahwa pembayaran berikut belum kami terima:`,
    ...baris,
    `Total: ${rp(o.t.total)}`,
    '',
    'Mohon pembayaran dapat segera diselesaikan. Bila sudah membayar, abaikan pesan ini dan mohon kirim bukti pembayaran kepada kami.',
    ...(o.kontak ? [`Informasi: ${o.kontak}`] : []),
    'Terima kasih atas perhatian dan kerja samanya.',
  ].join('\n')
}

/** Terbilang sederhana untuk kuitansi (sampai triliun). */
export function terbilang(n: number): string {
  n = Math.floor(Math.abs(n))
  const s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas']
  const t = (x: number): string => {
    if (x < 12) return s[x]
    if (x < 20) return `${s[x - 10]} belas`
    if (x < 100) return `${s[Math.floor(x / 10)]} puluh${x % 10 ? ' ' + s[x % 10] : ''}`
    if (x < 200) return `seratus${x % 100 ? ' ' + t(x % 100) : ''}`
    if (x < 1000) return `${s[Math.floor(x / 100)]} ratus${x % 100 ? ' ' + t(x % 100) : ''}`
    if (x < 2000) return `seribu${x % 1000 ? ' ' + t(x % 1000) : ''}`
    if (x < 1e6) return `${t(Math.floor(x / 1000))} ribu${x % 1000 ? ' ' + t(x % 1000) : ''}`
    if (x < 1e9) return `${t(Math.floor(x / 1e6))} juta${x % 1e6 ? ' ' + t(x % 1e6) : ''}`
    if (x < 1e12) return `${t(Math.floor(x / 1e9))} miliar${x % 1e9 ? ' ' + t(x % 1e9) : ''}`
    return `${t(Math.floor(x / 1e12))} triliun${x % 1e12 ? ' ' + t(x % 1e12) : ''}`
  }
  return n === 0 ? 'nol' : t(n)
}
