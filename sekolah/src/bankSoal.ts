// Bank soal dan naskah ujian: bentuk data, pembaca soal tempelan, penyusun paket, dan kisi-kisi. Tersimpan di koleksi arsip.
import { useMemo } from 'react'
import { acak } from './alat'
import { useCakupan } from './security/cakupan'
import { boleh } from './security/sesi'
import { useCol, useSekolah } from './store'
import type { Arsip, Jenjang, Rombel } from './types'

export const REG_SOAL = '_soal', REG_NASKAH = '_naskah'
export type Bentuk = 'pg' | 'pgk' | 'bs' | 'jodoh' | 'isian' | 'uraian'
export const BENTUK: Record<Bentuk, { nama: string; perintah: string; skor: number }> = {
  pg: { nama: 'Pilihan ganda', perintah: 'Pilih satu jawaban yang paling tepat.', skor: 1 },
  pgk: { nama: 'Pilihan ganda kompleks', perintah: 'Pilih semua jawaban yang benar. Jawaban benar bisa lebih dari satu.', skor: 2 },
  bs: { nama: 'Benar atau salah', perintah: 'Beri tanda centang pada kolom Benar atau Salah.', skor: 1 },
  jodoh: { nama: 'Menjodohkan', perintah: 'Pasangkan pernyataan di kiri dengan huruf jawaban di kanan.', skor: 4 },
  isian: { nama: 'Isian singkat', perintah: 'Isi titik-titik dengan jawaban yang tepat.', skor: 2 },
  uraian: { nama: 'Uraian', perintah: 'Jawab pertanyaan berikut dengan jelas dan lengkap.', skor: 5 },
}
export const URUT_BENTUK = Object.keys(BENTUK) as Bentuk[]
export const LEVEL: Record<string, string> = { L1: 'Pengetahuan dan pemahaman', L2: 'Penerapan', L3: 'Penalaran' }
export const SUKAR = ['Mudah', 'Sedang', 'Sukar']
export const HURUF = 'ABCDE'

export interface IsiSoal {
  mapelId: string; jenjang: Jenjang; tingkat: string
  tp: string; materi: string; indikator: string
  bentuk: Bentuk; level: string; sukar: string; skor: number
  teks: string; gambar?: string
  /** Pilihan jawaban; untuk menjodohkan berisi pasangan [kiri, kanan]. */
  opsi: string[]; pasangan: [string, string][]
  /** pg 'B', pgk 'A,C', bs 'Benar' atau 'Salah', isian dan uraian berupa teks. */
  kunci: string; bahas: string
}
export interface Soal extends IsiSoal { id: string }
export interface Naskah {
  id: string; judul: string; mapelId: string; jenjang: Jenjang; tingkat: string; kelas: string
  ta: string; tanggal: string; waktu: number; paket: number; petunjuk: string; soal: string[]; seed: number
}

const larik = <T,>(v: unknown): T[] => { try { const a = JSON.parse(String(v ?? '[]')); return Array.isArray(a) ? a : [] } catch { return [] } }
const s = (v: unknown) => String(v ?? '')
export const keArsipSoal = ({ opsi, pasangan, ...d }: IsiSoal): Arsip['data'] => ({ ...d, opsi: JSON.stringify(opsi), pasangan: JSON.stringify(pasangan) })
export const dariArsipSoal = ({ id, data: d }: Arsip): Soal => ({
  id, mapelId: s(d.mapelId), jenjang: s(d.jenjang) as Jenjang, tingkat: s(d.tingkat), tp: s(d.tp), materi: s(d.materi), indikator: s(d.indikator),
  bentuk: s(d.bentuk) in BENTUK ? s(d.bentuk) as Bentuk : 'uraian', level: s(d.level) || 'L1', sukar: s(d.sukar) || 'Sedang', skor: Number(d.skor) || 1,
  teks: s(d.teks), gambar: s(d.gambar) || undefined, opsi: larik(d.opsi), pasangan: larik(d.pasangan), kunci: s(d.kunci), bahas: s(d.bahas),
})
export const keArsipNaskah = ({ id: _, soal, ...d }: Naskah): Arsip['data'] => ({ ...d, soal: JSON.stringify(soal) })
export const dariArsipNaskah = ({ id, data: d }: Arsip): Naskah => ({
  id, judul: s(d.judul), mapelId: s(d.mapelId), jenjang: s(d.jenjang) as Jenjang, tingkat: s(d.tingkat), kelas: s(d.kelas), ta: s(d.ta), tanggal: s(d.tanggal),
  waktu: Number(d.waktu) || 0, paket: Number(d.paket) || 1, petunjuk: s(d.petunjuk), soal: larik(d.soal), seed: Number(d.seed) || 1,
})

