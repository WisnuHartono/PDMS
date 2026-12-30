// Menu Bank Soal: kumpulan soal per tujuan pembelajaran, penyusunan naskah ujian, dan cetakannya.
import { useMemo, useState } from 'react'
import { Atur, batas } from '../AlatDasar'
import {
  BENTUK, HURUF, LEVEL, REG_NASKAH, REG_SOAL, SUKAR, URUT_BENTUK, bacaSoal, keArsipNaskah, keArsipSoal, kisiKisi, kurangSoal, namaPaket, pilihOtomatis, soalNaskah, susunPaket, titipan, useBankSoal,
  type BankSoal as Bank, type Bentuk, type Butir, type IsiSoal, type Naskah, type Soal,
} from '../bankSoal'
import { AGAMA_SOAL, agamaSoal, mapelAgamaUmum } from '../agama'
import { bankBawaan, bawaanUntuk, jadikanSoal, rentangKelas, type SoalBawaan } from '../bankSoalBawaan'
import { CONTOH_TEMPEL } from '../contohSoal'
import { keTab, useTab } from '../kelas'
import { PanelUjian } from '../PanelUjian'
import { KopSurat, TandaTangan, pejabat } from '../print'
import { getSesi } from '../security/sesi'
import { byId, put, putMany, remove, useSekolah } from '../store'
import type { Jenjang } from '../types'
import { Btn, Card, Empty, Field, Inp, Modal, PageHead, Ringkas, Sel, Tabs, printDoc, tanya, toast, useNav } from '../ui'
import { fmtTanggal, fmtTanggalHari, fotoKecil, today, uid } from '../util'

interface Lingkup { t: { id: string; jenjang: Jenjang; tingkat: string }; mapelId: string; bank: Bank; soal: Soal[]; tujuan: string[]; agama: string }
const oleh = () => getSesi()?.akun.nama ?? ''
const simpanSoal = (x: IsiSoal, id?: string) => { const lama = id ? byId('arsip', id) : undefined; return put('arsip', { id: id ?? uid(), register: REG_SOAL, data: { ...keArsipSoal(x), oleh: lama?.data.oleh ?? oleh() }, dibuat: lama?.dibuat ?? new Date().toISOString(), ...(lama && { diubah: new Date().toISOString() }) }) }
const jumlahSkor = (q: Soal[]) => q.reduce((a, x) => a + x.skor, 0)
/** Pilihan pendek disusun menyamping agar hemat kertas. */
const kolomOpsi = (o: string[]) => { const p = Math.max(...o.map((x) => x.length)); return p <= 12 && o.length <= 4 ? o.length : p <= 36 ? 2 : 1 }

export default function BankSoal() {
  const nav = useNav(), bank = useBankSoal(), [tab, setTab] = useTab<'soal' | 'naskah'>('soal', 'soal'), [tId, setT] = useState(''), [mId, setM] = useState(''), [ag, setAg] = useState('')
  const awal = bank.soal[0]
  const t = bank.tingkat.find((x) => x.id === tId) ?? bank.tingkat.find((x) => awal && x.id === `${awal.jenjang}|${awal.tingkat}`) ?? bank.tingkat[0]
  const mapel = t ? bank.mapelUntuk(t.id) : [], mapelId = (mapel.find((m) => m.id === mId) ?? mapel.find((m) => m.id === awal?.mapelId) ?? mapel[0])?.id ?? ''
  const umum = mapelAgamaUmum(bank.namaMapel(mapelId)), agama = umum ? ag : ''
  const soal = useMemo(() => bank.soal.filter((q) => t && q.jenjang === t.jenjang && q.tingkat === t.tingkat && q.mapelId === mapelId && (!agama || (agamaSoal(q) ?? agama) === agama)), [bank, t?.id, mapelId, agama]) // eslint-disable-line react-hooks/exhaustive-deps
  const tujuan = useMemo(() => (t ? bank.tujuan(t.id, mapelId) : []), [bank, t?.id, mapelId]) // eslint-disable-line react-hooks/exhaustive-deps
  const l: Lingkup | undefined = t && mapelId ? { t, mapelId, bank, soal, tujuan, agama } : undefined
  return <>
    <PageHead title="Bank Soal" sub="Simpan soal per tujuan pembelajaran, lalu susun naskah ujian, kisi-kisi, dan kuncinya" />
    <Tabs tabs={[['soal', 'Bank soal'], ['naskah', 'Naskah ujian']]} value={tab} onChange={setTab} />
    {!l ? <><Empty>{bank.alasan || (bank.tingkat.length ? 'Belum ada mata pelajaran untuk kelas ini.' : 'Bank soal dipakai untuk kelas SD ke atas. Untuk TK dan PAUD tersedia lembar kerja bergambar.')}</Empty>{!bank.tingkat.length && <div className="bks-lagi"><Btn kind="primary" icon="lembar" onClick={() => nav.open('lembar')}>Buka Lembar Kerja</Btn></div>}</> : <>
      <div className="filters bar">
        <select aria-label="Kelas" value={l.t.id} onChange={(e) => setT(e.target.value)}>{bank.tingkat.map((x) => <option key={x.id} value={x.id}>Kelas {x.tingkat} {x.jenjang}</option>)}</select>
        <select aria-label="Mata pelajaran" value={mapelId} onChange={(e) => setM(e.target.value)}>{mapel.map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}</select>
        {umum && <select aria-label="Agama" value={agama} onChange={(e) => setAg(e.target.value)}><option value="">Semua agama</option>{Object.values(AGAMA_SOAL).map((x) => <option key={x}>{x}</option>)}</select>}
      </div>
      {tab === 'soal' ? <DaftarSoal key={`${l.t.id}${mapelId}${agama}`} {...l} /> : <DaftarNaskah key={`${l.t.id}${mapelId}${agama}n`} {...l} />}
    </>}
  </>
}

// ---------- Bank soal ----------
const Tanda = ({ q }: { q: Soal }) => <span className="bks-tanda"><span className="pill g">{BENTUK[q.bentuk].nama}</span><span className="pill" title={LEVEL[q.level]}>{q.level}</span><span className={`pill ${q.sukar === 'Mudah' ? 'ok' : q.sukar === 'Sukar' ? 'bad' : 'warn'}`}>{q.sukar}</span><span className="pill">Skor {q.skor}</span></span>

