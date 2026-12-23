// Label inventaris dan label punggung untuk buku perpustakaan dan buku teks sekolah.
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Barcode128, qrUrl } from './barcode'
import { kertasDari } from './kertas'
import { butirPustaka, butirTeks, formatKodeTeks, kodeTeksBerikut, susunLabel, type LembarLabel } from './kodeBuku'
import { boleh, bolehBidang } from './security/sesi'
import { getState, putMany, useCol, useSekolah } from './store'
import { Btn, Card, Empty, Field, Modal, Tabs, printDoc, tanya } from './ui'

type Sumber = 'pustaka' | 'teks'
const UKURAN: [string, number, number][] = [['60 × 30 mm', 60, 30], ['64 × 32 mm', 64, 32], ['75 × 38 mm', 75, 38], ['90 × 50 mm', 90, 50]]
const WARNA: [string, string][] = [['kelompok', 'Berbeda tiap kelompok'], ['#14532d', 'Hijau'], ['#1e3a8a', 'Biru'], ['#7f1d1d', 'Merah'], ['#111827', 'Hitam']]
/** Warna tetap untuk satu nama kelompok, supaya buku di rak yang sama mudah dikenali. */
const warnaKelompok = (n: string) => `hsl(${[...n].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7)} 62% 30%)`
interface Opsi { u: number; warna: string; isi: 'qr' | 'barcode' }

function Inventaris({ l, o, qr, sek, logo, pustaka }: { l: LembarLabel; o: Opsi; qr?: string; sek: string; logo?: string; pustaka: boolean }) {
  const [, w, t] = UKURAN[o.u]
  return <div className={`lbk${t > 32 ? ' besar' : ''}`} style={{ width: `${w}mm`, height: `${t}mm`, '--w': o.warna === 'kelompok' ? warnaKelompok(l.b.kelompok) : o.warna, '--q': `${t - 13}mm` } as CSSProperties}>
    <header>{logo && <img src={logo} alt="" />}<div><b>{sek}</b><small>{pustaka ? 'Inventaris Perpustakaan' : 'Inventaris Buku Sekolah'}</small></div></header>
    <div className="lbk-isi">{o.isi === 'qr' && (qr ? <img src={qr} alt={`QR ${l.kode}`} /> : <i />)}<div><strong>{l.kode}</strong><span>{l.b.judul}</span>{l.b.rinci.slice(0, t > 45 ? 4 : t > 32 ? 2 : 1).map(([k, v]) => <small key={k}>{k}: {v}</small>)}{o.isi === 'barcode' && <div className="lbk-bar"><Barcode128 teks={l.kode} tinggi={t > 32 ? 34 : 22} /></div>}</div></div>
  </div>
}
const Punggung = ({ l, o, sek, pustaka }: { l: LembarLabel; o: Opsi; sek: string; pustaka: boolean }) => (
  <div className="lbk pung" style={{ width: '50mm', height: '32mm', '--w': o.warna === 'kelompok' ? warnaKelompok(l.b.kelompok) : o.warna } as CSSProperties}>
    <header><div><small>{pustaka ? 'Perpustakaan' : 'Buku Sekolah'}</small><b>{sek}</b></div></header>
    <div>{l.b.punggung.map((p, i) => <b key={i}>{p}</b>)}<b>{l.ke ? `C.${l.ke}` : l.kode}</b></div>
  </div>)