/** Kekurangan yang membuat soal belum siap dipakai; kosong bila sudah lengkap. */
export function kurangSoal(x: IsiSoal): string {
  if (!x.teks.trim() && !x.gambar) return 'Pertanyaan masih kosong'
  if (x.bentuk === 'pg' || x.bentuk === 'pgk') {
    if (x.opsi.filter((o) => o.trim()).length < 2) return 'Pilihan jawaban minimal dua'
    if (x.opsi.some((o) => !o.trim())) return 'Ada pilihan jawaban yang kosong'
    const k = x.kunci.split(',').filter(Boolean)
    if (!k.length || k.some((h) => !x.opsi[HURUF.indexOf(h)])) return 'Kunci jawaban belum dipilih'
  }
  if (x.bentuk === 'bs' && x.kunci !== 'Benar' && x.kunci !== 'Salah') return 'Kunci jawaban belum dipilih'
  if (x.bentuk === 'jodoh' && (x.pasangan.length < 2 || x.pasangan.some(([a, b]) => !a.trim() || !b.trim()))) return 'Isi minimal dua pasangan dengan lengkap'
  if (x.bentuk === 'isian' && !x.kunci.trim()) return 'Kunci jawaban masih kosong'
  return ''
}

type Tempel = Pick<IsiSoal, 'bentuk' | 'teks' | 'opsi' | 'kunci' | 'bahas' | 'skor'> & Partial<Pick<IsiSoal, 'materi' | 'indikator' | 'level' | 'sukar' | 'tp'>>
const LABEL: Record<string, string> = { kunci: 'kunci', 'kunci jawaban': 'kunci', jawaban: 'kunci', jawab: 'kunci', pembahasan: 'bahas', pedoman: 'bahas', materi: 'materi', indikator: 'indikator', level: 'level', kesukaran: 'sukar', skor: 'skor', tp: 'tp' }
const AWAL_LABEL = new RegExp(`^(${Object.keys(LABEL).sort((a, b) => b.length - a.length).join('|')})\\s*:\\s*(.*)$`, 'i')

/** Membaca banyak soal bernomor dari teks yang ditempel (Word, WhatsApp, atau PDF). Bentuk soal ditebak dari pilihan dan kuncinya. */
export function bacaSoal(teks: string): Tempel[] {
  const mentah: { teks: string[]; opsi: string[]; l: Record<string, string> }[] = []
  let akhir = '', no = 0
  for (const baris of teks.replace(/\r/g, '').split('\n')) {
    const b = baris.trim(), k = mentah[mentah.length - 1]
    if (!b) continue
    const mulai = /^(\d{1,3})[.)]\s*(.*)$/.exec(b)
    // Daftar bernomor di dalam soal tidak dianggap soal baru kecuali nomornya melanjutkan soal sebelumnya.
    if (mulai && (!k || Number(mulai[1]) === no + 1)) { no = Number(mulai[1]); mentah.push({ teks: mulai[2] ? [mulai[2]] : [], opsi: [], l: {} }); akhir = 'teks'; continue }
    if (!k) continue
    const lb = AWAL_LABEL.exec(b)
    if (lb) { akhir = LABEL[lb[1].toLowerCase()]; k.l[akhir] = lb[2]; continue }
    if (/^[A-Ea-e][.)]\s*\S/.test(b) && b[0].toUpperCase() === HURUF[k.opsi.length]) {
      // Pilihan yang ditulis sebaris: "A. 12  B. 14  C. 16"
      let sisa = b
      while (sisa) {
        const h = HURUF[k.opsi.length + 1], p = h ? sisa.slice(2).search(new RegExp(`\\s${h}[.)]\\s*\\S`, b[0] === b[0].toLowerCase() ? 'i' : '')) : -1
        k.opsi.push((p < 0 ? sisa : sisa.slice(0, p + 2)).replace(/^[A-Ea-e][.)]\s*/, '').trim()); sisa = p < 0 ? '' : sisa.slice(p + 2).trim()
      }
      akhir = 'opsi'; continue
    }
    if (akhir === 'opsi') k.opsi[k.opsi.length - 1] += ` ${b}`
    else if (akhir === 'teks') k.teks.push(b)
    else k.l[akhir] = `${k.l[akhir]}\n${b}`.trim()
  }
  return mentah.map(({ teks: t, opsi, l }) => {
    const asli = (l.kunci ?? '').trim(), huruf = [...new Set(/^[A-Ea-e](?:\s*(?:[,;&/]|dan)?\s*[A-Ea-e])*[.)]?$/.test(asli) ? asli.replace(/dan/gi, '').toUpperCase().match(/[A-E]/g) ?? [] : /^([A-Ea-e])[.)]\s/.exec(asli)?.[1].toUpperCase() ?? [])].sort()
    const bs = /^(benar|salah)$/i.exec(asli)
    const bentuk: Bentuk = opsi.length ? (huruf.length > 1 ? 'pgk' : 'pg') : bs ? 'bs' : asli && asli.split(/\s+/).length <= 5 && !l.bahas ? 'isian' : 'uraian'
    const lv = /[123]/.exec(l.level ?? '')?.[0], sk = SUKAR.find((x) => x.toLowerCase() === (l.sukar ?? '').trim().toLowerCase())
    return {
      bentuk, teks: t.join('\n'), opsi, kunci: opsi.length ? huruf.join(',') : bs ? bs[1][0].toUpperCase() + bs[1].slice(1).toLowerCase() : asli, bahas: l.bahas ?? '',
      skor: Number(/\d+/.exec(l.skor ?? '')?.[0]) || BENTUK[bentuk].skor,
      ...(l.materi && { materi: l.materi }), ...(l.indikator && { indikator: l.indikator }), ...(l.tp && { tp: l.tp }), ...(lv && { level: `L${lv}` }), ...(sk && { sukar: sk }),
    }
  })
}

