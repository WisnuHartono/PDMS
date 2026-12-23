// Widget dashboard yang mengambil data dari modul keuangan, jadwal, agenda, perpustakaan, dan RPP.
import { useMemo, useState, type ReactNode } from 'react'
import { Bars } from './charts'
import { acaraPada, ringkasKeuangan, rpRingkas, type Acara, type Perhatian } from './dasbor'
import { Icon } from './icons'
import { HARI, hariDari, kiniDanNanti, tulisJam } from './jadwal'
import { keTab } from './kelas'
import { rp } from './keuangan'
import { keBuku } from './pages/Administrasi'
import { BertemaJadwal } from './temaJadwal'
import { PapanJadwal, useMenit, useNamaJadwal } from './PapanJadwal'
import { aturan, telat } from './perpus'
import { LABEL_STATUS } from './rpp'
import { useCakupan } from './security/cakupan'
import { bolehBidang, getSesi } from './security/sesi'
import { useCol, useSekolah } from './store'
import type { Arsip, Rpp, StatusRpp } from './types'
import { Avatar, Btn, Card, useNav, type PageId } from './ui'
import { BULAN, fmtTanggal, isoDate, parseIso, today } from './util'

export interface Tugas { k: string; n: number; teks: string; ket: string; ikon: string; level: 'merah' | 'kuning' | 'biru'; buka: () => void }
export function KartuTugas({ tugas }: { tugas: Tugas[] }) {
  return (
    <Card title="Perlu Dikerjakan Hari Ini" actions={tugas.length ? <span className="pill warn">{tugas.length}</span> : undefined}>
      {tugas.length ? (
        <ul className="tg">{tugas.map((t) => (
          <li key={t.k}><button type="button" onClick={t.buka}><span className={`tg-ikon ${t.level}`}><Icon name={t.ikon} size={16} /></span><span className="tg-isi"><b>{t.teks}</b><small>{t.ket}</small></span><strong>{t.n}</strong><Icon name="chevR" size={14} /></button></li>
        ))}</ul>
      ) : <div className="tg-beres"><Icon name="cek" size={26} /><b>Semua sudah beres</b><span>Tidak ada pekerjaan yang tertunda hari ini.</span></div>}
    </Card>
  )
}

/** Jadwal tahun ajaran aktif; guru yang punya jam mengajar melihat jadwalnya sendiri. */
function useJadwal() {
  const arsip = useCol('arsip'), rombel = useCol('rombel'), ta = useSekolah().tahunAjaranAktif
  const pid = getSesi()?.akun.pegawaiId
  return useMemo(() => {
    const kelas = rombel.filter((r) => r.tahunAjaran === ta).sort((a, b) => a.nama.localeCompare(b.nama, 'id', { numeric: true })), id = new Set(kelas.map((r) => r.id))
    const jadwal = arsip.filter((a) => a.register === 'jadwal' && id.has(String(a.data.rombel)))
    return { kelas, jadwal, saya: pid ? jadwal.filter((a) => a.data.guru === pid) : [] }
  }, [arsip, rombel, ta, pid])
}
function JadwalKosong() {
  const nav = useNav()
  return <div className="empty small">Jadwal pelajaran belum diisi.{bolehBidang('guru') && <><br /><Btn kind="ghost" onClick={() => { keBuku('guru', 'jadwal'); nav.open('administrasi') }}>Susun jadwal</Btn></>}</div>
}

