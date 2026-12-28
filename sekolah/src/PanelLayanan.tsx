// Ringkasan di atas register layanan siswa: rekap UKS, stok obat, siswa yang belum kembali, saldo tabungan, dan alumni.
import { useState } from 'react'
import { usePilihKelas } from './AlatDasar'
import { calonAlumni, dataAlumni, mutasiTabungan, saldoTabungan, stokObat } from './layananSiswa'
import { KopSurat, Isian, TandaTangan, pejabat } from './print'
import { putMany, useCol, useSekolah } from './store'
import type { Arsip, Siswa } from './types'
import { Btn, Card, Empty, printDoc, toast } from './ui'
import { BULAN, fmtTanggal, today, uid } from './util'

const rp = (n: number) => `Rp ${n.toLocaleString('id-ID')}`
const hitungPer = (a: Arsip[], k: string) => [...a.reduce((m, x) => m.set(String(x.data[k] || 'Belum diisi'), (m.get(String(x.data[k] || 'Belum diisi')) ?? 0) + 1), new Map<string, number>())].sort((x, y) => y[1] - x[1])

function RekapUks() {
  const arsip = useCol('arsip'), siswa = useCol('siswa'), [bln, setBln] = useState(today().slice(0, 7))
  const a = arsip.filter((x) => x.register === 'uks' && String(x.data.tanggal ?? '').startsWith(bln)), judul = `${BULAN[Number(bln.slice(5)) - 1]} ${bln.slice(0, 4)}`
  const sering = hitungPer(a, 'siswa').filter(([, n]) => n >= 3), pakai = a.filter((x) => x.data.obat), obat = hitungPer(pakai, 'obat')
  const tabel = (nama: string, baris: [string, number][]) => <table className="nilai"><thead><tr><th style={{ width: 40 }}>No</th><th>{nama}</th><th style={{ width: 110 }}>Jumlah kunjungan</th></tr></thead><tbody>{baris.map(([l, n], i) => <tr key={l}><td className="c">{i + 1}</td><td>{l}</td><td className="c">{n}</td></tr>)}</tbody></table>
  const cetak = () => printDoc(<div className="doc"><KopSurat judul="REKAP KUNJUNGAN UKS" sub={judul} /><p>Jumlah kunjungan: <b>{a.length}</b> dari {new Set(a.map((x) => x.data.siswa)).size} siswa.</p>{tabel('Keluhan', hitungPer(a, 'keluhan'))}{tabel('Hasil penanganan', hitungPer(a, 'hasil'))}{obat.length > 0 && tabel('Obat yang dipakai', obat)}<TandaTangan kiri={pejabat('kepsek')} kanan={{ jabatan: 'Petugas UKS' }} /></div>)
  return <Card title="Rekap bulanan" actions={<div className="filters"><input type="month" aria-label="Bulan" value={bln} onChange={(e) => setBln(e.target.value || today().slice(0, 7))} /><Btn icon="print" onClick={cetak} disabled={!a.length}>Cetak rekap</Btn></div>}>
    {!a.length ? <Empty>Tidak ada kunjungan pada {judul}.</Empty> : <><div className="al-angka"><div><b>{a.length}</b>kunjungan</div>{hitungPer(a, 'keluhan').slice(0, 3).map(([l, n]) => <div key={l}><b>{n}</b>{l.toLowerCase()}</div>)}</div>
      {sering.length > 0 && <p className="muted small">Berkunjung tiga kali atau lebih bulan ini: {sering.map(([id, n]) => `${siswa.find((s) => s.id === id)?.nama ?? '-'} (${n})`).join(', ')}.</p>}</>}
  </Card>
}