/** Pengacak tetap (mulberry32): paket yang sama selalu menghasilkan urutan yang sama setiap dicetak. */
export function pengacak(a: number) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export interface Butir { no: number; soal: Soal; opsi: string[]; kiri: string[]; kunci: string }
// Pilihan seperti "Semua benar" atau "A dan C" bergantung pada urutan, jadi tidak ikut diacak.
const TETAP = /semua|di atas|tidak ada (jawaban )?yang|\b[A-E]\s*(,|dan)\s*[A-E]\b/i

/** Menyusun satu paket. Paket 0 (A) memakai urutan asli, paket berikutnya mengacak urutan soal dan pilihan. */
export function susunPaket(soal: Soal[], seed: number, paket: number): Butir[] {
  const rnd = pengacak(seed * 31 + paket)
  let no = 0
  return URUT_BENTUK.flatMap((b) => { const x = soal.filter((q) => q.bentuk === b); return paket ? acak(x, rnd) : x }).map((q) => {
    no++
    if (q.bentuk === 'jodoh') {
      const urut = acak(q.pasangan.map((_, i) => i), rnd)
      return { no, soal: q, kiri: q.pasangan.map((p) => p[0]), opsi: urut.map((i) => q.pasangan[i][1]), kunci: q.pasangan.map((_, i) => `${i + 1}-${String.fromCharCode(65 + urut.indexOf(i))}`).join(', ') }
    }
    if (q.bentuk !== 'pg' && q.bentuk !== 'pgk') return { no, soal: q, kiri: [], opsi: [], kunci: q.kunci }
    const awal = q.opsi.map((_, i) => i), urut = paket && !q.opsi.some((o) => TETAP.test(o)) ? acak(awal, rnd) : awal
    return { no, soal: q, kiri: [], opsi: urut.map((i) => q.opsi[i]), kunci: q.kunci.split(',').filter(Boolean).map((h) => HURUF[urut.indexOf(HURUF.indexOf(h))]).sort().join(', ') }
  })
}
export const namaPaket = (i: number) => String.fromCharCode(65 + i)

/** Memilih sejumlah soal per bentuk secara bergiliran antar tujuan pembelajaran agar semua tujuan terwakili. */
export function pilihOtomatis(soal: Soal[], jumlah: Partial<Record<Bentuk, number>>, rnd: () => number = Math.random): string[] {
  const pakai = new Map<string, number>()
  return URUT_BENTUK.flatMap((b) => {
    const sisa = acak(soal.filter((q) => q.bentuk === b), rnd), hasil: Soal[] = []
    while (sisa.length && hasil.length < (jumlah[b] ?? 0)) {
      const q = sisa.reduce((a, x) => ((pakai.get(x.tp) ?? 0) < (pakai.get(a.tp) ?? 0) ? x : a))
      sisa.splice(sisa.indexOf(q), 1); hasil.push(q); pakai.set(q.tp, (pakai.get(q.tp) ?? 0) + 1)
    }
    return hasil.map((q) => q.id)
  })
}