export function KartuJadwalKini({ acara }: { acara: Acara[] }) {
  const { kelas, jadwal, saya } = useJadwal(), n = useNamaJadwal(), menit = useMenit()
  const tgl = today(), libur = acaraPada(acara, tgl).find((a) => a.libur)
  const pribadi = saya.length > 0, dasar = pribadi ? saya : jadwal
  // Setelah pelajaran terakhir selesai (atau hari tanpa pelajaran), tampilkan hari belajar berikutnya.
  const i0 = HARI.indexOf(hariDari(tgl) ?? '')
  const kini = kiniDanNanti(dasar, hariDari(tgl), menit), masih = !libur && (kini.kini || kini.nanti)
  const lain = [1, 2, 3, 4, 5, 6, 7].map((x) => ({ x, h: hariDari(isoDate(new Date(parseIso(tgl).getTime() + x * 864e5 + 36e5))) })).find((d) => d.h && dasar.some((a) => a.data.hari === d.h))
  const hari = masih ? HARI[i0] : lain?.h, m = masih ? menit : -1
  const baris = (j: { a: Arsip; mulai: number; selesai: number } | undefined, judul: string, aktif: boolean) => j && (
    <div key={j.a.id} className={`jk${aktif ? ' aktif' : ''}`} style={n.warna(j.a)}>
      <span className="jk-jam"><b>{tulisJam(j).split('–')[0]}</b>{tulisJam(j).split('–')[1]}</span>
      <span className="jk-isi"><b>{n.mapel(j.a)}</b><small>{judul}</small>{aktif && <i style={{ width: `${((menit - j.mulai) / (j.selesai - j.mulai)) * 100}%` }} />}</span>
      {aktif && <em>{j.selesai - menit} mnt lagi</em>}
    </div>
  )
  return (
    <Card title={pribadi ? 'Jadwal Mengajar Saya' : 'Jadwal Hari Ini'} actions={hari ? <span className="muted small">{masih ? hari : lain?.x === 1 ? `Besok, ${hari}` : hari}</span> : undefined}>
      {!dasar.length ? <JadwalKosong /> : <>
        {libur && <p className="jk-libur">Hari ini libur: {libur.nama}</p>}
        {!libur && !masih && <p className="jk-libur">{kini.semua.length ? 'Pelajaran hari ini sudah selesai.' : 'Tidak ada pelajaran hari ini.'}</p>}
        <div className="jk-daftar">
          {pribadi ? kiniDanNanti(saya, hari, m).semua.filter((j) => j.selesai > m).slice(0, 5).map((j) => baris(j, `Kelas ${n.kelas(j.a)}`, j.mulai <= m))
            : kelas.map((r) => { const k = kiniDanNanti(jadwal.filter((a) => a.data.rombel === r.id), hari, m), j = k.kini ?? k.nanti; return baris(j, `${r.nama} · ${j ? n.guru(j.a) : ''}`, !!k.kini) }).filter(Boolean).slice(0, 6)}
        </div>
      </>}
    </Card>
  )
}

export function KartuJadwal() {
  const nav = useNav(), { kelas, jadwal, saya } = useJadwal(), n = useNamaJadwal(), cak = useCakupan()
  const [pilih, setPilih] = useState(saya.length ? 'saya' : '')
  const punya = kelas.filter((r) => jadwal.some((a) => a.data.rombel === r.id))
  const id = pilih === 'saya' && saya.length ? 'saya' : punya.find((r) => r.id === pilih)?.id ?? (punya.find((r) => cak.wali(r) && cak.terbatas) ?? punya[0])?.id
  return (
    <Card title="Tabel Jadwal Pembelajaran" actions={<div className="filters">
      {!!punya.length && <select aria-label="Jadwal kelas" value={id} onChange={(e) => setPilih(e.target.value)}>{saya.length > 0 && <option value="saya">Jadwal mengajar saya</option>}{punya.map((r) => <option key={r.id} value={r.id}>Kelas {r.nama}</option>)}</select>}
      {bolehBidang('guru') && <button type="button" className="icon-btn" title="Ubah atau cetak jadwal" onClick={() => { keBuku('guru', 'jadwal'); nav.open('administrasi') }}><Icon name="edit" size={16} /></button>}
    </div>}>
      {!id ? <JadwalKosong /> : <BertemaJadwal><PapanJadwal key={id} jadwal={id === 'saya' ? saya : jadwal.filter((a) => a.data.rombel === id)} ket={(a) => (id === 'saya' ? `Kelas ${n.kelas(a)}` : n.guru(a))} /></BertemaJadwal>}
    </Card>
  )
}