export function LabelBuku({ sumber, awal }: { sumber?: Sumber; awal?: string[] }) {
  const sk = useSekolah(), buku = useCol('buku'), arsip = useCol('arsip')
  const tab = ([['pustaka', 'Buku perpustakaan'], ['teks', 'Buku teks sekolah']] as [Sumber, string][]).filter(([k]) => (sumber ? k === sumber : k === 'pustaka' ? boleh('perpus') : bolehBidang('sarpras')))
  const [s, setS] = useState<Sumber>(tab[0]?.[0] ?? 'pustaka'), pustaka = s === 'pustaka'
  const semua = useMemo(() => (pustaka ? butirPustaka(buku) : butirTeks(arsip)).sort((a, b) => a.judul.localeCompare(b.judul, 'id')), [pustaka, buku, arsip])
  const [pilih, setPilih] = useState<Set<string>>(new Set(awal)), [q, setQ] = useState(''), [kel, setKel] = useState('')
  const [jenis, setJenis] = useState<'keduanya' | 'inventaris' | 'punggung'>('keduanya'), [tiap, setTiap] = useState(true), [dari, setDari] = useState(1), [o, setO] = useState<Opsi>({ u: 0, warna: 'kelompok', isi: 'qr' })
  const [qr, setQr] = useState<Record<string, string>>({}), [sibuk, setSibuk] = useState(false)
  const tampil = semua.filter((b) => (!kel || b.kelompok === kel) && (!q || `${b.kode} ${b.judul} ${b.rinci.map((r) => r[1]).join(' ')}`.toLowerCase().includes(q.toLowerCase())))
  const terpilih = semua.filter((b) => pilih.has(b.id)), label = susunLabel(terpilih, tiap, dari)
  const contoh = susunLabel((terpilih.length ? terpilih : semua).slice(0, 1).map((b) => ({ ...b, kode: b.kode || formatKodeTeks(kodeTeksBerikut(arsip)), jumlah: Math.max(1, b.jumlah) })), tiap)[0]
  const kode = contoh?.kode
  useEffect(() => { let batal = false; if (kode) void qrUrl(kode, 260).then((u) => { if (!batal) setQr({ [kode]: u }) }); return () => { batal = true } }, [kode])
  const ganti = (ids: string[], on: boolean) => setPilih((p) => { const n = new Set(p); ids.forEach((i) => (on ? n.add(i) : n.delete(i))); return n })
  const cetak = async () => {
    if (label.length > 300 && !(await tanya(`${label.length} label akan disiapkan. Lanjutkan?`, 'Cetak'))) return
    setSibuk(true)
    try {
      let siap = terpilih
      if (!pustaka && terpilih.some((b) => !b.kode)) {
        // Kode disimpan ke buku, supaya label yang dicetak ulang tetap sama.
        let n = kodeTeksBerikut(getState().arsip)
        const baru = new Map(terpilih.filter((b) => !b.kode).map((b) => [b.id, formatKodeTeks(n++)])), t = new Date().toISOString()
        await putMany('arsip', getState().arsip.filter((a) => baru.has(a.id)).map((a) => ({ ...a, data: { ...a.data, kode: baru.get(a.id)! }, diubah: t })))
        siap = terpilih.map((b) => ({ ...b, kode: b.kode || baru.get(b.id)! }))
      }
      const isi = susunLabel(siap, tiap, dari), k = kertasDari(sk), lembar = (w: number, t: number) => Math.max(1, Math.floor((k.w - 13) / (w + 3)) * Math.floor((k.h - 13) / (t + 3)))
      const gambar = jenis !== 'punggung' && o.isi === 'qr' ? await Promise.all(isi.map((l) => qrUrl(l.kode, 260))) : []
      const susun = (x: JSX.Element[], n: number, id: string) => Array.from({ length: Math.ceil(x.length / n) }, (_, i) => <div className="doc label-sheet krt-lembar" key={id + i}><div className="krt-grid">{x.slice(i * n, i * n + n)}</div></div>)
      printDoc(<>
        {jenis !== 'punggung' && susun(isi.map((l, i) => <Inventaris key={i} l={l} o={o} qr={gambar[i]} sek={sk.nama} logo={sk.logo} pustaka={pustaka} />), lembar(UKURAN[o.u][1], UKURAN[o.u][2]), 'i')}
        {jenis !== 'inventaris' && susun(isi.map((l, i) => <Punggung key={i} l={l} o={o} sek={sk.nama} pustaka={pustaka} />), lembar(50, 32), 'p')}
      </>)
    } finally { setSibuk(false) }
  }
  const idTampil = tampil.map((b) => b.id), lengkap = idTampil.length > 0 && idTampil.every((i) => pilih.has(i))
  return <div className="lbk-alat">
    {tab.length > 1 && <Tabs tabs={tab} value={s} onChange={(x) => { setS(x); setPilih(new Set()); setKel('') }} />}
    {!semua.length ? <Empty icon="mapel">{pustaka ? 'Katalog perpustakaan masih kosong. Tambah buku di menu Perpustakaan.' : 'Belum ada buku teks. Tambah di Administrasi, Sarana Prasarana, Buku Teks & Pendamping.'}</Empty> : (
      <div className="lbk-dua">
        <Card title={`Pilih buku (${terpilih.length} dari ${semua.length})`} actions={<button type="button" className="link" onClick={() => ganti(idTampil, !lengkap)}>{lengkap ? 'Kosongkan' : 'Pilih semua'}</button>}>
          <div className="lbk-cari"><input aria-label="Cari buku" placeholder="Cari judul atau kode" value={q} onChange={(e) => setQ(e.target.value)} /><select aria-label={pustaka ? 'Kategori' : 'Mata pelajaran'} value={kel} onChange={(e) => setKel(e.target.value)}><option value="">{pustaka ? 'Semua kategori' : 'Semua mapel'}</option>{[...new Set(semua.map((b) => b.kelompok))].sort().map((k) => <option key={k}>{k}</option>)}</select></div>
          <div className="lbk-daftar">{tampil.map((b) => <label key={b.id}><input type="checkbox" checked={pilih.has(b.id)} onChange={(e) => ganti([b.id], e.target.checked)} /><span><b>{b.judul}</b><small>{b.kode || 'Kode dibuat saat mencetak'} · {b.kelompok}</small></span><em>{b.jumlah} eks</em></label>)}{!tampil.length && <p className="muted">Tidak ada buku yang cocok.</p>}</div>
        </Card>
        <Card title="Pengaturan label"><div className="form-grid g2">
          <Field label="Label"><select value={jenis} onChange={(e) => setJenis(e.target.value as typeof jenis)}><option value="keduanya">Inventaris dan punggung</option><option value="inventaris">Inventaris saja</option><option value="punggung">Punggung saja</option></select></Field>
          <Field label="Jumlah"><select value={tiap ? 1 : 0} onChange={(e) => setTiap(e.target.value === '1')}><option value={1}>Satu tiap eksemplar</option><option value={0}>Satu tiap judul</option></select></Field>
          <Field label="Ukuran inventaris"><select value={o.u} disabled={jenis === 'punggung'} onChange={(e) => setO({ ...o, u: Number(e.target.value) })}>{UKURAN.map(([n], i) => <option key={n} value={i}>{n}</option>)}</select></Field>
          <Field label="Kode pindai"><select value={o.isi} disabled={jenis === 'punggung'} onChange={(e) => setO({ ...o, isi: e.target.value as Opsi['isi'] })}><option value="qr">QR</option><option value="barcode">Barcode</option></select></Field>
          <Field label="Warna"><select value={o.warna} onChange={(e) => setO({ ...o, warna: e.target.value })}>{WARNA.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          <Field label="Mulai eksemplar ke" hint="Untuk tambahan buku baru"><input type="number" min={1} disabled={!tiap} value={dari} onChange={(e) => setDari(Math.max(1, Math.round(Number(e.target.value)) || 1))} /></Field></div>
          {contoh && <div className="lbk-contoh">{jenis !== 'punggung' && <Inventaris l={contoh} o={o} qr={qr[contoh.kode]} sek={sk.nama} logo={sk.logo} pustaka={pustaka} />}{jenis !== 'inventaris' && <Punggung l={contoh} o={o} sek={sk.nama} pustaka={pustaka} />}</div>}
          <div className="al-aksi"><Btn kind="primary" icon="print" disabled={!label.length || sibuk} onClick={() => void cetak()}>{sibuk ? 'Menyiapkan…' : `Cetak label ${label.length} buku`}</Btn></div>
          <p className="muted small">{pustaka ? 'Baris pertama label punggung memakai nomor klasifikasi. Bila kosong, dipakai kategori. Kode pada label bisa dipindai saat meminjam dan mengembalikan.' : 'Label punggung memuat mata pelajaran, kelas, jenis buku, dan nomor eksemplar.'} Cetak dengan skala 100%.</p>
        </Card>
      </div>)}
  </div>
}
export const LabelBukuModal = ({ sumber, awal, onClose }: { sumber: Sumber; awal?: string[]; onClose: () => void }) => <Modal wide title="Label buku" onClose={onClose} footer={<Btn onClick={onClose}>Tutup</Btn>}><LabelBuku sumber={sumber} awal={awal} /></Modal>
