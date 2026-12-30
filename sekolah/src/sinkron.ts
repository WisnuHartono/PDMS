// Data bersama: setiap perangkat menyimpan data lokal lebih dulu (IndexedDB), lalu menggabungkannya dengan satu berkas
// terenkripsi di cloud. Penggabungan per isian (lihat gabung.ts), sehingga beberapa orang bisa bekerja bersamaan.
import { useSyncExternalStore } from 'react'
import { aktifkanAkses, cariBerkas, folderSiap, googleTerhubung, timpa, unduh } from './cloud'
import { lebihBaru, lisensiBersama, terimaLisensi, type LisensiBersama } from './lisensi'
import { akunTerkini, eksporAkun, gabungAkun, pantauAkun, type PaketAkun } from './security/akun'
import { getSesi, keluar, setSesi } from './security/sesi'
import { bukaPaket, eksporSinkron, gabungkan, gantiSemua, getState, menangkan, subscribe, type Paket } from './store'
import type { CloudSetting } from './types'

export const NAMA_SINKRON = 'sinkron-simas.simas.json'
export type Fase = 'mati' | 'siap' | 'jalan' | 'offline' | 'tunda' | 'konflik' | 'gagal'
export interface StatusSinkron { fase: Fase; pesan: string; kotor: number; terakhir?: string }

const K = { kotor: 'simas.sync.kotor', remote: 'simas.sync.remote', terakhir: 'simas.sync.terakhir' }
const baca = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const tulis = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } catch { /* abaikan */ } }

let status: StatusSinkron = { fase: 'mati', pesan: 'Sinkronisasi mati', kotor: Number(baca(K.kotor)) || 0, terakhir: baca(K.terakhir) ?? undefined }
const ls = new Set<() => void>()
const setStatus = (p: Partial<StatusSinkron>) => { status = { ...status, ...p }; ls.forEach((f) => f()) }
export const useStatusSinkron = () => useSyncExternalStore((f) => { ls.add(f); return () => ls.delete(f) }, () => status)

let versi = 0 // bertambah setiap ada perubahan data
let abaikan = 0
let sibuk = false
/** Bandingkan isi cloud walau waktunya tidak berubah: pada awal sesi dan setelah mengunggah (perangkat lain mungkin mengunggah bersamaan). */
let perluPeriksa = true
let perluAktif = true

const online = () => typeof navigator === 'undefined' || navigator.onLine !== false
const kosong = () => { const s = getState(); return !s.siswa.length && !s.pegawai.length && !s.rombel.length && !s.arsip.length }
const siap = (c?: CloudSetting): c is CloudSetting => !!c?.sinkron && c.tujuan !== 'lokal' && (c.sandiOto?.length ?? 0) >= 12

function tandaiKotor() {
  versi++
  tulis(K.kotor, String(Date.now()))
  setStatus({ kotor: Number(baca(K.kotor)) || 1 })
}

/** Lupakan hubungan dengan berkas cloud (lokasi diganti atau data perangkat ini dikosongkan). */
export function lupakanCloud() {
  for (const k of Object.values(K)) tulis(k, null)
  perluPeriksa = perluAktif = true
  setStatus({ kotor: 0, terakhir: undefined })
}
const tenang = async <T,>(f: () => Promise<T>) => { abaikan++; try { return await f() } finally { abaikan-- } }
const selesai = (pesan: string, waktu?: string) => {
  const now = new Date().toISOString()
  if (waktu) tulis(K.remote, waktu)
  tulis(K.terakhir, now)
  setStatus({ fase: 'siap', pesan, terakhir: now })
}
const bersihkan = (v: number) => { if (v === versi) { tulis(K.kotor, null); setStatus({ kotor: 0 }) } }
/** Hak akses yang diubah atau akun yang dinonaktifkan dari perangkat lain langsung berlaku di sini. */
async function segarkanSesi() {
  const s = getSesi()
  if (!s) return
  const n = await akunTerkini(s.akun.id)
  if (!n) return void keluar('Keluar: akun dihapus atau dinonaktifkan Administrator')
  if (n.akun.ubah === s.akun.ubah && JSON.stringify(n.peran) === JSON.stringify(s.peran)) return
  setSesi({ ...s, akun: n.akun, peran: n.peran })
}
async function ambilPaket(c: CloudSetting) {
  const r = await cariBerkas(c, NAMA_SINKRON)
  if (!r) throw new Error('Belum ada data bersama di lokasi ini.')
  const isi = await unduh(c, r), lisensi = lisensiDi(isi)
  await terimaLisensi(lisensi)
  return { waktu: r.waktu, paket: await bukaPaket(isi, c.sandiOto), lisensi }
}
const lisensiDi = (isi: string): LisensiBersama | undefined => JSON.parse(isi)?.lisensi
/** Ambil hanya lisensinya; tidak perlu kata sandi enkripsi, jadi bisa sebelum login. */
export async function ambilLisensi(c: CloudSetting) {
  const r = await cariBerkas(c, NAMA_SINKRON)
  const l = r && lisensiDi(await unduh(c, r))
  if (!l) throw new Error('Belum ada lisensi di data bersama ini. Aktifkan lisensi di perangkat utama, lalu tunggu statusnya Tersinkron.')
  await terimaLisensi(l)
}
/** Setelah serial diaktifkan: putaran berikutnya membandingkan isi cloud dan mengirim lisensinya. */
export const bagikanLisensi = () => { perluPeriksa = true }
/** Baca data bersama untuk perangkat baru (belum mengubah apa pun). */
export const bacaBersama = ambilPaket

