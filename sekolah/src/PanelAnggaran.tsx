// Anggaran dan realisasi: pos RKAS dibandingkan dengan pengeluaran di Buku Kas Umum.
import { useMemo, useState } from 'react'
import { BATAS_HAMPIR, realisasiAnggaran, tahunPos, type StatusPos } from './anggaran'
import { rp } from './keuangan'
import { keBuku } from './pages/Administrasi'
import { KopSurat, TandaTangan, pejabat } from './print'
import { bolehBidang } from './security/sesi'
import { put, useCol } from './store'
import type { Arsip } from './types'
import { Btn, Card, Empty, Ringkas, printDoc, toast, useNav } from './ui'
import { fmtTanggal, today } from './util'

const LABEL: Record<StatusPos, [string, string]> = { aman: ['Aman', 'ok'], hampir: ['Hampir habis', 'warn'], lebih: ['Melebihi anggaran', 'bad'], belum: ['Belum dipakai', ''] }
export function PanelAnggaran() {
  const arsip = useCol('arsip'), nav = useNav(), kini = Number(today().slice(0, 4))
  const [tahun, setTahun] = useState(kini), [sumber, setSumber] = useState(''), [buka, setBuka] = useState<string>(), [n, setN] = useState(10)
  const pos = arsip.filter((a) => a.register === 'rkas'), semuaTahun = [...new Set([kini, ...pos.map(tahunPos)])].sort((a, b) => b - a)
  const d = useMemo(() => realisasiAnggaran(arsip, tahun, sumber), [arsip, tahun, sumber]), pilihan = useMemo(() => realisasiAnggaran(arsip, tahun).sumber.map((s) => s.nama), [arsip, tahun])
  const keRegister = (r: string) => () => { keBuku('keuangan', r); nav.open('administrasi', { label: 'Keuangan & SPP', page: 'keuangan' }) }
  const taut = async (a: Arsip, kode: string) => { await put('arsip', { ...a, data: { ...a.data, kode }, diubah: new Date().toISOString() }); toast('Pengeluaran dimasukkan ke pos anggaran') }
  const cetak = () => printDoc(<div className="doc landscape"><KopSurat judul="LAPORAN REALISASI ANGGARAN" sub={`Tahun Anggaran ${tahun}${sumber ? ` · ${sumber}` : ''}, sampai ${fmtTanggal(today())}`} />
    <table className="nilai"><thead><tr><th style={{ width: 30 }}>No</th><th>Kode</th><th>Kegiatan</th><th>Sumber dana</th><th>Anggaran</th><th>Realisasi</th><th>Sisa</th><th>Serapan</th></tr></thead><tbody>
      {d.pos.map((p, i) => <tr key={p.kode}><td className="c">{i + 1}</td><td>{p.kode === p.kegiatan ? '-' : p.kode}</td><td>{p.kegiatan}</td><td>{p.sumber || '-'}</td><td className="r">{rp(p.anggaran)}</td><td className="r">{rp(p.realisasi)}</td><td className="r">{rp(p.sisa)}</td><td className="c">{p.persen}%</td></tr>)}
      <tr><td colSpan={4}><b>Jumlah</b></td><td className="r"><b>{rp(d.anggaran)}</b></td><td className="r"><b>{rp(d.realisasi)}</b></td><td className="r"><b>{rp(d.anggaran - d.realisasi)}</b></td><td className="c"><b>{d.anggaran ? Math.round((d.realisasi / d.anggaran) * 100) : 0}%</b></td></tr></tbody></table>
    {d.lepas.length > 0 && <p>Pengeluaran di luar pos anggaran: {rp(d.totalLepas)} ({d.lepas.length} transaksi).</p>}
    <TandaTangan kiri={pejabat('kepsek')} kanan={pejabat('bendahara')} tanggal={today()} /></div>)
  return <Card title={`Anggaran dan realisasi ${tahun}`} actions={<div className="filters">
    <select aria-label="Tahun anggaran" value={tahun} onChange={(e) => setTahun(Number(e.target.value))}>{semuaTahun.map((t) => <option key={t}>{t}</option>)}</select>
    <select aria-label="Sumber dana" value={sumber} onChange={(e) => setSumber(e.target.value)}><option value="">Semua sumber dana</option>{pilihan.map((s) => <option key={s}>{s}</option>)}</select>
    {bolehBidang('keuangan') && <Btn icon="edit" onClick={keRegister('rkas')}>Isi RKAS</Btn>}<Btn icon="print" kind="primary" disabled={!d.pos.length} onClick={cetak}>Cetak</Btn></div>}>
    {!d.pos.length ? <Empty icon="uang">Belum ada pos anggaran {tahun}. Isi RKAS lebih dulu, lalu pilih kode posnya saat mencatat pengeluaran di Buku Kas Umum.</Empty> : <>
      <Ringkas butir={[
        { l: 'Anggaran', v: rp(d.anggaran), ket: `${d.pos.length} pos`, icon: 'uang' }, { l: 'Realisasi', v: rp(d.realisasi), ket: `${d.anggaran ? Math.round((d.realisasi / d.anggaran) * 100) : 0}% terserap`, icon: 'nilai' },
        { l: 'Sisa', v: rp(d.anggaran - d.realisasi), ket: 'belum dipakai', icon: 'administrasi', nada: d.realisasi > d.anggaran ? 'bad' : 'ok' },
        { l: 'Perlu dicek', v: d.pos.filter((p) => p.status === 'hampir' || p.status === 'lebih').length, ket: `terpakai ${BATAS_HAMPIR}% atau lebih`, icon: 'validasi', nada: d.pos.some((p) => p.status === 'lebih') ? 'bad' : d.pos.some((p) => p.status === 'hampir') ? 'warn' : 'ok' },
      ]} />
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Pos anggaran</th><th>Sumber dana</th><th className="r">Anggaran</th><th className="r">Realisasi</th><th className="r">Sisa</th><th className="ga-lebar">Serapan</th><th>Status</th></tr></thead>
        <tbody>{d.pos.map((p) => [<tr key={p.kode}>
          <td><b>{p.kegiatan}</b>{p.kode !== p.kegiatan && <div className="muted small">{p.kode}</div>}</td><td>{p.sumber || '-'}</td><td className="r nowrap">{rp(p.anggaran)}</td>
          <td className="r nowrap">{p.transaksi.length ? <button type="button" className="link" aria-expanded={buka === p.kode} onClick={() => setBuka(buka === p.kode ? undefined : p.kode)}>{rp(p.realisasi)}</button> : rp(0)}</td>
          <td className={`r nowrap ${p.sisa < 0 ? 'bad-t' : ''}`}>{rp(p.sisa)}</td>
          <td><div className={`ga-bar ${p.status}`}><i style={{ width: `${Math.min(100, p.persen)}%` }} /></div><small>{p.persen}%</small></td><td><span className={`pill ${LABEL[p.status][1]}`}>{LABEL[p.status][0]}</span></td></tr>,
          buka === p.kode && <tr key={`${p.kode}-r`} className="gj-rinci"><td colSpan={7}><ul>{p.transaksi.map((a) => <li key={a.id}>{fmtTanggal(String(a.data.tanggal))} · {String(a.data.uraian ?? '')} · <b>{rp(Number(a.data.keluar))}</b></li>)}</ul></td></tr>])}</tbody></table></div>
    </>}
    {d.lepas.length > 0 && <>
      <h4 className="sec">Pengeluaran di luar pos anggaran ({d.lepas.length}), {rp(d.totalLepas)}</h4>
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Tanggal</th><th>Uraian</th><th>Sumber dana</th><th className="r">Jumlah</th><th>Masukkan ke pos</th></tr></thead>
        <tbody>{d.lepas.slice(0, n).map((a) => <tr key={a.id}><td className="nowrap">{fmtTanggal(String(a.data.tanggal))}</td><td className="wide">{String(a.data.uraian ?? '')}{a.data.kode ? <div className="muted small">Kode {String(a.data.kode)} tidak ada di RKAS {tahun}</div> : null}</td><td>{String(a.data.sumber ?? '-')}</td><td className="r nowrap">{rp(Number(a.data.keluar))}</td>
          <td><select aria-label={`Pos anggaran untuk ${a.data.uraian}`} value="" disabled={!d.pos.length} onChange={(e) => taut(a, e.target.value)}><option value="">Pilih pos…</option>{d.pos.map((p) => <option key={p.kode} value={p.kode}>{p.kode === p.kegiatan ? p.kegiatan : `${p.kode} ${p.kegiatan}`}</option>)}</select></td></tr>)}</tbody></table></div>
      {d.lepas.length > n && <div className="bks-lagi"><Btn onClick={() => setN(n + 30)}>Tampilkan lagi</Btn></div>}
    </>}
  </Card>
}
