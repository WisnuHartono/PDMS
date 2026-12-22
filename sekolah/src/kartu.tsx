// Kartu identitas sekolah (ukuran CR80, 86 x 54 mm) untuk siswa, guru, dan karyawan. QR pada kartu dipakai untuk absensi dan perpustakaan.
import { useEffect, useId, useMemo, useState, type CSSProperties } from 'react'
import { qrUrl } from './barcode'
import { kodeKartu } from './kartuAbsen'
import { petaKelas } from './kelas'
import { kertasDari } from './kertas'
import { alamatLengkap, pejabat } from './print'
import { useCakupan } from './security/cakupan'
import { boleh } from './security/sesi'
import { put, useCol, useSekolah } from './store'
import type { KartuSetting, Pegawai, Sekolah, Siswa } from './types'
import { Avatar, Btn, Modal, printDoc } from './ui'
import { fmtTanggal, namaPegawai } from './util'

type Jenis = 'siswa' | 'pegawai'
export interface DataKartu { id: string; jenis: Jenis; nama: string; sub: string; grup: string; foto?: string; baris: [string, string][] }

const WARNA: Record<string, { nama: string; tua: string; muda: string; aksen: string }> = {
  hijau: { nama: 'Hijau', tua: '#0f4d36', muda: '#2a8a62', aksen: '#f0b429' },
  biru: { nama: 'Biru', tua: '#12356b', muda: '#2f6fc0', aksen: '#f0b429' },
  marun: { nama: 'Marun', tua: '#6b1526', muda: '#b03a4e', aksen: '#f2c14e' },
  ungu: { nama: 'Ungu', tua: '#3d2470', muda: '#7650b8', aksen: '#f7b538' },
  toska: { nama: 'Toska', tua: '#0b4f5c', muda: '#1f97a6', aksen: '#ffb545' },
  jingga: { nama: 'Jingga', tua: '#8a3a0b', muda: '#dd7421', aksen: '#ffd166' },
}
export const KARTU_DEFAULT: KartuSetting = { arah: 'potret', siswa: 'hijau', pegawai: 'biru', belakang: true }
const KETENTUAN = [
  'Kartu ini wajib dibawa selama berada di lingkungan sekolah.',
  'Tunjukkan kartu untuk absensi dan layanan perpustakaan.',
  'Kartu tidak dapat dipindahtangankan kepada orang lain.',
  'Bila kartu hilang atau rusak, segera lapor ke Tata Usaha.',
]

export const kartuSiswa = (s: Siswa, kelas?: string): DataKartu => ({
  id: s.id, jenis: 'siswa', nama: s.nama, sub: kelas ? (/^kelas|kelompok/i.test(kelas) ? kelas : `Kelas ${kelas}`) : s.jenjang, grup: kelas ?? '(belum masuk kelas)', foto: s.foto,
  baris: ([['NIS', s.noInduk], ['NISN', s.nisn], ['Lahir', [s.tempatLahir, s.tanggalLahir && fmtTanggal(s.tanggalLahir)].filter(Boolean).join(', ')]] as [string, string | undefined][]).filter((b): b is [string, string] => !!b[1]),
})
export const kartuPegawai = (p: Pegawai): DataKartu => ({
  id: p.id, jenis: 'pegawai', nama: namaPegawai(p), sub: p.jabatan || p.jenis, grup: p.jenis, foto: p.foto,
  baris: ([['NIP', p.nip], ['NUPTK', p.nuptk], ['Status', p.statusKepegawaian], ['Bertugas', p.tmt && `sejak ${fmtTanggal(p.tmt)}`]] as [string, string | undefined][]).filter((b): b is [string, string] => !!b[1]).slice(0, 3),
})
/** Ukuran huruf mengecil untuk teks panjang supaya tidak terpotong (maks. dua baris). */
const pas = (t: string, besar: number, muat: number, kecil: number) => `${Math.max(kecil, Math.min(besar, (besar * muat) / Math.max(1, t.length))).toFixed(2)}pt`
const inisial = (n: string) => n.replace(/^(dr|drs|dra|prof|h|hj|ir)\.?\s+/i, '').split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase()

