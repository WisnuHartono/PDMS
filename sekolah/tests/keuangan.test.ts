import { describe, expect, it } from 'vitest'
import { buatTagihan, daftarTunggakan, linkWa, nomorKuitansi, pesanPengingat, sisa, status, tempoBulan, terbilang } from '../src/keuangan'
import type { JenisBayar, Pembayaran, Tagihan } from '../src/types'

const spp: JenisBayar = { id: 'j1', nama: 'SPP', nominal: 150000, periode: 'bulanan', tanggalTempo: 10, aktif: true }
let n = 0
const uid = () => 'id' + ++n
const byr = (tagihanId: string, jumlah: number, noKuitansi = 'KW/2026/12/0001'): Pembayaran => ({ id: uid(), tagihanId, siswaId: 's1', tanggal: '2026-12-05', jumlah, metode: 'Tunai', noKuitansi })

describe('keuangan', () => {
  it('membuat tagihan bulanan tanpa duplikat', () => {
    const a = buatTagihan(spp, ['s1', 's2'], '2026-12', '2026/2027', [], uid)
    expect(a).toHaveLength(2)
    expect(a[0].jatuhTempo).toBe('2026-12-10')
    expect(buatTagihan(spp, ['s1', 's2', 's3'], '2026-12', '2026/2027', a, uid).map((t) => t.siswaId)).toEqual(['s3'])
  })
  it('jatuh tempo dipotong ke akhir bulan', () => { expect(tempoBulan('2027-02', 31)).toBe('2027-02-28') })
  it('status: lunas, sebagian, belum, menunggak', () => {
    const t: Tagihan = { id: 't1', siswaId: 's1', jenisId: 'j1', nama: 'SPP', periode: '2026-12', tahunAjaran: '2026/2027', jumlah: 150000, potongan: 50000, jatuhTempo: '2026-12-10' }
    expect(status(t, [], '2026-12-01')).toBe('Belum bayar')
    expect(status(t, [byr('t1', 40000)], '2026-12-01')).toBe('Sebagian')
    expect(sisa(t, [byr('t1', 40000)])).toBe(60000)
    expect(status(t, [byr('t1', 40000)], '2026-12-11')).toBe('Menunggak')
    expect(status(t, [byr('t1', 100000)], '2026-12-31')).toBe('Lunas')
  })
  it('nomor kuitansi berurutan per bulan', () => {
    expect(nomorKuitansi([], '2026-12-05')).toBe('KW/2026/12/0001')
    expect(nomorKuitansi([byr('t', 1, 'KW/2026/12/0007')], '2026-12-20')).toBe('KW/2026/12/0008')
    expect(nomorKuitansi([byr('t', 1, 'KW/2026/12/0007')], '2027-01-02')).toBe('KW/2027/01/0001')
  })
  it('tunggakan diurutkan terbesar dan memuat sisa + hari terlambat', () => {
    const a = buatTagihan(spp, ['s1', 's2'], '2026-11', '2026/2027', [], uid)
    const b = buatTagihan(spp, ['s1'], '2026-12', '2026/2027', a, uid)
    const semua = [...a, ...b]
    const x = daftarTunggakan(semua, [byr(a[1].id, 150000)], '2026-12-20')
    expect(x).toHaveLength(1)
    expect(x[0]).toMatchObject({ siswaId: 's1', total: 300000, hariTerlambat: 40 })
  })
  it('pesan pengingat memuat rincian dan total; link WA menormalkan nomor', () => {
    const a = buatTagihan(spp, ['s1'], '2026-11', '2026/2027', [], uid)
    const [tg] = daftarTunggakan(a, [], '2026-12-20')
    const p = pesanPengingat({ sekolah: 'SD Contoh', siswa: 'Ahmad', kelas: '3A', t: tg, bayar: [], hariIni: '2026-12-20' })
    expect(p).toContain('Ahmad (Kelas 3A)'); expect(p).toContain('SPP November 2026: Rp 150.000'); expect(p).toContain('Total: Rp 150.000')
    expect(linkWa('0812-3456-789', 'Halo')).toBe('https://wa.me/628123456789?text=Halo')
    expect(linkWa('+62 812 3456 789', 'a b')).toContain('wa.me/628123456789?text=a%20b')
  })
  it('terbilang', () => {
    expect(terbilang(150000)).toBe('seratus lima puluh ribu')
    expect(terbilang(1250000)).toBe('satu juta dua ratus lima puluh ribu')
    expect(terbilang(1000)).toBe('seribu')
    expect(terbilang(0)).toBe('nol')
  })
})
