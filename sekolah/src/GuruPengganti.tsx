// Tab Guru Pengganti di Absensi Guru & Pegawai.
import { useMemo, useState } from 'react'
import { buatTugas, guruAbsen, idPengganti, isiPengganti, jamKosong, REG_PENGGANTI, type JamKosong } from './cariPengganti'
import { InfoLibur } from './KalenderPendidikan'
import { PilihHari } from './PapanHadir'
import { KopSurat, TandaTangan, pejabat } from './print'
import { put, remove, useCol, useSekolah } from './store'
import { Btn, Card, Empty, printDoc, toast } from './ui'
import { fmtTanggalHari, namaPegawai, today } from './util'

export function useJamKosong(tgl: string) {
  const arsip = useCol('arsip'), rombel = useCol('rombel'), pegawai = useCol('pegawai'), absensi = useCol('absensi'), ta = useSekolah().tahunAjaranAktif
  const bahan = useMemo(() => ({ tgl, arsip, rombel, pegawai, absensi, ta }), [tgl, arsip, rombel, pegawai, absensi, ta])
  return { bahan, kosong: useMemo(() => jamKosong(bahan), [bahan]) }
}

export function GuruPengganti() {
  const [tgl, setTgl] = useState(today()), { bahan, kosong } = useJamKosong(tgl), mapel = useCol('mapel')
  const absen = [...guruAbsen(tgl, bahan.absensi, bahan.arsip)]
  const ng = (id: unknown) => namaPegawai(bahan.pegawai.find((p) => p.id === id)) || '-', nk = (id: unknown) => bahan.rombel.find((r) => r.id === id)?.nama ?? '-'
  const nm = (k: { data: Record<string, unknown> }) => mapel.find((m) => m.id === k.data.mapel)?.nama ?? (String(k.data.kegiatan ?? '') || 'Kegiatan')
  const belum = kosong.filter((k) => !k.tugas)
  // Penugasan yang tersisa setelah guru aslinya ternyata hadir
  const lebih = bahan.arsip.filter((a) => a.register === REG_PENGGANTI && a.id.startsWith(`${REG_PENGGANTI}|${tgl}|`) && !kosong.some((k) => k.tugas?.id === a.id))
  const pilih = async (k: JamKosong, id: string) => { if (id) await put('arsip', buatTugas(tgl, k, id)); else await remove('arsip', idPengganti(tgl, k.jadwal.id), true) }
  const otomatis = async () => {
    const baru = isiPengganti(bahan)
    for (const a of baru) await put('arsip', a)
    toast(baru.length === belum.length ? `${baru.length} jam sudah mendapat pengganti` : `${baru.length} jam terisi, ${belum.length - baru.length} jam tidak punya guru yang senggang`)
  }
  const cetak = () => printDoc(
    <div className="doc landscape"><KopSurat judul="DAFTAR TUGAS GURU PENGGANTI" sub={fmtTanggalHari(tgl)} />
      <table className="nilai"><thead><tr><th style={{ width: 28 }}>No</th><th>Jam</th><th>Kelas</th><th>Mata pelajaran</th><th>Guru tidak hadir</th><th>Guru pengganti</th><th>Tugas untuk siswa</th><th style={{ width: 80 }}>Paraf</th></tr></thead>
        <tbody>{kosong.map((k, i) => <tr key={k.jadwal.id}><td className="c">{i + 1}</td><td>{k.jam}</td><td>{nk(k.jadwal.data.rombel)}</td><td>{nm(k.jadwal)}</td><td>{ng(k.guru)} ({k.alasan})</td><td>{k.tugas ? ng(k.tugas.data.pengganti) : ''}</td><td>{String(k.tugas?.data.tugas ?? '')}</td><td /></tr>)}</tbody></table>
      <TandaTangan kanan={pejabat('kepsek')} />
    </div>)
  return (
    <Card title={fmtTanggalHari(tgl)} actions={<div className="filters">
      <PilihHari tgl={tgl} onChange={setTgl} />
      <Btn icon="print" onClick={cetak} disabled={!kosong.length}>Cetak</Btn>
      <Btn icon="ai" kind="primary" onClick={otomatis} disabled={!belum.length}>Isi otomatis ({belum.length})</Btn>
    </div>}>
      <InfoLibur tanggal={tgl} />
      {absen.length > 0 && <p className="gp-absen"><b>{absen.length} tidak hadir:</b>{absen.map(([id, a]) => <span key={id} className="pill warn">{ng(id)} · {a}</span>)}</p>}
      {!kosong.length ? <Empty icon="absenPegawai">{absen.length ? 'Yang tidak hadir tidak punya jam mengajar pada hari ini.' : 'Tidak ada guru yang tercatat tidak hadir. Daftar ini terisi dari absensi pegawai dan cuti yang sudah disetujui.'}</Empty> : (
        <div className="table-wrap"><table className="tbl gp tumpuk">
          <thead><tr><th>Jam</th><th>Kelas dan pelajaran</th><th>Guru tidak hadir</th><th>Guru pengganti</th><th>Tugas untuk siswa</th></tr></thead>
          <tbody>{kosong.map((k) => {
            const kini = String(k.tugas?.data.pengganti ?? ''), cocok = k.calon.find((c) => c.id === kini)
            return <tr key={k.jadwal.id}>
              <td className="nowrap">{k.jam}</td>
              <td><b>{nk(k.jadwal.data.rombel)}</b><div className="muted small">{nm(k.jadwal)}</div></td>
              <td>{ng(k.guru)}<div className="muted small">{k.alasan}</div></td>
              <td><select aria-label={`Pengganti ${nk(k.jadwal.data.rombel)} ${k.jam}`} value={kini} onChange={(e) => pilih(k, e.target.value)}>
                <option value="">{k.calon.length ? 'Pilih guru…' : 'Tidak ada guru yang senggang'}</option>
                {kini && !cocok && <option value={kini}>{ng(kini)}</option>}
                {k.calon.map((c) => <option key={c.id} value={c.id}>{ng(c.id)} ({[c.semapel && 'mapel sama', c.sekelas && 'mengajar kelas ini', `${c.jamHari} jadwal hari ini`].filter(Boolean).join(', ')})</option>)}
              </select>{kini && !cocok && <div className="small bad-t">Jadwalnya kini bentrok atau tidak hadir. Pilih guru lain.</div>}</td>
              <td><input aria-label={`Tugas ${nk(k.jadwal.data.rombel)} ${k.jam}`} key={k.tugas?.id ?? 'x'} disabled={!k.tugas} defaultValue={String(k.tugas?.data.tugas ?? '')} placeholder={k.tugas ? 'mis. Kerjakan LKPD halaman 12' : ''} onBlur={(e) => { const v = e.target.value.trim(); if (k.tugas && v !== String(k.tugas.data.tugas ?? '')) void put('arsip', { ...k.tugas, data: { ...k.tugas.data, tugas: v } }) }} /></td>
            </tr>
          })}</tbody>
        </table></div>
      )}
      {lebih.length > 0 && <div className="notice warn gp-lebih"><span>{lebih.length} penugasan tidak diperlukan lagi karena guru aslinya hadir atau jadwalnya berubah.</span><Btn onClick={async () => { for (const a of lebih) await remove('arsip', a.id); toast('Penugasan dihapus') }}>Hapus penugasan</Btn></div>}
      <p className="muted small">Urutan saran: guru dengan mapel yang sama, guru yang mengajar di kelas itu, lalu yang jadwalnya paling sedikit hari itu.</p>
    </Card>
  )
}