function DaftarSoal(l: Lingkup) {
  const { soal, tujuan, bank } = l
  const [cari, setCari] = useState(''), [b, setB] = useState(''), [lv, setLv] = useState(''), [tp, setTp] = useState(''), [ubah, setUbah] = useState<Partial<Soal>>(), [tempel, setTempel] = useState(false), [ambil, setAmbil] = useState(false), [batasTampil, setBatas] = useState(30)
  const kata = cari.trim().toLowerCase()
  const isi = soal.filter((q) => (!b || q.bentuk === b) && (!lv || q.level === lv) && (!tp || q.tp === tp) && (!kata || `${q.teks} ${q.materi} ${q.indikator} ${q.opsi.join(' ')}`.toLowerCase().includes(kata)))
  const hapus = async (q: Soal) => {
    const n = bank.naskah.filter((x) => x.soal.includes(q.id)).length
    if (await tanya(`Hapus soal ini?${n ? ` Soal ini dipakai di ${n} naskah dan akan hilang dari naskah tersebut.` : ''}`, 'Hapus')) { await remove('arsip', q.id); toast('Soal dihapus') }
  }
  return <>
    <Ringkas butir={[
      { l: 'Jumlah soal', v: soal.length, icon: 'soal' },
      { l: 'Tujuan terwakili', v: `${tujuan.filter((x) => soal.some((q) => q.tp === x)).length} dari ${tujuan.length}`, icon: 'nilai' },
      { l: 'Penalaran (L3)', v: soal.filter((q) => q.level === 'L3').length, icon: 'asesmen' },
      { l: 'Naskah tersimpan', v: bank.naskah.filter((n) => n.mapelId === l.mapelId && n.tingkat === l.t.tingkat && n.jenjang === l.t.jenjang).length, icon: 'rpp' },
    ]} />
    <Card title={`Soal ${bank.namaMapel(l.mapelId)}`} actions={<><Btn icon="soal" onClick={() => setAmbil(true)}>Ambil dari bank bawaan</Btn><Btn onClick={() => setTempel(true)}>Tempel banyak soal</Btn><Btn icon="plus" kind="primary" onClick={() => setUbah({})}>Tambah soal</Btn></>}>
      <div className="filters bar bks-saring">
        <input type="search" placeholder="Cari isi soal atau materi" value={cari} onChange={(e) => setCari(e.target.value)} />
        <select aria-label="Bentuk soal" value={b} onChange={(e) => setB(e.target.value)}><option value="">Semua bentuk</option>{URUT_BENTUK.map((x) => <option key={x} value={x}>{BENTUK[x].nama}</option>)}</select>
        <select aria-label="Level" value={lv} onChange={(e) => setLv(e.target.value)}><option value="">Semua level</option>{Object.entries(LEVEL).map(([k, v]) => <option key={k} value={k}>{k} {v}</option>)}</select>
        <select aria-label="Tujuan pembelajaran" value={tp} onChange={(e) => setTp(e.target.value)}><option value="">Semua tujuan pembelajaran</option>{tujuan.map((x) => <option key={x}>{x}</option>)}</select>
      </div>
      {!isi.length ? <Empty>{soal.length ? 'Tidak ada soal yang cocok dengan saringan.' : 'Belum ada soal. Ambil dari bank bawaan, tambahkan satu per satu, atau tempel sekaligus dari Word.'}</Empty>
        : <ol className="bks-daftar">{isi.slice(0, batasTampil).map((q) => {
          const kurang = kurangSoal(q)
          return <li key={q.id}>
            <div className="bks-isi">
              <p className="bks-teks" dir="auto">{q.teks}</p>{q.gambar && <img src={q.gambar} alt="Gambar soal" />}
              {q.opsi.length > 0 && <ul className="bks-opsi">{q.opsi.map((o, i) => <li key={i} className={q.kunci.split(',').includes(HURUF[i]) ? 'benar' : ''}><b>{HURUF[i]}</b><span dir="auto">{o}</span></li>)}</ul>}
              {q.bentuk === 'jodoh' ? <ul className="bks-opsi">{q.pasangan.map(([x, y], i) => <li key={i}><b>{i + 1}</b><span>{x} = {y}</span></li>)}</ul> : !q.opsi.length && q.kunci && <p className="bks-kunci">Kunci: {q.kunci}</p>}
              <p className="muted small">{[q.tp || 'Tujuan pembelajaran belum diisi', q.materi].filter(Boolean).join(' · ')}</p>
              {kurang && <p className="bks-kurang">{kurang}</p>}
            </div>
            <div className="bks-sisi"><Tanda q={q} /><span className="bks-aksi"><Btn icon="edit" onClick={() => setUbah(q)}>Ubah</Btn><Btn icon="trash" kind="ghost" aria-label="Hapus soal" onClick={() => hapus(q)} /></span></div>
          </li>
        })}</ol>}
      {isi.length > batasTampil && <div className="bks-lagi"><Btn onClick={() => setBatas(batasTampil + 30)}>Tampilkan {Math.min(30, isi.length - batasTampil)} soal lagi</Btn></div>}
    </Card>
    {ubah && <FormSoal l={l} awal={ubah} tutup={() => setUbah(undefined)} />}
    {tempel && <TempelSoal l={l} tutup={() => setTempel(false)} />}
    {ambil && <AmbilBawaan l={l} tutup={() => setAmbil(false)} />}
  </>
}

const kosong = (l: Lingkup): IsiSoal => ({ mapelId: l.mapelId, jenjang: l.t.jenjang, tingkat: l.t.tingkat, tp: l.tujuan[0] ?? '', materi: l.agama && `Agama ${l.agama}: `, indikator: '', bentuk: 'pg', level: 'L1', sukar: 'Sedang', skor: 1, teks: '', opsi: ['', '', '', ''], pasangan: [['', ''], ['', ''], ['', '']], kunci: '', bahas: '' })

