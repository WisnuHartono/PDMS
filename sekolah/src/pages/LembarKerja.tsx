// Menu Lembar Kerja: lembar aktivitas TK dan PAUD yang bisa diacak ulang, serta ide kegiatan main untuk guru.
import { useMemo, useState } from 'react'
import { pengacak } from '../bankSoal'
import { Atur, Centang, useKelas } from '../AlatDasar'
import { TEMA, kolamGambar, type Tema } from '../gambarAnak'
import { ELEMEN, IDE_MAIN, type Elemen } from '../kegiatanMain'
import { useTab } from '../kelas'
import { GRUP, KEGIATAN, L, T, USIA, type Kegiatan, type Konteks, type Usia } from '../lembarKerja'
import { KopSurat } from '../print'
import { getSekolah } from '../store'
import { Btn, Card, Empty, Field, PageHead, Tabs, printDoc, toast } from '../ui'
import { fmtTanggal, today } from '../util'

const HURUF_BESAR = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], BATAS_LEMBAR = 150
const kataUsia = (a: Usia, z: Usia) => [...new Set([a, z])].map((x) => ({ 1: 'PAUD', 2: 'TK A', 3: 'TK B' })[x]).join(' sampai ')
const Gambarnya = ({ k, x }: { k: Kegiatan; x: Konteks }) => <svg className="lk-gambar" viewBox={`0 0 ${L} ${T}`} role="img" aria-label={k.judul}>{k.isi(x)}</svg>