function Obat() {
  const arsip = useCol('arsip'), o = stokObat(arsip), dekat = (() => { const d = new Date(); d.setDate(d.getDate() + 60); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })()
  if (!o.length) return null
  const status = (x: (typeof o)[number]) => x.stok <= 0 ? ['bad', 'Habis'] : x.kedaluwarsa && x.kedaluwarsa < today() ? ['bad', 'Kedaluwarsa'] : x.kedaluwarsa && x.kedaluwarsa <= dekat ? ['warn', 'Segera kedaluwarsa'] : x.stok <= 5 ? ['warn', 'Menipis'] : ['ok', 'Cukup']
  return <Card title="Stok obat sekarang"><div className="table-wrap"><table className="tbl"><thead><tr><th>Nama obat</th><th className="r">Masuk</th><th className="r">Terpakai</th><th className="r">Sisa</th><th>Kedaluwarsa terdekat</th><th>Status</th></tr></thead><tbody>
    {o.map((x) => <tr key={x.nama}><td><b>{x.nama}</b></td><td className="r">{x.masuk}</td><td className="r">{x.keluar}</td><td className="r"><b>{x.stok}</b> {x.satuan}</td><td>{x.kedaluwarsa ? fmtTanggal(x.kedaluwarsa) : '-'}</td><td><span className={`pill ${status(x)[0]}`}>{status(x)[1]}</span></td></tr>)}</tbody></table></div>
    <p className="muted small">Pemakaian pada Kunjungan UKS ikut mengurangi stok bila nama obatnya sama.</p></Card>
}

function BelumKembali() {
  const arsip = useCol('arsip'), siswa = useCol('siswa'), a = arsip.filter((x) => x.register === 'izin-keluar' && x.data.kembali === 'Akan kembali' && x.data.tanggal === today())
  return a.length ? <Card title={`Belum kembali hari ini (${a.length})`}><p>{a.map((x) => `${siswa.find((s) => s.id === x.data.siswa)?.nama ?? '-'} (keluar ${x.data.jamKeluar ?? '-'})`).join(', ')}</p></Card> : null
}

export const BukuTabungan = ({ s, kelas, arsip }: { s: Siswa; kelas?: string; arsip: Arsip[] }) => {
  const m = mutasiTabungan(arsip, s.id)
  return <div className="doc"><KopSurat judul="BUKU TABUNGAN SISWA" /><Isian baris={[['Nama', <b>{s.nama}</b>, 'Kelas', kelas ?? '-'], ['NIPD / NISN', `${s.noInduk || '-'} / ${s.nisn || '-'}`, 'Saldo', <b>{rp(m.at(-1)?.saldo ?? 0)}</b>]]} />
    <table className="nilai"><thead><tr><th style={{ width: 34 }}>No</th><th style={{ width: 118 }}>Tanggal</th><th>Keterangan</th><th style={{ width: 96 }}>Setoran</th><th style={{ width: 96 }}>Penarikan</th><th style={{ width: 100 }}>Saldo</th><th style={{ width: 52 }}>Paraf</th></tr></thead>
      <tbody>{m.map((x, i) => <tr key={x.a.id}><td className="c">{i + 1}</td><td>{fmtTanggal(String(x.a.data.tanggal))}</td><td>{String(x.a.data.ket || x.a.data.jenis)}</td><td className="r">{x.setor ? rp(x.setor) : ''}</td><td className="r">{x.tarik ? rp(x.tarik) : ''}</td><td className="r">{rp(x.saldo)}</td><td /></tr>)}{!m.length && <tr><td colSpan={7} className="c">Belum ada transaksi.</td></tr>}</tbody></table>
    <TandaTangan kiri={{ jabatan: 'Orang Tua/Wali', atas: '' }} kanan={{ jabatan: 'Petugas Tabungan' }} /></div>
}
function Tabungan({ onTambah }: { onTambah: (d: Arsip['data']) => void }) {
  const { r, isi, pilih } = usePilihKelas(), arsip = useCol('arsip'), semua = arsip.filter((a) => a.register === 'tabungan').reduce((s, a) => s + (a.data.jenis === 'Penarikan' ? -1 : 1) * (Number(a.data.jumlah) || 0), 0)
  return <Card title="Saldo per siswa" actions={<Btn icon="print" disabled={!isi.length} onClick={() => printDoc(<>{isi.map((s) => <BukuTabungan key={s.id} s={s} kelas={r?.nama} arsip={arsip} />)}</>)}>Cetak buku satu kelas</Btn>}>
    <div className="ly-atas">{pilih}<span className="muted">Seluruh tabungan siswa: <b>{rp(semua)}</b></span></div>
    <div className="table-wrap"><table className="tbl"><thead><tr><th className="num">No</th><th>Nama</th><th className="r">Transaksi</th><th className="r">Saldo</th><th /></tr></thead><tbody>
      {isi.map((s, i) => <tr key={s.id}><td className="num">{i + 1}</td><td><b>{s.nama}</b></td><td className="r">{arsip.filter((a) => a.register === 'tabungan' && a.data.siswa === s.id).length}</td><td className="r"><b>{rp(saldoTabungan(arsip, s.id))}</b></td>
        <td className="row-actions nowrap"><Btn onClick={() => onTambah({ siswa: s.id, jenis: 'Setoran' })}>Setor</Btn><Btn onClick={() => onTambah({ siswa: s.id, jenis: 'Penarikan' })}>Tarik</Btn><Btn icon="print" kind="ghost" title="Cetak buku tabungan" onClick={() => printDoc(<BukuTabungan s={s} kelas={r?.nama} arsip={arsip} />)} /></td></tr>)}</tbody></table></div>
  </Card>
}

