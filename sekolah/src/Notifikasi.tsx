// Lonceng notifikasi: tunggakan pembayaran, tagihan yang segera jatuh tempo, siswa alpa hari ini, dan buku terlambat.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './icons'
import { keTab, petaKelas } from './kelas'
import { daftarTunggakan, linkWa, pesanPengingat, ringkasPengingat, rp, teleponOrtu } from './keuangan'
import { useCakupan } from './security/cakupan'
import { boleh, useSesi } from './security/sesi'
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

const ingat = { baca: (k: string) => { try { return localStorage.getItem(k) } catch { return null } }, tulis: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* penyimpanan diblokir */ } } }
const NOTIF = typeof Notification === 'undefined' ? undefined : Notification

export function Lonceng() {
  const nav = useNav(), sesi = useSesi(), cak = useCakupan(), sk = useSekolah()
  const tagihan = useCol('tagihan'), bayar = useCol('pembayaran'), jenis = useCol('jenisBayar'), siswa = useCol('siswa'), rombel = useCol('rombel'), absensi = useCol('absensi'), pinjam = useCol('pinjam')
  const [hari, setHari] = useState(today()), [buka, setBuka] = useState(false), [izin, setIzin] = useState<string>(NOTIF?.permission ?? 'denied')
  const kotak = useRef<HTMLDivElement>(null)
  useEffect(() => { const t = setInterval(() => setHari(today()), 10 * 60 * 1000); return () => clearInterval(t) }, [])
  const uangOk = boleh('keuangan'), absenOk = boleh('absensiSiswa'), perpusOk = boleh('perpus')

  const u = useMemo(() => (uangOk ? ringkasPengingat(tagihan, bayar, jenis, hari) : undefined), [uangOk, tagihan, bayar, jenis, hari])
  const orang = useMemo(() => new Map(siswa.map((s) => [s.id, s])), [siswa])
  const kelas = useMemo(() => petaKelas(rombel, sk.tahunAjaranAktif), [rombel, sk.tahunAjaranAktif])
  const alpa = absenOk ? absensi.filter((a) => a.jenis === 'siswa' && a.tanggal === hari).flatMap((a) => Object.entries(a.data)).filter(([id, c]) => c.status === 'A' && !c.kabar && orang.has(id) && cak.siswa(id)).length : 0
  const telat = perpusOk ? pinjam.filter((p) => !p.kembali && p.tempo < hari).length : 0
  const tunggak = u?.tunggak.filter((t) => orang.has(t.siswaId)) ?? []
  const total = tunggak.reduce((a, t) => a + t.total, 0)
  const jumlah = tunggak.length + alpa + telat + (u?.segera.siswa ? 1 : 0) + (u?.belumDibuat.length ? 1 : 0)

  // Sekali sehari per akun: panel terbuka sendiri (layar lebar) dan notifikasi desktop muncul bila diizinkan.
  const kunci = `simas.notif.${sesi?.akun.id ?? ''}`
  useEffect(() => {
    if (!tunggak.length || ingat.baca(kunci) === hari) return
    const t = setTimeout(() => {
      ingat.tulis(kunci, hari)
      if (innerWidth >= 900) setBuka(true)
      if (NOTIF?.permission === 'granted') try { new NOTIF('Tunggakan pembayaran sekolah', { body: `${tunggak.length} siswa belum membayar, total ${rp(total)}.` }) } catch { /* tidak didukung perangkat ini */ }
    }, 1500)
    return () => clearTimeout(t)
  }, [hari, kunci, tunggak.length > 0]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!buka) return
    const f = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !kotak.current?.contains(e.target as Node)) setBuka(false) }
    document.addEventListener('mousedown', f); document.addEventListener('keydown', f)
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('keydown', f) }
  }, [buka])
  if (!uangOk && !absenOk && !perpusOk) return null
  const ke = (p: PageId, tab: string) => { setBuka(false); nav.open(p); keTab(p, tab) }

  return (
    <div className="notif" ref={kotak}>
      <button className="icon-btn light" onClick={() => setBuka((x) => !x)} aria-expanded={buka} aria-label={jumlah ? `Notifikasi, ${jumlah} hal perlu perhatian` : 'Notifikasi'} title="Notifikasi"><Icon name="bell" />{jumlah > 0 && <i>{jumlah > 99 ? '99+' : jumlah}</i>}</button>
      {buka && (
        <div className="notif-panel" role="dialog" aria-label="Notifikasi">
          <header><b>Notifikasi</b><span>{fmtTanggal(hari)}</span><button className="icon-btn" onClick={() => setBuka(false)} aria-label="Tutup notifikasi"><Icon name="close" size={16} /></button></header>
          <div className="notif-isi">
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
                <button className="notif-lagi" onClick={() => ke('keuangan', 'tunggak')}>Lihat semua tunggakan</button>
              </section>
            )}
            {!!u?.segera.siswa && <button className="notif-b warn" onClick={() => ke('keuangan', 'tagihan')}><Icon name="absensi" size={16} /><span><b>{u.segera.siswa} siswa jatuh tempo dalam 3 hari</b><small>Total {rp(u.segera.total)}</small></span></button>}
            {!!u?.belumDibuat.length && <button className="notif-b" onClick={() => ke('keuangan', 'tagihan')}><Icon name="plus" size={16} /><span><b>Tagihan bulan ini belum dibuat</b><small>{u.belumDibuat.join(', ')}</small></span></button>}
            {alpa > 0 && <button className="notif-b bad" onClick={() => ke('absensiSiswa', 'alpa')}><Icon name="siswa" size={16} /><span><b>{alpa} siswa alpa hari ini</b><small>Orang tua belum dikabari</small></span></button>}
            {telat > 0 && <button className="notif-b warn" onClick={() => ke('perpus', 'aktif')}><Icon name="induk" size={16} /><span><b>{telat} buku terlambat dikembalikan</b><small>Buka daftar pinjaman</small></span></button>}
            {!jumlah && <p className="notif-kosong"><Icon name="cek" size={22} />Tidak ada yang perlu ditindaklanjuti hari ini.</p>}
          </div>
          {uangOk && izin === 'default' && <footer><span>Tampilkan juga sebagai notifikasi komputer</span><Btn onClick={() => void NOTIF!.requestPermission().then(setIzin)}>Aktifkan</Btn></footer>}
        </div>
      )}
    </div>
  )
}
