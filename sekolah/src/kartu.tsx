// Kartu identitas sekolah (ukuran CR80, 86 x 54 mm) untuk siswa, guru, dan karyawan. QR pada kartu dipakai untuk absensi dan perpustakaan.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { qrUrl } from './barcode'
import { kodeKartu } from './kartuAbsen'
import { Icon } from './icons'
import { petaKelas } from './kelas'
import { kertasDari } from './kertas'
import { contohMotif, gambarLatar, paletMotif, pekatBawaan, TATA, ujungGradasi, WARNA } from './latarKartu'
import { MOTIF, PALET } from './motifNusantara'
import { alamatLengkap, pejabat } from './print'
import { useCakupan } from './security/cakupan'
import { boleh } from './security/sesi'
import { put, useCol, useSekolah } from './store'
import type { KartuSetting, Pegawai, Sekolah, Siswa } from './types'
import { Avatar, Btn, Modal, printDoc, toast } from './ui'
import { fmtTanggal, fotoKecil, namaPegawai } from './util'

type Jenis = 'siswa' | 'pegawai'
export interface DataKartu { id: string; jenis: Jenis; nama: string; sub: string; grup: string; foto?: string; baris: [string, string][] }

export const KARTU_DEFAULT: KartuSetting = { arah: 'potret', siswa: 'hijau', pegawai: 'biru', belakang: true, tata: 'bersih', latar: 'megamendung', palet: 'asli', gradasi: 'senada' }
const KETENTUAN = [
  'Kartu ini wajib dibawa selama berada di lingkungan sekolah.',
  'Tunjukkan kartu untuk absensi dan layanan perpustakaan.',
  'Kartu tidak dapat dipindahtangankan kepada orang lain.',
  'Bila kartu hilang atau rusak, segera lapor ke Tata Usaha.',
]

export const kartuSiswa = (s: Siswa, kelas?: string): DataKartu => ({
  id: s.id, jenis: 'siswa', nama: s.nama, sub: kelas ? (/^kelas|kelompok/i.test(kelas) ? kelas : `Kelas ${kelas}`) : s.jenjang, grup: kelas ?? '(belum masuk kelas)', foto: s.foto,
  baris: ([['NIPD', s.noInduk], ['NISN', s.nisn], ['Lahir', [s.tempatLahir, s.tanggalLahir && fmtTanggal(s.tanggalLahir)].filter(Boolean).join(', ')]] as [string, string | undefined][]).filter((b): b is [string, string] => !!b[1]),
})
export const kartuPegawai = (p: Pegawai): DataKartu => ({
  id: p.id, jenis: 'pegawai', nama: namaPegawai(p), sub: p.jabatan || p.jenis, grup: p.jenis, foto: p.foto,
  baris: ([['NIP', p.nip], ['NUPTK', p.nuptk], ['Status', p.statusKepegawaian], ['Bertugas', p.tmt && `sejak ${fmtTanggal(p.tmt)}`]] as [string, string | undefined][]).filter((b): b is [string, string] => !!b[1]).slice(0, 3),
})
/** Ukuran huruf mengecil untuk teks panjang supaya tidak terpotong (maks. dua baris). */
const pas = (t: string, besar: number, muat: number, kecil: number) => `${Math.max(kecil, Math.min(besar, (besar * muat) / Math.max(1, t.length))).toFixed(2)}pt`
const inisial = (n: string) => n.replace(/^(dr|drs|dra|prof|h|hj|ir)\.?\s+/i, '').split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase()

function Kepala({ s, judul }: { s: Sekolah; judul: string }) {
  return (
    <div className={`krt-kepala ${s.logo ? '' : 'polos'}`}>
      {s.logo && <img src={s.logo} alt="" />}
      <div><b style={{ fontSize: pas(s.nama, 8, 34, 5.4) }}>{s.nama}</b><span>{judul}</span></div>
    </div>
  )
}

