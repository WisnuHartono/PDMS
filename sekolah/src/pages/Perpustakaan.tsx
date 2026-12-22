import { useCallback, useMemo, useRef, useState } from 'react'
import { qrUrl } from '../barcode'
import { MIME_XLSX, buatXlsx } from '../ekspor'
import { Pemindai } from '../inventaris'
import { cariKartu } from '../kartuAbsen'
import { petaKelas, useTab } from '../kelas'
import { kertasDari } from '../kertas'
import { linkWa, rp, teleponOrtu } from '../keuangan'
import { KOLOM_BUKU, aturan, bacaKatalog, dendaTelat, dipinjam, geser, halangan, kodeBerikut, telat, tersedia } from '../perpus'
import { KopSurat, TandaTangan, pejabat } from '../print'
import { boleh } from '../security/sesi'
import { getState, put, putMany, remove, useCol, useSekolah } from '../store'
import { bacaBerkas } from '../templateData'
import type { Buku, Pinjam } from '../types'
import { Avatar, Btn, Card, Empty, Field, Inp, Modal, PageHead, Ringkas, Tabs, printDoc, tanya, toast } from '../ui'
import { download, fmtTanggal, namaPegawai, today, uid } from '../util'

type Tab = 'layanan' | 'aktif' | 'katalog' | 'laporan'
interface Anggota { id: string; jenis: Pinjam['peminjam']; nama: string; ket: string; foto?: string; telepon?: string }

function useAnggota() {
  const siswa = useCol('siswa'), pegawai = useCol('pegawai'), rombel = useCol('rombel'), sk = useSekolah()
  return useMemo(() => {
    const kelas = petaKelas(rombel, sk.tahunAjaranAktif)
    const m = new Map<string, Anggota>()
    for (const s of siswa) m.set(s.id, { id: s.id, jenis: 'siswa', nama: s.nama, ket: kelas.get(s.id) ? `Kelas ${kelas.get(s.id)}` : s.status === 'Aktif' ? s.jenjang : s.status, foto: s.foto, telepon: teleponOrtu(s) })
    for (const p of pegawai) m.set(p.id, { id: p.id, jenis: 'pegawai', nama: namaPegawai(p), ket: p.jabatan ?? p.jenis, foto: p.foto, telepon: p.telepon })
    return m
  }, [siswa, pegawai, rombel, sk.tahunAjaranAktif])
}

export default function Perpustakaan() {
  const [tab, setTab] = useTab<Tab>('perpus', 'layanan')
  const buku = useCol('buku'), pinjam = useCol('pinjam'), sk = useSekolah(), hari = today()
  const orang = useAnggota()
  const a = aturan(sk.perpus)
  const [kembalikan, setKembalikan] = useState<Pinjam | null>(null), [atur, setAtur] = useState(false)
  const aktif = pinjam.filter((p) => !p.kembali), lambat = aktif.filter((p) => p.tempo < hari)
  const belumLunas = pinjam.filter((p) => p.denda && !p.dendaLunas).reduce((x, p) => x + p.denda!, 0)
  const eks = buku.reduce((x, b) => x + b.jumlah, 0)
  return (
    <div>
      <PageHead title="Perpustakaan" sub="Katalog buku, peminjaman, pengembalian, dan denda"><Btn icon="pengaturan" onClick={() => setAtur(true)}>Aturan pinjam</Btn></PageHead>
      <Ringkas butir={[
        { l: 'Koleksi', v: buku.length, ket: `${eks} eksemplar`, icon: 'mapel' },
        { l: 'Sedang dipinjam', v: aktif.length, ket: `${new Set(aktif.map((p) => p.orangId)).size} peminjam`, icon: 'siswa' },
        { l: 'Terlambat', v: lambat.length, ket: lambat.length ? `denda berjalan ${rp(lambat.reduce((x, p) => x + dendaTelat(p, hari, a.dendaPerHari), 0))}` : 'tidak ada', icon: 'absensi', nada: lambat.length ? 'bad' : 'ok' },
        { l: 'Denda belum lunas', v: rp(belumLunas), icon: 'uang', nada: belumLunas ? 'warn' : 'ok' },
      ]} />
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[['layanan', 'Pinjam & Kembali'], ['aktif', `Sedang Dipinjam (${aktif.length})`], ['katalog', `Katalog (${buku.length})`], ['laporan', 'Laporan']]} />
      {tab === 'layanan' && <Layanan orang={orang} onKembali={setKembalikan} />}
      {tab === 'aktif' && <Aktif orang={orang} onKembali={setKembalikan} />}
      {tab === 'katalog' && <Katalog />}
      {tab === 'laporan' && <Laporan orang={orang} />}
      {kembalikan && <ModalKembali p={kembalikan} nama={orang.get(kembalikan.orangId)?.nama ?? '(data dihapus)'} onClose={() => setKembalikan(null)} />}
      {atur && <ModalAturan onClose={() => setAtur(false)} />}
    </div>
  )
}

