import { InfoLibur } from '../KalenderPendidikan'
import { useMemo, useState } from 'react'
import { GuruPengganti } from '../GuruPengganti'
import { KopSurat, RekapBulanan, TandaTangan } from '../print'
import { PapanHadir, PilihHari } from '../PapanHadir'
import { PindaiKartu } from '../PindaiKartu'
import { lembarSebelum } from '../hadir'
import { useTab } from '../kelas'
import { getSekolah, useCol } from '../store'
import { STATUS_HADIR_PEGAWAI, type JenisPegawai, type StatusHadir } from '../types'
import { Btn, Card, Empty, PageHead, Tabs, printDoc } from '../ui'
import { BULAN, fmtTanggalHari, namaPegawai, today } from '../util'

export default function AbsensiPegawai() {
  const [tab, setTab] = useTab<'harian' | 'pindai' | 'pengganti' | 'rekap'>('absensiPegawai', 'harian')
  return (
    <div>
      <PageHead title="Absensi Guru & Pegawai" sub="Kehadiran pendidik, tenaga kependidikan, dan pegawai yayasan" />
      <Tabs tabs={[['harian', 'Input Harian'], ['pindai', 'Pindai Kartu'], ['pengganti', 'Guru Pengganti'], ['rekap', 'Rekap Bulanan']]} value={tab} onChange={setTab} />
      {tab === 'harian' ? <Harian /> : tab === 'pindai' ? <PindaiKartu rombel={[]} pegawai /> : tab === 'pengganti' ? <GuruPengganti /> : <Rekap />}
    </div>
  )
}

function Harian() {
  const pegawai = useCol('pegawai')
  const absensi = useCol('absensi')
  const [tgl, setTgl] = useState(today())
  const [jenis, setJenis] = useState('')
  const id = `pegawai|${tgl}|pegawai`
  const orang = useMemo(() => pegawai.filter((p) => p.aktif && (!jenis || p.jenis === jenis)).sort((a, b) => a.nama.localeCompare(b.nama)).map((p) => ({ id: p.id, nama: namaPegawai(p), sub: p.jabatan || p.jenis, foto: p.foto })), [pegawai, jenis])
  if (!pegawai.length) return <Empty>Belum ada data guru / pegawai.</Empty>
  return (
    <PapanHadir key={id} lembar={{ id, jenis: 'pegawai', tanggal: tgl }} orang={orang} pilihan={STATUS_HADIR_PEGAWAI} lalu={lembarSebelum(absensi, 'pegawai', tgl)} jam judul={fmtTanggalHari(tgl)}
      aksi={<div className="filters">
        <select aria-label="Saring jenis pegawai" value={jenis} onChange={(e) => setJenis(e.target.value)}><option value="">Semua pegawai</option>{(['Guru', 'Tenaga Kependidikan', 'Yayasan'] as JenisPegawai[]).map((j) => <option key={j}>{j}</option>)}</select>
        <PilihHari tgl={tgl} onChange={setTgl} />
      </div>}>
      <InfoLibur tanggal={tgl} />
    </PapanHadir>
  )
}

function Rekap() {
  const pegawai = useCol('pegawai')
  const absensi = useCol('absensi')
  const now = new Date()
  const [bln, setBln] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)
  const [y, m] = bln.split('-').map(Number)
  const lembar = absensi.filter((a) => a.jenis === 'pegawai' && a.tanggal.startsWith(bln))
  const orang = pegawai.filter((p) => p.aktif).sort((a, b) => a.nama.localeCompare(b.nama)).map((p) => ({ id: p.id, nama: namaPegawai(p), sub: p.jabatan ? `(${p.jabatan})` : undefined }))
  const kolom: StatusHadir[] = ['H', 'T', 'S', 'I', 'C', 'DL', 'A']
  const s = getSekolah()
  const kepsek = pegawai.find((p) => p.id === s.kepalaSekolahId)
  const cetak = () => printDoc(
    <div className="doc landscape">
      <KopSurat judul="REKAP KEHADIRAN GURU DAN PEGAWAI" sub={`${BULAN[m - 1]} ${y}`} />
      <RekapBulanan orang={orang} lembar={lembar} tahun={y} bulan={m - 1} kolomStatus={kolom} />
      <TandaTangan kanan={{ jabatan: 'Kepala Sekolah', nama: kepsek ? namaPegawai(kepsek) : undefined, nip: kepsek?.nip ?? '' }} />
    </div>,
  )
  return (
    <Card title={`Rekap ${BULAN[m - 1]} ${y}`} actions={
      <div className="filters">
        <input aria-label="Bulan rekap" type="month" value={bln} onChange={(e) => e.target.value && setBln(e.target.value)} />
        <Btn icon="print" kind="primary" onClick={cetak}>Cetak</Btn>
      </div>
    }>
      <RekapBulanan orang={orang} lembar={lembar} tahun={y} bulan={m - 1} kolomStatus={kolom} />
    </Card>
  )
}
