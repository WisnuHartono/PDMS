import { InfoLibur } from '../KalenderPendidikan'
import { useMemo, useState } from 'react'
import { KopSurat, RekapBulanan, TandaTangan } from '../print'
import { useCakupan } from '../security/cakupan'
import { PindaiKartu, SiswaAlpa } from '../PindaiKartu'
import { PapanHadir, PilihHari } from '../PapanHadir'
import { belumTercatat, lembarSebelum } from '../hadir'
import { keTab, useTab } from '../kelas'
import { getSekolah, useCol, useSekolah } from '../store'
import { STATUS_HADIR_SISWA, type Rombel, type StatusHadir } from '../types'
import { Btn, Card, Empty, PageHead, Tabs, printDoc } from '../ui'
import { BULAN, daysInMonth, download, fmtTanggalHari, isoDate, namaPegawai, rekapAbsensi, toCsv, today } from '../util'

export default function AbsensiSiswa() {
  const [tab, setTab] = useTab<'harian' | 'pindai' | 'alpa' | 'rekap'>('absensiSiswa', 'harian')
  const rombel = useRombelAktif()
  return (
    <div>
      <PageHead title="Absensi Siswa" sub="Catat kehadiran harian, pindai kartu, kabari orang tua, dan cetak rekap bulanan" />
      <Tabs tabs={[['harian', 'Input Harian'], ['pindai', 'Pindai Kartu'], ['alpa', 'Siswa Alpa'], ['rekap', 'Rekap Bulanan']]} value={tab} onChange={setTab} />
      {tab === 'harian' ? <Harian /> : tab === 'pindai' ? <PindaiKartu rombel={rombel} /> : tab === 'alpa' ? <SiswaAlpa rombel={rombel} /> : <Rekap />}
    </div>
  )
}

function useRombelAktif() {
  const sekolah = useSekolah()
  const rombel = useCol('rombel')
  const cak = useCakupan()
  return rombel.filter((r) => r.tahunAjaran === sekolah.tahunAjaranAktif && cak.rombel(r)).sort((a, b) => a.nama.localeCompare(b.nama, 'id', { numeric: true }))
}

function Harian() {
  const rombel = useRombelAktif()
  const cak = useCakupan()
  const siswa = useCol('siswa')
  const absensi = useCol('absensi')
  const [rid, setRid] = useState('')
  const [tgl, setTgl] = useState(today())
  const r = rombel.find((x) => x.id === rid) ?? rombel[0]
  const lembar = (x: Rombel) => absensi.find((a) => a.id === `siswa|${tgl}|${x.id}`)
  const peta = useMemo(() => new Map(siswa.map((s) => [s.id, s])), [siswa])
  const data = r && lembar(r)?.data
  // Siswa yang sudah tidak aktif hanya tampil bila memang pernah dicatat pada lembar ini.
  const orang = useMemo(() => (r?.siswaIds ?? []).flatMap((i) => { const s = peta.get(i); return s && (s.status === 'Aktif' || data?.[i]) ? [{ id: i, nama: s.nama, sub: `NIPD ${s.noInduk || '-'}`, foto: s.foto }] : [] }).sort((a, b) => a.nama.localeCompare(b.nama)), [r, peta, data])
  if (!r) return <Empty>{cak.alasan || 'Belum ada rombel di tahun ajaran aktif. Buat rombel terlebih dahulu di menu Kelas / Rombel.'}</Empty>

  const sisa = new Map(rombel.map((x) => [x.id, belumTercatat(x.siswaIds.filter((i) => peta.get(i)?.status === 'Aktif'), lembar(x))]))
  const berikut = rombel.find((x) => sisa.get(x.id)), alpa = orang.filter((o) => data?.[o.id]?.status === 'A').length
  return (
    <>
      <div className="ph-kelas" role="group" aria-label="Pilih kelas">
        {rombel.map((x) => { const n = sisa.get(x.id)!; return <button key={x.id} aria-pressed={x.id === r.id} className={n ? '' : 'beres'} onClick={() => setRid(x.id)}><b>{x.nama}</b><small>{!n ? 'Lengkap' : lembar(x) ? `${n} belum` : 'Belum diisi'}</small></button> })}
      </div>
      <PapanHadir key={`${tgl}|${r.id}`} lembar={{ id: `siswa|${tgl}|${r.id}`, jenis: 'siswa', tanggal: tgl, rombelId: r.id }} orang={orang} pilihan={STATUS_HADIR_SISWA} lalu={lembarSebelum(absensi, 'siswa', tgl, r.id)}
        judul={`${r.nama} · ${fmtTanggalHari(tgl)}`} aksi={<PilihHari tgl={tgl} onChange={setTgl} />}
        sesudah={(berikut || (alpa > 0 && tgl === today())) && <div className="ph-lanjut">
          {alpa > 0 && tgl === today() && <Btn icon="telepon" onClick={() => keTab('absensiSiswa', 'alpa')}>Kabari orang tua {alpa} siswa alpa</Btn>}
          {berikut && <Btn kind="primary" onClick={() => setRid(berikut.id)}>Lanjut ke {berikut.nama}</Btn>}
        </div>}>
        <InfoLibur tanggal={tgl} />
      </PapanHadir>
    </>
  )
}

