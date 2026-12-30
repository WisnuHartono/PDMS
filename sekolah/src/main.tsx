import './hp' // paling awal: modul lain memeriksa Notification dan NDEFReader saat dimuat
import { StrictMode, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import App from './App'
import { lupakanToken } from './cloud'
import { EncryptedBackend, IndexedDbBackend } from './db'
import { GerbangLisensi, lisensiOtomatis, segarkanLisensi, useLisensi } from './pages/Lisensi'
import { Masuk, Pasang, type Gabungan } from './pages/Login'
import { alamatLengkap } from './print'
import { simpanSampul } from './pages/LoginSuasana'
import { seedDemo } from './seed'
import { adaAkun, batalkanGabungTunda, kebijakan, selesaiGabung, type Sesi } from './security/akun'
import { lupakanSesi, pulihkanSesi, simpanSesi } from './security/lanjutSesi'
import { pasangIdle, setSesi } from './security/sesi'
import { ambilDariCloud } from './sinkron'
import { DEFAULT_SEKOLAH, getState, initStore, put, tutupStore } from './store'
import './styles.css'

/** Buka data terenkripsi dengan kunci dari sesi login, lalu tampilkan aplikasi. */
async function bukaData(s: Sesi, demo = false, gabung?: Gabungan) {
  await initStore(new EncryptedBackend(new IndexedDbBackend(), s.dek))
  if (gabung) {
    await put('sekolah', { ...DEFAULT_SEKOLAH, cloud: gabung.c })
    await ambilDariCloud(gabung.c, gabung)
    await selesaiGabung()
    await segarkanLisensi()
  } else if (demo) await seedDemo()
  else if (!getState().sekolah.length) await put('sekolah', DEFAULT_SEKOLAH)
  const sekolah = getState().sekolah[0]
  if (sekolah) simpanSampul({ ...sekolah, alamat: alamatLengkap(sekolah) })
  setSesi(s)
  await simpanSesi(s).catch(() => undefined) // tanpa ini tetap jalan, hanya perlu masuk lagi setelah disegarkan
  pasangIdle((await kebijakan()).idleMenit)
}

/** Biasanya hanya sekejap. Bila penyimpanan browser tidak menjawab, beri tahu alih-alih layar kosong. */
function Menyiapkan() {
  const [lama, setLama] = useState(false)
  useEffect(() => { const t = setTimeout(() => setLama(true), 8000); return () => clearTimeout(t) }, [])
  return <div className="welcome">{lama && <div className="welcome-card" role="status"><h1>Data belum terbuka</h1><p>Penyimpanan browser tidak menjawab. Tutup tab Jejak Tumbuh lain, matikan mode samaran, lalu muat ulang.</p><button className="btn btn-primary" onClick={() => location.reload()}>Muat ulang</button></div>}</div>
}

function Root() {
  const [tahap, setTahap] = useState<'muat' | 'pasang' | 'masuk' | 'app'>('muat')
  const [galat, setGalat] = useState('')
  useEffect(() => {
    const awal = () => batalkanGabungTunda().then(adaAkun).then(async (ada) => {
      const s = ada ? await pulihkanSesi() : undefined
      if (s) try { await bukaData(s); return setTahap('app') } catch { lupakanSesi(); await tutupStore() }
      setTahap(ada ? 'masuk' : 'pasang')
    }).catch((e) => setGalat(String(e)))
    // Tampilan dilepas dulu, baru datanya dibuang
    const ulang = () => {
      flushSync(() => { setGabung(undefined); setGalat(''); setTahap('muat') })
      lupakanToken()
      void tutupStore().then(awal)
    }
    void awal()
    lisensiOtomatis().catch(() => undefined) // belum ada data bersama: tetap masa percobaan
    window.addEventListener('simas-keluar', ulang)
    return () => window.removeEventListener('simas-keluar', ulang)
  }, [])
  const lisensi = useLisensi()
  const [gabung, setGabung] = useState<Gabungan>()
  const lanjut = (s: Sesi, demo?: boolean) => bukaData(s, demo, gabung).then(() => setTahap('app')).catch((e) => setGalat(`Gagal membuka data: ${e}`))
  if (galat) return <div className="welcome"><div className="welcome-card"><h1>Terjadi kesalahan</h1><p>{galat}</p></div></div>
  if (lisensi?.mode === 'habis') return <GerbangLisensi status={lisensi} />
  if (tahap === 'muat' || !lisensi) return <Menyiapkan />
  if (tahap === 'pasang') return <Pasang onSelesai={(s, demo) => lanjut(s, demo)} onGabung={(g) => { setGabung(g); setTahap('masuk') }} />
  if (tahap === 'masuk') return <Masuk onMasuk={(s) => lanjut(s)} />
  return <App />
}

createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>)
