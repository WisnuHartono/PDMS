// Olahan nilai satu kelas: leger, daftar remedial, dan riwayat perubahan nilai.
import { getKurikulum, tpScores } from './curricula'
import type { Lembar, Sel } from './ekspor'
import { KUNCI_FOTO } from './fotoKegiatan'
import { dataRapor } from './rapor'
import type { Arsip, LembarNilai, Mapel, Rombel, Siswa } from './types'

const bulat = (n: number) => Math.round(n * 10) / 10
const rata = (x: number[]) => (x.length ? bulat(x.reduce((a, b) => a + b, 0) / x.length) : undefined)

// ---------- Leger ----------
export interface BarisLeger { siswa: Siswa; sel: { nilai?: number; ket?: string; kurang: boolean }[]; jumlah?: number; rata?: number; tuntas: number; terisi: number; hadir: { sakit: number; izin: number; alpa: number } }
export interface Leger { naratif: boolean; dua: boolean; mapel: Mapel[]; baris: BarisLeger[]; kolom: { rata?: number; maks?: number; min?: number; kurang: number }[]; rata?: number; tuntasSemua: number; kosong: number }

export function dataLeger(r: Rombel, semester: 1 | 2, anggota: Siswa[], mapel: Mapel[]): Leger {
  const naratif = !!getKurikulum(r.kurikulumId).naratif, ids = new Map(mapel.map((m, i) => [m.id, i]))
  const baris = anggota.map((siswa): BarisLeger => {
    const d = dataRapor(siswa, r, semester), sel: BarisLeger['sel'] = mapel.map(() => ({ kurang: false }))
    for (const b of d.baris) {
      const i = ids.get(b.mapel.id)
      if (i === undefined) continue
      const n = naratif ? undefined : b.hasil.nilai
      sel[i] = { nilai: n, ket: naratif ? b.hasil.extra?.capaian as string | undefined : b.hasil.extra?.ket === undefined ? undefined : String(b.hasil.extra.ket), kurang: n !== undefined && n < (b.mapel.kkm ?? 70) }
    }
    const isi = sel.flatMap((x) => (x.nilai === undefined ? [] : [x.nilai]))
    return { siswa, sel, jumlah: isi.length ? bulat(isi.reduce((a, b) => a + b, 0)) : undefined, rata: rata(isi), terisi: naratif ? sel.filter((x) => x.ket).length : isi.length, tuntas: sel.filter((x) => x.nilai !== undefined && !x.kurang).length, hadir: d.hadir }
  })
  const kolom = mapel.map((_, i) => {
    const isi = baris.flatMap((b) => (b.sel[i].nilai === undefined ? [] : [b.sel[i].nilai!]))
    return { rata: rata(isi), maks: isi.length ? Math.max(...isi) : undefined, min: isi.length ? Math.min(...isi) : undefined, kurang: baris.filter((b) => b.sel[i].kurang).length }
  })
  return {
    naratif, dua: !naratif && baris.some((b) => b.sel.some((x) => x.ket !== undefined)), mapel, baris, kolom, rata: rata(baris.flatMap((b) => (b.rata === undefined ? [] : [b.rata]))),
    tuntasSemua: baris.filter((b) => mapel.length > 0 && b.tuntas === mapel.length).length, kosong: baris.reduce((a, b) => a + mapel.length - b.terisi, 0),
  }
}

export function lembarLeger(l: Leger, r: Rombel, semester: 1 | 2): Lembar {
  const isi = (x: BarisLeger['sel'][number]): Sel[] => (l.naratif ? [x.ket] : l.dua ? [x.nilai, x.ket === undefined ? undefined : Number(x.ket)] : [x.nilai])
  const tambah = (nama: string, k: keyof Leger['kolom'][number]): Sel[] => ['', '', '', nama, ...l.kolom.flatMap((c) => (l.dua ? [c[k], undefined] : [c[k]]))]
  return {
    nama: `Leger ${r.nama} Smt ${semester}`,
    kolom: ['No', 'NIPD', 'NISN', 'Nama', ...l.mapel.flatMap((m) => (l.dua ? [`${m.nama} (P)`, `${m.nama} (K)`] : [m.nama])), ...(l.naratif ? [] : ['Jumlah', 'Rata-rata', 'Mapel tuntas']), 'Sakit', 'Izin', 'Alpa'],
    baris: [
      ...l.baris.map((b, i): Sel[] => [i + 1, b.siswa.noInduk, b.siswa.nisn, b.siswa.nama, ...b.sel.flatMap(isi), ...(l.naratif ? [] : [b.jumlah, b.rata, b.tuntas]), b.hadir.sakit, b.hadir.izin, b.hadir.alpa]),
      ...(l.naratif ? [] : [tambah('Rata-rata kelas', 'rata'), tambah('Nilai tertinggi', 'maks'), tambah('Nilai terendah', 'min'), tambah('Belum tuntas', 'kurang')]),
    ],
  }
}

