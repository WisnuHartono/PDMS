// Tab Leger, Remedial, dan Riwayat nilai di halaman Penilaian.
import { useMemo, useState } from 'react'
import { getKurikulum } from './curricula'
import { MIME_XLSX, buatXlsx } from './ekspor'
import { REG_RIWAYAT, dataLeger, idRemedial, isiRiwayat, lembarLeger, perluRemedial, selarasRemedial, type Leger, type UbahanNilai } from './legerNilai'
import { KopSurat, TandaTangan, pejabat } from './print'
import { getState, put, remove, useCol } from './store'
import type { Arsip, Mapel, Pegawai, Rombel, Siswa } from './types'
import { Btn, Card, Empty, Ringkas, printDoc, toast } from './ui'
import { download, namaPegawai, today } from './util'

interface Prop { r: Rombel; sem: 1 | 2; mapel: Mapel[]; anggota: Siswa[] }
const angka = (n?: number) => (n === undefined ? '-' : n.toLocaleString('id-ID'))
const semester = (s: 1 | 2) => `Semester ${s} (${s === 1 ? 'Ganjil' : 'Genap'})`
const ttdWali = (r: Rombel, pegawai: Pegawai[]) => { const w = pegawai.find((p) => p.id === r.waliKelasId); return { jabatan: 'Wali Kelas', nama: w && namaPegawai(w), nip: w?.nip ?? '' } }
const berkas = (nama: string) => nama.replace(/[\\/:*?"<>|]+/g, '-')

function TabelLeger({ l, cetak }: { l: Leger; cetak?: boolean }) {
  const n = l.dua ? 2 : 1
  const kaki = (nama: string, k: 'rata' | 'maks' | 'min' | 'kurang') => <tr className="lg-kaki"><td colSpan={2}>{nama}</td>{l.kolom.map((c, i) => <td key={i} colSpan={n} className="c">{angka(c[k])}</td>)}<td /><td className="c">{k === 'rata' ? angka(l.rata) : ''}</td><td /><td colSpan={3} /></tr>
  return (
    <table className={cetak ? 'nilai lg' : 'tbl lg'}>
      <thead>
        <tr><th rowSpan={n} className="num">No</th><th rowSpan={n} className="lg-nama">Nama</th>
          {l.mapel.map((m) => <th key={m.id} colSpan={n} className="lg-mapel" title={m.nama}><span>{m.nama}</span>{!l.naratif && <small>KKTP {m.kkm ?? 70}</small>}</th>)}
          {!l.naratif && <><th rowSpan={n} className="c">Jumlah</th><th rowSpan={n} className="c">Rata-rata</th><th rowSpan={n} className="c">Tuntas</th></>}<th rowSpan={n} className="c" title="Sakit">S</th><th rowSpan={n} className="c" title="Izin">I</th><th rowSpan={n} className="c" title="Alpa">A</th></tr>
        {l.dua && <tr>{l.mapel.flatMap((m) => [<th key={`${m.id}p`} className="c" title="Pengetahuan">P</th>, <th key={`${m.id}k`} className="c" title="Keterampilan">K</th>])}</tr>}
      </thead>
      <tbody>
        {l.baris.map((b, i) => <tr key={b.siswa.id}><td className="num c">{i + 1}</td><td className="lg-nama">{b.siswa.nama}</td>
          {b.sel.flatMap((x, j) => l.naratif ? [<td key={j} className="c">{x.ket ?? '-'}</td>] : [<td key={j} className={`c ${x.kurang ? 'lg-kurang' : ''}`}>{x.nilai ?? '-'}</td>, ...(l.dua ? [<td key={`${j}k`} className="c">{x.ket ?? '-'}</td>] : [])])}
          {!l.naratif && <><td className="c">{angka(b.jumlah)}</td><td className="c"><b>{angka(b.rata)}</b></td><td className="c">{b.tuntas}/{l.mapel.length}</td></>}<td className="c">{b.hadir.sakit}</td><td className="c">{b.hadir.izin}</td><td className="c">{b.hadir.alpa}</td></tr>)}
        {!l.naratif && <>{kaki('Rata-rata kelas', 'rata')}{kaki('Nilai tertinggi', 'maks')}{kaki('Nilai terendah', 'min')}{kaki('Belum tuntas (siswa)', 'kurang')}</>}
      </tbody>
    </table>
  )
}
const ketLeger = (l: Leger) => l.naratif ? 'BB = Belum Berkembang, MB = Mulai Berkembang, BSH = Berkembang Sesuai Harapan, BSB = Berkembang Sangat Baik.' : `Nilai merah yang digarisbawahi berada di bawah KKTP.${l.dua ? ' P = pengetahuan, K = keterampilan. Jumlah, rata-rata, dan ketuntasan dihitung dari pengetahuan.' : ''}`

export function PanelLeger({ r, sem, mapel, anggota, sebagian }: Prop & { sebagian: boolean }) {
  const nilai = useCol('nilai'), rapor = useCol('rapor'), absensi = useCol('absensi'), pegawai = useCol('pegawai')
  const l = useMemo(() => dataLeger(r, sem, anggota, mapel), [r, sem, anggota, mapel, nilai, rapor, absensi]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!anggota.length) return <Card title={`Leger ${r.nama}`}><Empty>Rombel ini belum memiliki anggota.</Empty></Card>
  const judul = `Kelas ${r.nama} · ${semester(sem)} · Tahun Ajaran ${r.tahunAjaran}`
  return <>
    {!l.naratif && <Ringkas butir={[
      { l: 'Rata-rata kelas', v: angka(l.rata), ket: `${mapel.length} mapel`, icon: 'nilai' },
      { l: 'Tuntas semua mapel', v: `${l.tuntasSemua}/${anggota.length}`, ket: 'siswa', icon: 'siswa', nada: l.tuntasSemua === anggota.length ? 'ok' : undefined },
      { l: 'Nilai di bawah KKTP', v: String(l.kolom.reduce((a, k) => a + k.kurang, 0)), ket: 'lihat tab Remedial', icon: 'nilai', nada: l.kolom.some((k) => k.kurang) ? 'bad' : 'ok' },
      { l: 'Nilai belum diisi', v: String(l.kosong), ket: `dari ${anggota.length * mapel.length}`, icon: 'edit', nada: l.kosong ? 'warn' : 'ok' },
    ]} />}
    <Card title={`Leger nilai ${r.nama}`} actions={<div className="filters">
      <Btn icon="download" onClick={() => download(berkas(`leger-${r.nama}-semester-${sem}-${r.tahunAjaran}.xlsx`), new Blob([buatXlsx([lembarLeger(l, r, sem)]) as BlobPart], { type: MIME_XLSX }))}>Excel</Btn>
      <Btn icon="print" kind="primary" onClick={() => printDoc(<div className={`doc landscape ${l.baris.length <= 14 ? 'lg-rapat' : ''}`}><KopSurat judul="LEGER NILAI PESERTA DIDIK" sub={judul} /><TabelLeger l={l} cetak /><p className="small">{ketLeger(l)}</p><TandaTangan kiri={ttdWali(r, pegawai)} kanan={pejabat('kepsek')} /></div>)}>Cetak</Btn>
    </div>}>
      {sebagian && <p className="muted small">Hanya mapel yang Anda ampu yang ditampilkan. Wali kelas melihat semua mapel.</p>}
      <div className="table-wrap"><TabelLeger l={l} /></div>
      <p className="muted small">{ketLeger(l)} Leger memakai nilai yang sudah disimpan.</p>
    </Card>
  </>
}

const BENTUK = ['Pembelajaran ulang', 'Bimbingan perorangan', 'Bimbingan kelompok', 'Tutor sebaya', 'Penugasan', 'Tes ulang']

/** Kotak isian yang menyimpan saat ditinggalkan. */
function Isian({ awal, simpan, ...p }: { awal: string; simpan: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  const [v, setV] = useState<string>()
  return <input {...p} value={v ?? awal} onChange={(e) => setV(e.target.value)} onBlur={() => { if (v !== undefined && v !== awal) simpan(v); setV(undefined) }} />
}

export function PanelRemedial({ r, sem, mapel, anggota }: Prop) {
  const nilai = useCol('nilai'), arsip = useCol('arsip'), pegawai = useCol('pegawai')
  const [mid, setMid] = useState(''), [status, setStatus] = useState('')
  const semua = useMemo(() => mapel.flatMap((m) => {
    const id = `${r.tahunAjaran}|${sem}|${r.id}|${m.id}`, l = nilai.find((n) => n.id === id), kkm = m.kkm ?? 70, kur = getKurikulum(r.kurikulumId)
    const perlu = new Map(perluRemedial(l, r, kkm).map((x) => [x.siswaId, x]))
    return anggota.flatMap((s) => {
      const a = arsip.find((x) => x.id === idRemedial(id, s.id)), p = perlu.get(s.id)
      if (!p && !a) return []
      return [{ s, m, l, a, kkm, id: idRemedial(id, s.id), nilai: p?.nilai ?? (l && kur.hitung(l.data[s.id], l.tujuan, kkm).nilai), tp: p?.tp ?? String(a?.data.tp ?? ''), kegiatan: String(a?.data.kegiatan ?? ''), hasil: String(a?.data.hasil ?? '') }]
    })
  }), [r, sem, mapel, anggota, nilai, arsip])
  const baris = semua.filter((x) => (!mid || x.m.id === mid) && (!status || (status === 'selesai') === !!x.hasil.trim())), belumCatat = semua.filter((x) => !x.a), selesai = semua.filter((x) => x.hasil.trim()).length
  const catat = async () => {
    for (const m of mapel) {
      const l = nilai.find((n) => n.id === `${r.tahunAjaran}|${sem}|${r.id}|${m.id}`)
      if (l) await terapkanRemedial(l, r, m)
    }
    toast('Buku remedial diselaraskan dengan nilai terbaru')
  }
  const simpan = (x: typeof baris[number], ubah: Record<string, string>) => {
    const a: Arsip = getState().arsip.find((y) => y.id === x.id) ?? { id: x.id, register: 'remedial', dibuat: new Date().toISOString(), data: { tanggal: today(), rombel: r.id, mapel: x.m.id, jenis: 'Remedial', siswa: x.s.id, tp: x.tp } }
    void put('arsip', { ...a, data: { ...a.data, ...ubah }, diubah: new Date().toISOString() })
  }
  if (getKurikulum(r.kurikulumId).naratif) return <Card title="Remedial"><Empty>Rapor {r.jenjang} berupa narasi, jadi tidak memakai remedial. Tindak lanjut perkembangan anak dicatat di Asesmen Siswa.</Empty></Card>
  const cetak = () => printDoc(<div className="doc landscape"><KopSurat judul="DAFTAR PROGRAM REMEDIAL" sub={`Kelas ${r.nama} · ${semester(sem)} · Tahun Ajaran ${r.tahunAjaran}`} />
    <table className="nilai"><thead><tr><th style={{ width: 28 }}>No</th><th>Nama</th><th>Mata pelajaran</th><th>Nilai</th><th>KKTP</th><th style={{ width: '32%' }}>Tujuan pembelajaran belum tuntas</th><th>Bentuk kegiatan</th><th>Hasil</th></tr></thead>
      <tbody>{baris.map((x, i) => <tr key={x.id}><td className="c">{i + 1}</td><td>{x.s.nama}</td><td>{x.m.nama}</td><td className="c">{x.nilai ?? '-'}</td><td className="c">{x.kkm}</td><td>{x.tp}</td><td>{x.kegiatan}</td><td>{x.hasil}</td></tr>)}</tbody></table>
    <TandaTangan kiri={ttdWali(r, pegawai)} kanan={pejabat('kepsek')} /></div>)
  return (
    <Card title={`Remedial ${r.nama}`} actions={<div className="filters">
      {belumCatat.length > 0 && <Btn icon="plus" title="Catat siswa dari nilai yang disimpan sebelum fitur ini ada" onClick={() => void catat()}>Catat {belumCatat.length} ke buku</Btn>}
      <Btn icon="print" kind="primary" disabled={!baris.length} onClick={cetak}>Cetak</Btn></div>}>
      <div className="filters bar">
        <select aria-label="Mapel remedial" value={mid} onChange={(e) => setMid(e.target.value)}><option value="">Semua mapel</option>{mapel.map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}</select>
        <select aria-label="Status remedial" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Semua status</option><option value="belum">Belum selesai</option><option value="selesai">Selesai</option></select>
        <span className="muted small">{selesai} dari {semua.length} selesai</span>
      </div>
      <datalist id="bentuk-remedial">{BENTUK.map((b) => <option key={b}>{b}</option>)}</datalist>
      {!baris.length ? <Empty>{semua.length ? 'Tidak ada yang cocok dengan saringan.' : 'Tidak ada nilai di bawah KKTP.'}</Empty> : <div className="table-wrap"><table className="tbl tumpuk rm">
        <thead><tr><th>Nama</th><th>Mapel</th><th className="c">Nilai</th><th>Belum tuntas</th><th>Bentuk kegiatan</th><th>Hasil</th><th>Status</th></tr></thead>
        <tbody>{baris.map((x) => <tr key={x.id}>
          <td data-l="Nama"><b>{x.s.nama}</b></td><td data-l="Mapel">{x.m.nama}</td><td data-l="Nilai" className="c"><b className={x.nilai !== undefined && x.nilai < x.kkm ? 'bad-t' : ''}>{x.nilai ?? '-'}</b> <span className="muted small">/ {x.kkm}</span></td><td data-l="Belum tuntas" className="small">{x.tp}</td>
          <td data-l="Bentuk kegiatan"><Isian list="bentuk-remedial" aria-label={`Bentuk kegiatan ${x.s.nama} ${x.m.nama}`} placeholder="Pilih atau tulis" awal={x.kegiatan} simpan={(v) => simpan(x, { kegiatan: v })} /></td>
          <td data-l="Hasil"><Isian aria-label={`Hasil ${x.s.nama} ${x.m.nama}`} placeholder="mis. 75" awal={x.hasil} simpan={(v) => simpan(x, { hasil: v })} /></td>
          <td data-l="Status"><span className={`pill ${x.hasil.trim() ? 'ok' : x.kegiatan.trim() ? 'warn' : 'bad'}`}>{x.hasil.trim() ? 'Selesai' : x.kegiatan.trim() ? 'Berjalan' : 'Belum'}</span></td></tr>)}</tbody></table></div>}
      <p className="muted small">Daftar terisi sendiri saat nilai disimpan dan tersambung ke buku Program Remedial di Administrasi Guru. Hasil remedial tidak mengubah nilai rapor. Ubah nilainya di tab Isi nilai bila hasil remedial dipakai.</p>
    </Card>
  )
}

/** Terapkan daftar remedial satu lembar nilai; mengembalikan jumlah siswa yang baru masuk daftar. */
export async function terapkanRemedial(l: Parameters<typeof selarasRemedial>[0], r: Rombel, m: Mapel) {
  const ada = new Set(getState().arsip.map((a) => a.id)), { tulis, hapus } = selarasRemedial(l, r, m.kkm ?? 70, getState().arsip, today())
  for (const a of tulis) await put('arsip', a)
  for (const id of hapus) await remove('arsip', id, true)
  return tulis.filter((a) => !ada.has(a.id)).length
}

const SEKALI = 20
export function PanelRiwayat({ r, sem, mapel, anggota }: Prop) {
  const arsip = useCol('arsip'), siswa = useCol('siswa'), [mid, setMid] = useState(''), [sid, setSid] = useState(''), [n, setN] = useState(SEKALI)
  const kur = getKurikulum(r.kurikulumId), nama = (id: string) => siswa.find((s) => s.id === id)?.nama ?? 'Siswa sudah dihapus'
  const kolom = (u: UbahanNilai) => { const t = /^tp(\d+)$/.exec(u.k); return t ? (u.s ? `TP${+t[1] + 1}` : `Rumusan tujuan ${+t[1] + 1}`) : u.k === 'modeDesk' ? 'Cara mengisi deskripsi' : u.k.startsWith('foto') ? 'Foto kegiatan' : kur.komponen.find((k) => k.key === u.k)?.label ?? u.k }
  const semua = useMemo(() => {
    const boleh = new Set(mapel.map((m) => `${r.tahunAjaran}|${sem}|${r.id}|${m.id}`))
    return arsip.filter((a) => a.register === REG_RIWAYAT && boleh.has(String(a.data.lembar))).sort((a, b) => b.dibuat.localeCompare(a.dibuat)).map((a) => ({ a, ubah: isiRiwayat(a) }))
  }, [arsip, mapel, r, sem])
  const daftar = semua.map((x) => ({ ...x, ubah: sid ? x.ubah.filter((u) => u.s === sid) : x.ubah })).filter((x) => x.ubah.length && (!mid || x.a.data.mapel === mid))
  return (
    <Card title={`Riwayat perubahan nilai ${r.nama}`}>
      <div className="filters bar">
        <select aria-label="Mapel riwayat" value={mid} onChange={(e) => { setMid(e.target.value); setN(SEKALI) }}><option value="">Semua mapel</option>{mapel.map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}</select>
        <select aria-label="Siswa riwayat" value={sid} onChange={(e) => { setSid(e.target.value); setN(SEKALI) }}><option value="">Semua siswa</option>{anggota.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}</select>
        <span className="muted small">{daftar.length} kali disimpan</span>
      </div>
      {!daftar.length ? <Empty>{semua.length ? 'Tidak ada yang cocok dengan saringan.' : 'Belum ada perubahan tercatat. Pencatatan dimulai sejak fitur ini dipasang.'}</Empty> : <div className="rw">{daftar.slice(0, n).map(({ a, ubah }, i) => (
        <details key={a.id} open={i === 0}>
          <summary><b>{mapel.find((m) => m.id === a.data.mapel)?.nama}</b><span>{new Date(a.dibuat).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span><span>oleh {a.data.nama}{a.oleh && a.oleh !== a.data.nama ? ` (${a.oleh})` : ''}</span><span className="pill">{ubah.length} perubahan</span></summary>
          <div className="table-wrap"><table className="tbl tumpuk"><thead><tr><th>Siswa</th><th>Kolom</th><th>Sebelum</th><th>Sesudah</th></tr></thead>
            <tbody>{ubah.map((u, j) => <tr key={j}><td data-l="Siswa">{u.s ? nama(u.s) : 'Seluruh kelas'}</td><td data-l="Kolom">{kolom(u)}</td><td data-l="Sebelum" className="muted">{u.l ?? 'kosong'}</td><td data-l="Sesudah"><b>{u.n ?? 'dihapus'}</b></td></tr>)}</tbody></table></div>
        </details>))}
        {daftar.length > n && <Btn onClick={() => setN(n + SEKALI)}>Tampilkan lagi ({daftar.length - n})</Btn>}</div>}
      <p className="muted small">Setiap kali nilai disimpan, aplikasi mencatat pengguna, waktu, serta isi sebelum dan sesudahnya. Catatan ini tidak bisa diubah dari aplikasi.</p>
    </Card>
  )
}