function Layanan({ orang, onKembali }: { orang: Map<string, Anggota>; onKembali: (p: Pinjam) => void }) {
  const buku = useCol('buku'), pinjam = useCol('pinjam'), sk = useSekolah(), hari = today(), a = aturan(sk.perpus)
  const [oid, setOid] = useState(''), [input, setInput] = useState(''), [kamera, setKamera] = useState(false), [tempo, setTempo] = useState('')
  const kotak = useRef<HTMLInputElement>(null)
  const o = orang.get(oid)
  const bukuById = useMemo(() => new Map(buku.map((b) => [b.id, b])), [buku])
  const miliknya = pinjam.filter((p) => p.orangId === oid && !p.kembali)
  const pinjamkan = async (b: Buku) => {
    const x = halangan(b, oid, getState().pinjam, a.maksBuku)
    if (x) return toast(x)
    const jatuh = tempo || geser(hari, a.lamaHari)
    await put('pinjam', { id: uid(), bukuId: b.id, peminjam: o!.jenis, orangId: oid, tanggal: hari, tempo: jatuh })
    toast(`${b.judul} dipinjam sampai ${fmtTanggal(jatuh)}`)
  }
  const proses = (mentah: string) => {
    const k = mentah.trim()
    if (!k) return
    setInput('')
    const b = buku.find((x) => x.kode.toLowerCase() === k.toLowerCase() || (x.isbn && x.isbn.replace(/\D/g, '') === k.replace(/\D/g, '') && k.replace(/\D/g, '').length >= 10))
    if (b) {
      const keluar = getState().pinjam.filter((p) => p.bukuId === b.id && !p.kembali)
      const punya = oid && keluar.find((p) => p.orangId === oid)
      if (punya) return onKembali(punya)
      if (oid) return void pinjamkan(b)
      if (keluar.length === 1) return onKembali(keluar[0])
      return toast(keluar.length ? 'Beberapa orang meminjam buku ini. Pindai kartu peminjamnya dahulu.' : 'Pindai kartu peminjam dahulu.')
    }
    const c = cariKartu(k)
    if (c.siswa || c.pegawai) return setOid((c.siswa ?? c.pegawai)!.id)
    toast('Kode tidak dikenal sebagai kartu maupun buku. Pilih dari hasil pencarian bila Anda mengetik nama.')
  }
  const ref = useRef(proses); ref.current = proses
  const dariKamera = useCallback((k: string) => ref.current(k), [])
  const q = input.trim().toLowerCase()
  const saranO = q.length > 1 && !o ? [...orang.values()].filter((x) => x.nama.toLowerCase().includes(q)).slice(0, 6) : []
  const saranB = q.length > 1 && o ? buku.filter((b) => `${b.judul} ${b.pengarang ?? ''} ${b.kode}`.toLowerCase().includes(q)).slice(0, 8) : []
  return (
    <Card title={o ? `Peminjam: ${o.nama}` : 'Pindai kartu peminjam atau kode buku'} actions={o ? <Btn onClick={() => { setOid(''); setTempo(''); kotak.current?.focus() }}>Selesai, peminjam berikutnya</Btn> : undefined}>
      <form className="opn-scan" onSubmit={(e) => { e.preventDefault(); proses(input) }}>
        <input ref={kotak} className="opn-input" aria-label="Kartu atau kode buku" autoFocus autoComplete="off" placeholder={o ? 'Pindai kode buku, atau ketik judul' : 'Pindai kartu / kode buku, atau ketik nama, NIS, NIP'} value={input} onChange={(e) => setInput(e.target.value)} />
        <Btn type="submit" kind="primary">Proses</Btn>
        <Btn type="button" icon="kamera" onClick={() => setKamera(!kamera)}>{kamera ? 'Tutup kamera' : 'Kamera'}</Btn>
      </form>
      {kamera && <Pemindai onKode={dariKamera} />}
      {saranO.length > 0 && <div className="pp-saran">{saranO.map((x) => <button key={x.id} onClick={() => { setOid(x.id); setInput(''); kotak.current?.focus() }}><Avatar nama={x.nama} foto={x.foto} size={26} /><b>{x.nama}</b><small>{x.ket}</small></button>)}</div>}
      {saranB.length > 0 && <div className="pp-saran">{saranB.map((b) => { const n = tersedia(b, pinjam); return <button key={b.id} disabled={!n} onClick={() => { setInput(''); void pinjamkan(b) }}><b>{b.judul}</b><small>{[b.kode, b.pengarang, b.rak && `Rak ${b.rak}`].filter(Boolean).join(' · ')}</small><span className={`pill ${n ? 'ok' : 'bad'}`}>{n ? `Tersedia ${n}` : 'Habis dipinjam'}</span></button> })}</div>}
      {o ? (
        <>
          <div className="pp-orang"><Avatar nama={o.nama} foto={o.foto} size={48} /><div><b>{o.nama}</b><span>{o.ket} · meminjam {miliknya.length} dari {a.maksBuku} buku</span></div>
            <label>Kembali tanggal <input type="date" aria-label="Tanggal harus kembali" min={hari} value={tempo || geser(hari, a.lamaHari)} onChange={(e) => setTempo(e.target.value)} /></label></div>
          {miliknya.length > 0 && <div className="table-wrap"><table className="tbl"><thead><tr><th>Buku</th><th>Dipinjam</th><th>Harus kembali</th><th /></tr></thead><tbody>{miliknya.map((p) => <tr key={p.id}><td><b>{bukuById.get(p.bukuId)?.judul ?? '(buku dihapus)'}</b></td><td>{fmtTanggal(p.tanggal)}</td><td>{fmtTanggal(p.tempo)} {telat(p, hari) > 0 && <span className="pill bad">Terlambat {telat(p, hari)} hari</span>}</td><td className="row-actions"><Btn kind="primary" onClick={() => onKembali(p)}>Kembalikan</Btn></td></tr>)}</tbody></table></div>}
        </>
      ) : !saranO.length && <p className="pk-tunggu">{buku.length ? 'Pindai kartu identitas untuk meminjam. Pindai kode buku saja untuk mengembalikan.' : 'Isi katalog buku lebih dahulu pada tab Katalog.'}</p>}
    </Card>
  )
}