/** Motif batik kawung sebagai satu jalur vektor (bukan <pattern>, yang membuat berkas PDF membengkak). */
const KAWUNG = (() => {
  const e = (x: number, y: number, a: number, b: number) => `M${(x - a).toFixed(2)} ${y.toFixed(2)}a${a} ${b} 45 1 0 ${(2 * a).toFixed(2)} 0a${a} ${b} 45 1 0 ${(-2 * a).toFixed(2)} 0`
  let d = ''
  for (let y = 0; y <= 91; y += 5) for (let x = (y / 5) % 2 ? 2.5 : 0; x <= 91; x += 5) d += e(x, y, 1.7, 1.7)
  for (let y = 0; y <= 91; y += 5) for (let x = (y / 5) % 2 ? 0 : 2.5; x <= 91; x += 5) d += `M${x} ${y - 2.2}Q${x + 1.1} ${y - 1.1} ${x} ${y}Q${x - 1.1} ${y - 1.1} ${x} ${y - 2.2}M${x} ${y + 2.2}Q${x + 1.1} ${y + 1.1} ${x} ${y}Q${x - 1.1} ${y + 1.1} ${x} ${y + 2.2}M${x - 2.2} ${y}Q${x - 1.1} ${y - 1.1} ${x} ${y}Q${x - 1.1} ${y + 1.1} ${x - 2.2} ${y}M${x + 2.2} ${y}Q${x + 1.1} ${y - 1.1} ${x} ${y}Q${x + 1.1} ${y + 1.1} ${x + 2.2} ${y}`
  return d
})()
const Motif = ({ warna, klip }: { warna: string; klip?: string }) => <path d={KAWUNG} fill="none" stroke={warna} strokeWidth=".22" clipPath={klip} />

/** Latar: gelombang dengan motif batik kawung, digambar vektor supaya tajam saat dicetak. */
function Latar({ lanskap, w }: { lanskap: boolean; w: (typeof WARNA)[string] }) {
  const id = useId().replace(/:/g, '')
  const [L, T] = lanskap ? [86, 54] : [54, 86]
  const bidang = lanskap ? 'M0 0H31C27 14 38 26 31 40C29 45 30 50 32 54H0Z' : 'M0 0H54V33C44 41 33 30 21 35C12 39 5 38 0 35Z'
  const garis = lanskap ? 'M31 0C27 14 38 26 31 40C29 45 30 50 32 54' : 'M54 33C44 41 33 30 21 35C12 39 5 38 0 35'
  return (
    <svg className="krt-latar" viewBox={`0 0 ${L} ${T}`} aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={w.tua} /><stop offset="1" stopColor={w.muda} /></linearGradient>
        <clipPath id={`k${id}`}><path d={bidang} /></clipPath>
      </defs>
      <rect width={L} height={T} fill="#fff" />
      <Motif warna={`color-mix(in srgb, ${w.muda} 16%, #fff)`} />
      <path d={bidang} fill={`url(#g${id})`} />
      <Motif warna={`color-mix(in srgb, ${w.muda} 82%, #fff)`} klip={`url(#k${id})`} />
      <path d={garis} fill="none" stroke={w.aksen} strokeWidth="1.1" />
      <path d={garis} fill="none" stroke={w.muda} strokeWidth=".35" transform={lanskap ? 'translate(1.5 0)' : 'translate(0 1.5)'} />
      {lanskap ? <path d="M86 54V47C80 50 72 54 60 54Z" fill={w.aksen} /> : <><path d="M0 86V83.4H54V86Z" fill={w.tua} /><path d="M54 86V79C49 83 42 86 33 86Z" fill={w.aksen} /></>}
    </svg>
  )
}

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
    <div className={`krt ${k.arah}`} style={{ '--kt': w.tua, '--km': w.muda, '--ka': w.aksen } as CSSProperties}>
      <Latar lanskap={k.arah === 'lanskap'} w={w} />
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
    <div className={`krt blk ${k.arah}`} style={{ '--kt': w.tua, '--km': w.muda, '--ka': w.aksen } as CSSProperties}>
      <svg className="krt-latar" viewBox={k.arah === 'lanskap' ? '0 0 86 54' : '0 0 54 86'} aria-hidden="true">
        <rect width="86" height="86" fill="#fff" />
        <Motif warna={`color-mix(in srgb, ${w.muda} 16%, #fff)`} />
      </svg>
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

