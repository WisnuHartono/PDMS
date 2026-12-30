// Cakupan data guru dan wali kelas: kelas yang diwalikan serta kelas dan mata pelajaran yang diampu (menu Kelas / Rombel → Pembelajaran).
// Pembatasan berlaku di tampilan aplikasi; data tetap satu basis data terenkripsi per perangkat.
import { useMemo } from 'react'
import { useCol, useSekolah } from '../store'
import type { Rombel } from '../types'
import type { Peran, Sesi } from './akun'
import { useSesi } from './sesi'

export const peranTerbatas = (p: Pick<Peran, 'id' | 'terbatas'>) => p.id !== 'admin' && (p.terbatas ?? (p.id === 'wali' || p.id === 'guru'))

export interface Cakupan {
  terbatas: boolean
  /** Alasan bila tidak ada satu pun kelas yang boleh dibuka. */
  alasan: string
  wali: (r: Rombel) => boolean
  rombel: (r: Rombel) => boolean
  mapel: (r: Rombel, mapelId: string) => boolean
  siswa: (id: string) => boolean
}
const YA = () => true
const SEMUA: Cakupan = { terbatas: false, alasan: '', wali: YA, rombel: YA, mapel: YA, siswa: YA }

export function cakupanDari(sesi: Pick<Sesi, 'akun' | 'peran'> | null, rombel: Rombel[], ta: string): Cakupan {
  if (sesi && !peranTerbatas(sesi.peran)) return SEMUA
  const pid = sesi?.akun.pegawaiId
  const wali = (r: Rombel) => !!pid && r.waliKelasId === pid
  // Kelas rangkap: pembelajaran hanya diisi pada rombel induk.
  const ajar = (r: Rombel) => (r.indukId ? rombel.find((x) => x.id === r.indukId) ?? r : r).pembelajaran ?? []
  const mapel = (r: Rombel, m: string) => wali(r) || (!!pid && ajar(r).some((p) => p.mapelId === m && p.guruId === pid))
  const bolehRombel = (r: Rombel) => wali(r) || (!!pid && ajar(r).some((p) => p.guruId === pid))
  const kelas = rombel.filter((r) => r.tahunAjaran === ta && bolehRombel(r))
  const ids = new Set(kelas.flatMap((r) => r.siswaIds))
  return {
    terbatas: true, wali, rombel: bolehRombel, mapel, siswa: (id) => ids.has(id),
    alasan: !pid ? 'Akun Anda belum dihubungkan ke data guru. Minta Administrator menghubungkannya di menu Akun & Keamanan.'
      : !kelas.length ? 'Anda belum ditetapkan sebagai wali kelas atau guru pengampu pada tahun ajaran ini. Minta operator mengisinya di menu Kelas / Rombel.' : '',
  }
}

export function useCakupan() {
  const sesi = useSesi(), rombel = useCol('rombel'), ta = useSekolah().tahunAjaranAktif
  // sesi.akun ikut dipantau: akun yang baru dihubungkan ke data guru langsung berlaku
  return useMemo(() => cakupanDari(sesi, rombel, ta), [sesi, sesi?.akun.pegawaiId, rombel, ta]) // eslint-disable-line react-hooks/exhaustive-deps
}