function Aktif({ orang, onKembali }: { orang: Map<string, Anggota>; onKembali: (p: Pinjam) => void }) {
  const buku = useCol('buku'), pinjam = useCol('pinjam'), sk = useSekolah(), hari = today(), a = aturan(sk.perpus)
  const [hanya, setHanya] = useState(false)
  const judul = new Map(buku.map((b) => [b.id, b.judul]))
  const list = pinjam.filter((p) => !p.kembali && (!hanya || p.tempo < hari)).sort((x, y) => x.tempo.localeCompare(y.tempo))
  const ingatkan = (p: Pinjam) => {
    const o = orang.get(p.orangId)
    if (!o?.telepon) return toast('Nomor telepon belum diisi.')
    const d = dendaTelat(p, hari, a.dendaPerHari)
    window.open(linkWa(o.telepon, [`Yth. ${o.jenis === 'siswa' ? `Orang Tua/Wali dari ${o.nama} (${o.ket})` : o.nama},`, '', `Perpustakaan ${sk.nama} menginformasikan bahwa buku "${judul.get(p.bukuId) ?? '-'}" seharusnya dikembalikan pada ${fmtTanggal(p.tempo)}.`, ...(d ? [`Denda keterlambatan sampai hari ini: ${rp(d)}.`] : []), '', 'Mohon buku segera dikembalikan. Terima kasih.'].join('\n')), '_blank', 'noopener')
  }
  return (
    <Card title={`${list.length} pinjaman`} actions={<label className="chk"><input type="checkbox" checked={hanya} onChange={(e) => setHanya(e.target.checked)} /> Hanya yang terlambat</label>}>
      {!list.length ? <Empty icon="mapel">{hanya ? 'Tidak ada pinjaman yang terlambat.' : 'Tidak ada buku yang sedang dipinjam.'}</Empty> : (
        <div className="table-wrap"><table className="tbl"><thead><tr><th>Peminjam</th><th>Buku</th><th>Dipinjam</th><th>Harus kembali</th><th className="r">Denda berjalan</th><th /></tr></thead>
          <tbody>{list.map((p) => { const t = telat(p, hari); return (
            <tr key={p.id}><td><b>{orang.get(p.orangId)?.nama ?? '(data dihapus)'}</b><small className="muted"> · {orang.get(p.orangId)?.ket}</small></td><td>{judul.get(p.bukuId) ?? '(buku dihapus)'}</td><td>{fmtTanggal(p.tanggal)}</td>
              <td>{fmtTanggal(p.tempo)} {t > 0 && <span className="pill bad">{t} hari</span>}</td><td className="r">{t ? rp(dendaTelat(p, hari, a.dendaPerHari)) : '-'}</td>
              <td className="row-actions">{t > 0 && <Btn onClick={() => ingatkan(p)}>WhatsApp</Btn>}<Btn kind="ghost" title={`Perpanjang ${a.lamaHari} hari`} onClick={() => { const baru = geser(p.tempo > hari ? p.tempo : hari, a.lamaHari); void put('pinjam', { ...p, tempo: baru }); toast(`Diperpanjang sampai ${fmtTanggal(baru)}`) }} disabled={t > 0}>Perpanjang</Btn><Btn kind="primary" onClick={() => onKembali(p)}>Kembalikan</Btn></td></tr>) })}</tbody></table></div>
      )}
    </Card>
  )
}