function FormSoal({ l, awal, tutup }: { l: Lingkup; awal: Partial<Soal>; tutup: () => void }) {
  const { id, ...lama } = awal
  const [f, setF] = useState<IsiSoal>(() => { const k = kosong(l); return { ...k, ...lama, opsi: lama.opsi?.length ? lama.opsi : k.opsi, pasangan: lama.pasangan?.length ? lama.pasangan : k.pasangan } })
  const set = (p: Partial<IsiSoal>) => setF((o) => ({ ...o, ...p }))
  const ganda = f.bentuk === 'pg' || f.bentuk === 'pgk', kunci = f.kunci.split(',').filter(Boolean)
  const gantiBentuk = (b: Bentuk) => set({ bentuk: b, skor: BENTUK[b].skor, kunci: '' })
  const pilihKunci = (h: string) => set({ kunci: f.bentuk === 'pg' ? h : (kunci.includes(h) ? kunci.filter((x) => x !== h) : [...kunci, h]).sort().join(',') })
  const hapusOpsi = (i: number) => set({ opsi: f.opsi.filter((_, j) => j !== i), kunci: kunci.filter((h) => h !== HURUF[i]).map((h) => (HURUF.indexOf(h) > i ? HURUF[HURUF.indexOf(h) - 1] : h)).join(',') })
  const gambar = async (file?: File) => { if (!file) return; try { set({ gambar: await fotoKecil(file, 700) }) } catch { toast('Gambar tidak bisa dibaca') } }
  const simpan = async (lagi: boolean) => {
    // Isian milik bentuk lain dibuang agar tidak ikut tersimpan.
    const bersih: IsiSoal = { ...f, teks: f.teks.trim(), opsi: ganda ? f.opsi.map((o) => o.trim()) : [], pasangan: f.bentuk === 'jodoh' ? f.pasangan : [], kunci: f.bentuk === 'jodoh' ? '' : f.kunci.trim(), skor: Math.max(1, f.skor || 1) }
    const k = kurangSoal(bersih)
    if (k) return toast(k)
    await simpanSoal(bersih, id); toast('Soal disimpan')
    if (lagi) setF({ ...kosong(l), tp: f.tp, materi: f.materi, bentuk: f.bentuk, level: f.level, sukar: f.sukar, skor: f.skor }); else tutup()
  }
  return <Modal wide title={id ? 'Ubah soal' : 'Tambah soal'} onClose={tutup} footer={<><Btn onClick={tutup}>Batal</Btn>{!id && <Btn onClick={() => simpan(true)}>Simpan dan tambah lagi</Btn>}<Btn kind="primary" onClick={() => simpan(false)}>Simpan</Btn></>}>
    <div className="form-grid">
      <Field label="Bentuk soal"><select value={f.bentuk} onChange={(e) => gantiBentuk(e.target.value as Bentuk)}>{URUT_BENTUK.map((x) => <option key={x} value={x}>{BENTUK[x].nama}</option>)}</select></Field>
      <Field label="Level kognitif"><Sel obj={f} k="level" set={set} options={Object.entries(LEVEL).map(([k, v]) => [k, `${k} ${v}`])} /></Field>
      <Field label="Tingkat kesukaran"><Sel obj={f} k="sukar" set={set} options={SUKAR} /></Field>
      <Field label="Skor"><Inp obj={f} k="skor" set={set} type="number" min={1} max={100} /></Field>
      <Field label="Tujuan pembelajaran" span={2} hint={l.tujuan.length ? 'Pilih dari daftar Penilaian atau ketik sendiri' : 'Daftar terisi dari menu Penilaian'}><Inp obj={f} k="tp" set={set} list="bks-tp" /></Field>
      <Field label="Materi" span={2}><Inp obj={f} k="materi" set={set} /></Field>
      <Field label="Indikator soal" span={4}><Inp obj={f} k="indikator" set={set} placeholder="Disajikan cerita sehari-hari, siswa menghitung jumlah dua bilangan" /></Field>
      <Field label="Pertanyaan" span={4}><textarea rows={3} dir="auto" value={f.teks} onChange={(e) => set({ teks: e.target.value })} /></Field>
    </div>
    <datalist id="bks-tp">{l.tujuan.map((x) => <option key={x} value={x} />)}</datalist>
    <div className="bks-gambar">{f.gambar && <img src={f.gambar} alt="Gambar soal" />}<label className="btn">{f.gambar ? 'Ganti gambar' : 'Tambah gambar'}<input type="file" accept="image/*" hidden onChange={(e) => { void gambar(e.target.files?.[0]); e.target.value = '' }} /></label>{f.gambar && <Btn kind="ghost" onClick={() => set({ gambar: undefined })}>Hapus gambar</Btn>}</div>
    {ganda && <fieldset className="bks-pilih"><legend>Pilihan jawaban. Tandai {f.bentuk === 'pg' ? 'satu jawaban yang benar' : 'semua jawaban yang benar'}.</legend>
      {f.opsi.map((o, i) => <div key={i}><input type={f.bentuk === 'pg' ? 'radio' : 'checkbox'} name="bks-kunci" aria-label={`Jawaban ${HURUF[i]} benar`} checked={kunci.includes(HURUF[i])} onChange={() => pilihKunci(HURUF[i])} /><b>{HURUF[i]}</b><input dir="auto" aria-label={`Isi pilihan ${HURUF[i]}`} value={o} onChange={(e) => set({ opsi: f.opsi.map((x, j) => (j === i ? e.target.value : x)) })} />{f.opsi.length > 2 && <Btn icon="trash" kind="ghost" aria-label={`Hapus pilihan ${HURUF[i]}`} onClick={() => hapusOpsi(i)} />}</div>)}
      {f.opsi.length < 5 && <Btn icon="plus" onClick={() => set({ opsi: [...f.opsi, ''] })}>Tambah pilihan</Btn>}</fieldset>}
    {f.bentuk === 'jodoh' && <fieldset className="bks-pilih"><legend>Tulis pasangan yang benar. Urutan kanan diacak saat dicetak.</legend>
      {f.pasangan.map((p, i) => <div key={i}><b>{i + 1}</b>{[0, 1].map((s) => <input key={s} dir="auto" aria-label={`${s ? 'Jawaban' : 'Pernyataan'} ${i + 1}`} placeholder={s ? 'Jawaban' : 'Pernyataan'} value={p[s]} onChange={(e) => set({ pasangan: f.pasangan.map((x, j) => (j === i ? (s ? [x[0], e.target.value] : [e.target.value, x[1]]) : x)) })} />)}{f.pasangan.length > 2 && <Btn icon="trash" kind="ghost" aria-label={`Hapus pasangan ${i + 1}`} onClick={() => set({ pasangan: f.pasangan.filter((_, j) => j !== i) })} />}</div>)}
      {f.pasangan.length < 10 && <Btn icon="plus" onClick={() => set({ pasangan: [...f.pasangan, ['', '']] })}>Tambah pasangan</Btn>}</fieldset>}
    <div className="form-grid">
      {f.bentuk === 'bs' && <Field label="Jawaban"><Sel obj={f} k="kunci" set={set} options={['Benar', 'Salah']} empty="Pilih" /></Field>}
      {f.bentuk === 'isian' && <Field label="Kunci jawaban" span={4}><Inp obj={f} k="kunci" set={set} /></Field>}
      {f.bentuk === 'uraian' && <Field label="Kunci jawaban" span={4}><textarea rows={2} value={f.kunci} onChange={(e) => set({ kunci: e.target.value })} /></Field>}
      <Field label={f.bentuk === 'uraian' ? 'Pedoman penskoran' : 'Pembahasan'} span={4}><textarea rows={2} value={f.bahas} placeholder={f.bentuk === 'uraian' ? 'Menulis rumus dengan benar skor 2, menghitung dengan benar skor 2, menulis satuan skor 1' : 'Boleh dikosongkan'} onChange={(e) => set({ bahas: e.target.value })} /></Field>
    </div>
  </Modal>
}