export function KartuDepan({ d, s, k, qr }: { d: DataKartu; s: Sekolah; k: KartuSetting; qr?: string }) {
  const w = WARNA[k[d.jenis]] ?? WARNA.hijau
  return (
    <div className={`krt ${k.arah} tt-${k.tata ?? 'bersih'}`} style={{ '--kt': w.tua, '--km': w.muda, '--ka': w.aksen, '--kg': ujungGradasi(w, k.gradasi) } as CSSProperties}>
      <div className="krt-latar krt-lt-depan" />
      <Kepala s={s} judul={d.jenis === 'siswa' ? 'KARTU PELAJAR' : 'KARTU IDENTITAS PEGAWAI'} />
      <div className="krt-foto">{d.foto ? <img src={d.foto} alt="" /> : <span>{inisial(d.nama)}</span>}</div>
      <div className="krt-nama"><b style={{ fontSize: pas(d.nama, 10.5, 22, 7) }}>{d.nama}</b><em style={{ fontSize: pas(d.sub, 7, 30, 5) }}>{d.sub}</em></div>
      <div className="krt-data">{d.baris.map(([l, v]) => <div key={l}><span>{l}</span><b style={{ fontSize: pas(v, 6.6, 22, 5) }}>{v}</b></div>)}</div>
      <div className="krt-qr">{qr && <img src={qr} alt={`QR ${d.nama}`} />}</div>
    </div>
  )
}

export function KartuBelakang({ jenis, s, k }: { jenis: Jenis; s: Sekolah; k: KartuSetting }) {
  const w = WARNA[k[jenis]] ?? WARNA.hijau
  const kep = pejabat('kepsek')
  const isi = k.ketentuan?.trim() ? k.ketentuan.split('\n').map((x) => x.trim()).filter(Boolean) : KETENTUAN
  return (
    <div className={`krt blk ${k.arah}`} style={{ '--kt': w.tua, '--km': w.muda, '--ka': w.aksen, '--kg': ujungGradasi(w, k.gradasi) } as CSSProperties}>
      <div className="krt-latar krt-lt-belakang" />
      <div className="krt-pita">KETENTUAN</div>
      <ol style={{ fontSize: isi.join('').length > 330 ? '4.9pt' : '5.7pt' }}>{isi.map((x) => <li key={x}>{x}</li>)}</ol>
      <div className="krt-sah">
        <p>Berlaku selama {jenis === 'siswa' ? 'menjadi peserta didik' : 'bertugas'}</p>
        <div className="krt-ttd">
          <span>{kep.jabatan}</span>
          <div>{s.pakaiTtdDigital && s.stempel && <img className="cap" src={s.stempel} alt="" />}{s.pakaiTtdDigital && s.ttdKepsek && <img src={s.ttdKepsek} alt="" />}</div>
          <b>{kep.nama ?? '....................................'}</b>{kep.nip && <span>NIP. {kep.nip}</span>}
        </div>
      </div>
      <div className="krt-kaki"><b>{s.nama}</b>{alamatLengkap(s) && <span>{alamatLengkap(s)}</span>}<span>{[s.telepon && `Telp. ${s.telepon}`, s.email, s.website].filter(Boolean).join(' · ')}</span></div>
    </div>
  )
}

/** Gambar latar ditulis sekali sebagai gaya, lalu dipakai semua kartu. */
async function gayaLatar(k: KartuSetting, jenis: Jenis) {
  const w = WARNA[k[jenis]] ?? WARNA.hijau
  const [d, b] = await Promise.all([gambarLatar(k, w, 'depan'), k.belakang ? gambarLatar(k, w, 'belakang') : ''])
  return `.krt-lt-depan{background-image:url(${d})}${b && `.krt-lt-belakang{background-image:url(${b})}`}`
}

/** Jumlah satuan (kartu, atau pasangan depan dan belakang) yang muat pada satu lembar kertas. */
export function muatSelembar(kertas: { w: number; h: number }, k: Pick<KartuSetting, 'arah' | 'belakang'>) {
  const l = (k.arah === 'lanskap' ? 86 : 54) * (k.belakang ? 2 : 1), t = k.arah === 'lanskap' ? 54 : 86
  return Math.max(1, Math.floor((kertas.w - 16 + 3) / (l + 3))) * Math.max(1, Math.floor((kertas.h - 16 + 3) / (t + 3)))
}