export interface BarisKisi { tp: string; materi: string; indikator: string; level: string; sukar: string; bentuk: Bentuk; skor: number; no: number[][] }
/** Kisi-kisi: satu baris untuk butir yang tujuan, materi, indikator, level, kesukaran, dan bentuknya sama, lengkap dengan nomor di setiap paket. */
export function kisiKisi(paket: Butir[][]): BarisKisi[] {
  const m = new Map<string, BarisKisi>()
  paket.forEach((p, k) => p.forEach(({ no, soal: q }) => {
    const kunci = JSON.stringify([q.tp, q.materi, q.indikator, q.level, q.sukar, q.bentuk])
    const b = m.get(kunci) ?? { tp: q.tp, materi: q.materi, indikator: q.indikator, level: q.level, sukar: q.sukar, bentuk: q.bentuk, skor: 0, no: paket.map(() => []) }
    b.no[k].push(no); if (!k) b.skor += q.skor; m.set(kunci, b)
  }))
  const urutTp = [...new Set([...m.values()].map((b) => b.tp))]
  return [...m.values()].sort((a, b) => urutTp.indexOf(a.tp) - urutTp.indexOf(b.tp) || a.no[0][0] - b.no[0][0])
}

/** Bank soal dan naskah yang boleh dibuka akun ini: guru melihat mapel yang diampu pada tingkat kelas yang diajar. */
export function useBankSoal() {
  const arsip = useCol('arsip'), rombel = useCol('rombel'), mapel = useCol('mapel'), nilai = useCol('nilai'), cak = useCakupan(), { tahunAjaranAktif: ta } = useSekolah()
  return useMemo(() => {
    const kelas = boleh('soal') ? rombel.filter((r) => r.tahunAjaran === ta && cak.rombel(r) && r.jenjang !== 'PAUD' && r.jenjang !== 'TK') : []
    const kode = (r: Pick<Rombel, 'jenjang' | 'tingkat'>) => `${r.jenjang}|${r.tingkat}`
    const tingkat = [...new Map(kelas.map((r) => [kode(r), { id: kode(r), jenjang: r.jenjang, tingkat: r.tingkat }])).values()].sort((a, b) => a.id.localeCompare(b.id, 'id', { numeric: true }))
    const mapelUntuk = (t: string) => { const rs = kelas.filter((r) => kode(r) === t); return mapel.filter((m) => rs.some((r) => m.jenjang.includes(r.jenjang) && cak.mapel(r, m.id))).sort((a, b) => a.urutan - b.urutan) }
    const izin = new Set(tingkat.flatMap((t) => mapelUntuk(t.id).map((m) => `${t.id}|${m.id}`)))
    const boleh1 = (x: { jenjang: string; tingkat: string; mapelId: string }) => (cak.terbatas ? izin.has(`${x.jenjang}|${x.tingkat}|${x.mapelId}`) : boleh('soal'))
    const ambil = (reg: string) => arsip.filter((a) => a.register === reg).sort((a, b) => a.dibuat.localeCompare(b.dibuat))
    const soal = ambil(REG_SOAL).map(dariArsipSoal).filter(boleh1)
    const tujuan = (t: string, mapelId: string) => {
      const ids = new Set(rombel.filter((r) => kode(r) === t).map((r) => r.id))
      return [...new Set([...nilai.filter((n) => n.mapelId === mapelId && ids.has(n.rombelId)).flatMap((n) => n.tujuan), ...soal.filter((q) => q.mapelId === mapelId && kode(q) === t).map((q) => q.tp)].filter(Boolean))]
    }
    return { tingkat, kelas, mapelUntuk, soal, naskah: ambil(REG_NASKAH).map(dariArsipNaskah).filter(boleh1).reverse(), tujuan, namaMapel: (id: string) => mapel.find((m) => m.id === id)?.nama ?? '-', alasan: cak.alasan }
  }, [arsip, rombel, mapel, nilai, cak, ta])
}
export type BankSoal = ReturnType<typeof useBankSoal>
export const soalNaskah = (n: Naskah, semua: Soal[]) => { const p = new Map(semua.map((q) => [q.id, q])); return n.soal.map((id) => p.get(id)).filter((q): q is Soal => !!q) }

/** Naskah yang dibawa dari halaman Bank Soal ke Lembar Jawaban atau Analisis Butir Soal. */
export const titipan = { naskah: '' }