/** Ganti isi perangkat ini dengan data cloud. */
export async function ambilDariCloud(c: CloudSetting, siapPakai?: { waktu?: string; paket: Paket }) {
  const { waktu, paket } = siapPakai ?? await ambilPaket(c)
  await tenang(() => gantiSemua({ ...paket, jejak: paket.jejak ?? {} }))
  await gabungAkun(paket.akun as PaketAkun | undefined)
  tulis(K.kotor, null); setStatus({ kotor: 0 })
  selesai('Data diperbarui dari cloud', waktu)
  await segarkanSesi()
}
async function kirim(c: CloudSetting) {
  const v = versi
  await timpa(c, NAMA_SINKRON, await eksporSinkron(c.sandiOto!, await eksporAkun(), await lisensiBersama()), 'application/json')
  const r = await cariBerkas(c, NAMA_SINKRON)
  perluPeriksa = true
  bersihkan(v)
  selesai('Tersinkron', r?.waktu)
}
/** Jadikan data perangkat ini yang berlaku: perangkat lain mengikuti, data yang hanya ada di cloud dihapus. */
export async function timpaCloud(c: CloudSetting) {
  // Isi cloud yang tidak terbaca (mis. sandi lama) tetap boleh ditimpa: itu yang diminta pengguna.
  const lama = await ambilPaket(c).catch(() => undefined)
  await menangkan(lama?.paket.data ?? {})
  await kirim(c)
}
/** Gabungkan isi cloud dengan perangkat ini, lalu kirim hasilnya bila cloud belum memilikinya. */
export async function gabungCloud(c: CloudSetting) {
  const v = versi
  const { waktu, paket, lisensi } = await ambilPaket(c)
  const r = await tenang(() => gabungkan(paket))
  const akunBeda = await gabungAkun(paket.akun as PaketAkun | undefined)
  perluPeriksa = false
  if (r.bedaCloud || akunBeda || !paket.jejak || await lebihBaru(await lisensiBersama(), lisensi)) await kirim(c)
  else { bersihkan(v); selesai(r.ubahLokal.length ? 'Perubahan dari perangkat lain diterima' : 'Tersinkron', waktu) }
  await segarkanSesi()
}

/** Satu putaran: gabungkan bila cloud berubah, unggah bila perangkat ini berubah. */
export async function sinkronSekarang(cfg: CloudSetting | undefined) {
  const c = cfg
  if (!siap(c)) return setStatus({ fase: 'mati', pesan: cfg?.sinkron ? 'Lengkapi kata sandi (min. 12 karakter) dan tujuan cloud' : 'Sinkronisasi mati' })
  if (sibuk) return
  if (!online()) return setStatus({ fase: 'offline', pesan: status.kotor ? 'Offline: perubahan tersimpan lokal, diunggah saat online' : 'Offline: data tersimpan lokal' })
  if (c.tujuan === 'gdrive' && !googleTerhubung()) return setStatus({ fase: 'tunda', pesan: 'Sambungkan ulang Google Drive (izin berakhir)' })
  if (c.tujuan === 'folder' && !(await folderSiap(c))) return setStatus({ fase: 'tunda', pesan: 'Izinkan akses ke folder tujuan (izin browser berakhir)' })
  sibuk = true
  setStatus({ fase: 'jalan', pesan: 'Menyinkronkan…' })
  try {
    if (perluAktif) { await aktifkanAkses(c); perluAktif = false }
    const remote = await cariBerkas(c, NAMA_SINKRON)
    const tercatat = baca(K.remote)
    if (!remote) return await kirim(c)
    if (!tercatat) {
      if (kosong()) return await ambilDariCloud(c)
      return setStatus({ fase: 'konflik', pesan: 'Lokasi ini sudah berisi data. Pilih cara menyatukannya dengan data perangkat ini.' })
    }
    if (remote.waktu !== tercatat || perluPeriksa) return await gabungCloud(c)
    if (baca(K.kotor)) await kirim(c)
    else setStatus({ fase: 'siap', pesan: 'Tersinkron', terakhir: status.terakhir })
  } catch (e) {
    setStatus({ fase: 'gagal', pesan: (e as Error).message })
  } finally { sibuk = false }
}

/** Mulai pemantauan: perubahan data → unggah setelah jeda; kembali online → unggah; periksa cloud setiap menit. */
export function mulaiSinkron(ambilCloud: () => CloudSetting | undefined): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  const jadwal = (ms: number) => { clearTimeout(timer); timer = setTimeout(() => void sinkronSekarang(ambilCloud()), ms) }
  const unsub = subscribe(() => { if (abaikan || !siap(ambilCloud())) return; tandaiKotor(); jadwal(8000) })
  pantauAkun(() => { if (siap(ambilCloud())) { tandaiKotor(); jadwal(8000) } })
  const on = () => void sinkronSekarang(ambilCloud())
  const off = () => { if (siap(ambilCloud())) setStatus({ fase: 'offline', pesan: status.kotor ? 'Offline: perubahan tersimpan lokal, diunggah saat online' : 'Offline: data tersimpan lokal' }) }
  window.addEventListener('online', on); window.addEventListener('offline', off)
  const tiap = setInterval(on, 60 * 1000)
  const awal = setTimeout(on, 2500)
  return () => { unsub(); pantauAkun(() => undefined); clearTimeout(timer); clearTimeout(awal); clearInterval(tiap); window.removeEventListener('online', on); window.removeEventListener('offline', off) }
}

export const ubahStatus = setStatus