export function Selisih({ v, satuan = '%', ket }: { v?: number; satuan?: string; ket: string }) {
  if (v === undefined) return <small>{ket}</small>
  return <small><em className={v > 0 ? 'naik' : v < 0 ? 'turun' : ''}>{v > 0 ? '▲' : v < 0 ? '▼' : '='} {Math.abs(v).toLocaleString('id-ID')}{satuan}</em> {ket}</small>
}

export function KartuKeuangan() {
  const nav = useNav(), tagihan = useCol('tagihan'), bayar = useCol('pembayaran'), siswa = useCol('siswa')
  const r = useMemo(() => ringkasKeuangan(tagihan, bayar, today()), [tagihan, bayar])
  const buka = (t: string) => () => { nav.open('keuangan'); keTab('keuangan', t) }
  return (
    <Card title="Keuangan" actions={<button type="button" className="icon-btn" title="Buka Keuangan & SPP" onClick={buka('ringkas')}><Icon name="uang" size={16} /></button>}>
      {!tagihan.length ? <div className="empty small">Belum ada tagihan siswa.<br /><Btn kind="ghost" onClick={buka('jenis')}>Atur pembayaran</Btn></div> : (
        <div className="ku">
          <div className="ku-angka">
            <div><span>Diterima bulan ini</span><b>{rp(r.bulanIni)}</b><Selisih v={r.bulanLalu ? Math.round(((r.bulanIni - r.bulanLalu) / r.bulanLalu) * 100) : undefined} ket={r.bulanLalu ? 'dari bulan lalu' : 'belum ada penerimaan bulan lalu'} /></div>
            <button type="button" onClick={buka('tunggak')}><span>Total tunggakan</span><b className={r.totalTunggak ? 'bad-t' : 'ok-t'}>{rp(r.totalTunggak)}</b><small>{r.tunggak.length ? `${r.tunggak.length} siswa · terlama ${Math.max(...r.tunggak.map((t) => t.hariTerlambat))} hari` : 'Tidak ada yang menunggak'}</small></button>
            <div><span>Belum jatuh tempo</span><b>{rp(r.belumTempo)}</b></div>
          </div>
          <div className="ku-grafik"><small>Penerimaan 6 bulan terakhir</small><Bars height={140} data={r.enam.map((x, i) => ({ label: BULAN[Number(x.bulan.slice(5)) - 1].slice(0, 3), v: x.v, teks: x.v ? rpRingkas(x.v) : '-', color: i === 5 ? 'var(--accent)' : 'color-mix(in srgb, var(--accent) 45%, #fff)' }))} />
            {r.tunggak.length > 0 && <p className="small">Tunggakan terbesar: {r.tunggak.slice(0, 3).map((t) => `${siswa.find((s) => s.id === t.siswaId)?.nama ?? '-'} (${rpRingkas(t.total)})`).join(', ')}</p>}
          </div>
        </div>
      )}
    </Card>
  )
}

export function SebabPerhatian({ p }: { p: Perhatian }) {
  return <span className="sp-sebab">{p.alpa > 0 && <i className="pill bad">{p.alpa}× alpa</i>}{p.turun && <i className="pill bad">Rata-rata turun {p.turun.dari} ke {p.turun.ke}</i>}{p.kurang.length > 0 && <i className="pill warn" title={p.kurang.join(', ')}>{p.kurang.length === 1 ? `${p.kurang[0]} di bawah KKTP` : `${p.kurang.length} mapel di bawah KKTP`}</i>}{p.tunggak > 0 && <i className="pill info">Tunggakan {rpRingkas(p.tunggak)}</i>}</span>
}
export function KartuPerhatian({ data, kelas, buka }: { data: Perhatian[]; kelas: Map<string, string>; buka: () => void }) {
  const siswa = useCol('siswa')
  return (
    <Card title="Siswa Perlu Perhatian" actions={data.length ? <Btn kind="ghost" onClick={buka}>Lihat semua ({data.length})</Btn> : undefined}>
      {!data.length ? <div className="tg-beres"><Icon name="cek" size={26} /><b>Tidak ada yang perlu perhatian</b><span>Kehadiran, nilai, dan pembayaran dalam batas baik.</span></div> : <ul className="people sp">
        {data.slice(0, 4).map((p) => {
          const s = siswa.find((x) => x.id === p.siswaId)
          return s && <li key={p.siswaId}><button type="button" onClick={buka}><Avatar nama={s.nama} size={30} /><span className="tg-isi"><b>{s.nama} <small>{kelas.get(s.id) ?? s.jenjang}</small></b><SebabPerhatian p={p} /></span></button></li>
        })}
      </ul>}
      {data.length > 0 && <p className="foot muted small">Alpa 3 kali atau lebih dalam 30 hari, nilai turun atau di bawah KKTP, dan tunggakan menumpuk.</p>}
    </Card>
  )
}