/** Pratinjau diperbesar sampai memenuhi panel; kartu depan dan belakang berdampingan atau bersusun, mana yang lebih besar. */
function Muat({ lebar, tinggi, n, children }: { lebar: number; tinggi: number; n: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [u, setU] = useState({ z: 1, baris: true })
  useEffect(() => {
    const el = ref.current!, mm = 96 / 25.4, sela = 2.2
    const ukur = () => {
      const W = el.clientWidth - 20, H = (window.innerWidth > 900 ? el.clientHeight : window.innerHeight * 0.6) - 20
      const hitung = (kol: number, brs: number) => Math.min(W / ((kol * lebar + (kol - 1) * sela) * mm), H / ((brs * tinggi + (brs - 1) * sela) * mm))
      const a = hitung(n, 1), b = hitung(1, n)
      setU({ z: Math.max(0.3, Math.min(2.6, Math.max(a, b))), baris: a >= b })
    }
    ukur(); const ro = new ResizeObserver(ukur); ro.observe(el); window.addEventListener('resize', ukur)
    return () => { ro.disconnect(); window.removeEventListener('resize', ukur) }
  }, [lebar, tinggi, n])
  const kol = u.baris ? n : 1, brs = u.baris ? 1 : n
  return <div className="krt-prev" ref={ref}><div style={{ width: `${(kol * lebar + (kol - 1) * 2.2) * u.z}mm`, height: `${(brs * tinggi + (brs - 1) * 2.2) * u.z}mm` }}><div className="krt-skala" style={{ flexDirection: u.baris ? 'row' : 'column', transform: `scale(${u.z})` }}>{children}</div></div></div>
}

/** Pemilih warna: disimpan saat dialog warna ditutup, bukan di setiap geseran. */
const Warna = ({ label, v, simpan }: { label: string; v: string; simpan: (v: string) => void }) => <label className="krt-warna"><input type="color" key={v} defaultValue={v} aria-label={label} ref={(e) => { if (e) e.onchange = () => simpan(e.value) }} /><span>{label}</span></label>

export function KartuIdentitas({ jenis, awal, onClose }: { jenis: Jenis; awal?: string; onClose: () => void }) {
  const s = useSekolah(), cak = useCakupan()
  const siswa = useCol('siswa'), pegawai = useCol('pegawai'), rombel = useCol('rombel')
  const semua = useMemo(() => {
    const kelas = petaKelas(rombel, s.tahunAjaranAktif)
    const d = jenis === 'siswa' ? siswa.filter((x) => (x.status === 'Aktif' || x.id === awal) && cak.siswa(x.id)).map((x) => kartuSiswa(x, kelas.get(x.id))) : pegawai.filter((x) => x.aktif || x.id === awal).map(kartuPegawai)
    return d.sort((a, b) => a.grup.localeCompare(b.grup, 'id', { numeric: true }) || a.nama.localeCompare(b.nama, 'id'))
  }, [jenis, siswa, pegawai, rombel, s.tahunAjaranAktif, cak, awal])
  const [pilih, setPilih] = useState<Set<string>>(() => new Set(awal ? [awal] : semua.map((d) => d.id)))
  const [grup, setGrup] = useState(''), [cari, setCari] = useState(''), [sibuk, setSibuk] = useState(false)
  const [k, setK] = useState<KartuSetting>({ ...KARTU_DEFAULT, ...s.kartu })
  const set = (p: Partial<KartuSetting>) => { const n = { ...k, ...p }; setK(n); if (boleh('pengaturan')) void put('sekolah', { ...s, kartu: n }) }
  const tampil = semua.filter((d) => (!grup || d.grup === grup) && (!cari || d.nama.toLowerCase().includes(cari.toLowerCase())))
  const terpilih = semua.filter((d) => pilih.has(d.id))
  const [lihat, setLihat] = useState<string>()
  const prev = terpilih.find((d) => d.id === lihat) ?? terpilih[0]
  const [qr, setQr] = useState<{ id: string; u: string }>()
  useEffect(() => { let batal = false; if (prev) void qrUrl(kodeKartu(jenis, prev.id), 420).then((u) => { if (!batal) setQr({ id: prev.id, u }) }); return () => { batal = true } }, [prev?.id, jenis]) // eslint-disable-line react-hooks/exhaustive-deps
  const [gaya, setGaya] = useState('')
  useEffect(() => { let batal = false; void gayaLatar(k, jenis).then((g) => { if (!batal) setGaya(g) }).catch(() => toast('Gambar latar tidak bisa dibaca')); return () => { batal = true } }, [k, jenis])
  const pilihGambar = async (f?: File) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast('Berkas latar harus berupa gambar')
    try { set({ latar: 'gambar', pekat: undefined, gambar: await fotoKecil(f, 1300, k.arah === 'lanskap' ? 86 / 54 : 54 / 86) }) } catch { toast('Gambar tidak bisa dibaca') }
  }
  const w = WARNA[k[jenis]] ?? WARNA.hijau, latar = k.latar ?? 'megamendung'
  const pilihan = (v: string, n: string, a: string) => <button key={v} type="button" role="radio" aria-checked={latar === v} title={`${n}, ${a}`} onClick={() => set({ latar: v, pekat: undefined })}><i style={{ backgroundImage: contohMotif(v, k, w) }} /><b>{n}</b><small>{a}</small></button>
  const alih = (id: string, on: boolean) => { setPilih((p) => { const n = new Set(p); if (on) n.add(id); else n.delete(id); return n }); if (on) setLihat(id) }
  const tanpaFoto = terpilih.filter((d) => !d.foto).length
  const perLembar = muatSelembar(kertasDari(s), k)

  const cetak = async () => {
    setSibuk(true)
    try {
      const g = await gayaLatar(k, jenis)
      const q = await Promise.all(terpilih.map((d) => qrUrl(kodeKartu(jenis, d.id), 420)))
      const satuan = terpilih.map((d, i) => <div className="krt-satuan" key={d.id}><KartuDepan d={d} s={s} k={k} qr={q[i]} />{k.belakang && <KartuBelakang jenis={jenis} s={s} k={k} />}</div>)
      printDoc(<><style>{g}</style>{Array.from({ length: Math.ceil(satuan.length / perLembar) }, (_, i) => <div className="doc label-sheet krt-lembar" key={i}><div className="krt-grid">{satuan.slice(i * perLembar, (i + 1) * perLembar)}</div></div>)}</>)
    } catch { toast('Kartu gagal disiapkan') } finally { setSibuk(false) }
  }

  return (
    <Modal besar title={jenis === 'siswa' ? 'Kartu Pelajar' : 'Kartu Identitas Guru & Pegawai'} onClose={onClose} footer={<><Btn onClick={onClose}>Tutup</Btn><Btn kind="primary" icon="print" onClick={() => void cetak()} disabled={!terpilih.length || sibuk}>{sibuk ? 'Menyiapkan…' : `Cetak ${terpilih.length} kartu`}</Btn></>}>
      <div className="krt-atur">
        <section className="krt-panel">
          <h4 className="sec">Pilih {jenis === 'siswa' ? 'siswa' : 'pegawai'} ({terpilih.length}/{semua.length})</h4>
          <div className="filters bar">
            <input aria-label="Cari nama" placeholder="Cari nama" value={cari} onChange={(e) => setCari(e.target.value)} />
            <select aria-label={jenis === 'siswa' ? 'Kelas' : 'Jenis'} value={grup} onChange={(e) => setGrup(e.target.value)}><option value="">{jenis === 'siswa' ? 'Semua kelas' : 'Semua jenis'}</option>{[...new Set(semua.map((d) => d.grup))].map((g) => <option key={g}>{g}</option>)}</select>
            <Btn onClick={() => setPilih(new Set(tampil.map((d) => d.id)))}>Pilih yang tampil</Btn>
            <Btn onClick={() => setPilih(new Set())}>Kosongkan</Btn>
          </div>
          <div className="lbl-list krt-list">
            {tampil.map((d) => (
              <label key={d.id} className="krt-row" onMouseEnter={() => pilih.has(d.id) && setLihat(d.id)}>
                <input type="checkbox" checked={pilih.has(d.id)} onChange={(e) => alih(d.id, e.target.checked)} />
                <Avatar nama={d.nama} foto={d.foto} size={26} /><span><b>{d.nama}</b><small>{d.sub}</small></span>{!d.foto && <span className="pill warn">Tanpa foto</span>}
              </label>
            ))}
            {!tampil.length && <p className="muted" style={{ padding: 10 }}>Tidak ada nama yang cocok.</p>}
          </div>
          {tanpaFoto > 0 && <p className="small">{tanpaFoto} orang terpilih belum memiliki foto, sehingga kartunya menampilkan inisial nama. Foto diisi pada formulir data.</p>}
        </section>
        <section className="krt-panel krt-lihat">
          <h4 className="sec">Pratinjau</h4>
          <style>{gaya}</style>
          {prev ? <Muat lebar={k.arah === 'lanskap' ? 86 : 54} tinggi={k.arah === 'lanskap' ? 54 : 86} n={k.belakang ? 2 : 1}><KartuDepan d={prev} s={s} k={k} qr={qr?.id === prev.id ? qr.u : undefined} />{k.belakang && <KartuBelakang jenis={jenis} s={s} k={k} />}</Muat> : <div className="krt-prev"><span className="muted small">Pilih nama untuk melihat kartu.</span></div>}
        </section>
        <section className="krt-panel krt-desain">
          <h4 className="sec">Desain kartu</h4>
          <div className="krt-gulir">
          <div className="form-grid g3">
            <label className="field"><span className="field-l">Tata letak</span><select value={k.tata ?? 'bersih'} onChange={(e) => set({ tata: e.target.value as KartuSetting['tata'] })}>{Object.entries(TATA).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
            <label className="field"><span className="field-l">Bentuk</span><select value={k.arah} onChange={(e) => set({ arah: e.target.value as KartuSetting['arah'] })}><option value="potret">Tegak</option><option value="lanskap">Mendatar</option></select></label>
            <label className="field"><span className="field-l">Warna</span><select value={k[jenis]} onChange={(e) => set({ [jenis]: e.target.value })}>{Object.entries(WARNA).map(([v, w]) => <option key={v} value={v}>{w.nama}</option>)}</select></label>
            <label className="field"><span className="field-l">Degradasi warna</span><select value={k.gradasi ?? 'senada'} onChange={(e) => set({ gradasi: e.target.value })}><option value="tanpa">Tanpa</option><option value="senada">Senada</option>{Object.entries(WARNA).filter(([v]) => v !== k[jenis]).map(([v, x]) => <option key={v} value={v}>ke {x.nama}</option>)}</select></label>
            <label className="field"><span className="field-l">Warna batik</span><select value={k.palet ?? 'asli'} onChange={(e) => { const v = e.target.value, q = paletMotif(latar, k, w); set({ palet: v, pekat: undefined, ...(v === 'satu' && !k.warnaSatu && { warnaSatu: w.muda }), ...(v === 'bebas' && { warnaBebas: [q.A, q.B, q.C, q.D] }) }) }}><option value="asli">Khas daerah</option><option value="senada">Satu warna, senada kartu</option><option value="satu">Satu warna, pilih sendiri</option><option value="bebas">Beberapa warna, pilih sendiri</option>{Object.entries(PALET).map(([v, x]) => <option key={v} value={v}>{x.nama}</option>)}</select></label>
          </div>
          {k.palet === 'satu' && <div className="krt-warna2"><Warna label="Warna batik" v={k.warnaSatu ?? w.muda} simpan={(v) => set({ warnaSatu: v })} /></div>}
          {k.palet === 'bebas' && k.warnaBebas && <div className="krt-warna2">{['Utama', 'Kedua', 'Terang', 'Dasar'].map((l, i) => <Warna key={l} label={l} v={k.warnaBebas![i]} simpan={(v) => set({ warnaBebas: k.warnaBebas!.map((x, j) => (j === i ? v : x)) })} />)}</div>}
          <div className="krt-pilih" role="radiogroup" aria-label="Latar kartu">
            {pilihan('polos', 'Polos', 'Tanpa motif')}
            <label className={latar === 'gambar' ? 'on' : ''}><i style={{ backgroundImage: k.gambar && `url(${k.gambar})` }}>{!k.gambar && <Icon name="upload" size={18} />}</i><b>Gambar sendiri</b><small>{k.gambar ? 'Klik untuk mengganti' : 'JPG atau PNG'}</small>
              <input type="file" accept="image/*" aria-label="Gambar latar sendiri" onClick={(e) => { if (k.gambar && latar !== 'gambar') { e.preventDefault(); set({ latar: 'gambar', pekat: undefined }) } }} onChange={(e) => { void pilihGambar(e.target.files?.[0]); e.target.value = '' }} /></label>
            <h5>Desain awal</h5>
            {Object.entries(MOTIF).filter(([, m]) => m.awal).map(([v, m]) => pilihan(v, m.nama, m.asal))}
            <h5>Desain baru</h5>
            {Object.entries(MOTIF).filter(([, m]) => !m.awal).map(([v, m]) => pilihan(v, m.nama, m.asal))}
          </div>
          {latar !== 'polos' && <label className="krt-pekat"><span>Kejelasan latar</span><input type="range" min={5} max={100} value={k.pekat ?? pekatBawaan(k)} onChange={(e) => set({ pekat: +e.target.value })} /><output>{k.pekat ?? pekatBawaan(k)}%</output></label>}
          <label className="chk"><input type="checkbox" checked={k.belakang} onChange={(e) => set({ belakang: e.target.checked })} /> Cetak sisi belakang di sebelah sisi depan (lipat di tengah, lalu laminasi)</label>
          {k.belakang && <label className="field"><span className="field-l">Ketentuan di sisi belakang (satu per baris)</span><textarea rows={4} maxLength={500} value={k.ketentuan ?? KETENTUAN.join('\n')} onChange={(e) => set({ ketentuan: e.target.value })} /></label>}
          <p className="muted small">Ukuran standar kartu ATM (54 × 86 mm), {perLembar} kartu per lembar {kertasDari(s).nama}. Saat mencetak pilih skala 100% dan aktifkan "Grafik latar belakang". QR pada kartu dipakai untuk absensi dan perpustakaan.</p>
          </div>
        </section>
      </div>
    </Modal>
  )
}
