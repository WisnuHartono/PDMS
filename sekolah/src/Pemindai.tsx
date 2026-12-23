// Sumber pindaian: kamera, alat USB/Bluetooth yang mengetik seperti papan ketik (barcode, QR, RFID/NFC), dan NFC di ponsel Android.
import { useEffect, useRef, useState, type RefObject } from 'react'
import { bacaKode } from './bacaKode'
import { Btn } from './ui'

/** Pesan galat kamera beserta tempat memperbaikinya. */
export function pesanKamera(e: { name?: string; message?: string }) {
  if (e.name === 'TanpaKamera') return 'Browser hanya mengizinkan kamera pada alamat https atau aplikasi Windows.'
  if (e.name === 'DilarangHalaman') return 'Halaman tempat Jejak Tumbuh ditampilkan tidak mengizinkan kamera. Buka Jejak Tumbuh langsung di tab browser sendiri.'
  if (e.name === 'NotAllowedError') return /system/i.test(e.message ?? '') ? 'Izin kamera dimatikan di komputer ini. Di Windows, buka Setelan > Privasi & keamanan > Kamera, lalu izinkan aplikasi desktop dan browser memakai kamera.' : 'Izin kamera ditolak. Izinkan kamera lewat ikon di bilah alamat browser, lalu coba lagi.'
  if (e.name === 'NotFoundError') return 'Kamera tidak ditemukan di perangkat ini.'
  if (e.name === 'NotReadableError') return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.'
  if (e.name === 'Terputus') return 'Kamera terputus. Pasang kembali, lalu coba lagi.'
  return `Kamera tidak dapat dipakai: ${e.message ?? 'tidak didukung'}.`
}

const KUNCI = 'simas.kamera'
const ingat = () => { try { return localStorage.getItem(KUNCI) ?? '' } catch { return '' } }
const simpan = (id: string) => { try { if (id) localStorage.setItem(KUNCI, id); else localStorage.removeItem(KUNCI) } catch { /* diblokir */ } }
type Detektor = { detect: (s: HTMLCanvasElement) => Promise<{ rawValue: string }[]> }
type KelasDetektor = { new (o: { formats: string[] }): Detektor; getSupportedFormats: () => Promise<string[]> }
const FORMAT = ['qr_code', 'code_128', 'code_39', 'ean_13']
async function detektorBawaan(): Promise<Detektor | undefined> {
  const K = (globalThis as unknown as { BarcodeDetector?: KelasDetektor }).BarcodeDetector
  try { const ada = await K?.getSupportedFormats(); return K && FORMAT.every((f) => ada!.includes(f)) ? new K({ formats: FORMAT }) : undefined } catch { return undefined }
}
const dilarang = () => (document as unknown as { featurePolicy?: { allowsFeature: (f: string) => boolean } }).featurePolicy?.allowsFeature('camera') === false
async function bukaKamera(id: string) {
  if (!navigator.mediaDevices?.getUserMedia) throw { name: 'TanpaKamera' }
  const ukuran = { width: { ideal: 1280 }, height: { ideal: 720 } }, bebas = { video: { facingMode: { ideal: 'environment' }, ...ukuran } }
  if (!id) return navigator.mediaDevices.getUserMedia(bebas)
  // Kamera yang diingat mungkin sudah dicabut
  return navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: id }, ...ukuran } }).catch((e: Error) => { if (e.name === 'NotAllowedError') throw e; simpan(''); return navigator.mediaDevices.getUserMedia(bebas) })
}