function TempelSoal({ l, tutup }: { l: Lingkup; tutup: () => void }) {
  const [teks, setTeks] = useState(''), [f, setF] = useState({ tp: l.tujuan[0] ?? '', level: 'L1', sukar: 'Sedang' })
  const hasil = useMemo(() => bacaSoal(teks).map((x) => ({ ...kosong(l), pasangan: [], ...f, ...x })), [teks, f, l])
  const siap = hasil.filter((x) => !kurangSoal(x))
  const simpan = async () => {
    const awal = Date.now()
    await putMany('arsip', siap.map((x, i) => ({ id: uid(), register: REG_SOAL, data: { ...keArsipSoal(x), oleh: oleh() }, dibuat: new Date(awal + i).toISOString() })))
    toast(`${siap.length} soal disimpan`); tutup()
  }
  return <Modal wide title="Tempel banyak soal" onClose={tutup} footer={<><Btn onClick={tutup}>Batal</Btn><Btn kind="primary" disabled={!siap.length} onClick={simpan}>{siap.length ? `Simpan ${siap.length} soal` : 'Simpan'}</Btn></>}>
    <div className="form-grid">
      <Field label="Tujuan pembelajaran" span={2} hint="Dipakai untuk soal yang tidak mencantumkannya"><Inp obj={f} k="tp" set={(p) => setF((o) => ({ ...o, ...p }))} list="bks-tp2" /></Field>
      <Field label="Level kognitif"><Sel obj={f} k="level" set={(p) => setF((o) => ({ ...o, ...p }))} options={Object.entries(LEVEL).map(([k, v]) => [k, `${k} ${v}`])} /></Field>
      <Field label="Tingkat kesukaran"><Sel obj={f} k="sukar" set={(p) => setF((o) => ({ ...o, ...p }))} options={SUKAR} /></Field>
      <Field label="Teks soal" span={4} hint="Beri nomor pada setiap soal, huruf A sampai E pada pilihan, dan baris Kunci. Boleh ditambah baris Pedoman, Materi, Indikator, Level, Kesukaran, Skor, dan TP."><textarea className="bks-tempel" rows={11} value={teks} onChange={(e) => setTeks(e.target.value)} placeholder={'1. Hasil dari 125 + 378 adalah ...\nA. 493\nB. 503\nC. 513\nD. 603\nKunci: B'} /></Field>
    </div>
    <datalist id="bks-tp2">{l.tujuan.map((x) => <option key={x} value={x} />)}</datalist>
    {!teks.trim() ? <Btn onClick={() => setTeks(CONTOH_TEMPEL)}>Isi dengan contoh</Btn> : <>
      <p className="muted small">{hasil.length} soal terbaca, {siap.length} siap disimpan.{hasil.length > siap.length && ' Soal yang belum lengkap tidak ikut disimpan.'}</p>
      <ol className="bks-hasil">{hasil.map((x, i) => { const k = kurangSoal(x); return <li key={i}><span className="pill g">{BENTUK[x.bentuk].nama}</span><span className="bks-potong">{x.teks || '(kosong)'}</span>{k ? <span className="pill bad">{k}</span> : <span className="pill ok">Kunci: {x.kunci.slice(0, 30) || 'dinilai guru'}</span>}</li> })}</ol>
    </>}
  </Modal>
}

