import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { EncryptedBackend, IndexedDbBackend } from './db'
import { GerbangLisensi, useLisensi } from './pages/Lisensi'
import { Masuk, Pasang, type Gabungan } from './pages/Login'
import { alamatLengkap } from './print'
import { simpanSampul } from './pages/LoginSuasana'
import { seedDemo } from './seed'
import { adaAkun, batalkanGabungTunda, kebijakan, selesaiGabung, type Sesi } from './security/akun'
import { pasangIdle, setSesi } from './security/sesi'
import { ambilDariCloud } from './sinkron'
import { DEFAULT_SEKOLAH, getState, initStore, put } from './store'
import './styles.css'

/** Buka data terenkripsi dengan kunci dari sesi login, lalu tampilkan aplikasi. */
async function bukaData(s: Sesi, demo = false, gabung?: Gabungan) {
  await initStore(new EncryptedBackend(new IndexedDbBackend(), s.dek))
  if (gabung) {
    await put('sekolah', { ...DEFAULT_SEKOLAH, cloud: gabung.c })
    await ambilDariCloud(gabung.c, gabung)
    await selesaiGabung()
  } else if (demo) await seedDemo()
  else if (!getState().sekolah.length) await put('sekolah', DEFAULT_SEKOLAH)
  const sekolah = getState().sekolah[0]
  if (sekolah) simpanSampul({ ...sekolah, alamat: alamatLengkap(sekolah) })
  setSesi(s)
  pasangIdle((await kebijakan()).idleMenit)
}

function Root() {
  const [tahap, setTahap] = useState<'muat' | 'pasang' | 'masuk' | 'app'>('muat')
  const [galat, setGalat] = useState('')
  useEffect(() => {
    batalkanGabungTunda().then(adaAkun).then((ada) => setTahap(ada ? 'masuk' : 'pasang')).catch((e) => setGalat(String(e)))
  }, [])
  const lisensi = useLisensi()
  const [gabung, setGabung] = useState<Gabungan>()
  const lanjut = (s: Sesi, demo?: boolean) => bukaData(s, demo, gabung).then(() => setTahap('app')).catch((e) => setGalat(`Gagal membuka data: ${e}`))
  if (galat) return <div className="welcome"><div className="welcome-card"><h1>Terjadi kesalahan</h1><p>{galat}</p></div></div>
  if (lisensi?.mode === 'habis') return <GerbangLisensi status={lisensi} />
  if (tahap === 'muat' || !lisensi) return <div className="welcome" />
  if (tahap === 'pasang') return <Pasang onSelesai={(s, demo) => lanjut(s, demo)} onGabung={(g) => { setGabung(g); setTahap('masuk') }} />
  if (tahap === 'masuk') return <Masuk onMasuk={(s) => lanjut(s)} />
  return <App />
}

createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>)
