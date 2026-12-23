import { useMemo, useState } from 'react'
import { HARI, bacaJam, jamPelajaran, susunJadwal, tulisJam } from './jadwal'
import { MENIT_JP } from './rpp'
import { putMany, useCol } from './store'
import { JENJANG, type Arsip, type Jenjang, type Rombel } from './types'
import { Btn, Field, Modal, toast } from './ui'
import { uid } from './util'

/** Membuat jadwal dari pembagian mengajar. Hanya untuk kelas yang belum punya jadwal; jadwal yang ada tidak diubah. */
export function SusunJadwal({ kelas, jadwal, onTutup }: { kelas: Rombel[]; jadwal: Arsip[]; onTutup: () => void }) {
  const mapel = useCol('mapel')
  const kosong = useMemo(() => kelas.filter((r) => !r.indukId && r.pembelajaran?.length && !jadwal.some((a) => a.data.rombel === r.id)), [kelas, jadwal])
  const jenjang = JENJANG.filter((j) => kosong.some((r) => r.jenjang === j))
  const [j, setJ] = useState<Jenjang | undefined>(jenjang[0])
  const calon = kosong.filter((r) => r.jenjang === j)
  const jpMinggu = (r: Rombel) => (r.pembelajaran ?? []).reduce((a, p) => a + p.jp, 0)
  const anak = j === 'TK' || j === 'PAUD'
  const awal = (x?: Jenjang) => ({ mulai: x === 'TK' || x === 'PAUD' ? '07:30' : '07:00', menitJp: x === 'TK' || x === 'PAUD' ? 30 : x ? MENIT_JP[x] : 40, i1: x === 'TK' || x === 'PAUD' ? 2 : 4, m1: 20, i2: 0, m2: 15, sabtu: false })
  const [f, setF] = useState(() => awal(j)), [tidak, setTidak] = useState<string[]>([])
  const hari = f.sabtu ? HARI : HARI.slice(0, 5)
  const butuh = Math.ceil(Math.max(1, ...calon.map(jpMinggu)) / hari.length)
  const [jpAtur, setJpAtur] = useState<number>(), jpHari = Math.min(14, Math.max(1, jpAtur ?? butuh))
  const [h, m] = f.mulai.split(':').map(Number)
  const opsi = { mulai: (h || 0) * 60 + (m || 0), menitJp: Math.min(180, Math.max(10, f.menitJp || 10)), jpHari, hari, istirahat: [{ setelahJp: f.i1, menit: f.m1 }, { setelahJp: f.i2, menit: f.m2 }].filter((x) => x.setelahJp > 0 && x.menit > 0) }
  const jam = jamPelajaran(opsi), dipakai = calon.filter((r) => !tidak.includes(r.id))
  const lewat = jam[jam.length - 1].selesai > 1440
  const hasil = useMemo(() => (lewat ? { hasil: [], sisa: [] } : susunJadwal(dipakai, opsi, jadwal)), [JSON.stringify(opsi), dipakai.map((r) => r.id).join(), jadwal, lewat]) // eslint-disable-line react-hooks/exhaustive-deps
  const angka = (k: 'menitJp' | 'i1' | 'm1' | 'i2' | 'm2', maks: number) => <input type="number" min={0} max={maks} value={f[k]} onChange={(e) => setF({ ...f, [k]: Math.min(maks, Math.max(0, Number(e.target.value))) })} />
  const simpan = async () => {
    const t = new Date().toISOString()
    await putMany('arsip', hasil.hasil.filter((d) => bacaJam(d.jam)).map((data) => ({ id: uid(), register: 'jadwal', data, dibuat: t })))
    toast(`${hasil.hasil.length} jadwal untuk ${dipakai.length} kelas dibuat`); onTutup()
  }
  return (
    <Modal title="Susun jadwal otomatis" onClose={onTutup} wide footer={<><Btn onClick={onTutup}>Batal</Btn><Btn kind="primary" icon="cek" disabled={!hasil.hasil.length} onClick={simpan}>Buat {hasil.hasil.length} jadwal</Btn></>}>
      {!jenjang.length ? <p>Semua kelas sudah punya jadwal, atau pembagian mengajarnya belum diisi. Isi guru dan JP tiap mapel di menu <b>Kelas / Rombel → Pembelajaran</b>. Untuk menyusun ulang, hapus dulu jadwal kelas itu di tab Daftar.</p> : <>
        <p className="muted">Disusun dari guru dan JP di Kelas / Rombel → Pembelajaran. Guru tidak akan mengajar dua kelas pada jam yang sama, dan jadwal yang sudah ada tidak diubah.</p>
        <div className="form-grid">
          <Field label="Jenjang"><select value={j} onChange={(e) => { const x = e.target.value as Jenjang; setJ(x); setF(awal(x)); setTidak([]); setJpAtur(undefined) }}>{jenjang.map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Mulai pukul"><input type="time" value={f.mulai} onChange={(e) => e.target.value && setF({ ...f, mulai: e.target.value })} /></Field>
          <Field label="Menit per JP">{angka('menitJp', 180)}</Field>
          <Field label="JP per hari"><input type="number" min={1} max={14} value={jpHari} onChange={(e) => setJpAtur(Number(e.target.value) || 1)} /></Field>
          <Field label="Istirahat 1 setelah JP ke-">{angka('i1', 14)}</Field><Field label="Lama (menit)">{angka('m1', 120)}</Field>
          <Field label="Istirahat 2 setelah JP ke- (0 = tidak ada)">{angka('i2', 14)}</Field><Field label="Lama (menit)">{angka('m2', 120)}</Field>
        </div>
        <label className="cek-baris"><input type="checkbox" checked={f.sabtu} onChange={(e) => setF({ ...f, sabtu: e.target.checked })} /> Masuk hari Sabtu</label>
        <div className="pj-pilih">{calon.map((r) => <label key={r.id}><input type="checkbox" checked={!tidak.includes(r.id)} onChange={() => setTidak(tidak.includes(r.id) ? tidak.filter((x) => x !== r.id) : [...tidak, r.id])} /> <b>{r.nama}</b> <span className="muted">{jpMinggu(r)} JP/minggu</span></label>)}</div>
        <p className={lewat ? 'bad-t' : 'muted'}>{lewat ? 'Jam pulang melewati tengah malam. Kurangi JP per hari.' : `Jam belajar ${tulisJam({ mulai: opsi.mulai, selesai: jam[jam.length - 1].selesai })}${anak ? '' : `, ${jpHari} JP per hari`}.`}</p>
        {hasil.sisa.length > 0 && <div className="notice warn"><b>{hasil.sisa.reduce((a, x) => a + x.jp, 0)} JP belum mendapat tempat.</b> Tambah JP per hari atau periksa guru yang jam mengajarnya terlalu padat: {[...new Set(hasil.sisa.map((x) => `${calon.find((r) => r.id === x.rombelId)?.nama} ${mapel.find((y) => y.id === x.mapelId)?.nama ?? ''}`))].slice(0, 6).join(', ')}.</div>}
      </>}
    </Modal>
  )
}