export function KartuAgenda({ acara }: { acara: Acara[] }) {
  const nav = useNav(), kini = today()
  const [bulan, setBulan] = useState(kini.slice(0, 7)), [pilih, setPilih] = useState<string>()
  const [y, m] = bulan.split('-').map(Number), n = new Date(y, m, 0).getDate(), geser = (new Date(y, m - 1, 1).getDay() + 6) % 7
  const ganti = (d: number) => { setPilih(undefined); setBulan(isoDate(new Date(y, m - 1 + d, 1)).slice(0, 7)) }
  const tgl = (i: number) => `${bulan}-${String(i).padStart(2, '0')}`
  const daftar = pilih ? acaraPada(acara, pilih) : acara.filter((a) => a.selesai >= (bulan === kini.slice(0, 7) ? kini : `${bulan}-01`)).slice(0, 3)
  const bidang = ([['umum', 'agenda'], ['guru', 'kaldik']] as const).filter(([b]) => bolehBidang(b))
  return (
    <Card title="Agenda dan Pengumuman" actions={<><button type="button" className="icon-btn" aria-label="Bulan sebelumnya" onClick={() => ganti(-1)}><Icon name="chevL" size={14} /></button><b className="small">{BULAN[m - 1].slice(0, 3)} {y}</b><button type="button" className="icon-btn" aria-label="Bulan berikutnya" onClick={() => ganti(1)}><Icon name="chevR" size={14} /></button></>}>
      <div className="ag-kal">
        {['Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb', 'Mg'].map((h) => <span key={h} className="ag-h">{h}</span>)}
        {Array.from({ length: geser }, (_, i) => <span key={`k${i}`} />)}
        {Array.from({ length: n }, (_, i) => {
          const t = tgl(i + 1), a = acaraPada(acara, t), merah = a.some((x) => x.libur) || (geser + i) % 7 === 6
          return <button key={t} type="button" className={`${merah ? 'merah' : ''}${t === kini ? ' ini' : ''}${a.length ? ' ada' : ''}`} aria-pressed={t === pilih} aria-label={`${fmtTanggal(t)}${a.length ? `, ${a.length} acara` : ''}`} title={a.map((x) => x.nama).join(', ') || undefined} onClick={() => setPilih(t === pilih ? undefined : t)}>{i + 1}</button>
        })}
      </div>
      <ul className="ag-daftar">
        {daftar.map((a) => { const d = parseIso(a.mulai); return <li key={a.id} className={a.libur ? 'libur' : ''}><span><b>{d.getDate()}</b>{BULAN[d.getMonth()].slice(0, 3)}</span><div><b>{a.nama || a.jenis}</b><small>{[a.jenis, a.selesai !== a.mulai && `s.d. ${fmtTanggal(a.selesai)}`, a.tempat].filter(Boolean).join(' · ')}</small></div></li> })}
        {!daftar.length && <li className="muted small">{pilih ? `Tidak ada acara pada ${fmtTanggal(pilih)}.` : 'Belum ada acara mendatang.'}</li>}
      </ul>
      {bidang.length > 0 && <p className="ag-aksi">{bidang.map(([b, r]) => <button key={r} type="button" className="link" onClick={() => { keBuku(b, r); nav.open('administrasi') }}>{r === 'agenda' ? '+ Agenda kegiatan' : '+ Kalender pendidikan'}</button>)}</p>}
    </Card>
  )
}