function ModalKembali({ p, nama, onClose }: { p: Pinjam; nama: string; onClose: () => void }) {
  const sk = useSekolah(), b = useCol('buku').find((x) => x.id === p.bukuId), a = aturan(sk.perpus)
  const [tgl, setTgl] = useState(today()), [hilang, setHilang] = useState(false), [lunas, setLunas] = useState(true), [denda, setDenda] = useState<number>()
  const hitung = dendaTelat(p, tgl, a.dendaPerHari) + (hilang ? b?.harga ?? 0 : 0), d = denda ?? hitung
  const simpan = async () => {
    await put('pinjam', { ...p, kembali: tgl, denda: d || undefined, dendaLunas: d ? lunas : undefined, hilang: hilang || undefined })
    if (hilang && b) await put('buku', { ...b, jumlah: Math.max(0, b.jumlah - 1) })
    toast(hilang ? 'Buku dicatat hilang dan jumlah eksemplar dikurangi' : 'Buku dikembalikan'); onClose()
  }
  return (
    <Modal title="Pengembalian buku" onClose={onClose} footer={<><Btn onClick={onClose}>Batal</Btn><Btn kind="primary" icon="cek" onClick={() => void simpan()}>Simpan pengembalian</Btn></>}>
      <p style={{ marginTop: 0 }}><b>{b?.judul ?? '(buku dihapus)'}</b><br />Dipinjam {nama} pada {fmtTanggal(p.tanggal)}, harus kembali {fmtTanggal(p.tempo)}.{telat(p, tgl) > 0 && <> <span className="pill bad">Terlambat {telat(p, tgl)} hari</span></>}</p>
      <div className="form-grid g2">
        <Field label="Tanggal kembali"><input type="date" value={tgl} min={p.tanggal} onChange={(e) => e.target.value && setTgl(e.target.value)} /></Field>
        <Field label={`Denda (Rp${a.dendaPerHari ? `, ${rp(a.dendaPerHari)}/hari` : ''})`}><input type="number" min={0} value={d} onChange={(e) => setDenda(Math.max(0, Number(e.target.value) || 0))} /></Field>
      </div>
      <label className="chk"><input type="checkbox" checked={hilang} onChange={(e) => { setHilang(e.target.checked); setDenda(undefined) }} /> Buku hilang{b?.harga ? ` (ganti ${rp(b.harga)})` : ''}</label>{' '}
      {d > 0 && <label className="chk"><input type="checkbox" checked={lunas} onChange={(e) => setLunas(e.target.checked)} /> Denda sudah dibayar</label>}
    </Modal>
  )
}