/** Memilih soal bawaan untuk mapel dan kelas yang sedang dibuka. Soal yang sudah ada di bank tidak ditawarkan lagi. */
function AmbilBawaan({ l, tutup }: { l: Lingkup; tutup: () => void }) {
  const [f, setF] = useState({ materi: '', bentuk: '', level: '', sukar: '', cari: '', tp: '' }), [pilih, setPilih] = useState<Set<SoalBawaan>>(new Set()), [n, setN] = useState(40)
  const set = (p: Partial<typeof f>) => { setF((o) => ({ ...o, ...p })); setN(40) }
  const semua = useMemo(() => bawaanUntuk(l.bank.namaMapel(l.mapelId), l.t.tingkat).filter((q) => !l.agama || AGAMA_SOAL[q.kunciMapel] === l.agama), [l.bank, l.mapelId, l.t.tingkat, l.agama])
  const ada = useMemo(() => new Set(l.soal.map((q) => q.teks)), [l.soal])
  const sisa = semua.filter((q) => !ada.has(q.teks)), kata = f.cari.trim().toLowerCase()
  const isi = sisa.filter((q) => (!f.materi || q.materi === f.materi) && (!f.bentuk || q.bentuk === f.bentuk) && (!f.level || q.level === f.level) && (!f.sukar || q.sukar === f.sukar) && (!kata || `${q.teks} ${q.jawab} ${q.materi}`.toLowerCase().includes(kata)))
  const ubah = (q: SoalBawaan) => setPilih((o) => { const s = new Set(o); if (!s.delete(q)) s.add(q); return s })
  const [a, z] = rentangKelas(l.t.tingkat), cakup = (q: SoalBawaan) => (q.awal === q.akhir ? `Kelas ${q.awal}` : `Kelas ${q.awal} sampai ${q.akhir}`)
  const simpan = async () => {
    const awal = Date.now(), urut = semua.filter((q) => pilih.has(q))
    await putMany('arsip', urut.map((q, i) => ({ id: uid(), register: REG_SOAL, data: { ...keArsipSoal(jadikanSoal(q, { mapelId: l.mapelId, jenjang: l.t.jenjang, tingkat: l.t.tingkat }, f.tp)), oleh: oleh() }, dibuat: new Date(awal + i).toISOString() })))
    toast(`${urut.length} soal masuk ke bank soal`); tutup()
  }
  const opsi = (k: 'materi' | 'bentuk' | 'level' | 'sukar', semuaTeks: string, isiOpsi: [string, string][]) => <select aria-label={semuaTeks} value={f[k]} onChange={(e) => set({ [k]: e.target.value })}><option value="">{semuaTeks}</option>{isiOpsi.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
  return <Modal wide title={`Bank bawaan ${l.agama ? `Agama ${l.agama}` : l.bank.namaMapel(l.mapelId)} kelas ${l.t.tingkat}`} onClose={tutup} footer={<><span className="muted small bks-jumlah">{pilih.size} soal dipilih</span><Btn onClick={tutup}>Batal</Btn><Btn kind="primary" disabled={!pilih.size} onClick={simpan}>{pilih.size ? `Simpan ${pilih.size} soal` : 'Simpan'}</Btn></>}>
    {!semua.length ? <Empty>Bank bawaan belum memuat mata pelajaran ini. Tersedia {bankBawaan().length.toLocaleString('id-ID')} soal untuk Matematika, Bahasa Indonesia, Bahasa Inggris, Pendidikan Pancasila, IPAS, IPA, IPS, Pendidikan Agama, PJOK, Seni, Informatika, dan mata pelajaran peminatan SMA.</Empty> : <>
      <div className="filters bar bks-saring">
        <input type="search" placeholder="Cari isi soal" value={f.cari} onChange={(e) => set({ cari: e.target.value })} />
        {opsi('materi', 'Semua materi', [...new Set(sisa.map((q) => q.materi))].map((x) => [x, x]))}
        {opsi('bentuk', 'Semua bentuk', URUT_BENTUK.filter((b) => sisa.some((q) => q.bentuk === b)).map((b) => [b, BENTUK[b].nama]))}
        {opsi('level', 'Semua level', Object.entries(LEVEL).map(([k, v]) => [k, `${k} ${v}`]))}
        {opsi('sukar', 'Semua kesukaran', SUKAR.map((x) => [x, x]))}
      </div>
      <div className="form-grid"><Field label="Tujuan pembelajaran untuk soal terpilih" span={4}><select value={f.tp} onChange={(e) => set({ tp: e.target.value })}><option value="">Gunakan tujuan dari bank bawaan</option>{l.tujuan.map((x) => <option key={x}>{x}</option>)}</select></Field></div>
      <div className="bks-pilihan"><span className="muted small">{isi.length} dari {semua.length} soal tampil{semua.length > sisa.length ? `, ${semua.length - sisa.length} sudah ada di bank` : ''}</span><span><Btn disabled={!isi.length} onClick={() => setPilih(new Set([...pilih, ...isi]))}>Pilih semua yang tampil</Btn><Btn kind="ghost" disabled={!pilih.size} onClick={() => setPilih(new Set())}>Kosongkan</Btn></span></div>
      {!isi.length ? <Empty>{sisa.length ? 'Tidak ada soal yang cocok dengan saringan.' : 'Semua soal bawaan untuk kelas ini sudah ada di bank soal.'}</Empty>
        : <div className="bks-centang">{isi.slice(0, n).map((q) => <label key={`${q.awal}${q.teks}`}><input type="checkbox" checked={pilih.has(q)} onChange={() => ubah(q)} /><span><span className="bks-teks">{q.teks}</span><small className="muted">Kunci: {q.jawab} · {AGAMA_SOAL[q.kunciMapel] ? `Agama ${AGAMA_SOAL[q.kunciMapel]}, ` : ''}{q.materi}{a !== z || q.awal !== q.akhir ? ` · ${cakup(q)}` : ''}</small></span><span className="bks-tanda"><span className="pill g">{BENTUK[q.bentuk].nama}</span><span className="pill">{q.level}</span><span className={`pill ${q.sukar === 'Mudah' ? 'ok' : q.sukar === 'Sukar' ? 'bad' : 'warn'}`}>{q.sukar}</span></span></label>)}</div>}
      {isi.length > n && <div className="bks-lagi"><Btn onClick={() => setN(n + 40)}>Tampilkan {Math.min(40, isi.length - n)} soal lagi</Btn></div>}
    </>}
  </Modal>
}

// ---------- Naskah ujian ----------
function DaftarNaskah(l: Lingkup) {
  const { bank } = l, nav = useNav(), sekolah = useSekolah()
  const [ubah, setUbah] = useState<Naskah>()
  const daftar = bank.naskah.filter((n) => n.mapelId === l.mapelId && n.jenjang === l.t.jenjang && n.tingkat === l.t.tingkat)
  const baru = (): Naskah => ({ id: '', judul: `Penilaian Harian${l.agama && ` Agama ${l.agama}`}`, mapelId: l.mapelId, jenjang: l.t.jenjang, tingkat: l.t.tingkat, kelas: bank.kelas.filter((r) => r.jenjang === l.t.jenjang && r.tingkat === l.t.tingkat).map((r) => r.nama).join(', '), ta: sekolah.tahunAjaranAktif, tanggal: today(), waktu: 60, paket: 1, petunjuk: 'Berdoalah sebelum mengerjakan.\nTulis nama, kelas, dan nomor absen.\nPeriksa kembali jawaban sebelum dikumpulkan.', soal: [], seed: Math.floor(Math.random() * 1e6) + 1 })
  const hapus = async (n: Naskah) => { if (await tanya(`Hapus naskah "${n.judul}"? Soalnya tetap tersimpan di bank soal.`, 'Hapus')) { await remove('arsip', n.id); toast('Naskah dihapus') } }
  const bawa = (n: Naskah, alat: string) => { titipan.naskah = n.id; nav.open('alat'); keTab('alat', alat) }
  const [ujian, setUjian] = useState<string>(), nu = daftar.find((n) => n.id === ujian)
  if (nu) return <PanelUjian n={nu} bank={bank} tutup={() => setUjian(undefined)} />
  if (ubah) return <SusunNaskah l={l} awal={ubah} tutup={() => setUbah(undefined)} />
  return <Card title={`Naskah ${bank.namaMapel(l.mapelId)}`} actions={<Btn icon="plus" kind="primary" disabled={!l.soal.length} onClick={() => setUbah(baru())}>Susun naskah</Btn>}>
    {!daftar.length ? <Empty>{l.soal.length ? 'Belum ada naskah. Tekan Susun naskah untuk memilih soal dari bank.' : 'Isi bank soal dahulu, lalu susun naskahnya di sini.'}</Empty>
      : <div className="bks-naskah">{daftar.map((n) => {
        const q = soalNaskah(n, bank.soal), pg = q.some((x) => x.bentuk === 'pg'), hilang = n.soal.length - q.length
        return <section key={n.id}>
          <header><h4>{n.judul}</h4><p className="muted small">{['Kelas ' + (n.kelas || n.tingkat), fmtTanggal(n.tanggal), n.waktu ? `${n.waktu} menit` : '', n.ta].filter(Boolean).join(' · ')}</p></header>
          <p className="bks-tanda">{URUT_BENTUK.filter((b) => q.some((x) => x.bentuk === b)).map((b) => <span key={b} className="pill g">{q.filter((x) => x.bentuk === b).length} {BENTUK[b].nama.toLowerCase()}</span>)}<span className="pill">Skor {jumlahSkor(q)}</span><span className="pill">{n.paket} paket</span>{hilang > 0 && <span className="pill bad">{hilang} soal sudah dihapus</span>}</p>
          <div className="bks-tombol">
            <Btn icon="print" kind="primary" disabled={!q.length} onClick={() => printDoc(<CetakNaskah n={n} soal={q} mapel={bank.namaMapel(n.mapelId)} />)}>Naskah soal</Btn>
            <Btn icon="soal" disabled={!q.length} onClick={() => setUjian(n.id)}>Ujian digital</Btn>
            <Btn icon="print" disabled={!q.length} onClick={() => printDoc(<CetakKisi n={n} soal={q} mapel={bank.namaMapel(n.mapelId)} />)}>Kisi-kisi</Btn>
            <Btn icon="print" disabled={!q.length} onClick={() => printDoc(<CetakKunci n={n} soal={q} mapel={bank.namaMapel(n.mapelId)} />)}>Kunci dan penskoran</Btn>
            <Btn disabled={!q.length} onClick={() => bawa(n, 'ljk')}>Lembar jawaban</Btn>
            <Btn disabled={!pg} title={pg ? '' : 'Analisis memakai soal pilihan ganda'} onClick={() => bawa(n, 'butir')}>Analisis hasil</Btn>
            <span className="bks-aksi"><Btn icon="edit" onClick={() => setUbah(n)}>Ubah</Btn><Btn icon="trash" kind="ghost" aria-label={`Hapus ${n.judul}`} onClick={() => hapus(n)} /></span>
          </div>
        </section>
      })}</div>}
  </Card>
}

function SusunNaskah({ l, awal, tutup }: { l: Lingkup; awal: Naskah; tutup: () => void }) {
  const [f, setF] = useState(awal), set = (p: Partial<Naskah>) => setF((o) => ({ ...o, ...p }))
  const ada = URUT_BENTUK.filter((b) => l.soal.some((q) => q.bentuk === b)), tersedia = (b: Bentuk) => l.soal.filter((q) => q.bentuk === b).length
  const [jml, setJml] = useState<Partial<Record<Bentuk, number>>>(() => Object.fromEntries(ada.map((b) => [b, Math.min(tersedia(b), b === 'pg' ? 20 : 5)])))
  const pilih = soalNaskah(f, l.bank.soal), dipilih = new Set(f.soal)
  const klik = (id: string) => set({ soal: dipilih.has(id) ? f.soal.filter((x) => x !== id) : [...f.soal, id] })
  const simpan = async () => {
    if (!f.judul.trim()) return toast('Nama ujian masih kosong')
    if (!pilih.length) return toast('Pilih minimal satu soal')
    const lama = f.id ? byId('arsip', f.id) : undefined, now = new Date().toISOString()
    await put('arsip', { id: f.id || uid(), register: REG_NASKAH, data: { ...keArsipNaskah({ ...f, soal: pilih.map((q) => q.id) }), oleh: lama?.data.oleh ?? oleh() }, dibuat: lama?.dibuat ?? now, ...(lama && { diubah: now }) })
    toast('Naskah disimpan'); tutup()
  }
  const persen = (n: number) => `${pilih.length ? Math.round((n / pilih.length) * 100) : 0}%`
  return <>
    <Atur aksi={<><Btn kind="primary" onClick={simpan}>Simpan naskah</Btn><Btn onClick={tutup}>Batal</Btn></>}>
      <Field label="Nama ujian" span={2}><Inp obj={f} k="judul" set={set} list="bks-ujian" /></Field>
      <Field label="Kelas"><Inp obj={f} k="kelas" set={set} /></Field>
      <Field label="Tanggal"><Inp obj={f} k="tanggal" set={set} type="date" /></Field>
      <Field label="Waktu (menit)"><Inp obj={f} k="waktu" set={set} type="number" min={0} max={300} /></Field>
      <Field label="Jumlah paket" hint={f.paket > 1 ? 'Urutan soal dan pilihan berbeda di tiap paket' : 'Semua siswa mendapat naskah sama'}><select value={f.paket} onChange={(e) => set({ paket: Number(e.target.value) })}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n === 1 ? '1 paket' : `${n} paket (A sampai ${namaPaket(n - 1)})`}</option>)}</select></Field>
      <Field label="Petunjuk, satu baris satu butir" span={2}><textarea rows={3} value={f.petunjuk} onChange={(e) => set({ petunjuk: e.target.value })} /></Field>
    </Atur>
    <datalist id="bks-ujian">{['Penilaian Harian', 'Sumatif Lingkup Materi', 'Sumatif Tengah Semester', 'Sumatif Akhir Semester', 'Ujian Sekolah'].map((x) => <option key={x} value={x} />)}</datalist>
    <Ringkas butir={[
      { l: 'Soal dipilih', v: pilih.length, icon: 'soal' }, { l: 'Skor maksimal', v: jumlahSkor(pilih), icon: 'nilai' },
      { l: 'L1, L2, L3', v: ['L1', 'L2', 'L3'].map((x) => persen(pilih.filter((q) => q.level === x).length)).join(', '), icon: 'asesmen' },
      { l: 'Tujuan terwakili', v: `${new Set(pilih.map((q) => q.tp).filter(Boolean)).size} dari ${l.tujuan.length}`, icon: 'rpp' },
    ]} />
    <Card title="Pilih soal" actions={f.soal.length > 0 && <Btn onClick={() => set({ soal: [] })}>Kosongkan pilihan</Btn>}>
      <div className="bks-oto">{ada.map((b) => <label key={b}>{BENTUK[b].nama}<span><input type="number" min={0} max={tersedia(b)} value={jml[b] ?? 0} onChange={(e) => setJml((o) => ({ ...o, [b]: batas(e.target.value, 0, tersedia(b)) }))} /> dari {tersedia(b)}</span></label>)}<Btn onClick={() => set({ soal: pilihOtomatis(l.soal, jml) })}>Pilih otomatis</Btn></div>
      <div className="bks-centang">{ada.map((b) => <section key={b}><h4>{BENTUK[b].nama} <small>{pilih.filter((q) => q.bentuk === b).length} dipilih</small></h4>
        {l.soal.filter((q) => q.bentuk === b).map((q) => <label key={q.id} className={dipilih.has(q.id) ? 'on' : ''}><input type="checkbox" checked={dipilih.has(q.id)} onChange={() => klik(q.id)} /><span><span className="bks-potong">{q.teks || 'Soal bergambar'}</span><small className="muted">{[q.tp, q.materi].filter(Boolean).join(' · ')}</small></span><Tanda q={q} /></label>)}</section>)}</div>
    </Card>
  </>
}

