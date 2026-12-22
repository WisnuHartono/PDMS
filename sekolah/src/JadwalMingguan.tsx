import { useMemo, useState } from 'react'
import { HARI, semuaBentrok, susunMingguan } from './jadwal'
import { KopSurat, TandaTangan, pejabat } from './print'
import { getSesi } from './security/sesi'
import { useCol, useSekolah } from './store'
import type { Arsip, NilaiArsip } from './types'
import { Btn, Card, Empty, printDoc } from './ui'
import { namaPegawai } from './util'

/** Jadwal satu kelas atau satu guru dalam seminggu, dengan daftar bentrok seluruh sekolah. */
export function JadwalMingguan({ jadwal, onUbah, onTambah }: { jadwal: Arsip[]; onUbah: (a: Arsip) => void; onTambah: (d: Record<string, NilaiArsip>) => void }) {
  const sekolah = useSekolah()
  const rombel = useCol('rombel'), pegawai = useCol('pegawai'), mapel = useCol('mapel')
  const ta = sekolah.tahunAjaranAktif
  const kelas = useMemo(() => rombel.filter((r) => r.tahunAjaran === ta).sort((a, b) => a.nama.localeCompare(b.nama, 'id', { numeric: true })), [rombel, ta])
  const aktif = useMemo(() => { const id = new Set(kelas.map((r) => r.id)); return jadwal.filter((a) => id.has(String(a.data.rombel))) }, [jadwal, kelas])
  const guru = pegawai.filter((p) => (p.aktif && p.jenis === 'Guru') || aktif.some((a) => a.data.guru === p.id)).sort((a, b) => a.nama.localeCompare(b.nama))
  const saya = getSesi()?.akun.pegawaiId
  const [mode, setMode] = useState<'rombel' | 'guru'>(saya && aktif.some((a) => a.data.guru === saya) ? 'guru' : 'rombel')
  const [pilih, setPilih] = useState<string>()
  const opsi = mode === 'rombel' ? kelas.map((r) => [r.id, r.nama]) : guru.map((g) => [g.id, namaPegawai(g)])
  const id = opsi.some(([k]) => k === pilih) ? pilih! : mode === 'guru' && opsi.some(([k]) => k === saya) ? saya! : opsi[0]?.[0]
  const judul = opsi.find(([k]) => k === id)?.[1] ?? ''
  const { baris, takTerbaca } = susunMingguan(aktif.filter((a) => a.data[mode] === id))
  const bentrok = useMemo(() => semuaBentrok(aktif, rombel), [aktif, rombel])
  const kena = new Set(bentrok.flatMap((b) => [b.a.id, b.b.id]))

  const nMapel = (a: Arsip) => mapel.find((m) => m.id === a.data.mapel)?.nama ?? 'Kegiatan'
  const nGuru = (a: Arsip) => namaPegawai(pegawai.find((p) => p.id === a.data.guru)) || 'Guru belum diisi'
  const nKelas = (a: Arsip) => rombel.find((r) => r.id === a.data.rombel)?.nama ?? '-'
  const ket = (a: Arsip) => (mode === 'rombel' ? nGuru(a) : nKelas(a))

  const cetak = () => printDoc(
    <div className="doc landscape">
      <KopSurat judul="JADWAL PELAJARAN" sub={`${mode === 'rombel' ? 'Kelas' : 'Guru'} ${judul} · Tahun Ajaran ${ta}`} />
      <table className="nilai jd-cetak">
        <thead><tr><th>Jam</th>{HARI.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{baris.map((b) => <tr key={b.jam}><td className="c">{b.jam}</td>{HARI.map((h) => <td key={h}>{b.sel[h]?.map((a) => <div key={a.id}><b>{nMapel(a)}</b><br />{ket(a)}</div>)}</td>)}</tr>)}</tbody>
      </table>
      <TandaTangan kanan={pejabat('kepsek')} />
    </div>,
  )
  if (!kelas.length) return <Empty>Belum ada rombel pada tahun ajaran aktif.</Empty>
  return (
    <>
      {bentrok.length > 0 && (
        <div className="notice warn mb" role="alert">
          <b>{bentrok.length} jadwal bentrok</b>
          <ul className="jd-bentrok">{bentrok.slice(0, 8).map((b) => (
            <li key={b.a.id + b.b.id}>{b.sebab === 'guru' ? nGuru(b.a) : `Kelas ${nKelas(b.a)}`}, {b.a.data.hari}: {[b.a, b.b].map((a, i) => <span key={a.id}>{i ? ' dan ' : ''}<button className="link" onClick={() => onUbah(a)}>{nMapel(a)}{b.sebab === 'guru' ? ` ${nKelas(a)}` : ''} ({a.data.jam})</button></span>)}</li>
          ))}{bentrok.length > 8 && <li>dan {bentrok.length - 8} lainnya</li>}</ul>
        </div>
      )}
      <Card title={`Jadwal ${judul} · TA ${ta}`} actions={
        <div className="filters">
          <select aria-label="Tampilkan menurut" value={mode} onChange={(e) => { setMode(e.target.value as typeof mode); setPilih(undefined) }}><option value="rombel">Per kelas</option><option value="guru">Per guru</option></select>
          <select aria-label={mode === 'rombel' ? 'Pilih kelas' : 'Pilih guru'} value={id ?? ''} onChange={(e) => setPilih(e.target.value)}>{opsi.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <Btn icon="print" onClick={cetak} disabled={!baris.length}>Cetak jadwal</Btn>
        </div>
      }>
        {!baris.length ? <Empty>Belum ada jadwal untuk {judul || 'pilihan ini'}. Klik <b>Tambah</b> untuk mengisinya.</Empty> : (
          <div className="table-wrap">
            <table className="tbl jd">
              <thead><tr><th>Jam</th>{HARI.map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{baris.map((b) => (
                <tr key={b.jam}>
                  <td className="nowrap"><b>{b.jam}</b></td>
                  {HARI.map((h) => (
                    <td key={h}>{b.sel[h]?.map((a) => (
                      <button key={a.id} className={`jd-sel ${kena.has(a.id) ? 'bentrok' : ''}`} onClick={() => onUbah(a)} title={kena.has(a.id) ? 'Bentrok dengan jadwal lain' : 'Ubah jadwal'}><b>{nMapel(a)}</b><span>{ket(a)}</span></button>
                    )) ?? <button className="jd-kosong" aria-label={`Tambah jadwal ${h} ${b.jam}`} onClick={() => onTambah({ hari: h, jam: b.jam, [mode]: id })}>+</button>}</td>
                  ))}
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        {takTerbaca.length > 0 && <p className="small">Belum tampil karena hari atau jamnya belum lengkap: {takTerbaca.map((a, i) => <span key={a.id}>{i ? ', ' : ''}<button className="link" onClick={() => onUbah(a)}>{nMapel(a)} ({a.data.jam || 'jam kosong'})</button></span>)}. Tulis jam seperti 07.00–08.10.</p>}
      </Card>
    </>
  )
}
