// Lonceng dan notifikasi melayang: ajuan dan keputusannya, izin hari ini, pembayaran, buku terlambat, dan cadangan yang gagal.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { catat, notifAjuan, notifHarian, yangBaru, type Jejak, type Notif } from './daftarNotif'
import { Icon } from './icons'
import { keTab, petaKelas } from './kelas'
import { daftarTunggakan, linkWa, pesanPengingat, ringkasPengingat, rp, teleponOrtu } from './keuangan'
import { Periksa, putuskan, useAjuan } from './pages/Persetujuan'
import { useCakupan } from './security/cakupan'
import { boleh, useSesi } from './security/sesi'
import { siapDiterima } from './spmb'
import { getSekolah, getState, putMany, useCol, useSekolah } from './store'
import { Btn, toast, useNav, type PageId } from './ui'
import { fmtTanggal, today } from './util'

/** Buka WhatsApp (atau salin) pesan pengingat tunggakan dan catat tanggalnya pada tagihan. */
export async function kirimPengingat(siswaId: string, cara: 'wa' | 'salin' = 'wa') {
  const st = getState(), sk = getSekolah(), hariIni = today()
  const s = st.siswa.find((x) => x.id === siswaId), t = daftarTunggakan(st.tagihan, st.pembayaran, hariIni).find((x) => x.siswaId === siswaId)
  if (!s || !t) return
  const pesan = pesanPengingat({ sekolah: sk.nama, siswa: s.nama, kelas: petaKelas(st.rombel, sk.tahunAjaranAktif).get(siswaId), t, bayar: st.pembayaran, hariIni, kontak: sk.telepon })
  if (cara === 'wa') {
    const tel = teleponOrtu(s)
    if (!tel) return toast('Nomor telepon orang tua/wali belum diisi pada data siswa.')
    window.open(linkWa(tel, pesan), '_blank', 'noopener')
  } else {
    try { await navigator.clipboard.writeText(pesan) } catch { return toast('Gagal menyalin pesan') }
    toast('Pesan disalin')
  }
  await putMany('tagihan', t.item.map((i) => ({ ...i, diingatkan: hariIni })))
}

type Ingatan = { lihat: Jejak; tutup: Jejak }
const ingat = {
  baca: (k: string): Ingatan => { try { return { lihat: {}, tutup: {}, ...JSON.parse(localStorage.getItem(k) ?? '{}') } } catch { return { lihat: {}, tutup: {} } } },
  tulis: (k: string, v: Ingatan) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* penyimpanan diblokir */ } },
}
const NOTIF = typeof Notification === 'undefined' ? undefined : Notification
const TUNGGAK = 'tunggak|', SUARA = 'simas.suara'
const suaraNyala = () => { try { return localStorage.getItem(SUARA) !== 'mati' } catch { return true } }
let audio: AudioContext | undefined
/** Dua nada pendek. Browser baru mengizinkan suara setelah halaman pernah diklik. */
function dering() {
  try {
    audio ??= new AudioContext()
    void audio.resume().then(() => [[880, 0], [1175, 0.16]].forEach(([hz, jeda]) => {
      const o = audio!.createOscillator(), g = audio!.createGain(), t = audio!.currentTime + jeda
      o.frequency.value = hz; g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4)
      o.connect(g).connect(audio!.destination); o.start(t); o.stop(t + 0.42)
    }))
  } catch { /* perangkat tanpa suara */ }
}
function keLayar(judul: string, body: string, klik?: () => void) {
  if (NOTIF?.permission !== 'granted') return
  try { const x = new NOTIF(judul, { body, tag: judul }); x.onclick = () => { window.focus(); klik?.(); x.close() } } catch { /* tidak didukung perangkat ini */ }
}