function Alumni() {
  const arsip = useCol('arsip'), siswa = useCol('siswa'), [th, setTh] = useState(''), semua = arsip.filter((a) => a.register === 'alumni'), calon = calonAlumni(siswa, arsip), sekolah = useSekolah()
  const tahun = [...new Set(semua.map((a) => String(a.data.tahun ?? '')).filter(Boolean))].sort().reverse(), a = semua.filter((x) => !th || String(x.data.tahun) === th), lanjut = hitungPer(a, 'lanjut')
  const ambil = async () => { const w = new Date().toISOString(); await putMany('arsip', calon.map((s) => ({ id: uid(), register: 'alumni', dibuat: w, data: dataAlumni(s) }))); toast(`${calon.length} alumni ditambahkan.`) }
  const cetak = () => printDoc(<div className="doc"><KopSurat judul="REKAP PENELUSURAN ALUMNI" sub={th ? `Lulusan tahun ${th}` : 'Semua tahun kelulusan'} /><table className="nilai"><thead><tr><th style={{ width: 40 }}>No</th><th>Setelah lulus</th><th style={{ width: 90 }}>Jumlah</th><th style={{ width: 90 }}>Persen</th></tr></thead><tbody>{lanjut.map(([l, n], i) => <tr key={l}><td className="c">{i + 1}</td><td>{l}</td><td className="c">{n}</td><td className="c">{Math.round(n / a.length * 100)}%</td></tr>)}</tbody></table>
    <table className="nilai"><thead><tr><th style={{ width: 40 }}>No</th><th>Sekolah, kampus, atau tempat kerja</th><th style={{ width: 90 }}>Jumlah</th></tr></thead><tbody>{hitungPer(a.filter((x) => x.data.tempat), 'tempat').map(([l, n], i) => <tr key={l}><td className="c">{i + 1}</td><td>{l}</td><td className="c">{n}</td></tr>)}</tbody></table><TandaTangan kanan={pejabat('kepsek')} /></div>)
  return <Card title={`Penelusuran alumni ${sekolah.nama}`} actions={<div className="filters">{calon.length > 0 && <Btn icon="siswa" kind="primary" onClick={ambil}>Ambil {calon.length} siswa yang sudah lulus</Btn>}<select aria-label="Tahun lulus" value={th} onChange={(e) => setTh(e.target.value)}><option value="">Semua tahun</option>{tahun.map((x) => <option key={x}>{x}</option>)}</select><Btn icon="print" onClick={cetak} disabled={!a.length}>Cetak rekap</Btn></div>}>
    {a.length ? <div className="al-angka"><div><b>{a.length}</b>alumni</div>{lanjut.map(([l, n]) => <div key={l}><b>{n}</b>{l.toLowerCase()}</div>)}</div> : <Empty>{calon.length ? 'Ambil dulu data siswa yang sudah lulus.' : 'Siswa yang diluluskan lewat menu Kenaikan Kelas akan muncul di sini untuk diambil.'}</Empty>}
  </Card>
}

export function PanelLayanan({ reg, onTambah }: { reg: string; onTambah: (d: Arsip['data']) => void }) {
  return reg === 'uks' ? <RekapUks /> : reg === 'obat' ? <Obat /> : reg === 'izin-keluar' ? <BelumKembali /> : reg === 'tabungan' ? <Tabungan onTambah={onTambah} /> : reg === 'alumni' ? <Alumni /> : null
}