function ModalAturan({ onClose }: { onClose: () => void }) {
  const sk = useSekolah(), [f, setF] = useState(aturan(sk.perpus))
  const set = (p: Partial<typeof f>) => setF((o) => ({ ...o, ...p }))
  const simpan = async () => { await put('sekolah', { ...sk, perpus: { lamaHari: Math.max(1, Number(f.lamaHari) || 7), dendaPerHari: Math.max(0, Number(f.dendaPerHari) || 0), maksBuku: Math.max(1, Number(f.maksBuku) || 1) } }); toast('Aturan disimpan'); onClose() }
  return (
    <Modal title="Aturan peminjaman" onClose={onClose} footer={<><Btn onClick={onClose}>Batal</Btn><Btn kind="primary" onClick={() => void simpan()}>Simpan</Btn></>}>
      <div className="form-grid g3">
        <Field label="Lama pinjam (hari)"><Inp obj={f} k="lamaHari" set={set} type="number" min={1} /></Field>
        <Field label="Denda per hari (Rp)"><Inp obj={f} k="dendaPerHari" set={set} type="number" min={0} /></Field>
        <Field label="Maksimal buku per orang"><Inp obj={f} k="maksBuku" set={set} type="number" min={1} /></Field>
      </div>
      <p className="muted small">Berlaku untuk peminjaman berikutnya. Denda dihitung per hari kalender setelah tanggal harus kembali.</p>
    </Modal>
  )
}