// ---------- Cetakan ----------
interface PropCetak { n: Naskah; soal: Soal[]; mapel: string }
const semuaPaket = (n: Naskah, soal: Soal[]) => Array.from({ length: n.paket }, (_, i) => susunPaket(soal, n.seed, i))
const ANGKA = ['I', 'II', 'III', 'IV', 'V', 'VI']
const Kepala = ({ judul, n }: { judul: string; n: Naskah }) => <KopSurat judul={judul} sub={`${n.judul} · Tahun Ajaran ${n.ta}`} />

function ButirCetak({ b }: { b: Butir }) {
  const q = b.soal, titik = (n: number) => Array.from({ length: n }, (_, i) => <span key={i} className="so-garis" />)
  return <div className="so-soal"><b>{b.no}.</b><div>
    <div className="so-teks" dir="auto">{q.teks}</div>{q.gambar && <img src={q.gambar} alt="" />}
    {(q.bentuk === 'pg' || q.bentuk === 'pgk') && <div className="so-opsi" style={{ gridTemplateColumns: `repeat(${kolomOpsi(b.opsi)}, minmax(0, 1fr))` }}>{b.opsi.map((o, i) => <span key={i}>{q.bentuk === 'pgk' && <i className="so-kotak" />}{HURUF[i]}. <span dir="auto">{o}</span></span>)}</div>}
    {q.bentuk === 'bs' && <div className="so-bs"><span><i className="so-kotak" />Benar</span><span><i className="so-kotak" />Salah</span></div>}
    {q.bentuk === 'jodoh' && <div className="so-jodoh"><div>{b.kiri.map((k, i) => <span key={i}><u />{i + 1}. {k}</span>)}</div><div>{b.opsi.map((o, i) => <span key={i}>{namaPaket(i)}. {o}</span>)}</div></div>}
    {q.bentuk === 'isian' && !/\.{3}|…|_{3}/.test(q.teks) && titik(1)}
    {q.bentuk === 'uraian' && titik(4)}
  </div></div>
}