export function Pemindai({ onKode }: { onKode: (k: string) => void }) {
  const vid = useRef<HTMLVideoElement>(null), terakhir = useRef({ k: '', t: 0 }), lintasan = useRef<MediaStreamTrack>()
  const [galat, setGalat] = useState(''), [siap, setSiap] = useState(false), [kena, setKena] = useState(0), [ulang, setUlang] = useState(0)
  const [pilih, setPilih] = useState(ingat), [daftar, setDaftar] = useState<MediaDeviceInfo[]>([]), [cermin, setCermin] = useState(false), [senter, setSenter] = useState<boolean>()
  useEffect(() => {
    let stop = false, stream: MediaStream | undefined
    const kanvas = document.createElement('canvas'), ctx = kanvas.getContext('2d', { willReadFrequently: true })!
    setGalat(''); setSiap(false); setSenter(undefined)
    const gagal = (e: { name?: string; message?: string }) => { if (!stop) setGalat(pesanKamera(e.name === 'NotAllowedError' && dilarang() ? { name: 'DilarangHalaman' } : e)) }
    void (async () => {
      try {
        const det = await detektorBawaan()
        stream = await bukaKamera(pilih)
        const v = vid.current
        if (stop || !v) return stream.getTracks().forEach((t) => t.stop())
        const tr = lintasan.current = stream.getVideoTracks()[0]
        tr.onended = () => gagal({ name: 'Terputus' })
        v.srcObject = stream
        await v.play()
        setCermin(tr.getSettings().facingMode !== 'environment')
        if ((tr.getCapabilities?.() as { torch?: boolean } | undefined)?.torch) setSenter(false)
        setDaftar((await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'))
        setSiap(true)
        while (!stop) {
          if (v.videoWidth) {
            const skala = Math.min(1, 1024 / v.videoWidth)
            kanvas.width = Math.round(v.videoWidth * skala); kanvas.height = Math.round(v.videoHeight * skala)
            ctx.drawImage(v, 0, 0, kanvas.width, kanvas.height)
            const k = det ? (await det.detect(kanvas).catch(() => []))[0]?.rawValue : bacaKode(ctx.getImageData(0, 0, kanvas.width, kanvas.height))
            if (k && !stop) {
              // Kartu yang masih ditahan di depan kamera hanya dihitung sekali
              const kini = Date.now(), baru = k !== terakhir.current.k || kini - terakhir.current.t > 2500
              terakhir.current = { k, t: kini }
              if (baru) { setKena((n) => n + 1); onKode(k) }
            }
          }
          await new Promise((r) => setTimeout(r, 120))
        }
      } catch (e) { gagal(e as Error) }
    })()
    return () => { stop = true; stream?.getTracks().forEach((t) => { t.onended = null; t.stop() }) }
  }, [onKode, pilih, ulang])
  if (galat) return <div className="notice warn pm-galat" role="alert"><span>{galat} Sementara itu, gunakan alat pindai USB atau ketik kodenya.</span><Btn type="button" onClick={() => setUlang(ulang + 1)}>Coba lagi</Btn></div>
  return (
    <div className="pm">
      <div className="pm-layar">
        <video ref={vid} className={cermin ? 'cermin' : ''} muted playsInline />
        {siap ? <div className="pm-bidik" aria-hidden><i /></div> : <span className="pm-tunggu">Menyalakan kamera…</span>}
        {kena > 0 && <div className="pm-kena" key={kena} aria-hidden />}
      </div>
      {siap && (daftar.length > 1 || senter !== undefined) && <div className="pm-alat">
        {daftar.length > 1 && <select aria-label="Pilih kamera" value={lintasan.current?.getSettings().deviceId ?? pilih} onChange={(e) => { simpan(e.target.value); setPilih(e.target.value) }}>{daftar.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Kamera ${i + 1}`}</option>)}</select>}
        {senter !== undefined && <Btn type="button" onClick={() => void lintasan.current?.applyConstraints({ advanced: [{ torch: !senter } as MediaTrackConstraintSet] }).then(() => setSenter(!senter), () => setSenter(undefined))}>{senter ? 'Matikan senter' : 'Nyalakan senter'}</Btn>}
      </div>}
    </div>
  )
}

/** Alat pindai mengetik jauh lebih cepat daripada orang: rata-rata di bawah 40 ms per huruf. */
export const ketikanAlat = (n: number, ms: number) => n >= 4 && ms / (n - 1) < 40
/** Tangkap ketikan alat pindai di mana pun kursornya, kecuali di isian lain. Alat tanpa Enter di akhir juga terbaca. */
export function useAlatPindai(onKode: (k: string) => void, kotak: RefObject<HTMLInputElement>, bersihkan: () => void) {
  const f = useRef({ onKode, bersihkan }); f.current = { onKode, bersihkan }
  useEffect(() => {
    let buf = '', mulai = 0, akhir = 0, jeda: ReturnType<typeof setTimeout> | undefined
    const kirim = (diKotak: boolean) => { const k = buf; buf = ''; if (diKotak) f.current.bersihkan(); f.current.onKode(k) }
    const tekan = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
      const el = e.target as HTMLElement, diKotak = el === kotak.current
      clearTimeout(jeda)
      if (!diKotak && el.closest?.('input:not([data-pindai]), textarea, select, [contenteditable]')) { buf = ''; return }
      if (e.key === 'Enter' || e.key === 'Tab') {
        if (ketikanAlat(buf.length, akhir - mulai) && e.timeStamp - akhir < 100) { e.preventDefault(); e.stopPropagation(); kirim(diKotak) }
        buf = ''
        return
      }
      if (e.key.length !== 1) return
      if (e.timeStamp - akhir > 80) { buf = ''; mulai = e.timeStamp }
      buf += e.key; akhir = e.timeStamp
      jeda = setTimeout(() => { if (buf.length >= 6 && ketikanAlat(buf.length, akhir - mulai)) kirim(diKotak) }, 150)
    }
    window.addEventListener('keydown', tekan, true)
    return () => { clearTimeout(jeda); window.removeEventListener('keydown', tekan, true) }
  }, [kotak])
}

interface PesanNfc { serialNumber?: string; message?: { records: { recordType: string; data?: DataView; encoding?: string }[] } }
type KelasNfc = new () => { scan: (o: { signal: AbortSignal }) => Promise<void>; onreading: ((e: PesanNfc) => void) | null }
const Nfc = () => (globalThis as unknown as { NDEFReader?: KelasNfc }).NDEFReader
/** Browser hanya menyediakan NFC di Chrome Android, pada halaman yang dibuka langsung (tidak di dalam bingkai seperti Google Apps Script). */
export const adaNfc = () => !!Nfc() && window.self === window.top
/** Isi teks Jejak Tumbuh pada kartu bila ada, selain itu nomor seri chip. */
export function kodeNfc(e: PesanNfc): string {
  for (const r of e.message?.records ?? []) if (r.recordType === 'text' && r.data) { const t = new TextDecoder(r.encoding || 'utf-8').decode(r.data); if (/^(SIS|PEG)-/i.test(t)) return t }
  return e.serialNumber ?? ''
}
export function TombolNfc({ onKode }: { onKode: (k: string) => void }) {
  const [st, setSt] = useState<'mati' | 'siap' | string>('mati'), batal = useRef<AbortController>()
  useEffect(() => () => batal.current?.abort(), [])
  if (!adaNfc()) return null
  const mulai = async () => {
    try {
      const r = new (Nfc()!)(); batal.current = new AbortController()
      r.onreading = (e) => { const k = kodeNfc(e); if (k) onKode(k) }
      await r.scan({ signal: batal.current.signal }); setSt('siap')
    } catch (e) { setSt((e as Error).name === 'NotAllowedError' ? 'Izin NFC ditolak. Izinkan NFC di setelan situs browser.' : 'NFC tidak dapat dipakai. Pastikan NFC di ponsel menyala.') }
  }
  return st === 'siap' ? <span className="pill ok">NFC siap, tempelkan kartu di belakang ponsel</span> : <><Btn type="button" onClick={() => void mulai()}>Aktifkan NFC</Btn>{st !== 'mati' && <span className="small bad-t">{st}</span>}</>
}