/** Jumlah satuan (kartu, atau pasangan depan dan belakang) yang muat pada satu lembar kertas. */
export function muatSelembar(kertas: { w: number; h: number }, k: Pick<KartuSetting, 'arah' | 'belakang'>) {
  const l = (k.arah === 'lanskap' ? 86 : 54) * (k.belakang ? 2 : 1), t = k.arah === 'lanskap' ? 54 : 86
  return Math.max(1, Math.floor((kertas.w - 16 + 3) / (l + 3))) * Math.max(1, Math.floor((kertas.h - 16 + 3) / (t + 3)))
}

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
  const alih = (id: string, on: boolean) => { setPilih((p) => { const n = new Set(p); if (on) n.add(id); else n.delete(id); return n }); if (on) setLihat(id) }
  const tanpaFoto = terpilih.filter((d) => !d.foto).length
  const perLembar = muatSelembar(kertasDari(s), k)

  const cetak = async () => {
    setSibuk(true)
    try {
      const q = await Promise.all(terpilih.map((d) => qrUrl(kodeKartu(jenis, d.id), 420)))
      const satuan = terpilih.map((d, i) => <div className="krt-satuan" key={d.id}><KartuDepan d={d} s={s} k={k} qr={q[i]} />{k.belakang && <KartuBelakang jenis={jenis} s={s} k={k} />}</div>)
      printDoc(<>{Array.from({ length: Math.ceil(satuan.length / perLembar) }, (_, i) => <div className="doc label-sheet krt-lembar" key={i}><div className="krt-grid">{satuan.slice(i * perLembar, (i + 1) * perLembar)}</div></div>)}</>)
    } finally { setSibuk(false) }
  }

  return (
    <Modal wide title={jenis === 'siswa' ? 'Kartu Pelajar' : 'Kartu Identitas Guru & Pegawai'} onClose={onClose} footer={<><Btn onClick={onClose}>Tutup</Btn><Btn kind="primary" icon="print" onClick={() => void cetak()} disabled={!terpilih.length || sibuk}>{sibuk ? 'Menyiapkan…' : `Cetak ${terpilih.length} kartu`}</Btn></>}>
      <div className="lbl-set">
        <div>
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
        </div>
        <div>
          <h4 className="sec">Desain kartu</h4>
          <div className="form-grid g2">
            <label className="field"><span className="field-l">Bentuk</span><select value={k.arah} onChange={(e) => set({ arah: e.target.value as KartuSetting['arah'] })}><option value="potret">Tegak (54 × 86 mm)</option><option value="lanskap">Mendatar (86 × 54 mm)</option></select></label>
            <label className="field"><span className="field-l">Warna</span><select value={k[jenis]} onChange={(e) => set({ [jenis]: e.target.value })}>{Object.entries(WARNA).map(([v, w]) => <option key={v} value={v}>{w.nama}</option>)}</select></label>
          </div>
          <label className="chk"><input type="checkbox" checked={k.belakang} onChange={(e) => set({ belakang: e.target.checked })} /> Cetak sisi belakang di sebelah sisi depan (lipat di tengah, lalu laminasi)</label>
          <div className={`krt-prev ${k.arah}`}>{prev ? <><KartuDepan d={prev} s={s} k={k} qr={qr?.id === prev.id ? qr.u : undefined} />{k.belakang && <KartuBelakang jenis={jenis} s={s} k={k} />}</> : <span className="muted small">Pilih nama untuk melihat kartu.</span>}</div>
          {k.belakang && <label className="field"><span className="field-l">Ketentuan di sisi belakang (satu per baris)</span><textarea rows={4} maxLength={500} value={k.ketentuan ?? KETENTUAN.join('\n')} onChange={(e) => set({ ketentuan: e.target.value })} /></label>}
          <p className="muted small">Ukuran standar kartu ATM, {perLembar} kartu per lembar {kertasDari(s).nama}. Saat mencetak pilih skala 100% dan aktifkan "Grafik latar belakang". QR pada kartu dipakai untuk absensi dan perpustakaan.</p>
        </div>
      </div>
    </Modal>
  )
}