function CetakNaskah({ n, soal, mapel }: PropCetak) {
  const petunjuk = n.petunjuk.split('\n').map((x) => x.trim()).filter(Boolean)
  return <div className="doc">{semuaPaket(n, soal).map((p, i) => <div key={i} className={i ? 'hal-baru' : ''}>
    <Kepala judul={n.paket > 1 ? `NASKAH SOAL PAKET ${namaPaket(i)}` : 'NASKAH SOAL'} n={n} />
    <table className="al-ident so-ident"><tbody>
      <tr><td>Mata pelajaran</td><td>: {mapel}</td><td>Nama</td><td>: {'.'.repeat(38)}</td></tr>
      <tr><td>Kelas</td><td>: {n.kelas || n.tingkat}</td><td>Nomor absen</td><td>: {'.'.repeat(38)}</td></tr>
      <tr><td>Hari, tanggal</td><td>: {n.tanggal ? fmtTanggalHari(n.tanggal) : '-'}</td><td>Waktu</td><td>: {n.waktu ? `${n.waktu} menit` : '-'}</td></tr>
    </tbody></table>
    {petunjuk.length > 0 && <div className="so-petunjuk"><b>Petunjuk</b><ol>{petunjuk.map((x, j) => <li key={j}>{x}</li>)}</ol></div>}
    {URUT_BENTUK.filter((b) => p.some((x) => x.soal.bentuk === b)).map((b, j) => { const isi = p.filter((x) => x.soal.bentuk === b); return <section key={b}>{isi.map((x, k) => (k ? <ButirCetak key={x.no} b={x} /> : <div key={x.no} className="so-awal"><h4>{ANGKA[j]}. {BENTUK[b].nama}</h4><p className="so-perintah">{BENTUK[b].perintah}</p><ButirCetak b={x} /></div>))}</section> })}
  </div>)}</div>
}

