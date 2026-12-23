import { useMemo, useState } from 'react'
import { semuaBentrok, susunMingguan } from './jadwal'
import { PapanJadwal, SorotJadwal, useNamaJadwal } from './PapanJadwal'
import { ContohJadwal } from './ContohJadwal'
import { CetakJadwal } from './CetakJadwal'
import { BertemaJadwal, GaleriTema, TEMA_JADWAL, useTemaJadwal } from './temaJadwal'
import { SusunJadwal } from './SusunJadwal'
import { getSesi } from './security/sesi'
import { useCol, useSekolah } from './store'
import type { Arsip, NilaiArsip } from './types'
import { Btn, Card, Empty, printDoc } from './ui'
import { namaPegawai } from './util'

/** Jadwal satu kelas atau satu guru dalam seminggu, dengan daftar bentrok seluruh sekolah. */
export function JadwalMingguan({ jadwal, onUbah, onTambah }: { jadwal: Arsip[]; onUbah: (a: Arsip) => void; onTambah: (d: Record<string, NilaiArsip>) => void }) {
  const sekolah = useSekolah()
  const rombel = useCol('rombel'), pegawai = useCol('pegawai')
  const ta = sekolah.tahunAjaranAktif
  const kelas = useMemo(() => rombel.filter((r) => r.tahunAjaran === ta).sort((a, b) => a.nama.localeCompare(b.nama, 'id', { numeric: true })), [rombel, ta])
  const aktif = useMemo(() => { const id = new Set(kelas.map((r) => r.id)); return jadwal.filter((a) => id.has(String(a.data.rombel))) }, [jadwal, kelas])
  const guru = pegawai.filter((p) => (p.aktif && p.jenis === 'Guru') || aktif.some((a) => a.data.guru === p.id)).sort((a, b) => a.nama.localeCompare(b.nama))
  const saya = getSesi()?.akun.pegawaiId
  const [mode, setMode] = useState<'rombel' | 'guru'>(saya && aktif.some((a) => a.data.guru === saya) ? 'guru' : 'rombel')
  const [pilih, setPilih] = useState<string>(), [susun, setSusun] = useState(false), [contoh, setContoh] = useState(false), [galeri, setGaleri] = useState(false), tema = useTemaJadwal()
  const opsi = mode === 'rombel' ? kelas.map((r) => [r.id, r.nama]) : guru.map((g) => [g.id, namaPegawai(g)])
  const id = opsi.some(([k]) => k === pilih) ? pilih! : mode === 'guru' && opsi.some(([k]) => k === saya) ? saya! : opsi[0]?.[0]
  const judul = opsi.find(([k]) => k === id)?.[1] ?? ''
  const { baris, takTerbaca } = susunMingguan(aktif.filter((a) => a.data[mode] === id))
  const bentrok = useMemo(() => semuaBentrok(aktif, rombel), [aktif, rombel])
  const kena = new Set(bentrok.flatMap((b) => [b.a.id, b.b.id]))

  const nama = useNamaJadwal(), nMapel = nama.mapel, nGuru = nama.guru, nKelas = nama.kelas
  const ket = (a: Arsip) => (mode === 'rombel' ? nGuru(a) : nKelas(a))

  const lembar = (x: string, l: string) => {
    const r = mode === 'rombel' ? rombel.find((y) => y.id === x) : undefined, w = r?.waliKelasId ? pegawai.find((p) => p.id === r.waliKelasId) : undefined
    return <CetakJadwal key={x} tema={tema} judul={mode === 'rombel' && !/^(kelas|tk|kb|paud)/i.test(l) ? `Kelas ${l}` : l} wali={w && { nama: namaPegawai(w), nip: w.nip }} jadwal={aktif.filter((a) => a.data[mode] === x)} ket={ket} />
  }
  const berisi = opsi.filter(([k]) => aktif.some((a) => a.data[mode] === k))
  if (!kelas.length) return <Empty>Belum ada rombel pada tahun ajaran aktif.</Empty>
  return (
    <>
      {susun && <SusunJadwal kelas={kelas} jadwal={aktif} onTutup={() => setSusun(false)} />}
      {contoh && <ContohJadwal kelas={mode === 'rombel' ? [...kelas].sort((a, b) => Number(b.id === id) - Number(a.id === id)) : kelas} jadwal={aktif} onTutup={(r) => { setContoh(false); if (r) { setMode('rombel'); setPilih(r) } }} />}
      {bentrok.length > 0 && (
        <div className="notice warn mb" role="alert">
          <b>{bentrok.length} jadwal bentrok</b>
          <ul className="jd-bentrok">{bentrok.slice(0, 8).map((b) => (
            <li key={b.a.id + b.b.id}>{b.sebab === 'guru' ? nGuru(b.a) : `Kelas ${nKelas(b.a)}`}, {b.a.data.hari}: {[b.a, b.b].map((a, i) => <span key={a.id}>{i ? ' dan ' : ''}<button className="link" onClick={() => onUbah(a)}>{nMapel(a)}{b.sebab === 'guru' ? ` ${nKelas(a)}` : ''} ({a.data.jam})</button></span>)}</li>
          ))}{bentrok.length > 8 && <li>dan {bentrok.length - 8} lainnya</li>}</ul>
        </div>
      )}
      <Card title={`Jadwal ${judul}`} actions={
        <div className="filters">
          <select aria-label="Tampilkan menurut" value={mode} onChange={(e) => { setMode(e.target.value as typeof mode); setPilih(undefined) }}><option value="rombel">Per kelas</option><option value="guru">Per guru</option></select>
          <select aria-label={mode === 'rombel' ? 'Pilih kelas' : 'Pilih guru'} value={id ?? ''} onChange={(e) => setPilih(e.target.value)}>{opsi.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <Btn icon="ai" onClick={() => setSusun(true)}>Susun otomatis</Btn>
          <Btn icon="alKaldik" onClick={() => setContoh(true)}>Contoh jadwal</Btn>
          <Btn icon="palet" aria-expanded={galeri} onClick={() => setGaleri(!galeri)}>Tema: {TEMA_JADWAL.find(([k]) => k === tema)![1]}</Btn>
          <Btn icon="print" onClick={() => printDoc(lembar(id!, judul))} disabled={!baris.length}>Cetak jadwal</Btn>
          {berisi.length > 1 && <Btn icon="print" onClick={() => printDoc(<>{berisi.map(([k, l]) => lembar(k, l))}</>)}>Cetak semua</Btn>}
        </div>
      }>
        {galeri && <GaleriTema />}
        {!baris.length ? <Empty>Belum ada jadwal untuk {judul || 'pilihan ini'}. Klik <b>Contoh jadwal</b> untuk memakai jadwal siap pakai sesuai tingkatnya, <b>Susun otomatis</b> untuk membuatnya dari pembagian mengajar, atau <b>Tambah</b> untuk mengisi satu per satu.</Empty> : (
          <BertemaJadwal><SorotJadwal jadwal={aktif.filter((a) => a.data[mode] === id)} ket={ket} />
          <PapanJadwal key={id} jadwal={aktif.filter((a) => a.data[mode] === id)} ket={ket} kena={kena} onUbah={onUbah} onTambah={(hari, jam) => onTambah({ hari, jam, [mode]: id })} /></BertemaJadwal>
        )}
        {takTerbaca.length > 0 && <p className="small">Belum tampil karena hari atau jamnya belum lengkap: {takTerbaca.map((a, i) => <span key={a.id}>{i ? ', ' : ''}<button className="link" onClick={() => onUbah(a)}>{nMapel(a)} ({a.data.jam || 'jam kosong'})</button></span>)}. Tulis jam seperti 07.00–08.10.</p>}
      </Card>
    </>
  )
}
