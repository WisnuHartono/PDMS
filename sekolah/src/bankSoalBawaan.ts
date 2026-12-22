// Bank soal bawaan: pembaca teks, daftar mapel, dan penyalinan ke bank soal sekolah.
import { AGAMA_SOAL, agamaDari } from './agama'
import { acak } from './alat'
import { MAPEL_DRAF } from './bankRpp'
import { BENTUK, HURUF, pengacak, type Bentuk, type IsiSoal } from './bankSoal'
import { TEKS_SOAL_AGAMA } from './bankSoalAgama'
import { soalMatematika } from './bankSoalMtk'
import { TEKS_SOAL } from './bankSoalTeks'

export interface SoalBawaan { kunciMapel: string; awal: number; akhir: number; materi: string; tp: string; bentuk: Bentuk; level: string; sukar: string; teks: string; jawab: string; salah: string[]; bahas: string }
const POLA_MAPEL: Record<string, RegExp> = { ...Object.fromEntries(Object.entries(MAPEL_DRAF).map(([k, v]) => [k, v[1]])), geo: /geografi/i, sos: /sosiologi/i, bing: /bahasa inggris/i }
const cocokMapel = (kunci: string, nama: string) => { const a = AGAMA_SOAL[kunci], khusus = agamaDari(nama); return a ? khusus === a || (!khusus && /agama/i.test(nama)) : !!POLA_MAPEL[kunci]?.test(nama) }
export const NAMA_SUKAR: Record<string, string> = { M: 'Mudah', S: 'Sedang', K: 'Sukar' }

export function bacaBank(teks: string): SoalBawaan[] {
  let k = '', awal = 0, akhir = 0, materi = '', tp = ''
  return teks.split('\n').flatMap((baris): SoalBawaan[] => {
    const b = baris.trim()
    if (!b) return []
    if (b.startsWith('== ')) { const [m, kls] = b.slice(3).split('|'); const [a, z] = kls.split('-').map(Number); k = m; awal = a; akhir = z ?? a; return [] }
    if (b.startsWith('> ')) { [materi, tp] = b.slice(2).split('|').map((x) => x.trim()); return [] }
    const m = /^([123])([MSK])([ibu]?) (.+)$/.exec(b)
    if (!m) throw new Error(`Bank soal: baris tidak dikenal "${b}"`)
    const [teksSoal, jawab, ...lain] = m[4].split(' | ').map((x) => x.trim())
    const bentuk: Bentuk = m[3] === 'i' ? 'isian' : m[3] === 'b' ? 'bs' : m[3] === 'u' ? 'uraian' : 'pg'
    return [{ kunciMapel: k, awal, akhir, materi, tp, bentuk, level: `L${m[1]}`, sukar: NAMA_SUKAR[m[2]], teks: teksSoal, jawab, salah: bentuk === 'pg' ? lain : [], bahas: bentuk === 'uraian' ? lain[0] ?? '' : '' }]
  })
}
let semua: SoalBawaan[] | undefined
export const bankBawaan = () => (semua ??= [...soalMatematika(), ...bacaBank(TEKS_SOAL), ...bacaBank(TEKS_SOAL_AGAMA)])

/** Rentang kelas dari tingkat rombel; paket kesetaraan mencakup beberapa kelas sekaligus. */
export function rentangKelas(tingkat: string): [number, number] {
  if (/\bA\b/.test(tingkat)) return [1, 6]
  if (/\bB\b/.test(tingkat)) return [7, 9]
  if (/\bC\b/.test(tingkat)) return [10, 12]
  const n = Number(/\d+/.exec(tingkat)?.[0]) || 0
  return [n, n]
}
export function bawaanUntuk(namaMapel: string, tingkat: string): SoalBawaan[] {
  const [a, z] = rentangKelas(tingkat)
  return bankBawaan().filter((q) => q.awal <= z && q.akhir >= a && cocokMapel(q.kunciMapel, namaMapel))
}

const angka = (x: string) => (/^(Rp)?−?[\d.]+(,\d+)?%?$/.test(x) ? Number(x.replace('Rp', '').replace('−', '-').replace(/\./g, '').replace(',', '.').replace('%', '')) : NaN)
const PERINTAH: Record<string, string> = { pg: 'memilih jawaban yang tepat', isian: 'menuliskan jawaban singkat', bs: 'menentukan benar atau salahnya', uraian: 'menjelaskan jawabannya' }
/** Mengubah soal bawaan menjadi isi soal sekolah. Pilihan angka diurutkan dari kecil, pilihan lain diacak tetap. */
export function jadikanSoal(q: SoalBawaan, l: Pick<IsiSoal, 'mapelId' | 'jenjang' | 'tingkat'>, tp?: string): IsiSoal {
  const o = q.bentuk === 'pg' ? [q.jawab, ...q.salah] : [], bilangan = o.length > 0 && o.every((x) => !Number.isNaN(angka(x)))
  const opsi = bilangan ? [...o].sort((a, b) => angka(a) - angka(b)) : acak(o, pengacak([...q.teks].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)))
  const agama = AGAMA_SOAL[q.kunciMapel] ? `Agama ${AGAMA_SOAL[q.kunciMapel]}: ` : ''
  return { ...l, tp: tp || agama + q.tp, materi: agama + q.materi, indikator: `Disajikan ${q.bentuk === 'bs' ? 'pernyataan' : 'pertanyaan'} tentang ${q.materi.charAt(0).toLowerCase()}${q.materi.slice(1)}, siswa ${PERINTAH[q.bentuk]}`, bentuk: q.bentuk, level: q.level, sukar: q.sukar, skor: BENTUK[q.bentuk].skor, teks: q.teks, opsi, pasangan: [], kunci: q.bentuk === 'pg' ? HURUF[opsi.indexOf(q.jawab)] : q.jawab, bahas: q.bahas }
}