function Rekap() {
  const rombel = useRombelAktif()
  const cak = useCakupan()
  const siswa = useCol('siswa')
  const absensi = useCol('absensi')
  const pegawai = useCol('pegawai')
  const now = new Date()
  const [rid, setRid] = useState('')
  const [bln, setBln] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)
  const r = rombel.find((x) => x.id === rid) ?? rombel[0]
  if (!r) return <Empty>{cak.alasan || 'Belum ada rombel.'}</Empty>
  const [y, m] = bln.split('-').map(Number)
  const lembar = absensi.filter((a) => a.jenis === 'siswa' && a.rombelId === r.id && a.tanggal.startsWith(bln))
  const orang = r.siswaIds.map((i) => siswa.find((s) => s.id === i)).filter(Boolean).sort((a, b) => a!.nama.localeCompare(b!.nama)).map((s) => ({ id: s!.id, nama: s!.nama }))
  const kolom: StatusHadir[] = ['H', 'S', 'I', 'A', 'T']
  const wali = pegawai.find((p) => p.id === r.waliKelasId)
  const kepsek = pegawai.find((p) => p.id === getSekolah().kepalaSekolahId)

  const cetak = () => printDoc(
    <div className="doc landscape">
      <KopSurat judul="REKAP ABSENSI SISWA" sub={<>Rombel <b>{r.nama}</b> · {BULAN[m - 1]} {y} · Tahun Ajaran {r.tahunAjaran}</>} />
      <RekapBulanan orang={orang} lembar={lembar} tahun={y} bulan={m - 1} kolomStatus={kolom} />
      <TandaTangan kiri={{ jabatan: 'Kepala Sekolah', nama: kepsek ? namaPegawai(kepsek) : undefined, nip: kepsek?.nip ?? '' }} kanan={{ jabatan: 'Wali Kelas', nama: wali ? namaPegawai(wali) : undefined, nip: wali?.nip ?? '' }} />
    </div>,
  )
  const csv = () => {
    const n = daysInMonth(y, m - 1)
    const rek = rekapAbsensi(lembar, `${bln}-01`, `${bln}-${String(n).padStart(2, '0')}`)
    const head = ['No', 'Nama', ...Array.from({ length: n }, (_, i) => String(i + 1)), ...kolom]
    const rows = orang.map((o, i) => [String(i + 1), o.nama, ...Array.from({ length: n }, (_, d) => lembar.find((a) => a.tanggal === isoDate(new Date(y, m - 1, d + 1)))?.data[o.id]?.status ?? ''), ...kolom.map((k) => String(rek[o.id]?.[k] ?? 0))])
    download(`absensi-${r.nama}-${bln}.csv`, toCsv([head, ...rows]), 'text/csv')
  }
  return (
    <Card title={`Rekap ${r.nama} · ${BULAN[m - 1]} ${y}`} actions={
      <div className="filters">
        <select aria-label="Pilih rombel" value={r.id} onChange={(e) => setRid(e.target.value)}>{rombel.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select>
        <input aria-label="Bulan rekap" type="month" value={bln} onChange={(e) => e.target.value && setBln(e.target.value)} />
        <Btn icon="download" onClick={csv}>CSV</Btn>
        <Btn icon="print" kind="primary" onClick={cetak}>Cetak</Btn>
      </div>
    }>
      <RekapBulanan orang={orang} lembar={lembar} tahun={y} bulan={m - 1} kolomStatus={kolom} />
    </Card>
  )
}