// ---------- Remedial ----------
export const idRemedial = (lembar: string, siswaId: string) => `remedial|${lembar}|${siswaId}`
export interface PerluRemedial { siswaId: string; nilai: number; kkm: number; tp: string }

/** Siswa dengan nilai akhir di bawah KKTP beserta tujuan pembelajaran yang belum tuntas. */
export function perluRemedial(l: LembarNilai | undefined, r: Pick<Rombel, 'kurikulumId' | 'siswaIds'>, kkm: number): PerluRemedial[] {
  const kur = getKurikulum(r.kurikulumId)
  if (!l || kur.naratif) return []
  return r.siswaIds.flatMap((siswaId) => {
    const nilai = kur.hitung(l.data[siswaId], l.tujuan, kkm).nilai
    if (nilai === undefined || nilai >= kkm) return []
    const tp = tpScores(l.data[siswaId] ?? {}, l.tujuan).filter((x) => x.v < kkm).map((x) => `${x.t} (${x.v})`).join('; ')
    return [{ siswaId, nilai, kkm, tp: tp || `Nilai akhir ${nilai}, KKTP ${kkm}` }]
  })
}

/** Selaraskan buku remedial dengan nilai terbaru. Catatan yang sudah diisi guru tidak diubah atau dihapus. */
export function selarasRemedial(l: LembarNilai, r: Rombel, kkm: number, arsip: Arsip[], tanggal: string): { tulis: Arsip[]; hapus: string[] } {
  const perlu = new Map(perluRemedial(l, r, kkm).map((x) => [idRemedial(l.id, x.siswaId), x])), awal = `remedial|${l.id}|`
  const lama = new Map(arsip.filter((a) => a.register === 'remedial' && a.id.startsWith(awal)).map((a) => [a.id, a]))
  const digarap = (a: Arsip) => !!(String(a.data.kegiatan ?? '').trim() || String(a.data.hasil ?? '').trim() || a.lampiran?.length)
  const tulis: Arsip[] = []
  for (const [id, x] of perlu) {
    const a = lama.get(id)
    if (!a) tulis.push({ id, register: 'remedial', dibuat: new Date().toISOString(), data: { tanggal, rombel: r.id, mapel: l.mapelId, jenis: 'Remedial', siswa: x.siswaId, tp: x.tp } })
    else if (!digarap(a) && a.data.tp !== x.tp) tulis.push({ ...a, data: { ...a.data, tp: x.tp } })
  }
  return { tulis, hapus: [...lama.values()].filter((a) => !perlu.has(a.id) && !digarap(a)).map((a) => a.id) }
}

// ---------- Riwayat ----------
export const REG_RIWAYAT = '_riwayat-nilai'
/** s = siswa ('' untuk tujuan pembelajaran), k = kolom, l = isi lama, n = isi baru */
export interface UbahanNilai { s: string; k: string; l?: string; n?: string }
const PANJANG = 160

export function bandingNilai(lama: Pick<LembarNilai, 'tujuan' | 'data'> | undefined, baru: Pick<LembarNilai, 'tujuan' | 'data'>): UbahanNilai[] {
  const out: UbahanNilai[] = [], teks = (v: unknown) => (v === undefined || v === null || v === '' ? undefined : String(v))
  const singkat = (v?: string) => (v && v.length > PANJANG ? `${v.slice(0, PANJANG)}…` : v)
  const cek = (s: string, k: string, a: unknown, b: unknown) => {
    const l = teks(a), n = teks(b)
    if (l === n) return
    if ((KUNCI_FOTO as readonly string[]).includes(k)) out.push({ s, k, l: l && 'ada foto', n: n && (l ? 'foto diganti' : 'ada foto') })
    else out.push({ s, k, l: singkat(l), n: singkat(n) })
  }
  for (let i = 0; i < Math.max(lama?.tujuan.length ?? 0, baru.tujuan.length); i++) cek('', `tp${i}`, lama?.tujuan[i], baru.tujuan[i])
  for (const s of new Set([...Object.keys(lama?.data ?? {}), ...Object.keys(baru.data)])) {
    const a = lama?.data[s] ?? {}, b = baru.data[s] ?? {}
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (k !== 'variasiDesk') cek(s, k, a[k], b[k])
  }
  return out
}

export function buatRiwayat(id: string, l: LembarNilai, ubah: UbahanNilai[], oleh: { username: string; nama: string } | undefined, waktu = new Date().toISOString()): Arsip {
  return { id: `${REG_RIWAYAT}|${id}`, register: REG_RIWAYAT, dibuat: waktu, oleh: oleh?.username, data: { lembar: l.id, rombel: l.rombelId, mapel: l.mapelId, semester: l.semester, tahunAjaran: l.tahunAjaran, nama: oleh?.nama || oleh?.username || '-', jumlah: ubah.length, ubah: JSON.stringify(ubah) } }
}
export function isiRiwayat(a: Arsip): UbahanNilai[] { try { return JSON.parse(String(a.data.ubah ?? '[]')) } catch { return [] } }
