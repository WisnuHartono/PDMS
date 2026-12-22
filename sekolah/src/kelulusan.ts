// Perhitungan nilai kelulusan dari nilai rapor yang tersimpan. Isian ujian, nilai pengganti, dan nomor disimpan dalam satu arsip per kelas.
import { cocokAgama } from './agama'
import { getKurikulum } from './curricula'
import type { Arsip, LembarNilai, Mapel, Rombel, Siswa } from './types'

export const REG_LULUS = '_kelulusan'
export interface SemesterLulus { kunci: string; ta: string; sem: 1 | 2; kelas: string }
export interface NilaiMapelLulus { mapel: Mapel; sem: (number | undefined)[]; rapor?: number; ujian?: number; akhir?: number }

const rata = (a: (number | undefined)[]) => { const v = a.filter((x): x is number => x !== undefined); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : undefined }
const dua = (n?: number) => (n === undefined ? undefined : Math.round((n + Number.EPSILON) * 100) / 100)
const angka = (v: unknown) => { const n = Number(String(v ?? '').replace(',', '.')); return String(v ?? '').trim() === '' || !Number.isFinite(n) ? undefined : Math.min(100, Math.max(0, n)) }

/** Semester pada jenjang kelas `r` yang memiliki nilai bagi anggotanya, urut waktu. */
export function semesterLulus(r: Rombel, siswa: Siswa[], nilai: LembarNilai[], rombel: Rombel[]): SemesterLulus[] {
  const kelas = new Map(rombel.filter((x) => x.jenjang === r.jenjang && x.tahunAjaran <= r.tahunAjaran).map((x) => [x.id, x])), ada = new Map<string, SemesterLulus>()
  for (const n of nilai) {
    const k = kelas.get(n.rombelId)
    if (k && !getKurikulum(k.kurikulumId).naratif && siswa.some((s) => n.data[s.id])) ada.set(`${n.tahunAjaran}|${n.semester}`, { kunci: `${n.tahunAjaran}|${n.semester}`, ta: n.tahunAjaran, sem: n.semester, kelas: k.tingkat })
  }
  return [...ada.values()].sort((a, b) => a.kunci.localeCompare(b.kunci))
}

/** Nilai semua mata pelajaran satu siswa. `bobot` = persen nilai rapor; sisanya nilai ujian. Tanpa nilai ujian, nilai akhir = rata-rata rapor. */
export function nilaiLulus(s: Siswa, sem: SemesterLulus[], nilai: LembarNilai[], rombel: Map<string, Rombel>, mapel: Mapel[], isian: Arsip['data'], bobot: number): NilaiMapelLulus[] {
  const milik = nilai.filter((n) => n.data[s.id])
  return mapel.filter((m) => cocokAgama(m.nama, s.agama) || milik.some((n) => n.mapelId === m.id)).map((m) => {
    const per = sem.map((x) => {
      const v = milik.filter((n) => n.mapelId === m.id && `${n.tahunAjaran}|${n.semester}` === x.kunci && rombel.has(n.rombelId))
        .map((n) => getKurikulum(rombel.get(n.rombelId)!.kurikulumId).hitung(n.data[s.id], n.tujuan, m.kkm ?? 70).nilai).filter((y): y is number => y !== undefined)
      return v[0]
    })
    const rapor = angka(isian[`r|${s.id}|${m.id}`]) ?? dua(rata(per)), ujian = angka(isian[`u|${s.id}|${m.id}`])
    return { mapel: m, sem: per, rapor, ujian, akhir: dua(rapor === undefined ? ujian : ujian === undefined ? rapor : (rapor * bobot + ujian * (100 - bobot)) / 100) }
  })
}
export const rataLulus = (n: NilaiMapelLulus[]) => dua(rata(n.map((x) => x.akhir)))

/** Tempelan dari Excel mulai pada satu sel: baris ke siswa, kolom ke mata pelajaran. */
export function tempelNilai(teks: string, siswa: string[], mapel: string[], si: number, mi: number, jenis: 'r' | 'u'): Record<string, string> {
  const out: Record<string, string> = {}
  teks.replace(/\r/g, '').replace(/\n$/, '').split('\n').forEach((b, i) => b.split('\t').forEach((v, j) => {
    const s = siswa[si + i], m = mapel[mi + j], n = angka(v)
    if (s && m && (n !== undefined || !v.trim())) out[`${jenis}|${s}|${m}`] = n === undefined ? '' : String(n)
  }))
  return out
}
