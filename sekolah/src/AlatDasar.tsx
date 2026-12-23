// Potongan yang dipakai bersama oleh semua Alat Bantu.
import { useMemo, useState, type ReactNode } from 'react'
import { useCakupan } from './security/cakupan'
import { useCol, useSekolah } from './store'
import type { Rombel, Siswa } from './types'
import { Card, Empty, Field, toast } from './ui'

export const potong = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))
export const batas = (v: string, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number(v)) || min))
export async function salin(teks: string, apa = 'Teks') {
  try { await navigator.clipboard.writeText(teks) } catch {
    const t = document.createElement('textarea'); t.value = teks; document.body.append(t); t.select()
    const ok = document.execCommand('copy'); t.remove()
    if (!ok) return toast('Tidak bisa menyalin otomatis di perangkat ini.')
  }
  toast(`${apa} disalin.`)
}

/** Kelas tahun ajaran aktif dan anggotanya, sesuai hak akun yang masuk. */
export function useKelas() {
  const { tahunAjaranAktif: ta } = useSekolah(), rombel = useCol('rombel'), siswa = useCol('siswa'), cak = useCakupan()
  return useMemo(() => {
    const kelas = rombel.filter((r) => r.tahunAjaran === ta && cak.rombel(r)).sort((a, b) => a.nama.localeCompare(b.nama, 'id', { numeric: true }))
    const peta = new Map(siswa.map((s) => [s.id, s]))
    const anggota = (r?: Rombel) => (r?.siswaIds ?? []).map((id) => peta.get(id)).filter((s): s is Siswa => !!s && cak.siswa(s.id)).sort((a, b) => a.nama.localeCompare(b.nama))
    return { kelas, anggota, peta }
  }, [rombel, siswa, ta, cak])
}
export function usePilihKelas() {
  const k = useKelas(), [id, setId] = useState('')
  const r = k.kelas.find((x) => x.id === id) ?? k.kelas[0]
  return { ...k, r, isi: useMemo(() => k.anggota(r), [k, r]), pilih: <Field label="Kelas"><select value={r?.id ?? ''} onChange={(e) => setId(e.target.value)}>{k.kelas.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select></Field> }
}
export const Kosong = () => <Empty>Belum ada siswa di kelas ini.</Empty>
export const Centang = ({ v, set, children }: { v: boolean; set: (v: boolean) => void; children: ReactNode }) => <label className="al-centang"><input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} />{children}</label>
export const Atur = ({ children, aksi }: { children: ReactNode; aksi?: ReactNode }) => <Card title="Pengaturan"><div className="form-grid">{children}</div>{aksi && <div className="al-aksi">{aksi}</div>}</Card>