export default function LembarKerja() {
  const [tab, setTab] = useTab<'lembar' | 'main'>('lembar', 'lembar'), [usia, setUsia] = useState<Usia>(2)
  return <>
    <PageHead title="Lembar Kerja TK dan PAUD" sub="Lembar aktivitas siap cetak dan ide kegiatan main untuk anak usia dini" />
    <Tabs tabs={[['lembar', 'Lembar kerja anak'], ['main', 'Ide kegiatan main']]} value={tab} onChange={setTab} />
    {tab === 'lembar' ? <Lembar usia={usia} setUsia={setUsia} /> : <IdeMain usia={usia} setUsia={setUsia} />}
  </>
}
interface P { usia: Usia; setUsia: (u: Usia) => void }
const PilihUsia = ({ usia, setUsia }: P) => <Field label="Kelompok usia"><select value={usia} onChange={(e) => setUsia(Number(e.target.value) as Usia)}>{Object.entries(USIA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>

function Lembar({ usia, setUsia }: P) {
  const { kelas, anggota } = useKelas(), kecil = kelas.filter((r) => r.jenjang === 'PAUD' || r.jenjang === 'TK')
  const [tema, setTema] = useState<Tema>('semua'), [warna, setWarna] = useState(true), [petunjuk, setPetunjuk] = useState(false), [huruf, setHuruf] = useState(''), [angka, setAngka] = useState(0)
  const [kelasId, setKelas] = useState(''), [nama, setNama] = useState(''), [pilih, setPilih] = useState<string[]>([])
  const [acakan, setAcakan] = useState<Record<string, number>>({}), [dasar, setDasar] = useState(() => Math.floor(Math.random() * 1e6))
  const rombel = kecil.find((r) => r.id === kelasId), anak = rombel ? anggota(rombel) : [], tersedia = KEGIATAN.filter((k) => (k.min ?? 1) <= usia), dipilih = tersedia.filter((k) => pilih.includes(k.id))
  const kolam = useMemo(() => kolamGambar(tema), [tema])
  const konteks = (k: Kegiatan, n: string): Konteks => ({ r: pengacak(dasar + (acakan[k.id] ?? 0) * 7919 + KEGIATAN.indexOf(k) * 101 + usia), lv: usia, kolam, gaya: warna ? 'warna' : 'garis', nama: n, huruf, angka })
  const jumlah = dipilih.length * (rombel ? anak.length : 1)
  const cetak = () => {
    if (jumlah > BATAS_LEMBAR) return toast(`Sekali cetak paling banyak ${BATAS_LEMBAR} lembar. Kurangi pilihan lembarnya.`)
    const s = getSekolah(), untuk = rombel ? anak.map((a) => ({ id: a.id, nama: a.nama, sapa: a.namaPanggilan || a.nama })) : [{ id: '-', nama, sapa: nama }]
    printDoc(<div className="doc lk-doc">
      {untuk.flatMap((a, i) => dipilih.map((k, j) => <section key={`${a.id}${k.id}`} className={`lk-lembar${i || j ? ' hal-baru' : ''}`}>
        <header>{s.logo && <img src={s.logo} alt="" />}<div><small>{s.nama}</small><h2>{k.judul}</h2></div></header>
        <p className="lk-isian"><span>Nama: <b>{a.nama}</b></span><span>Kelas: <b>{rombel?.nama}</b></span><span>Tanggal:</span></p>
        <p className="lk-perintah">{k.perintah}</p>
        <Gambarnya k={k} x={konteks(k, a.sapa)} />
      </section>))}
      {petunjuk && <section className="hal-baru"><KopSurat judul="PETUNJUK GURU" sub={USIA[usia]} />
        <table className="nilai"><thead><tr><th style={{ width: '7mm' }}>No</th><th style={{ width: '38mm' }}>Lembar</th><th>Tujuan</th><th>Cara mendampingi</th></tr></thead><tbody>{dipilih.map((k, i) => <tr key={k.id}><td className="c">{i + 1}</td><td>{k.judul}</td><td>{k.tujuan}</td><td>{k.dampingi}</td></tr>)}</tbody></table>
        <p>Dicetak {fmtTanggal(today())}. Lembar kerja melengkapi kegiatan main. Sesuaikan jumlahnya dengan minat anak dan hentikan bila anak lelah.</p></section>}
    </div>)
  }
  return <>
    <Atur aksi={<><Btn icon="print" kind="primary" disabled={!jumlah} onClick={cetak}>{jumlah ? `Cetak ${jumlah} lembar${petunjuk ? ' dan petunjuk' : ''}` : 'Cetak'}</Btn><Btn onClick={() => setDasar(Math.floor(Math.random() * 1e6))}>Acak ulang semua</Btn><Btn onClick={() => setPilih(pilih.length ? [] : tersedia.map((k) => k.id))}>{pilih.length ? 'Kosongkan pilihan' : 'Pilih semua'}</Btn></>}>
      <PilihUsia usia={usia} setUsia={setUsia} />
      <Field label="Tema gambar"><select value={tema} onChange={(e) => setTema(e.target.value as Tema)}>{Object.entries(TEMA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      <Field label="Huruf"><select value={huruf} onChange={(e) => setHuruf(e.target.value)}><option value="">Acak</option>{HURUF_BESAR.map((h) => <option key={h}>{h}</option>)}</select></Field>
      <Field label="Angka"><select value={angka} onChange={(e) => setAngka(Number(e.target.value))}><option value={0}>Acak</option>{Array.from({ length: 10 }, (_, i) => <option key={i}>{i + 1}</option>)}</select></Field>
      <Field label="Cetak untuk"><select value={kelasId} onChange={(e) => { const r = kecil.find((x) => x.id === e.target.value); setKelas(e.target.value); if (r) setUsia(r.jenjang === 'PAUD' ? 1 : /b/i.test(r.tingkat) ? 3 : 2) }}><option value="">Satu lembar umum</option>{kecil.map((r) => <option key={r.id} value={r.id}>Setiap anak di {r.nama}</option>)}</select></Field>
      {!rombel && <Field label="Nama anak"><input value={nama} maxLength={40} placeholder="Boleh dikosongkan" onChange={(e) => setNama(e.target.value)} /></Field>}
      <Centang v={warna} set={setWarna}>Gambar contoh berwarna</Centang>
      <Centang v={petunjuk} set={setPetunjuk}>Sertakan petunjuk guru</Centang>
    </Atur>
    {GRUP.map((g) => { const isi = tersedia.filter((k) => k.grup === g); return isi.length > 0 && <Card key={g} title={g}><div className="lk-galeri">{isi.map((k) => { const on = pilih.includes(k.id); return <article key={k.id} className={on ? 'on' : ''}>
      <label><input type="checkbox" checked={on} onChange={() => setPilih(on ? pilih.filter((x) => x !== k.id) : [...pilih, k.id])} /><span className="lk-kertas"><Gambarnya k={k} x={konteks(k, rombel ? anak[0]?.namaPanggilan || anak[0]?.nama || '' : nama)} /></span><b>{k.judul}</b></label>
      <p className="muted small">{k.tujuan}</p>
      <Btn kind="ghost" aria-label={`Acak ulang ${k.judul}`} onClick={() => setAcakan((o) => ({ ...o, [k.id]: (o[k.id] ?? 0) + 1 }))}>Acak ulang</Btn>
    </article> })}</div></Card> })}
  </>
}

function IdeMain({ usia, setUsia }: P) {
  const [el, setEl] = useState<Elemen | ''>(''), isi = IDE_MAIN.filter((x) => x.awal <= usia && x.akhir >= usia && (!el || x.elemen === el))
  const cetak = () => printDoc(<div className="doc"><KopSurat judul="IDE KEGIATAN MAIN" sub={USIA[usia]} />{isi.map((x, i) => <div key={x.judul} className="box lk-ide"><h3>{i + 1}. {x.judul}</h3><p><b>Elemen:</b> {ELEMEN[x.elemen]}</p><p><b>Alat dan bahan:</b> {x.alat}</p><ol>{x.langkah.map((s) => <li key={s}>{s}</li>)}</ol><p><b>Yang diamati:</b> {x.amati}</p></div>)}</div>)
  return <>
    <Atur aksi={<Btn icon="print" kind="primary" disabled={!isi.length} onClick={cetak}>Cetak {isi.length} kegiatan</Btn>}>
      <PilihUsia usia={usia} setUsia={setUsia} />
      <Field label="Elemen capaian" span={2}><select value={el} onChange={(e) => setEl(e.target.value as Elemen | '')}><option value="">Semua elemen</option>{Object.entries(ELEMEN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
    </Atur>
    <Card title={`Ide kegiatan untuk ${USIA[usia]}`}>{!isi.length ? <Empty>Belum ada kegiatan untuk pilihan ini.</Empty> : <div className="lk-main">{isi.map((x) => <article key={x.judul}><h4>{x.judul}</h4><p className="muted small">{kataUsia(x.awal, x.akhir)} · {ELEMEN[x.elemen]}</p><p><b>Alat:</b> {x.alat}</p><ol>{x.langkah.map((s) => <li key={s}>{s}</li>)}</ol><p><b>Amati:</b> {x.amati}</p></article>)}</div>}
      <p className="muted small">Benda kecil seperti manik, kancing, dan biji hanya dipakai dengan pendampingan, terutama untuk anak di bawah empat tahun.</p></Card>
  </>
}