export function KartuPerpus() {
  const nav = useNav(), buku = useCol('buku'), pinjam = useCol('pinjam'), siswa = useCol('siswa'), pegawai = useCol('pegawai'), sek = useSekolah()
  const kini = today(), luar = pinjam.filter((p) => !p.kembali), lambat = luar.filter((p) => telat(p, kini) > 0).sort((a, b) => a.tempo.localeCompare(b.tempo))
  const nama = (p: (typeof luar)[number]) => (p.peminjam === 'siswa' ? siswa : pegawai).find((x) => x.id === p.orangId)?.nama ?? '-'
  return (
    <Card title="Perpustakaan" actions={<button type="button" className="icon-btn" title="Buka Perpustakaan" onClick={() => nav.open('perpus')}><Icon name="mapel" size={16} /></button>}>
      <div className="tiga"><div><b>{buku.reduce((a, b) => a + b.jumlah, 0)}</b><span>Eksemplar</span></div><div><b>{luar.length}</b><span>Dipinjam</span></div><div><b className={lambat.length ? 'bad-t' : ''}>{lambat.length}</b><span>Terlambat</span></div></div>
      {lambat.length ? <ul className="people">{lambat.slice(0, 3).map((p) => <li key={p.id}><div><b>{buku.find((b) => b.id === p.bukuId)?.judul ?? '-'}</b><span className="muted">{nama(p)}</span></div><em className="pill bad">{telat(p, kini)} hari</em></li>)}</ul>
        : <p className="muted small">{buku.length ? `Tidak ada buku yang terlambat kembali. Lama pinjam ${aturan(sek.perpus).lamaHari} hari.` : 'Katalog buku belum diisi.'}</p>}
    </Card>
  )
}

const URUT: StatusRpp[] = ['draf', 'diajukan', 'revisi', 'disetujui']
export function KartuRpp({ rpp }: { rpp: Rpp[] }) {
  const nav = useNav(), n = (s: StatusRpp) => rpp.filter((r) => r.status === s).length
  const warna = { draf: 'var(--muted)', diajukan: 'var(--warn)', revisi: 'var(--bad)', disetujui: 'var(--ok)' }
  return (
    <Card title="RPP / Modul Ajar" actions={<button type="button" className="icon-btn" title="Buka RPP" onClick={() => nav.open('rpp')}><Icon name="rpp" size={16} /></button>}>
      {!rpp.length ? <div className="empty small">Belum ada RPP tahun ini.<br /><Btn kind="ghost" onClick={() => nav.open('rpp')}>Ambil dari bank RPP</Btn></div> : <>
        <div className="bar-split" role="img" aria-label={URUT.map((s) => `${LABEL_STATUS[s][0]} ${n(s)}`).join(', ')}>{URUT.filter(n).map((s) => <div key={s} style={{ flex: n(s), background: warna[s] }} />)}</div>
        <ul className="att-list">{URUT.map((s) => <li key={s}><i style={{ background: warna[s] }} />{LABEL_STATUS[s][0]}<b>{n(s)}</b></li>)}</ul>
      </>}
    </Card>
  )
}

export function AngkaUtama({ data }: { data: { k: PageId; label: string; nilai: ReactNode; ket: ReactNode; ikon: string; h: number }[] }) {
  const nav = useNav()
  return <div className="au">{data.map((d) => <button key={d.label} type="button" onClick={() => nav.open(d.k)} style={{ '--h': d.h } as React.CSSProperties}><span className="au-ikon"><Icon name={d.ikon} size={18} /></span><span className="au-isi"><span>{d.label}</span><b>{d.nilai}</b>{d.ket}</span></button>)}</div>
}