function Katalog() {
  const buku = useCol('buku'), pinjam = useCol('pinjam'), sk = useSekolah()
  const [q, setQ] = useState(''), [kat, setKat] = useState(''), [edit, setEdit] = useState<Buku | null>(null)
  const berkas = useRef<HTMLInputElement>(null)
  const list = buku.filter((b) => (!kat || b.kategori === kat) && (!q || `${b.judul} ${b.pengarang ?? ''} ${b.kode} ${b.isbn ?? ''} ${b.rak ?? ''}`.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => a.judul.localeCompare(b.judul, 'id'))
  const unduh = () => download(`katalog-perpustakaan-${today()}.xlsx`, new Blob([buatXlsx([
    { nama: 'Katalog', kolom: KOLOM_BUKU.map(([, l]) => l), baris: [...buku].sort((a, b) => a.kode.localeCompare(b.kode)).map((b) => KOLOM_BUKU.map(([k]) => b[k])), rupiah: [9] },
    { nama: 'Petunjuk', kolom: ['Petunjuk'], baris: [['Isi satu judul per baris. Kolom Judul wajib diisi.'], ['Kode kosong diberi nomor otomatis (BK-0001, BK-0002, ...).'], ['Kode yang sudah ada di aplikasi akan diperbarui, bukan ditambah.'], ['Jumlah kosong dihitung satu eksemplar.']] },
  ]) as BlobPart], { type: MIME_XLSX }))
  const unggah = async (f?: File) => {
    if (!f) return
    try {
      const h = bacaKatalog(await bacaBerkas(f.name, new Uint8Array(await f.arrayBuffer())), getState().buku, uid)
      if (!h.buku.length) return toast(h.galat[0] ?? 'Berkas tidak memuat judul buku.')
      if (!(await tanya(`${h.baru} judul baru dan ${h.ubah} judul diperbarui dari ${f.name}.${h.galat.length ? ` ${h.galat.length} catatan: ${h.galat.slice(0, 4).join('; ')}${h.galat.length > 4 ? '; …' : ''}.` : ''} Simpan?`, 'Simpan'))) return
      await putMany('buku', h.buku); toast('Katalog diperbarui')
    } catch (e) { toast((e as Error).message) }
  }
  const label = async () => {
    const k = kertasDari(sk), n = Math.floor((k.w - 13) / 63) * Math.floor((k.h - 13) / 33)
    const q2 = await Promise.all(list.map((b) => qrUrl(b.kode, 260)))
    const isi = list.map((b, i) => <div className="pp-label" key={b.id}><img src={q2[i]} alt="" /><div><small>{sk.nama}</small><b>{b.kode}</b><span>{b.judul}</span>{b.rak && <em>Rak {b.rak}</em>}</div></div>)
    printDoc(<>{Array.from({ length: Math.ceil(isi.length / n) }, (_, i) => <div className="doc label-sheet krt-lembar" key={i}><div className="krt-grid">{isi.slice(i * n, (i + 1) * n)}</div></div>)}</>)
  }
  const hapus = async (b: Buku) => {
    if (dipinjam(b.id, pinjam)) return toast('Buku ini sedang dipinjam. Catat pengembaliannya dahulu.')
    if (await tanya(`Hapus "${b.judul}" dari katalog?`, 'Hapus')) await remove('buku', b.id)
  }
  return (
    <Card title={`${list.length} judul`} actions={
      <div className="filters">
        <input aria-label="Cari buku" placeholder="Cari judul, pengarang, kode, rak" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Kategori" value={kat} onChange={(e) => setKat(e.target.value)}><option value="">Semua kategori</option>{[...new Set(buku.map((b) => b.kategori).filter(Boolean))].sort().map((x) => <option key={x}>{x}</option>)}</select>
        <Btn icon="download" onClick={unduh}>{buku.length ? 'Unduh Excel' : 'Template Excel'}</Btn>
        <Btn icon="upload" onClick={() => berkas.current?.click()}>Unggah Excel</Btn>
        <input ref={berkas} type="file" accept=".xlsx,.csv" hidden onChange={(e) => { void unggah(e.target.files?.[0]); e.target.value = '' }} />
        <Btn icon="print" disabled={!list.length} onClick={() => void label()}>Label</Btn>
        <Btn icon="plus" kind="primary" onClick={() => setEdit({ id: uid(), kode: kodeBerikut(buku), judul: '', jumlah: 1 })}>Tambah buku</Btn>
      </div>}>
      {!list.length ? <Empty icon="mapel">{buku.length ? 'Tidak ada buku yang cocok.' : 'Katalog masih kosong. Tambah buku satu per satu, atau unduh template Excel, isi, lalu unggah kembali.'}</Empty> : (
        <div className="table-wrap"><table className="tbl"><thead><tr><th>Kode</th><th>Judul</th><th>Pengarang</th><th>Penerbit</th><th>Kategori</th><th>Rak</th><th className="r">Jumlah</th><th className="r">Tersedia</th><th /></tr></thead>
          <tbody>{list.map((b) => { const n = tersedia(b, pinjam); return <tr key={b.id} onDoubleClick={() => setEdit(b)}><td className="mono">{b.kode}</td><td><b>{b.judul}</b></td><td>{b.pengarang}</td><td>{[b.penerbit, b.tahun].filter(Boolean).join(', ')}</td><td>{b.kategori}</td><td>{b.rak}</td><td className="r">{b.jumlah}</td><td className="r"><span className={`pill ${n ? 'ok' : 'bad'}`}>{n}</span></td><td className="row-actions"><Btn icon="edit" kind="ghost" title="Ubah" onClick={() => setEdit(b)} /><Btn icon="trash" kind="ghost" title="Hapus" onClick={() => void hapus(b)} /></td></tr> })}</tbody></table></div>
      )}
      {edit && <FormBuku b={edit} onClose={() => setEdit(null)} />}
    </Card>
  )
}

function FormBuku({ b, onClose }: { b: Buku; onClose: () => void }) {
  const buku = useCol('buku'), pinjam = useCol('pinjam'), [f, setF] = useState(b)
  const set = (p: Partial<Buku>) => setF((o) => ({ ...o, ...p }))
  const simpan = async () => {
    if (!f.judul.trim() || !f.kode.trim()) return toast('Isi kode dan judul buku.')
    if (buku.some((x) => x.id !== f.id && x.kode.toLowerCase() === f.kode.trim().toLowerCase())) return toast(`Kode ${f.kode} sudah dipakai buku lain.`)
    const keluar = dipinjam(f.id, pinjam)
    if ((Number(f.jumlah) || 0) < keluar) return toast(`Jumlah tidak boleh kurang dari ${keluar} eksemplar yang sedang dipinjam.`)
    await put('buku', { ...f, kode: f.kode.trim(), judul: f.judul.trim(), jumlah: Math.max(0, Math.round(Number(f.jumlah) || 0)), harga: Number(f.harga) || undefined }); toast('Buku disimpan'); onClose()
  }
  return (
    <Modal title={buku.some((x) => x.id === b.id) ? 'Ubah buku' : 'Tambah buku'} onClose={onClose} footer={<><Btn onClick={onClose}>Batal</Btn><Btn kind="primary" onClick={() => void simpan()}>Simpan</Btn></>}>
      <div className="form-grid">
        <Field label="Kode *"><Inp obj={f} k="kode" set={set} /></Field><Field label="Judul *" span={3}><Inp obj={f} k="judul" set={set} autoFocus /></Field>
        <Field label="Pengarang" span={2}><Inp obj={f} k="pengarang" set={set} /></Field><Field label="Penerbit" span={2}><Inp obj={f} k="penerbit" set={set} /></Field>
        <Field label="Tahun terbit"><Inp obj={f} k="tahun" set={set} inputMode="numeric" maxLength={4} /></Field><Field label="ISBN"><Inp obj={f} k="isbn" set={set} /></Field>
        <Field label="Kategori"><Inp obj={f} k="kategori" set={set} list="pp-kategori" /></Field><Field label="Rak"><Inp obj={f} k="rak" set={set} /></Field>
        <Field label="Jumlah eksemplar"><Inp obj={f} k="jumlah" set={set} type="number" min={0} /></Field><Field label="Harga ganti (Rp)"><Inp obj={f} k="harga" set={set} type="number" min={0} /></Field>
        <Field label="Keterangan" span={2}><Inp obj={f} k="ket" set={set} /></Field>
      </div>
      <datalist id="pp-kategori">{[...new Set(['Buku pelajaran', 'Fiksi', 'Nonfiksi', 'Referensi', 'Agama', 'Majalah', ...buku.map((x) => x.kategori ?? '')])].filter(Boolean).map((x) => <option key={x} value={x} />)}</datalist>
    </Modal>
  )
}

function Laporan({ orang }: { orang: Map<string, Anggota> }) {
  const buku = useCol('buku'), pinjam = useCol('pinjam'), hari = today()
  const [bln, setBln] = useState(hari.slice(0, 7))
  const judul = new Map(buku.map((b) => [b.id, b.judul]))
  const list = pinjam.filter((p) => p.tanggal.startsWith(bln) || p.kembali?.startsWith(bln)).sort((a, b) => a.tanggal.localeCompare(b.tanggal))
  const st = (p: Pinjam) => (p.hilang ? 'Hilang' : p.kembali ? 'Kembali' : p.tempo < hari ? 'Terlambat' : 'Dipinjam')
  const nama = (p: Pinjam) => orang.get(p.orangId)?.nama ?? '(data dihapus)'
  const denda = list.filter((p) => p.kembali?.startsWith(bln)).reduce((a, p) => a + (p.denda ?? 0), 0)
  const populer = [...pinjam.filter((p) => p.tanggal.startsWith(bln)).reduce((m, p) => m.set(p.bukuId, (m.get(p.bukuId) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).slice(0, 5)
  const [y, m] = bln.split('-'), periode = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
  const excel = () => download(`laporan-perpustakaan-${bln}.xlsx`, new Blob([buatXlsx([{ nama: 'Peminjaman', kolom: ['No', 'Peminjam', 'Keterangan', 'Buku', 'Tanggal Pinjam', 'Harus Kembali', 'Tanggal Kembali', 'Status', 'Denda', 'Denda Lunas'], rupiah: [8], baris: list.map((p, i) => [i + 1, nama(p), orang.get(p.orangId)?.ket, judul.get(p.bukuId), p.tanggal, p.tempo, p.kembali, st(p), p.denda, p.denda ? (p.dendaLunas ? 'Ya' : 'Belum') : undefined]) }]) as BlobPart], { type: MIME_XLSX }))
  const cetak = () => printDoc(<div className="doc landscape"><KopSurat judul="LAPORAN PERPUSTAKAAN" sub={periode} /><p>Jumlah transaksi: <b>{list.length}</b>. Denda pengembalian bulan ini: <b>{rp(denda)}</b>.</p>
    <table className="nilai"><thead><tr><th>No</th><th>Peminjam</th><th>Buku</th><th>Pinjam</th><th>Harus kembali</th><th>Kembali</th><th>Status</th><th>Denda</th></tr></thead><tbody>{list.map((p, i) => <tr key={p.id}><td className="c">{i + 1}</td><td>{nama(p)}</td><td>{judul.get(p.bukuId)}</td><td>{fmtTanggal(p.tanggal)}</td><td>{fmtTanggal(p.tempo)}</td><td>{p.kembali ? fmtTanggal(p.kembali) : '-'}</td><td>{st(p)}</td><td className="r">{p.denda ? rp(p.denda) : '-'}</td></tr>)}</tbody></table>
    <TandaTangan kiri={pejabat('kepsek')} kanan={{ jabatan: 'Petugas Perpustakaan' }} /></div>)
  return (
    <Card title={`Laporan ${periode}`} actions={<div className="filters"><input type="month" aria-label="Bulan laporan" value={bln} onChange={(e) => e.target.value && setBln(e.target.value)} /><Btn icon="download" onClick={excel}>Excel</Btn><Btn icon="print" kind="primary" onClick={cetak}>Cetak</Btn></div>}>
      {populer.length > 0 && <p className="small">Paling banyak dipinjam: {populer.map(([id, n]) => `${judul.get(id) ?? '(dihapus)'} (${n})`).join(', ')}.</p>}
      {!list.length ? <Empty icon="mapel">Belum ada peminjaman pada bulan ini.</Empty> : (
        <div className="table-wrap"><table className="tbl"><thead><tr><th>Peminjam</th><th>Buku</th><th>Pinjam</th><th>Harus kembali</th><th>Kembali</th><th>Status</th><th className="r">Denda</th><th /></tr></thead>
          <tbody>{list.map((p) => <tr key={p.id}><td><b>{nama(p)}</b></td><td>{judul.get(p.bukuId) ?? '(buku dihapus)'}</td><td>{fmtTanggal(p.tanggal)}</td><td>{fmtTanggal(p.tempo)}</td><td>{p.kembali ? fmtTanggal(p.kembali) : '-'}</td><td><span className={`pill ${st(p) === 'Kembali' ? 'ok' : st(p) === 'Dipinjam' ? 'info' : 'bad'}`}>{st(p)}</span></td><td className="r">{p.denda ? rp(p.denda) : '-'}</td><td className="row-actions">{!!p.denda && !p.dendaLunas && <Btn onClick={() => { void put('pinjam', { ...p, dendaLunas: true }); toast('Denda ditandai lunas') }}>Tandai lunas</Btn>}{!!p.denda && p.dendaLunas && <span className="pill ok">Lunas</span>}</td></tr>)}</tbody></table></div>
      )}
      <p className="muted small">Denda yang diterima: {rp(denda)} dari pengembalian bulan ini. Denda tidak otomatis masuk Buku Kas Umum{boleh('administrasi') ? '; catat di menu Administrasi Sekolah bila disetor ke kas' : ''}.</p>
    </Card>
  )
}
