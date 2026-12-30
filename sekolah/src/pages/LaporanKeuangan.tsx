import { useMemo, useState } from 'react'
import { SUMBER_DANA } from '../administrasi'
import { belumDiBku, catatBku } from '../bku'
import { MIME_XLSX, buatXlsx } from '../ekspor'
import { petaKelas } from '../kelas'
import { namaPeriode, rp } from '../keuangan'
import { laporanKas, lembarLaporan, penerimaanSiswa } from '../laporanKas'
import { KopSurat, TandaTangan, pejabat } from '../print'
import { useCol, useSekolah } from '../store'
import { Btn, Card, Empty, Ringkas, printDoc, toast } from '../ui'
import { download, fmtTanggal, fmtTanggalHari, today } from '../util'

export default function LaporanKeuangan() {
  const s = useSekolah(), arsip = useCol('arsip'), bayar = useCol('pembayaran'), tagihan = useCol('tagihan'), siswa = useCol('siswa'), rombel = useCol('rombel')
  const [mode, setMode] = useState<'harian' | 'bulanan'>('harian')
  const [tgl, setTgl] = useState(today()), [bln, setBln] = useState(today().slice(0, 7)), [sumber, setSumber] = useState('')
  const [dari, sampai] = mode === 'harian' ? [tgl, tgl] : [`${bln}-01`, `${bln}-31`]
  const periode = mode === 'harian' ? fmtTanggalHari(tgl) : namaPeriode(bln)
  const l = useMemo(() => laporanKas(arsip, dari, sampai, sumber), [arsip, dari, sampai, sumber])
  const p = useMemo(() => penerimaanSiswa(bayar, tagihan, dari, sampai), [bayar, tagihan, dari, sampai])
  const belum = belumDiBku(bayar, arsip).filter((b) => b.tanggal >= dari && b.tanggal <= sampai)
  const nama = useMemo(() => new Map(siswa.map((x) => [x.id, x.nama])), [siswa]), kelas = useMemo(() => petaKelas(rombel, s.tahunAjaranAktif), [rombel, s.tahunAjaranAktif])

  const excel = () => {
    const isi = buatXlsx(lembarLaporan(l, p, { sekolah: s.nama, periode, sumber, siswa: (id) => nama.get(id) ?? '(siswa dihapus)', kelas: (id) => kelas.get(id) ?? '' }))
    download(`laporan-keuangan-${mode === 'harian' ? tgl : bln}.xlsx`, new Blob([isi as BlobPart], { type: MIME_XLSX }))
  }
  const cetak = () => printDoc(
    <div className="doc landscape">
      <KopSurat judul={`LAPORAN KEUANGAN ${mode === 'harian' ? 'HARIAN' : 'BULANAN'}`} sub={`${periode} · ${sumber || 'Semua sumber dana'}`} />
      <table className="nilai">
        <thead><tr><th style={{ width: 28 }}>No</th><th>Tanggal</th><th>No. Bukti</th><th>Uraian</th><th>Sumber Dana</th><th>Penerimaan</th><th>Pengeluaran</th><th>Saldo</th></tr></thead>
        <tbody>
          <tr><td /><td /><td /><td colSpan={4}><b>Saldo awal</b></td><td className="r"><b>{rp(l.saldoAwal)}</b></td></tr>
          {l.baris.map((b, i) => <tr key={b.id}><td className="c">{i + 1}</td><td>{fmtTanggal(b.tanggal)}</td><td>{b.bukti}</td><td>{b.uraian}</td><td>{b.sumber}</td><td className="r">{b.masuk ? rp(b.masuk) : ''}</td><td className="r">{b.keluar ? rp(b.keluar) : ''}</td><td className="r">{rp(b.saldo)}</td></tr>)}
          <tr><td colSpan={5}><b>Jumlah dan saldo akhir</b></td><td className="r"><b>{rp(l.masuk)}</b></td><td className="r"><b>{rp(l.keluar)}</b></td><td className="r"><b>{rp(l.saldoAkhir)}</b></td></tr>
        </tbody>
      </table>
      {!sumber && p.jenis.length > 0 && (
        <table className="nilai">
          <thead><tr><th>Penerimaan dari pembayaran siswa</th><th>Transaksi</th><th>Jumlah</th></tr></thead>
          <tbody>{p.jenis.map((j) => <tr key={j.nama}><td>{j.nama}</td><td className="c">{j.transaksi}</td><td className="r">{rp(j.jumlah)}</td></tr>)}<tr><td colSpan={2}><b>Jumlah</b></td><td className="r"><b>{rp(p.total)}</b></td></tr></tbody>
        </table>
      )}
      <TandaTangan kiri={pejabat('kepsek')} kanan={pejabat('bendahara')} />
    </div>,
  )

  return (
    <>
      <Card title={`Laporan ${mode} · ${periode}`} actions={<div className="filters"><Btn icon="download" onClick={excel}>Excel</Btn><Btn icon="print" kind="primary" onClick={cetak}>Cetak</Btn></div>}>
        <div className="filters bar">
          <select aria-label="Jenis laporan" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}><option value="harian">Harian</option><option value="bulanan">Bulanan</option></select>
          {mode === 'harian' ? <input aria-label="Tanggal laporan" type="date" value={tgl} onChange={(e) => e.target.value && setTgl(e.target.value)} /> : <input aria-label="Bulan laporan" type="month" value={bln} onChange={(e) => e.target.value && setBln(e.target.value)} />}
          <select aria-label="Sumber dana" value={sumber} onChange={(e) => setSumber(e.target.value)}><option value="">Semua sumber dana</option>{SUMBER_DANA.map((x) => <option key={x}>{x}</option>)}</select>
        </div>
        <Ringkas butir={[
          { l: 'Saldo awal', v: rp(l.saldoAwal), icon: 'uang' },
          { l: 'Penerimaan', v: rp(l.masuk), icon: 'download', nada: 'ok' },
          { l: 'Pengeluaran', v: rp(l.keluar), icon: 'upload', nada: 'warn' },
          { l: 'Saldo akhir', v: rp(l.saldoAkhir), icon: 'validasi', nada: l.saldoAkhir < 0 ? 'bad' : 'ok' },
        ]} />
        {belum.length > 0 && <div className="notice warn" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}><span style={{ flex: 1 }}>{belum.length} pembayaran siswa pada periode ini ({rp(belum.reduce((a, b) => a + b.jumlah, 0))}) belum tercatat di Buku Kas Umum, sehingga belum masuk saldo.</span><Btn onClick={async () => { for (const b of belum) await catatBku(b); toast(`${belum.length} pembayaran dicatat`) }}>Catat sekarang</Btn></div>}
        {!l.baris.length ? <Empty icon="uang">Tidak ada transaksi pada periode ini. Penerimaan dan pengeluaran dibaca dari Buku Kas Umum di menu Administrasi Sekolah.</Empty> : (
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>Tanggal</th><th>No. bukti</th><th>Uraian</th><th>Sumber dana</th><th className="r">Penerimaan</th><th className="r">Pengeluaran</th><th className="r">Saldo</th></tr></thead>
            <tbody>{l.baris.map((b) => <tr key={b.id}><td className="nowrap">{fmtTanggal(b.tanggal)}</td><td>{b.bukti}</td><td>{b.uraian}</td><td>{b.sumber}</td><td className="r">{b.masuk ? rp(b.masuk) : ''}</td><td className="r">{b.keluar ? rp(b.keluar) : ''}</td><td className="r">{rp(b.saldo)}</td></tr>)}</tbody>
          </table></div>
        )}
      </Card>
      <div className="grid-2">
        {mode === 'bulanan' && <Card title="Rekap per hari">
          {!l.harian.length ? <p className="muted">Belum ada transaksi.</p> : <table className="tbl"><thead><tr><th>Tanggal</th><th className="r">Penerimaan</th><th className="r">Pengeluaran</th><th className="r">Saldo</th></tr></thead><tbody>{l.harian.map((h) => <tr key={h.tanggal}><td>{fmtTanggal(h.tanggal)}</td><td className="r">{rp(h.masuk)}</td><td className="r">{rp(h.keluar)}</td><td className="r">{rp(h.saldo)}</td></tr>)}</tbody></table>}
        </Card>}
        {!sumber && <Card title="Pembayaran siswa">
          {!p.jenis.length ? <p className="muted">Belum ada pembayaran siswa pada periode ini.</p> : <table className="tbl"><thead><tr><th>Jenis</th><th className="r">Transaksi</th><th className="r">Jumlah</th></tr></thead><tbody>{p.jenis.map((j) => <tr key={j.nama}><td>{j.nama}</td><td className="r">{j.transaksi}</td><td className="r">{rp(j.jumlah)}</td></tr>)}<tr><td colSpan={2}><b>Jumlah</b></td><td className="r"><b>{rp(p.total)}</b></td></tr></tbody></table>}
          {p.metode.length > 0 && <p className="muted small">{p.metode.map((m) => `${m.nama}: ${rp(m.jumlah)}`).join(' · ')}</p>}
        </Card>}
        {mode === 'harian' && <Card title="Rekap sumber dana">
          {!l.sumber.length ? <p className="muted">Belum ada transaksi.</p> : <table className="tbl"><thead><tr><th>Sumber dana</th><th className="r">Penerimaan</th><th className="r">Pengeluaran</th></tr></thead><tbody>{l.sumber.map((x) => <tr key={x.nama}><td>{x.nama}</td><td className="r">{rp(x.masuk)}</td><td className="r">{rp(x.keluar)}</td></tr>)}</tbody></table>}
        </Card>}
      </div>
    </>
  )
}
