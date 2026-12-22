import { useCakupan } from '../security/cakupan'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { boleh, bolehBidang, useSesi } from '../security/sesi'
import { Donut, LineChart, Meter, MultiDonut } from '../charts'
import { keTab, petaKelas } from '../kelas'
import { LEBAR, NAMA_LEBAR, WIDGET, acaraPada, bacaTata, daftarAcara, hariSekolah, isiBaris, ringkasKeuangan, rpRingkas, siswaPerhatian, tataBawaan, tersedia, type Kotak, type Lebar } from '../dasbor'
import { semuaBentrok } from '../jadwal'
import { AngkaUtama, KartuAgenda, KartuJadwal, KartuJadwalKini, KartuKeuangan, KartuPerhatian, KartuPerpus, KartuRpp, KartuTugas, Selisih, type Tugas } from '../WidgetDasbor'
import { keBuku } from './Administrasi'
import { ringkasPengingat, rp } from '../keuangan'
import { Icon } from '../icons'
import { getState, useCol, useSekolah } from '../store'
import { Avatar, Btn, Card, useNav, type PageId } from '../ui'
import { KET_STATUS, klasifikasiKerusakan, pengajuanAktif, pillKerusakan } from '../prasarana'
import { alamatLengkap } from '../print'
import { LogoSekolah, tampilanDari } from '../logo'
import { BULAN, fmtTanggal, fmtTanggalHari, isoDate, namaPegawai, parseIso, today, umur } from '../util'
import { getKurikulum } from '../curricula'
import { implementasiKurikulum } from '../validasi'
import { useValidasi } from './Validasi'
import { JENJANG, STATUS_HADIR_LABEL, type Absensi, type StatusHadir } from '../types'

/** Angka yang berhitung naik saat tampil (dimatikan oleh pengaturan gerak browser). */
function Angka({ n }: { n: number }) {
  const [v, setV] = useState(0)
  const dari = useRef(0)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || n === dari.current) { setV(n); dari.current = n; return }
    const a = dari.current, t0 = performance.now(), dur = 700
    let raf = 0
    const f = (t: number) => { const k = Math.min(1, (t - t0) / dur); setV(Math.round(a + (n - a) * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(f); else dari.current = n }
    raf = requestAnimationFrame(f)
    return () => cancelAnimationFrame(raf)
  }, [n])
  return <>{v}</>
}

const AKSI: { id: PageId; label: string; ket: string; icon: string; warna: string }[] = [
  { id: 'absensiSiswa', label: 'Absensi Siswa', ket: 'Isi kehadiran hari ini', icon: 'absensi', warna: '#1b6b4c' },
  { id: 'nilai', label: 'Input Nilai', ket: 'Nilai & narasi AI', icon: 'nilai', warna: '#1e4e8c' },
  { id: 'rapor', label: 'Cetak Rapor', ket: 'Catatan & cetak', icon: 'rapor', warna: '#6b4a9c' },
  { id: 'siswa', label: 'Peserta Didik', ket: 'Data & mutasi', icon: 'siswa', warna: '#b86a1c' },
  { id: 'administrasi', label: 'Administrasi', ket: 'Surat & dokumen', icon: 'administrasi', warna: '#b3363b' },
  { id: 'validasi', label: 'Validasi Data', ket: 'Periksa kelengkapan', icon: 'validasi', warna: '#4d6470' },
]

