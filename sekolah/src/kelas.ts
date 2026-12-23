import { useEffect, useState } from 'react'
import type { Rombel } from './types'
import type { PageId } from './ui'

/** Nama kelas tiap siswa pada satu tahun ajaran; kelas reguler didahulukan dari kelompok tambahan. */
export function petaKelas(rombel: Rombel[], ta: string): Map<string, string> {
  const m = new Map<string, string>()
  const urut = rombel.filter((r) => r.tahunAjaran === ta).sort((a, b) => Number((a.jenis ?? 'Reguler') !== 'Reguler') - Number((b.jenis ?? 'Reguler') !== 'Reguler'))
  for (const r of urut) for (const id of r.siswaIds) if (!m.has(id)) m.set(id, r.nama)
  return m
}

// Membuka halaman langsung pada tab tertentu (mis. dari notifikasi), juga bila halaman itu sedang terbuka.
function saluran(acara: string) {
  let tujuan: { p: PageId; v: string } | null = null
  const ke = (p: PageId, v: string) => { tujuan = { p, v }; window.dispatchEvent(new Event(acara)) }
  function pakai<T extends string>(p: PageId, awal: T) {
    const s = useState<T>(() => (tujuan?.p === p ? (tujuan.v as T) : awal)), set = s[1]
    useEffect(() => {
      const f = () => { if (tujuan?.p === p) { set(tujuan.v as T); tujuan = null } }
      f()
      window.addEventListener(acara, f)
      return () => window.removeEventListener(acara, f)
    }, [p, set])
    return s
  }
  return { ke, pakai }
}
export const { ke: keTab, pakai: useTab } = saluran('simas-tab')
const cari = saluran('simas-cari')
/** Mengisi kotak cari di halaman tujuan (dari pencarian cepat). */
export const keCari = cari.ke
export const useCari = (p: PageId) => cari.pakai<string>(p, '')
