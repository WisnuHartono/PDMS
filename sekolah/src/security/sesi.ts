// Sesi login aktif + logout otomatis saat tidak ada aktivitas.
import { useSyncExternalStore } from 'react'
import { logAudit, type Sesi } from './akun'
import { catatAktif, lupakanSesi } from './lanjutSesi'

let sesi: Sesi | null = null
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

export const getSesi = () => sesi
export function setSesi(s: Sesi | null) { sesi = s; emit() }
export function useSesi() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => sesi)
}

/** Mulai lagi dari halaman login. Di dalam bingkai (Google Apps Script), location.reload() hanya menghasilkan halaman kosong, jadi Root yang memulai ulang. */
export function mulaiUlang() {
  if (window.self === window.top) location.reload()
  else window.dispatchEvent(new Event('simas-keluar'))
}

/** Keluar: catat, lalu mulai ulang agar kunci data terhapus dari memori. */
export async function keluar(alasan = 'Keluar') {
  if (sesi) await logAudit(sesi.akun.username, alasan, true).catch(() => undefined)
  sesi = null
  lupakanSesi()
  clearTimeout(timer); pantau?.abort()
  mulaiUlang()
}

let timer: ReturnType<typeof setTimeout> | undefined
let pantau: AbortController | undefined
export function pasangIdle(menit: number) {
  pantau?.abort()
  pantau = new AbortController()
  const { signal } = pantau
  const reset = () => {
    catatAktif()
    clearTimeout(timer)
    timer = setTimeout(() => keluar('Keluar otomatis (tidak ada aktivitas)'), menit * 60_000)
  }
  for (const e of ['mousemove', 'keydown', 'pointerdown', 'wheel', 'touchstart']) window.addEventListener(e, reset, { passive: true, signal })
  reset()
}

/** Persetujuan terbuka untuk semua akun; isinya disaring menurut hak masing-masing. */
// Bank Soal mengikuti hak Penilaian, sehingga jenis akun yang sudah tersimpan langsung mendapatkannya.
export const boleh = (halaman: string) => !!sesi && (halaman === 'persetujuan' || sesi.akun.peranId === 'admin' || sesi.peran.halaman.includes((halaman === 'soal' || halaman === 'lembar' ? 'nilai' : halaman) as never))

/** Hak membuka satu bidang administrasi (Administrator dan peran tanpa batasan bidang: semua). */
export const bolehBidang = (id: string) => boleh('administrasi') && (sesi!.akun.peranId === 'admin' || !sesi!.peran.bidang?.length || sesi!.peran.bidang.includes(id))