const Ttd = ({ n }: { n: Naskah }) => <TandaTangan kiri={pejabat('kepsek')} kanan={{ jabatan: 'Guru Mata Pelajaran' }} tanggal={n.tanggal || today()} />

function CetakKisi({ n, soal, mapel }: PropCetak) {
  const paket = semuaPaket(n, soal), k = kisiKisi(paket)
  return <div className="doc landscape"><Kepala judul="KISI-KISI PENULISAN SOAL" n={n} />
    <table className="al-ident so-ident"><tbody><tr><td>Mata pelajaran</td><td>: {mapel}</td><td>Jumlah soal</td><td>: {soal.length} butir</td></tr><tr><td>Kelas</td><td>: {n.kelas || n.tingkat}</td><td>Waktu</td><td>: {n.waktu ? `${n.waktu} menit` : '-'}</td></tr></tbody></table>
    <table className="nilai al-rapat so-kisi"><tbody>
      <tr><th>No</th><th>Tujuan pembelajaran</th><th>Materi</th><th>Indikator soal</th><th>Level</th><th>Kesukaran</th><th>Bentuk soal</th>{paket.map((_, i) => <th key={i}>{n.paket > 1 ? `Nomor paket ${namaPaket(i)}` : 'Nomor soal'}</th>)}<th>Skor</th></tr>
      {k.map((b, i) => <tr key={i}><td className="c">{i + 1}</td><td>{b.tp || '-'}</td><td>{b.materi || '-'}</td><td>{b.indikator || '-'}</td><td className="c">{b.level}</td><td className="c">{b.sukar}</td><td>{BENTUK[b.bentuk].nama}</td>{b.no.map((x, j) => <td key={j} className="c">{x.sort((a, c) => a - c).join(', ')}</td>)}<td className="c">{b.skor}</td></tr>)}
      <tr><td colSpan={7 + n.paket}><b>Jumlah skor</b></td><td className="c"><b>{jumlahSkor(soal)}</b></td></tr>
    </tbody></table>
    <p className="small">Level: {Object.entries(LEVEL).map(([a, b]) => `${a} ${b.toLowerCase()} (${soal.filter((q) => q.level === a).length} soal)`).join(', ')}.</p>
    <Ttd n={n} /></div>
}

function CetakKunci({ n, soal, mapel }: PropCetak) {
  const maks = jumlahSkor(soal)
  return <div className="doc">{semuaPaket(n, soal).map((p, i) => {
    const pg = p.filter((x) => x.soal.bentuk === 'pg'), lain = p.filter((x) => x.soal.bentuk !== 'pg'), baris = Array.from({ length: Math.ceil(pg.length / 10) }, (_, k) => pg.slice(k * 10, k * 10 + 10))
    const skor = [...new Set(pg.map((x) => x.soal.skor))]
    return <div key={i} className={i ? 'hal-baru' : ''}>
      <Kepala judul={`KUNCI JAWABAN DAN PEDOMAN PENSKORAN${n.paket > 1 ? ` PAKET ${namaPaket(i)}` : ''}`} n={n} />
      <table className="al-ident so-ident"><tbody><tr><td>Mata pelajaran</td><td>: {mapel}</td><td>Kelas</td><td>: {n.kelas || n.tingkat}</td></tr></tbody></table>
      {pg.length > 0 && <><h4 className="so-judul">Pilihan ganda</h4><table className="nilai so-kunci"><tbody>{baris.flatMap((r, k) => [<tr key={`n${k}`} className="kel"><td><b>Nomor</b></td>{Array.from({ length: 10 }, (_, j) => <td key={j} className="c">{r[j]?.no ?? ''}</td>)}</tr>, <tr key={`k${k}`}><td><b>Kunci</b></td>{Array.from({ length: 10 }, (_, j) => <td key={j} className="c"><b>{r[j]?.kunci ?? ''}</b></td>)}</tr>])}</tbody></table>
        <p className="small">{skor.length === 1 ? `Setiap jawaban benar bernilai ${skor[0]}. Jawaban salah atau kosong bernilai 0.` : `${skor.sort((a, b) => a - b).map((s) => `Nomor ${pg.filter((x) => x.soal.skor === s).map((x) => x.no).join(', ')} bernilai ${s}`).join('. ')}. Jawaban salah atau kosong bernilai 0.`}</p></>}
      {lain.length > 0 && <><h4 className="so-judul">Soal lainnya</h4><table className="nilai so-lain"><tbody><tr><th>Nomor</th><th>Bentuk soal</th><th>Kunci jawaban dan pedoman</th><th>Skor</th></tr>
        {lain.map((x) => <tr key={x.no}><td className="c">{x.no}</td><td>{BENTUK[x.soal.bentuk].nama}</td><td><div className="so-teks"><b>{x.kunci || 'Dinilai guru'}</b></div>{x.soal.bahas && <div className="so-teks">{x.soal.bahas}</div>}</td><td className="c">{x.soal.skor}</td></tr>)}</tbody></table></>}
      <p>Skor maksimal {maks}. Nilai = skor yang diperoleh : {maks} × 100.</p>
      <Ttd n={n} />
    </div>
  })}</div>
}