const sapaan = () => { const j = new Date().getHours(); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam' }

const URUTAN = { merah: 0, kuning: 1, biru: 2 }
const WARNA: Record<StatusHadir, string> = { H: 'var(--ok)', S: 'var(--warn)', I: 'var(--info)', A: 'var(--bad)', T: 'var(--orange)', C: 'var(--muted)', DL: 'var(--violet)' }

/** Hari ini, atau tanggal absensi terakhir bila hari ini belum ada data (mis. hari libur). */
function tanggalAwal() {
  const t = today()
  const tgl = getState().absensi.filter((a) => a.jenis === 'siswa' && a.tanggal <= t).map((a) => a.tanggal)
  if (!tgl.length || tgl.includes(t)) return t
  return tgl.sort()[tgl.length - 1]
}

function geserHari(tgl: string, n: number) {
  const d = parseIso(tgl)
  d.setDate(d.getDate() + n)
  return isoDate(d)
}

/** Gambar kapur di papan sambutan: gedung sekolah, bendera, pohon, dan siswa. */
function GambarPapan() {
  const anak = (x: number, rok?: boolean) => (
    <g key={x} transform={`translate(${x} 92)`}>
      <circle cx="0" cy="-27" r="4" /><path d={rok ? 'M0-23v7M-5-7 0-17 5-7zM-2-7v7M2-7v7M-6-14 0-20l6 5' : 'M0-23v13M0-10-4 0M0-10 4 0M-6-13 0-20l6-3'} />
    </g>
  )
  return (
    <svg className="hero-gbr" viewBox="0 0 380 100" aria-hidden="true">
      <path d="M4 92h372" />
      <path d="M150 92V52h140v40M142 52l14-16h128l14 16zM194 92V40l26-22 26 22v52M212 92V72h16v20M220 72v20" />
      <circle cx="220" cy="42" r="6" /><path d="M220 38v4h3" />
      <path d="M160 62h12v12h-12zM178 62h10v12h-10zM252 62h10v12h-10zM268 62h12v12h-12zM206 54h28v9h-28z" />
      <path d="M118 92V14M118 16c8-4 14 4 24 0v14c-10 4-16-4-24 0" /><path d="M118 23c8-4 14 4 24 0" />
      <path d="M326 92V66M326 68c-18 2-22-14-12-20-2-14 24-16 24-2 12 4 8 22-12 22M326 78l6-6" />
      <circle cx="352" cy="16" r="7" /><path d="M352 3v-3M365 16h4M339 16h-4M361 7l3-3M343 7l-3-3M361 25l3 3M343 25l-3 3" />
      {anak(28)}{anak(48, true)}{anak(76)}{anak(96, true)}
    </svg>
  )
}

export default function Dashboard() {
  const nav = useNav()
  const sekolah = useSekolah()
  const siswa = useCol('siswa')
  const pegawai = useCol('pegawai')
  const rombel = useCol('rombel')
  const ruang = useCol('ruang').filter((r) => !r.dihapus)
  const bangunan = useCol('bangunan').filter((b) => !b.dihapus)
  const pengajuan = useCol('pengajuan')
  const mapel = useCol('mapel')
  const absensi = useCol('absensi')
  const nilai = useCol('nilai')
  const [tgl, setTgl] = useState(tanggalAwal)
  const temuan = useValidasi()
  const cak = useCakupan()
  const sesi = useSesi()

  const aktif = siswa.filter((s) => s.status === 'Aktif')
  const guru = pegawai.filter((p) => p.aktif && p.jenis === 'Guru')
  const tendik = pegawai.filter((p) => p.aktif && p.jenis !== 'Guru')
  const rombelAktif = rombel.filter((r) => r.tahunAjaran === sekolah.tahunAjaranAktif)

  const absenSiswaHari = useMemo(() => absensi.filter((a) => a.jenis === 'siswa' && a.tanggal === tgl && (!cak.terbatas || rombel.some((r) => r.id === a.rombelId && cak.rombel(r)))), [absensi, tgl, cak, rombel])
  const hitung = (lembar: Absensi[]) => {
    const c: Record<StatusHadir, number> = { H: 0, S: 0, I: 0, A: 0, T: 0, C: 0, DL: 0 }
    for (const a of lembar) for (const x of Object.values(a.data)) c[x.status]++
    return c
  }
  const cs = hitung(absenSiswaHari)
  const totalTercatat = Object.values(cs).reduce((a, b) => a + b, 0)
  const hadir = cs.H + cs.T

  const tren = useMemo(() => {
    const tanggal = [...new Set(absensi.filter((a) => a.jenis === 'siswa' && a.tanggal <= tgl).map((a) => a.tanggal))].sort().slice(-7)
    return tanggal.map((t) => {
      const c = hitung(absensi.filter((a) => a.jenis === 'siswa' && a.tanggal === t))
      const tot = Object.values(c).reduce((a, b) => a + b, 0)
      const d = parseIso(t)
      return { x: `${d.getDate()}/${d.getMonth() + 1}`, y: tot ? Math.round(((c.H + c.T) / tot) * 100) : 0 }
    })
  }, [absensi, tgl])

  const absenPeg = absensi.find((a) => a.jenis === 'pegawai' && a.tanggal === tgl)
  const cp = hitung(absenPeg ? [absenPeg] : [])
  const pegAktif = pegawai.filter((p) => p.aktif)
  const belumAbsen = pegAktif.filter((p) => !absenPeg?.data[p.id])

  const perJenjang = JENJANG.map((j) => ({ label: j, v: aktif.filter((s) => s.jenjang === j).length })).filter((x) => x.v > 0 || sekolah.jenjang.includes(x.label as never))

  const bulanIni = new Date().getMonth()
  const ultah = [
    ...aktif.filter((s) => s.tanggalLahir && cak.siswa(s.id) && parseIso(s.tanggalLahir).getMonth() === bulanIni).map((s) => ({ id: s.id, nama: s.nama, tgl: s.tanggalLahir!, ket: `Siswa · ${s.jenjang}` })),
    ...pegAktif.filter((p) => p.tanggalLahir && parseIso(p.tanggalLahir).getMonth() === bulanIni).map((p) => ({ id: p.id, nama: namaPegawai(p), tgl: p.tanggalLahir!, ket: p.jabatan ?? p.jenis })),
  ].sort((a, b) => parseIso(a.tgl).getDate() - parseIso(b.tgl).getDate())

  const impl = implementasiKurikulum(rombel, sekolah.tahunAjaranAktif)
  const totImpl = impl.reduce((a, x) => a + x.rombel, 0) || 1
  const nInv = temuan.filter((t) => t.level === 'invalid').length
  const nWarn = temuan.length - nInv
  const katInv = [...new Set(temuan.filter((t) => t.level === 'invalid').map((t) => t.kategori))]

  const L = aktif.filter((s) => s.jk === 'L').length
  const P = aktif.length - L

  const rombelku = rombelAktif.filter(cak.rombel)
  const nilaiKurang = rombelku.filter((r) => {
    const mp = mapel.filter((m) => m.jenjang.includes(r.jenjang) && cak.mapel(r, m.id))
    return mp.some((m) => !nilai.some((n) => n.rombelId === r.id && n.mapelId === m.id && n.tahunAjaran === sekolah.tahunAjaranAktif && n.semester === sekolah.semesterAktif && Object.keys(n.data).length > 0))
  }).length
  const arsip = useCol('arsip'), rpp = useCol('rpp'), pinjam = useCol('pinjam'), jenisBayar = useCol('jenisBayar'), tagihan = useCol('tagihan'), bayar = useCol('pembayaran')
  const acara = useMemo(() => daftarAcara(arsip), [arsip])
  const kini = today(), masuk = hariSekolah(kini, acara, arsip.some((a) => a.register === 'jadwal' && a.data.hari === 'Sabtu') || !arsip.some((a) => a.register === 'jadwal'))
  const libur = acaraPada(acara, kini).find((a) => a.libur)
  const ultahHariIni = ultah.filter((u) => parseIso(u.tgl).getDate() === new Date().getDate()).length
  const uang = boleh('keuangan')
  const ingat = useMemo(() => (uang ? ringkasPengingat(tagihan, bayar, jenisBayar, kini) : undefined), [uang, tagihan, bayar, jenisBayar, kini])
  const pid = sesi?.akun.pegawaiId, pengesah = sesi?.peran.id === 'admin' || sesi?.peran.id === 'kepsek' || (!!pid && pid === sekolah.wakaKurikulumId)
  const rppku = rpp.filter((r) => r.tahunAjaran === sekolah.tahunAjaranAktif && (pengesah || !cak.terbatas || r.guruId === pid))
  const bentrok = useMemo(() => { const id = new Set(rombel.filter((r) => r.tahunAjaran === sekolah.tahunAjaranAktif).map((r) => r.id)); return semuaBentrok(arsip.filter((a) => a.register === 'jadwal' && id.has(String(a.data.rombel))), rombel).length }, [arsip, rombel, sekolah.tahunAjaranAktif])
  const perhatian = useMemo(() => siswaPerhatian({
    rombel: rombel.filter((r) => r.tahunAjaran === sekolah.tahunAjaranAktif && cak.rombel(r)), absensi: boleh('absensiSiswa') ? absensi : [], nilai: boleh('nilai') || boleh('rapor') ? nilai : [], mapel,
    semester: sekolah.semesterAktif, tunggak: ingat?.tunggak ?? [], hariIni: kini, bolehMapel: cak.mapel,
  }), [rombel, absensi, nilai, mapel, sekolah, ingat, kini, cak])

  const ke = (p: PageId, tab?: string) => () => { nav.open(p); if (tab) keTab(p, tab) }
  const belumDiabsen = rombelku.filter((r) => !absensi.some((a) => a.jenis === 'siswa' && a.tanggal === kini && a.rombelId === r.id)).length
  const pegHariIni = absensi.find((a) => a.jenis === 'pegawai' && a.tanggal === kini)
  const semuaTugas: (Tugas | false | undefined)[] = [
    masuk && boleh('absensiSiswa') && { k: 'abs', n: belumDiabsen, teks: 'Kelas belum diabsen', ket: 'Isi kehadiran siswa hari ini', ikon: 'absensi', level: 'merah', buka: ke('absensiSiswa', 'harian') },
    masuk && boleh('absensiPegawai') && { k: 'absp', n: pegAktif.filter((p) => !pegHariIni?.data[p.id]).length, teks: 'Pegawai belum diabsen', ket: 'Kehadiran guru dan pegawai hari ini', ikon: 'absenPegawai', level: 'kuning', buka: ke('absensiPegawai') },
    boleh('nilai') && { k: 'nilai', n: nilaiKurang, teks: 'Kelas dengan nilai belum lengkap', ket: `Semester ${sekolah.semesterAktif === 1 ? 'ganjil' : 'genap'}`, ikon: 'nilai', level: 'kuning', buka: ke('nilai') },
    boleh('rpp') && pengesah && { k: 'rppa', n: rppku.filter((r) => r.status === 'diajukan').length, teks: 'RPP menunggu persetujuan', ket: 'Periksa lalu setujui atau minta revisi', ikon: 'rpp', level: 'kuning', buka: ke('rpp') },
    boleh('rpp') && { k: 'rppr', n: rppku.filter((r) => r.status === 'revisi' && (!pengesah || r.guruId === pid)).length, teks: 'RPP perlu direvisi', ket: 'Ada catatan dari pemeriksa', ikon: 'rpp', level: 'merah', buka: ke('rpp') },
    ingat && { k: 'tunggak', n: ingat.tunggak.length, teks: 'Siswa menunggak', ket: `Total ${rp(ingat.tunggak.reduce((a, t) => a + t.total, 0))}`, ikon: 'uang', level: 'merah', buka: ke('keuangan', 'tunggak') },
    ingat && { k: 'segera', n: ingat.segera.siswa, teks: 'Tagihan segera jatuh tempo', ket: `Dalam 3 hari, total ${rp(ingat.segera.total)}`, ikon: 'uang', level: 'biru', buka: ke('keuangan') },
    ingat && { k: 'buat', n: ingat.belumDibuat.length, teks: 'Tagihan bulan ini belum dibuat', ket: ingat.belumDibuat.join(', '), ikon: 'uang', level: 'kuning', buka: ke('keuangan', 'jenis') },
    boleh('perpus') && { k: 'buku', n: pinjam.filter((p) => !p.kembali && p.tempo < kini).length, teks: 'Buku terlambat kembali', ket: 'Hubungi peminjam', ikon: 'mapel', level: 'kuning', buka: ke('perpus') },
    bolehBidang('guru') && !cak.terbatas && { k: 'bentrok', n: bentrok, teks: 'Jadwal bentrok', ket: 'Guru atau kelas pada jam yang sama', ikon: 'absensi', level: 'merah', buka: () => { keBuku('guru', 'jadwal'); nav.open('administrasi') } },
    boleh('prasarana') && { k: 'sarpras', n: pengajuan.filter((p) => p.status === 'Disetujui' && !p.tarikData).length, teks: 'Pengajuan prasarana disetujui', ket: 'Perlu direalisasikan', ikon: 'prasarana', level: 'biru', buka: ke('prasarana') },
    boleh('validasi') && { k: 'valid', n: nInv, teks: 'Data belum valid', ket: katInv.join(', '), ikon: 'validasi', level: 'kuning', buka: ke('validasi') },
  ]
  const tugas = semuaTugas.filter((t): t is Tugas => !!t && t.n > 0).sort((a, b) => URUTAN[a.level] - URUTAN[b.level])

  // ---------- Angka utama ----------
  const persenHadir = (t?: string) => { if (!t) return undefined; const c = hitung(absensi.filter((a) => a.jenis === 'siswa' && a.tanggal === t && rombelku.some((r) => r.id === a.rombelId))), n = Object.values(c).reduce((a, b) => a + b, 0); return n ? Math.round(((c.H + c.T) / n) * 100) : undefined }
  const tglAbsen = [...new Set(absensi.filter((a) => a.jenis === 'siswa' && a.tanggal <= tgl).map((a) => a.tanggal))].sort()
  const hIni = persenHadir(tgl), hLalu = persenHadir(tglAbsen.filter((t) => t < tgl).pop())
  const baru = aktif.filter((s) => s.tanggalMasuk?.startsWith(kini.slice(0, 7))).length
  const ku = useMemo(() => (uang && tagihan.length ? ringkasKeuangan(tagihan, bayar, kini) : undefined), [uang, tagihan, bayar, kini])
  const buka = (h: PageId) => (boleh(h) ? h : 'dashboard')
  const utama = [
    { k: buka('siswa'), label: 'Peserta didik aktif', nilai: <Angka n={aktif.length} />, ket: <Selisih v={baru || undefined} satuan="" ket={baru ? 'siswa baru bulan ini' : `${L} laki-laki, ${P} perempuan`} />, ikon: 'siswa', h: 152 },
    { k: buka('pegawai'), label: 'Guru', nilai: <Angka n={guru.length} />, ket: <small>{tendik.length} tenaga kependidikan</small>, ikon: 'guru', h: 215 },
    { k: buka('rombel'), label: 'Rombel', nilai: <Angka n={rombelAktif.length} />, ket: <small>Rata-rata {rombelAktif.length ? Math.round(rombelAktif.reduce((a, r) => a + r.siswaIds.length, 0) / rombelAktif.length) : 0} siswa per kelas</small>, ikon: 'rombel', h: 268 },
    { k: buka('absensiSiswa'), label: tgl === kini ? 'Kehadiran hari ini' : `Kehadiran ${fmtTanggal(tgl)}`, nilai: hIni === undefined ? '-' : <><Angka n={hIni} />%</>, ket: <Selisih v={hIni !== undefined && hLalu !== undefined ? hIni - hLalu : undefined} satuan=" poin" ket={hIni === undefined ? 'Belum diabsen' : hLalu === undefined ? 'hadir' : 'dari hari sebelumnya'} />, ikon: 'absensi', h: 32 },
    ...(ku ? [{ k: 'keuangan' as PageId, label: 'Diterima bulan ini', nilai: `Rp ${rpRingkas(ku.bulanIni)}`, ket: <Selisih v={ku.bulanLalu ? Math.round(((ku.bulanIni - ku.bulanLalu) / ku.bulanLalu) * 100) : undefined} ket={ku.bulanLalu ? 'dari bulan lalu' : `${ku.tunggak.length} siswa menunggak`} />, ikon: 'uang', h: 350 }] : []),
  ]

  // ---------- Isi widget ----------
  const isi: Record<string, () => ReactNode> = {
    tugas: () => <KartuTugas tugas={tugas} />,
    jadwalKini: () => <KartuJadwalKini acara={acara} />,
    jadwal: () => <KartuJadwal />,
    agenda: () => <KartuAgenda acara={acara} />,
    keuangan: () => <KartuKeuangan />,
    perhatian: () => <KartuPerhatian data={perhatian} kelas={petaKelas(rombel, sekolah.tahunAjaranAktif)} buka={(p) => { if (p.alpa && boleh('absensiSiswa')) ke('absensiSiswa', 'rekap')(); else if (p.kurang.length && boleh('nilai')) ke('nilai')(); else if (p.tunggak) ke('keuangan', 'tunggak')() }} />,
    rpp: () => <KartuRpp rpp={rppku} />,
    perpus: () => <KartuPerpus />,
    ringkasan: () => (
      <Card title="Komposisi Peserta Didik">
        <div className="summary">
          <div className="summary-donut">
            <MultiDonut parts={[{ v: L, color: 'var(--accent)', label: 'L' }, { v: P, color: 'var(--pink)', label: 'P' }]} />
            <div className="legend"><span><i style={{ background: 'var(--accent)' }} />Laki-laki <b>{L}</b></span><span><i style={{ background: 'var(--pink)' }} />Perempuan <b>{P}</b></span></div>
          </div>
          <ul className="progress-list" style={{ flex: 1 }}>{perJenjang.map((x) => <li key={x.label}><div><b>{x.label}</b><em>{x.v} siswa</em></div><Meter pct={(x.v / (aktif.length || 1)) * 100} color="var(--accent)" /></li>)}</ul>
        </div>
      </Card>
    ),
    hadirSiswa: () => (
          <Card title="Kehadiran Siswa" actions={<button className="icon-btn" title="Isi absensi" onClick={() => nav.open('absensiSiswa')}><Icon name="edit" size={16} /></button>}>
            {totalTercatat === 0 ? (
              <div className="empty small">Belum ada absensi siswa pada tanggal ini.<br /><Btn kind="ghost" onClick={() => nav.open('absensiSiswa')}>Isi absensi</Btn></div>
            ) : (
              <div className="att">
                <Donut value={hadir} total={totalTercatat} label="hadir" />
                <ul className="att-list">
                  {(['H', 'T', 'S', 'I', 'A'] as StatusHadir[]).map((s) => (
                    <li key={s}><i style={{ background: WARNA[s] }} />{STATUS_HADIR_LABEL[s]}<b>{cs[s]}</b><em className={`pill ${s === 'A' ? 'bad' : s === 'H' ? 'ok' : ''}`}>{Math.round((cs[s] / totalTercatat) * 100)}%</em></li>
                  ))}
                </ul>
              </div>
            )}
            <p className="foot muted">{absenSiswaHari.length} dari {rombelku.length} rombel sudah diabsen</p>
          </Card>
    ),
    tren: () => (
          <Card title="Tren Kehadiran Siswa">
            <div className="muted right small">7 hari sekolah terakhir (% hadir)</div>
            {tren.length ? <LineChart points={tren} max={100} suffix="%" /> : <div className="empty small">Belum ada data.</div>}
          </Card>
    ),
    perKelas: () => (
          <Card title={`Kehadiran per Kelas`}>
            <div className="muted right small">{fmtTanggalHari(tgl)}</div>
            <table className="mini">
              <thead><tr><th>Rombel</th><th>Wali Kelas</th><th className="num">Hadir</th><th className="num">S/I/A</th><th style={{ width: '35%' }}></th></tr></thead>
              <tbody>
                {rombelku.map((r) => {
                  const a = absenSiswaHari.find((x) => x.rombelId === r.id)
                  const c = hitung(a ? [a] : [])
                  const tot = r.siswaIds.length || 1
                  const pct = ((c.H + c.T) / tot) * 100
                  return (
                    <tr key={r.id} className="klik" title="Buka absensi siswa" onClick={() => nav.open('absensiSiswa')}>
                      <td><b>{r.nama}</b> <span className="muted">{r.jenjang}</span></td>
                      <td>{namaPegawai(pegawai.find((p) => p.id === r.waliKelasId)) || '-'}</td>
                      <td className="num">{a ? `${c.H + c.T}/${r.siswaIds.length}` : '-'}</td>
                      <td className="num">{a ? `${c.S}/${c.I}/${c.A}` : '-'}</td>
                      <td>{a ? <Meter pct={pct} color={pct < 80 ? 'var(--bad)' : 'var(--ok)'} /> : <span className="pill warn">Belum diabsen</span>}</td>
                    </tr>
                  )
                })}
                {!rombelku.length && <tr><td colSpan={5} className="muted">Belum ada rombel pada tahun ajaran aktif.</td></tr>}
              </tbody>
            </table>
          </Card>
    ),
    hadirPegawai: () => (
          <Card title="Kehadiran Guru & Pegawai" actions={<button className="icon-btn" title="Isi absensi" onClick={() => nav.open('absensiPegawai')}><Icon name="edit" size={16} /></button>}>
            <div className="stat-row">
              <div><span>Hadir</span><b className="ok-t">{cp.H + cp.T}</b></div>
              <div><span>Terlambat</span><b className="orange-t">{cp.T}</b></div>
              <div><span>Sakit/Izin/Cuti/DL</span><b>{cp.S + cp.I + cp.C + cp.DL}</b></div>
              <div><span>Alpa</span><b className="bad-t">{cp.A}</b></div>
              <div><span>Belum absen</span><b className="warn-t">{belumAbsen.length}</b></div>
            </div>
            <div className="bar-split">
              <div style={{ flex: cp.H + cp.T, background: 'var(--ok)' }} />
              <div style={{ flex: cp.S + cp.I + cp.C + cp.DL, background: 'var(--warn)' }} />
              <div style={{ flex: cp.A, background: 'var(--bad)' }} />
              <div style={{ flex: belumAbsen.length, background: 'var(--track)' }} />
            </div>
            {belumAbsen.length > 0 && (
              <p className="small muted">Belum absen: {belumAbsen.slice(0, 6).map((p) => p.nama).join(', ')}{belumAbsen.length > 6 ? `, +${belumAbsen.length - 6} lainnya` : ''}</p>
            )}
          </Card>
    ),
    nilai: () => (
          <Card title={`Kelengkapan Nilai Smt ${sekolah.semesterAktif}`} actions={<button className="icon-btn" title="Penilaian" onClick={() => nav.open('nilai')}><Icon name="edit" size={16} /></button>}>
            <ul className="progress-list">
              {rombelku.map((r) => {
                const mp = mapel.filter((m) => m.jenjang.includes(r.jenjang) && cak.mapel(r, m.id))
                const isi = nilai.filter((n) => mp.some((m) => m.id === n.mapelId) && n.rombelId === r.id && n.tahunAjaran === sekolah.tahunAjaranAktif && n.semester === sekolah.semesterAktif && Object.keys(n.data).length > 0).length
                const pct = mp.length ? (isi / mp.length) * 100 : 0
                return (
                  <li key={r.id}>
                    <div><b>{r.nama}</b><span className="muted">{isi}/{mp.length} mapel</span><em className={`pill ${pct >= 100 ? 'ok' : pct > 0 ? 'warn' : 'bad'}`}>{Math.round(pct)}%</em></div>
                    <Meter pct={pct} color={pct >= 100 ? 'var(--ok)' : pct > 0 ? 'var(--warn)' : 'var(--bad)'} />
                  </li>
                )
              })}
            </ul>
          </Card>
    ),
    ultah: () => (
          <Card title={`Ulang Tahun ${BULAN[bulanIni]}`}>
            <ul className="people">
              {ultah.slice(0, 8).map((u) => (
                <li key={u.id}><Avatar nama={u.nama} size={28} /><div><b>{u.nama}</b><span className="muted">{u.ket}</span></div><em>{parseIso(u.tgl).getDate()} {BULAN[bulanIni].slice(0, 3)} · {(umur(u.tgl) ?? 0) + 1} th</em></li>
              ))}
              {!ultah.length && <li className="muted">Tidak ada yang berulang tahun bulan ini.</li>}
            </ul>
          </Card>
    ),
    kurikulum: () => (
          <Card title={`Implementasi Kurikulum ${sekolah.tahunAjaranAktif}`} actions={<button className="icon-btn" title="Rombel" onClick={() => nav.open('rombel')}><Icon name="edit" size={16} /></button>}>
              <div className="muted right small">Dihitung otomatis dari data rombel</div>
              <table className="mini">
                <thead><tr><th>Kurikulum</th><th>Jenjang</th><th className="num">Rombel</th><th className="num">Peserta Didik</th><th style={{ width: '30%' }}></th></tr></thead>
                <tbody>
                  {impl.map((x) => (
                    <tr key={x.kurikulumId}>
                      <td><b>{getKurikulum(x.kurikulumId).nama}</b></td>
                      <td>{x.jenjang.join(', ')}</td>
                      <td className="num">{x.rombel}</td>
                      <td className="num">{x.siswa}</td>
                      <td><Meter pct={(x.rombel / totImpl) * 100} color="var(--accent)" /></td>
                    </tr>
                  ))}
                  {!impl.length && <tr><td colSpan={5} className="muted">Belum ada rombel pada tahun ajaran aktif.</td></tr>}
                </tbody>
              </table>
            </Card>
    ),
    validasi: () => (
          <Card title="Status Validasi Data" actions={<button className="icon-btn" title="Validasi data" onClick={() => nav.open('validasi')}><Icon name="validasi" size={16} /></button>}>
              <div className="stat-row">
                <div><span>Invalid</span><b className="bad-t">{nInv}</b></div>
                <div><span>Peringatan</span><b className="warn-t">{nWarn}</b></div>
                <div><span>Status</span><b className={nInv ? 'bad-t' : 'ok-t'}>{nInv ? 'Belum valid' : 'Valid'}</b></div>
              </div>
              {katInv.length > 0 && <p className="small">Perlu diperbaiki: {katInv.join(', ')}</p>}
              <p className="small muted">Validasi terakhir: {sekolah.validasiTerakhir ? new Date(sekolah.validasiTerakhir).toLocaleString('id-ID') : 'belum pernah'}</p>
              <Btn kind="ghost" onClick={() => nav.open('validasi')}>Buka Validasi Data</Btn>
            </Card>
    ),
    sarpras: () => (
          <div className="ws-tiga">
          {([['Kondisi Ruang', ruang], ['Kondisi Bangunan', bangunan]] as const).map(([judul, list]) => (
            <Card key={judul} title={judul} actions={<button className="icon-btn" title="Prasarana" onClick={() => nav.open('prasarana')}><Icon name="edit" size={16} /></button>}>
              <ul className="progress-list">
                {['Tidak ada kerusakan', 'Rusak Ringan', 'Rusak Sedang', 'Rusak Berat', 'Rusak Total'].map((k) => {
                  const n = list.filter((x) => klasifikasiKerusakan(x.bobotKerusakan) === k).length
                  return n ? <li key={k}><div><b>{k}</b><em className={`pill ${pillKerusakan(k)}`}>{n}</em></div><Meter pct={(n / list.length) * 100} color={pillKerusakan(k) === 'ok' ? 'var(--ok)' : pillKerusakan(k) === 'warn' ? 'var(--warn)' : 'var(--bad)'} /></li> : null
                })}
                {!list.length && <li className="muted">Belum ada data.</li>}
              </ul>
            </Card>
          ))}
          <Card title="Pengajuan Perubahan Prasarana">
            {(() => {
              const aktif = pengajuanAktif(pengajuan)
              const tarik = pengajuan.filter((p) => p.status === 'Disetujui' && !p.tarikData)
              const terakhir = [...pengajuan].sort((a, b) => b.dibuat.localeCompare(a.dibuat)).slice(0, 4)
              return (
                <>
                  {aktif && <p className="small"><span className="pill warn">Aktif</span> {aktif.nama} ({aktif.status})</p>}
                  {tarik.length > 0 && <p className="small"><span className="pill warn">Perlu Realisasi</span> {tarik.length} pengajuan disetujui</p>}
                  <ul className="people">
                    {terakhir.map((p) => <li key={p.id}><div><b>{p.nama}</b><span className="muted">{p.objek} · {p.jenis}</span></div><em className={`pill ${KET_STATUS[p.status].pill}`}>{p.status}</em></li>)}
                    {!terakhir.length && <li className="muted">Belum ada pengajuan.</li>}
                  </ul>
                </>
              )
            })()}
          </Card>
        </div>
    ),
    profil: () => {
        const p = (id?: string) => namaPegawai(pegawai.find((x) => x.id === id)) || undefined
        const tgl = (t?: string) => (t ? fmtTanggal(t) : undefined)
        const gabung = (...a: (string | undefined | false)[]) => a.filter(Boolean).join(' · ') || undefined
        const kelompok: [string, string, [string, string | undefined][]][] = [
          ['Identitas', 'school', [
            ['NPSN', sekolah.npsn], ['NSS', sekolah.nss], ['Jenjang', sekolah.jenjang.join(', ')], ['Status', gabung(sekolah.statusSekolah, sekolah.statusOperasional)],
            ['Kepemilikan', sekolah.statusKepemilikan], ['Yayasan', sekolah.yayasan], ['Penyelenggaraan', sekolah.waktuPenyelenggaraan],
          ]],
          ['Legalitas & Akreditasi', 'validasi', [
            ['Akreditasi', gabung(sekolah.akreditasi, sekolah.akreditasiBerlaku && `berlaku s.d. ${sekolah.akreditasiBerlaku}`)], ['SK akreditasi', gabung(sekolah.skAkreditasi, tgl(sekolah.tglAkreditasi))],
            ['SK pendirian', gabung(sekolah.skPendirian, tgl(sekolah.tglSkPendirian))], ['Izin operasional', gabung(sekolah.skIzinOperasional, tgl(sekolah.tglSkIzinOperasional))],
          ]],
          ['Alamat & Kontak', 'map', [
            ['Alamat', alamatLengkap(sekolah) || undefined], ['Telp / faks', gabung(sekolah.telepon, sekolah.fax)], ['Email', sekolah.email], ['Laman', sekolah.website],
            ['Koordinat', gabung(sekolah.lintang, sekolah.bujur)],
          ]],
          ['Pejabat Sekolah', 'pegawai', [
            ['Kepsek', p(sekolah.kepalaSekolahId)], ['Waka kurikulum', p(sekolah.wakaKurikulumId)], ['Bendahara', p(sekolah.bendaharaId)],
            ['Kepala TU', p(sekolah.kaTuId)], ['Operator', p(sekolah.operatorId)], ['Ketua komite', sekolah.ketuaKomite],
          ]],
          ['Tahun Ajaran & Data', 'rombel', [
            ['Tahun ajaran', `${sekolah.tahunAjaranAktif} · Smt ${sekolah.semesterAktif}`], ['Siswa aktif', String(aktif.length)], ['Guru / tendik', `${guru.length} / ${tendik.length}`],
            ['Rombel', String(rombelAktif.length)], ['Luas tanah', sekolah.luasTanahMilik ? `${sekolah.luasTanahMilik} m²` : undefined],
            ['Listrik / internet', gabung(sekolah.sumberListrik && `${sekolah.sumberListrik}${sekolah.dayaListrik ? ` ${sekolah.dayaListrik} VA` : ''}`, sekolah.aksesInternet)],
          ]],
        ]
        const kosong = kelompok.reduce((n, [, , br]) => n + br.filter(([, v]) => !v).length, 0)
        return (
          <Card title="Profil & Informasi Sekolah" actions={boleh('pengaturan') ? <button className="icon-btn" title="Ubah di Pengaturan" onClick={() => nav.open('pengaturan')}><Icon name="edit" size={16} /></button> : undefined}>
            <div className="profil-sk">
              <div className="profil-id">
                <LogoSekolah logo={sekolah.logo} t={{ ...tampilanDari(sekolah), logoUkuran: 68, logoLatar: 'putih', logoBingkai: true }} />
                <div>
                  <b>{sekolah.nama}</b>
                  <span>{gabung(sekolah.npsn && `NPSN ${sekolah.npsn}`, sekolah.statusSekolah, sekolah.akreditasi && `Akreditasi ${sekolah.akreditasi}`) ?? ' '}</span>
                  {sekolah.statusOperasional && <span className={`pill ${sekolah.statusOperasional === 'Aktif' ? 'ok' : 'warn'}`}>{sekolah.statusOperasional}</span>}
                </div>
              </div>
              <div className="profil-ringkas">{([['Alamat', alamatLengkap(sekolah)], ['Kontak', gabung(sekolah.telepon, sekolah.email)], ['Kepala sekolah', p(sekolah.kepalaSekolahId)]] as const).map(([k, v]) => <div key={k}><span>{k}</span><b>{v || 'Belum diisi'}</b></div>)}</div>
              {rinci && <div className="profil-grup">
                {kelompok.map(([judul, , baris]) => {
                  // Minimal 4 baris per kelompok: yang belum diisi ditandai, bukan dibiarkan kosong.
                  const terisi = baris.filter(([, v]) => v)
                  const isi = [...terisi, ...baris.filter(([, v]) => !v).slice(0, Math.max(0, 4 - terisi.length))]
                  return isi.length ? (
                    <section key={judul}>
                      <h5>{judul}</h5>
                      <dl>{isi.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v ?? <span className="belum">Belum diisi</span>}</dd></div>)}</dl>
                    </section>
                  ) : null
                })}
              </div>}
            </div>
            <div className="al-aksi"><button type="button" className="link small" aria-expanded={rinci} onClick={() => setRinci(!rinci)}>{rinci ? 'Sembunyikan rincian' : 'Lihat profil lengkap'}</button>
            {kosong > 0 && boleh('pengaturan') && <button className="profil-lengkapi" onClick={() => nav.open('pengaturan')}>{kosong} isian profil belum diisi · Lengkapi di Pengaturan →</button>}</div>
          </Card>
        )
    },
  }

  // ---------- Susunan ----------
  const kunci = `simas.dasbor.${sesi?.akun.id ?? ''}`, peranId = sesi?.akun.peranId ?? 'admin'
  const [tata, setTata] = useState<Kotak[]>(() => { let t: string | null = null; try { t = localStorage.getItem(kunci) } catch { /* abaikan */ } return bacaTata(t, peranId, boleh) })
  const [atur, setAtur] = useState(false), [seret, setSeret] = useState<string>(), [rinci, setRinci] = useState(false)
  const simpan = (t: Kotak[] | null) => { setTata(t ?? tataBawaan(peranId, boleh)); try { if (t) localStorage.setItem(kunci, JSON.stringify(t)); else localStorage.removeItem(kunci) } catch { /* abaikan */ } }
  const pindah = (id: string, tujuan: number) => { const t = tata.filter((k) => k.id !== id), k = tata.find((x) => x.id === id); if (k) { t.splice(Math.max(0, tujuan), 0, k); simpan(t) } }
  const lebar = isiBaris(tata), belum = Object.keys(WIDGET).filter((id) => tersedia(id, boleh) && !tata.some((k) => k.id === id))

  return (
    <div className="dash">
      <section className="hero">
        <GambarPapan />
        <div className="hero-top">
          <div>
            <h2>{sapaan()}, {sesi?.akun.nama.split(' ')[0] ?? 'Pengguna'}</h2>
            <p>{sekolah.nama} · TA {sekolah.tahunAjaranAktif} Semester {sekolah.semesterAktif === 1 ? 'Ganjil' : 'Genap'} · {fmtTanggalHari(kini)}</p>
          </div>
          <div className="hero-chips">
            <span className={`hchip ${tugas.length ? 'kuning' : 'hijau'}`}>{tugas.length ? <><b>{tugas.length}</b> hal perlu dikerjakan</> : 'Semua pekerjaan beres'}</span>
            {libur && <span className="hchip merah">Libur: {libur.nama}</span>}
            {ultahHariIni > 0 && <span className="hchip">🎂 <b>{ultahHariIni}</b> berulang tahun hari ini</span>}
          </div>
        </div>
      </section>
      <AngkaUtama data={utama} />
      <div className="aksi-cepat">
        {AKSI.filter((a) => boleh(a.id)).map((a, i) => (
          <button key={a.id} className="aksi" style={{ animationDelay: `${i * 50}ms` }} onClick={() => nav.open(a.id)}>
            <span className="aksi-ico" style={{ background: a.warna }}><Icon name={a.icon} size={18} /></span>
            <span><b>{a.label}</b><small>{a.ket}</small></span>
          </button>
        ))}
      </div>
      <div className="toolbar">
        <div className="filters">
          <Btn icon={atur ? 'cek' : 'pengaturan'} kind={atur ? 'primary' : 'default'} aria-pressed={atur} onClick={() => setAtur(!atur)}>{atur ? 'Selesai mengatur' : 'Atur tampilan'}</Btn>
          {atur && <Btn icon="refresh" onClick={() => simpan(null)}>Kembalikan bawaan</Btn>}
        </div>
        <div className="datenav">
          <button className="icon-btn" onClick={() => setTgl(geserHari(tgl, -1))} aria-label="Hari sebelumnya"><Icon name="chevL" size={16} /></button>
          <input aria-label="Tanggal kehadiran" type="date" value={tgl} onChange={(e) => e.target.value && setTgl(e.target.value)} />
          <button className="icon-btn" onClick={() => setTgl(geserHari(tgl, 1))} aria-label="Hari berikutnya"><Icon name="chevR" size={16} /></button>
          <span className="muted">{fmtTanggalHari(tgl)}</span>
        </div>
      </div>
      {atur && (
        <div className="ws-atur">
          <p>Seret kartu ke tempat baru, atau pakai tombol panah. Lebar kartu terakhir di tiap baris menyesuaikan agar tidak ada ruang kosong. Susunan ini tersimpan untuk akun Anda di perangkat ini.</p>
          {belum.length > 0 && <div><b>Tambahkan:</b>{belum.map((id) => <button key={id} type="button" className="chip" onClick={() => simpan([...tata, { id, w: id === 'jadwal' || id === 'sarpras' || id === 'profil' ? 6 : 2 }])}>+ {WIDGET[id].nama}</button>)}</div>}
        </div>
      )}
      <div className={`ws${atur ? ' atur' : ''}`}>
        {tata.map((k, i) => (
          <div key={k.id} className={`ws-kotak w${lebar[i]}${seret === k.id ? ' seret' : ''}`} draggable={atur} onDragStart={(e) => { setSeret(k.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', k.id) }} onDragEnd={() => setSeret(undefined)}
            onDragOver={(e) => { if (seret) e.preventDefault() }} onDrop={(e) => { e.preventDefault(); if (seret && seret !== k.id) pindah(seret, i); setSeret(undefined) }}>
            {atur && (
              <div className="ws-alat">
                <b>⠿ {WIDGET[k.id].nama}</b>
                <button type="button" className="icon-btn" aria-label={`Majukan ${WIDGET[k.id].nama}`} disabled={!i} onClick={() => pindah(k.id, i - 1)}><Icon name="chevL" size={14} /></button>
                <button type="button" className="icon-btn" aria-label={`Mundurkan ${WIDGET[k.id].nama}`} disabled={i === tata.length - 1} onClick={() => pindah(k.id, i + 1)}><Icon name="chevR" size={14} /></button>
                <select aria-label={`Lebar ${WIDGET[k.id].nama}`} value={k.w} onChange={(e) => simpan(tata.map((x) => (x.id === k.id ? { ...x, w: Number(e.target.value) as Lebar } : x)))}>{LEBAR.map((w) => <option key={w} value={w}>{NAMA_LEBAR[w]}</option>)}</select>
                <button type="button" className="icon-btn" aria-label={`Sembunyikan ${WIDGET[k.id].nama}`} onClick={() => simpan(tata.filter((x) => x.id !== k.id))}><Icon name="close" size={14} /></button>
              </div>
            )}
            {isi[k.id]()}
          </div>
        ))}
      </div>
    </div>
  )
}
