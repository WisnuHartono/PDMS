// Laporan keuangan harian/bulanan dari Buku Kas Umum dan pembayaran siswa. Murni (tanpa UI) supaya mudah diuji.
import type { Lembar } from './ekspor'
import { namaPeriode } from './keuangan'
import type { Arsip, Pembayaran, Tagihan } from './types'

export interface BarisKas { id: string; tanggal: string; bukti: string; uraian: string; sumber: string; masuk: number; keluar: number; saldo: number }
export interface LaporanKas {
  saldoAwal: number; masuk: number; keluar: number; saldoAkhir: number; baris: BarisKas[]
  harian: { tanggal: string; masuk: number; keluar: number; saldo: number }[]
  sumber: { nama: string; masuk: number; keluar: number }[]
}
const n = (v: unknown) => Number(v) || 0
const rekap = <T,>(list: T[], kunci: (x: T) => string) => { const m = new Map<string, T[]>(); for (const x of list) m.set(kunci(x), [...(m.get(kunci(x)) ?? []), x]); return m }
const jml = <T,>(l: T[], f: (x: T) => number) => l.reduce((a, x) => a + f(x), 0)

export function laporanKas(arsip: Arsip[], dari: string, sampai: string, sumber = ''): LaporanKas {
  const semua = arsip.filter((a) => a.register === 'bku' && a.data.tanggal && (!sumber || a.data.sumber === sumber))
    .sort((a, b) => String(a.data.tanggal).localeCompare(String(b.data.tanggal)) || a.dibuat.localeCompare(b.dibuat))
  const saldoAwal = jml(semua.filter((a) => String(a.data.tanggal) < dari), (a) => n(a.data.masuk) - n(a.data.keluar))
  let saldo = saldoAwal
  const baris = semua.filter((a) => String(a.data.tanggal) >= dari && String(a.data.tanggal) <= sampai).map((a) => {
    const masuk = n(a.data.masuk), keluar = n(a.data.keluar)
    saldo += masuk - keluar
    return { id: a.id, tanggal: String(a.data.tanggal), bukti: String(a.data.bukti ?? ''), uraian: String(a.data.uraian ?? ''), sumber: String(a.data.sumber ?? ''), masuk, keluar, saldo }
  })
  return {
    saldoAwal, masuk: jml(baris, (b) => b.masuk), keluar: jml(baris, (b) => b.keluar), saldoAkhir: saldo, baris,
    harian: [...rekap(baris, (b) => b.tanggal)].map(([tanggal, l]) => ({ tanggal, masuk: jml(l, (b) => b.masuk), keluar: jml(l, (b) => b.keluar), saldo: l[l.length - 1].saldo })),
    sumber: [...rekap(baris, (b) => b.sumber || '(tanpa sumber)')].map(([nama, l]) => ({ nama, masuk: jml(l, (b) => b.masuk), keluar: jml(l, (b) => b.keluar) })),
  }
}

export interface PenerimaanSiswa { rinci: { b: Pembayaran; t?: Tagihan }[]; jenis: { nama: string; transaksi: number; jumlah: number }[]; metode: { nama: string; jumlah: number }[]; total: number }
export function penerimaanSiswa(bayar: Pembayaran[], tagihan: Tagihan[], dari: string, sampai: string): PenerimaanSiswa {
  const t = new Map(tagihan.map((x) => [x.id, x]))
  const rinci = bayar.filter((b) => b.tanggal >= dari && b.tanggal <= sampai).sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.noKuitansi.localeCompare(b.noKuitansi)).map((b) => ({ b, t: t.get(b.tagihanId) }))
  return {
    rinci, total: jml(rinci, (x) => x.b.jumlah),
    jenis: [...rekap(rinci, (x) => x.t?.nama ?? 'Lainnya')].map(([nama, l]) => ({ nama, transaksi: l.length, jumlah: jml(l, (x) => x.b.jumlah) })),
    metode: [...rekap(rinci, (x) => x.b.metode)].map(([nama, l]) => ({ nama, jumlah: jml(l, (x) => x.b.jumlah) })),
  }
}

export function lembarLaporan(l: LaporanKas, p: PenerimaanSiswa, info: { sekolah: string; periode: string; sumber: string; siswa: (id: string) => string; kelas: (id: string) => string }): Lembar[] {
  return [
    { nama: 'Ringkasan', kolom: ['Keterangan', 'Nilai'], rupiah: [1], baris: [
      ['Sekolah', info.sekolah], ['Periode', info.periode], ['Sumber dana', info.sumber || 'Semua sumber dana'],
      ['Saldo awal', l.saldoAwal], ['Penerimaan', l.masuk], ['Pengeluaran', l.keluar], ['Saldo akhir', l.saldoAkhir],
      ...l.sumber.flatMap((s) => [[`Penerimaan ${s.nama}`, s.masuk], [`Pengeluaran ${s.nama}`, s.keluar]] as [string, number][]),
      ...p.jenis.map((j) => [`Pembayaran siswa: ${j.nama} (${j.transaksi} transaksi)`, j.jumlah] as [string, number]),
    ] },
    { nama: 'Buku Kas', rupiah: [5, 6, 7], kolom: ['No', 'Tanggal', 'No. Bukti', 'Uraian', 'Sumber Dana', 'Penerimaan', 'Pengeluaran', 'Saldo'], baris: [
      [undefined, undefined, undefined, 'Saldo awal', undefined, undefined, undefined, l.saldoAwal],
      ...l.baris.map((b, i) => [i + 1, b.tanggal, b.bukti, b.uraian, b.sumber, b.masuk || undefined, b.keluar || undefined, b.saldo]),
      [undefined, undefined, undefined, 'Jumlah', undefined, l.masuk, l.keluar, l.saldoAkhir],
    ] },
    { nama: 'Rekap Harian', rupiah: [1, 2, 3], kolom: ['Tanggal', 'Penerimaan', 'Pengeluaran', 'Saldo'], baris: l.harian.map((h) => [h.tanggal, h.masuk, h.keluar, h.saldo]) },
    { nama: 'Pembayaran Siswa', rupiah: [7], kolom: ['No', 'Tanggal', 'No. Kuitansi', 'Siswa', 'Kelas', 'Untuk', 'Metode', 'Jumlah'], baris: [
      ...p.rinci.map(({ b, t }, i) => [i + 1, b.tanggal, b.noKuitansi, info.siswa(b.siswaId), info.kelas(b.siswaId), t ? [t.nama, namaPeriode(t.periode)].filter(Boolean).join(' ') : '', b.metode, b.jumlah]),
      [undefined, undefined, undefined, 'Jumlah', undefined, undefined, undefined, p.total],
    ] },
  ]
}