export function Lonceng({ aktif }: { aktif: PageId }) {
  const nav = useNav(), sesi = useSesi(), cak = useCakupan(), sk = useSekolah(), ajuan = useAjuan()
  const tagihan = useCol('tagihan'), bayar = useCol('pembayaran'), jenis = useCol('jenisBayar'), siswa = useCol('siswa'), rombel = useCol('rombel'), absensi = useCol('absensi'), pinjam = useCol('pinjam'), arsip = useCol('arsip'), pegawai = useCol('pegawai')
  const [hari, setHari] = useState(today()), [buka, setBuka] = useState(false), [izin, setIzin] = useState<string>(NOTIF?.permission ?? 'denied'), [suara, setSuara] = useState(suaraNyala)
  const kunci = `simas.notifikasi.${sesi?.akun.id ?? ''}`
  const [tutup, setTutup] = useState<Jejak>(() => ingat.baca(kunci).tutup), [muncul, setMuncul] = useState<string[]>([]), [periksa, setPeriksa] = useState<Notif['ajuan']>()
  const kotak = useRef<HTMLDivElement>(null)
  useEffect(() => { const t = setInterval(() => setHari(today()), 10 * 60 * 1000); return () => clearInterval(t) }, [])
  const uangOk = boleh('keuangan'), absenOk = boleh('absensiSiswa'), pegawaiOk = boleh('absensiPegawai'), perpusOk = boleh('perpus')

  const u = useMemo(() => (uangOk ? ringkasPengingat(tagihan, bayar, jenis, hari) : undefined), [uangOk, tagihan, bayar, jenis, hari])
  const orang = useMemo(() => new Map(siswa.map((s) => [s.id, s])), [siswa])
  const kelas = useMemo(() => petaKelas(rombel, sk.tahunAjaranAktif), [rombel, sk.tahunAjaranAktif])
  const tunggak = u?.tunggak.filter((t) => orang.has(t.siswaId)) ?? []
  const total = tunggak.reduce((a, t) => a + t.total, 0)
  const semua = useMemo(() => {
    const out = [...notifAjuan(ajuan, sesi, sk, hari), ...notifHarian({ hari, absensi, arsip, siswa: orang, pegawai, pegawaiId: sesi?.akun.pegawaiId, bolehSiswa: absenOk ? cak.siswa : undefined, lihatPegawai: pegawaiOk })]
    const tambah = (n: number, x: Omit<Notif, 'n'>) => { if (n) out.push({ ...x, n }) }
    tambah(tunggak.length, { id: TUNGGAK + hari, nada: 'bad', icon: 'uang', halaman: 'keuangan', tab: 'tunggak', judul: `${tunggak.length} siswa belum membayar`, ket: `Total ${rp(total)}` })
    if (u) {
      tambah(u.segera.siswa, { id: `segera|${hari}`, nada: 'warn', icon: 'absensi', halaman: 'keuangan', tab: 'tagihan', judul: `${u.segera.siswa} siswa jatuh tempo dalam 3 hari`, ket: `Total ${rp(u.segera.total)}` })
      tambah(u.belumDibuat.length, { id: `belum|${hari}`, nada: 'info', icon: 'plus', halaman: 'keuangan', tab: 'tagihan', judul: 'Tagihan bulan ini belum dibuat', ket: u.belumDibuat.join(', ') })
    }
    const telat = perpusOk ? pinjam.filter((p) => !p.kembali && p.tempo < hari).length : 0
    tambah(telat, { id: `buku|${hari}`, nada: 'warn', icon: 'induk', halaman: 'perpus', tab: 'aktif', judul: `${telat} buku terlambat dikembalikan`, ket: 'Buka daftar pinjaman' })
    const daftar = boleh('siswa') && !cak.terbatas ? siapDiterima(arsip, siswa).length : 0
    tambah(daftar, { id: `spmb|${hari}`, nada: 'info', icon: 'siswa', halaman: 'siswa', judul: `${daftar} pendaftar diterima belum masuk data siswa`, ket: 'Masukkan dari halaman Peserta Didik' })
    const gagal = boleh('pengaturan') && /gagal/i.test(sk.cloud?.hasilTerakhir ?? '')
    tambah(gagal ? 1 : 0, { id: `cadangan|${hari}`, nada: 'bad', icon: 'upload', halaman: 'pengaturan', judul: 'Cadangan otomatis gagal', ket: sk.cloud?.hasilTerakhir ?? '' })
    return out
  }, [ajuan, sesi, sk, hari, absensi, arsip, orang, pegawai, absenOk, pegawaiOk, cak, u, pinjam, siswa]) // eslint-disable-line react-hooks/exhaustive-deps
  const items = semua.filter((n) => !(n.kabar && n.n <= (tutup[n.id] ?? 0)))
  const jumlah = items.reduce((a, n) => a + (n.id.startsWith(TUNGGAK) ? n.n : 1), 0)

  // Yang baru melayang di pojok kanan bawah. Ditunda sebentar supaya pengisian absensi yang beruntun menjadi satu notifikasi.
  const aktifRef = useRef(aktif); aktifRef.current = aktif
  const tanda = semua.map((n) => `${n.id}:${n.n}`).join()
  useEffect(() => {
    const t = setTimeout(() => {
      const lama = ingat.baca(kunci), baru = yangBaru(items, lama.lihat).filter((n) => !(n.halaman === aktifRef.current && n.halaman.startsWith('absensi')))
      ingat.tulis(kunci, { ...lama, lihat: catat(semua) })
      if (!baru.length) return
      setMuncul((m) => [...new Set([...baru.map((n) => n.id), ...m])])
      if (suaraNyala()) dering()
      if (!document.hasFocus()) keLayar(baru[0].judul, baru.length > 1 ? `${baru[0].ket}\nDan ${baru.length - 1} notifikasi lain.` : baru[0].ket, () => lihat(baru[0]))
    }, 1500)
    return () => clearTimeout(t)
  }, [tanda, kunci]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!buka) return
    const f = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !kotak.current?.contains(e.target as Node)) setBuka(false) }
    document.addEventListener('mousedown', f); document.addEventListener('keydown', f)
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('keydown', f) }
  }, [buka])

  const sembunyi = (n: Notif) => setMuncul((m) => m.filter((i) => i !== n.id))
  const baca = (n: Notif) => {
    sembunyi(n)
    if (!n.kabar) return
    const t = { ...Object.fromEntries(semua.filter((x) => tutup[x.id]).map((x) => [x.id, tutup[x.id]])), [n.id]: n.n }
    setTutup(t); ingat.tulis(kunci, { ...ingat.baca(kunci), tutup: t })
  }
  const lihat = (n: Notif) => {
    sembunyi(n); setBuka(false)
    if (n.ajuan) return setPeriksa(n.ajuan)
    nav.open(n.halaman); if (n.tab) keTab(n.halaman, n.tab)
  }
  const tombol = (n: Notif) => n.ajuan && <span className="nt-aksi">
    {n.ajuan.jenis === 'Cuti' && <Btn kind="primary" onClick={() => void putuskan(n.ajuan!, 'disetujui', '')}>Setujui</Btn>}
    <Btn onClick={() => lihat(n)}>Periksa</Btn>
  </span>
  const layang = buka ? [] : muncul.flatMap((id) => items.find((n) => n.id === id) ?? []), tampil = layang.slice(0, innerWidth <= 700 ? 1 : 3)

  return (
    <div className="notif" ref={kotak}>
      <button className="icon-btn light" onClick={() => { setBuka((x) => !x); setMuncul([]) }} aria-expanded={buka} aria-label={jumlah ? `Notifikasi, ${jumlah} hal perlu perhatian` : 'Notifikasi'} title="Notifikasi"><Icon name="bell" />{jumlah > 0 && <i>{jumlah > 99 ? '99+' : jumlah}</i>}</button>
      {buka && (
        <div className="notif-panel" role="dialog" aria-label="Notifikasi">
          <header><b>Notifikasi</b><span>{fmtTanggal(hari)}</span><button className="icon-btn" onClick={() => setBuka(false)} aria-label="Tutup notifikasi"><Icon name="close" size={16} /></button></header>
          <div className="notif-isi">
            {items.filter((n) => !n.id.startsWith(TUNGGAK)).map((n) => (
              <div key={n.id} className={`notif-b ${n.nada}`}>
                <button type="button" className="nt-buka" onClick={() => lihat(n)}><Icon name={n.icon} size={16} /><span><b>{n.judul}</b><small>{n.ket}</small></span></button>
                {tombol(n)}
                {n.kabar && <button type="button" className="icon-btn" title="Tandai sudah dibaca" aria-label={`Tandai sudah dibaca: ${n.judul}`} onClick={() => baca(n)}><Icon name="cek" size={15} /></button>}
              </div>
            ))}
            {tunggak.length > 0 && (
              <section className="bad">
                <h5><Icon name="uang" size={16} />{tunggak.length} siswa belum membayar<b>{rp(total)}</b></h5>
                {tunggak.slice(0, 5).map((t) => {
                  const akhir = t.item.map((i) => i.diingatkan).filter(Boolean).sort().pop()
                  return (
                    <div className="notif-org" key={t.siswaId}>
                      <span><b>{orang.get(t.siswaId)!.nama}</b><small>{[kelas.get(t.siswaId), `${t.item.length} tagihan`, `terlambat ${t.hariTerlambat} hari`].filter(Boolean).join(' · ')}</small>{akhir && <small>Diingatkan {fmtTanggal(akhir)}</small>}</span>
                      <span className="r"><b>{rp(t.total)}</b><Btn onClick={() => void kirimPengingat(t.siswaId)}>WhatsApp</Btn></span>
                    </div>
                  )
                })}
                <button className="notif-lagi" onClick={() => { setBuka(false); nav.open('keuangan'); keTab('keuangan', 'tunggak') }}>Lihat semua tunggakan</button>
              </section>
            )}
            {!jumlah && <p className="notif-kosong"><Icon name="cek" size={22} />Tidak ada yang perlu ditindaklanjuti hari ini.</p>}
          </div>
          <footer className="nt-atur">
            <label><input type="checkbox" checked={suara} onChange={(e) => { setSuara(e.target.checked); try { localStorage.setItem(SUARA, e.target.checked ? 'nyala' : 'mati') } catch { /* diblokir */ } if (e.target.checked) dering() }} />Suara</label>
            {izin === 'default' ? <Btn onClick={() => void NOTIF!.requestPermission().then((i) => { setIzin(i); keLayar('Notifikasi Jejak Tumbuh aktif', 'Kabar baru akan muncul di perangkat ini.') })}>Izinkan notifikasi perangkat</Btn> : <span>{izin === 'granted' ? 'Notifikasi perangkat aktif' : 'Notifikasi perangkat diblokir atau tidak tersedia di sini'}</span>}
          </footer>
        </div>
      )}
      {createPortal(<div className="nt-layang no-print" role="status">
        {layang.length > tampil.length && <button type="button" className="nt-lagi" onClick={() => { setMuncul([]); setBuka(true) }}>{layang.length - tampil.length} notifikasi lain</button>}
        {tampil.map((n) => (
          <div key={n.id} className={`nt-kartu ${n.nada}`}>
            <span className="nt-ikon"><Icon name={n.icon} size={20} /></span>
            <button type="button" className="nt-buka" onClick={() => lihat(n)}><b>{n.judul}</b><small>{n.ket}</small></button>
            <button type="button" className="icon-btn" aria-label={`Tutup: ${n.judul}`} onClick={() => baca(n)}><Icon name="close" size={16} /></button>
            {tombol(n)}
            {/* Ajuan menunggu diputuskan atau ditutup; yang lain hilang sendiri dan tetap ada di lonceng. */}
            {!n.ajuan && <i className="nt-sisa" onAnimationEnd={() => sembunyi(n)} />}
          </div>
        ))}
      </div>, document.body)}
      {periksa && createPortal(<Periksa x={periksa} onClose={() => setPeriksa(undefined)} />, document.body)}
    </div>
  )
}
