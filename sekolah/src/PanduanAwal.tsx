// Kartu panduan awal di Dashboard: langkah persiapan sekolah dengan tombol ke halamannya.
import { useEffect, useState } from 'react'
import { Icon } from './icons'
import { keTab } from './kelas'
import { langkahAwal } from './langkahAwal'
import { keBuku } from './pages/Administrasi'
import { daftarAkun } from './security/akun'
import { boleh } from './security/sesi'
import { defaultTahunAjaran, useCol, useSekolah } from './store'
import { Btn, Card, useNav } from './ui'

export function useLangkahAwal() {
  const sekolah = useSekolah(), pegawai = useCol('pegawai'), siswa = useCol('siswa'), rombel = useCol('rombel'), arsip = useCol('arsip')
  const [akun, setAkun] = useState<number>()
  useEffect(() => { let hidup = true; daftarAkun().then((a) => { if (hidup) setAkun(a.filter((x) => x.aktif && x.pegawaiId).length) }, () => { if (hidup) setAkun(0) }); return () => { hidup = false } }, [])
  if (akun === undefined) return undefined
  return langkahAwal({ sekolah, pegawai, siswa, rombel, arsip, akun, ta: defaultTahunAjaran(), semester: new Date().getMonth() >= 6 ? 1 : 2 }).filter((l) => boleh(l.page))
}

export function KartuPanduan({ langkah, onSembunyi }: { langkah: ReturnType<typeof useLangkahAwal>; onSembunyi: () => void }) {
  const nav = useNav()
  if (!langkah) return <Card title="Panduan Awal"><p className="muted">Memeriksa…</p></Card>
  const beres = langkah.filter((l) => l.beres).length, kini = langkah.find((l) => !l.beres)?.id
  return (
    <Card title="Panduan Awal" actions={<><span className="muted small">{beres} dari {langkah.length} selesai</span><Btn kind="ghost" onClick={onSembunyi}>Sembunyikan</Btn></>}>
      <div className="pa-bar" role="progressbar" aria-label="Kemajuan persiapan" aria-valuemin={0} aria-valuemax={langkah.length} aria-valuenow={beres}><i style={{ width: `${(100 * beres) / (langkah.length || 1)}%` }} /></div>
      <ol className="pa">{langkah.map((l, i) => (
        <li key={l.id} className={l.beres ? 'beres' : l.id === kini ? 'kini' : ''}>
          <button type="button" onClick={() => { if (l.jadwal) keBuku('guru', 'jadwal'); nav.open(l.page); if (l.tab) keTab(l.page, l.tab) }}>
            <i>{l.beres ? <Icon name="cek" size={14} /> : i + 1}</i><span><b>{l.judul}</b><small>{l.ket}</small></span>{!l.beres && <Icon name="chevR" size={14} />}
          </button>
        </li>))}</ol>
    </Card>
  )
}
