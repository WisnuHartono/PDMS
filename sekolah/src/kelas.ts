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
let tujuan: { p: PageId; tab: string } | null = null
export const keTab = (p: PageId, tab: string) => { tujuan = { p, tab }; window.dispatchEvent(new Event('simas-tab')) }
export function useTab<T extends string>(p: PageId, awal: T) {
  const s = useState<T>(() => (tujuan?.p === p ? (tujuan.tab as T) : awal))
  const set = s[1]
  useEffect(() => {
    const f = () => { if (tujuan?.p === p) { set(tujuan.tab as T); tujuan = null } }
    f()
    window.addEventListener('simas-tab', f)
    return () => window.removeEventListener('simas-tab', f)
  }, [p, set])
  return s
}
