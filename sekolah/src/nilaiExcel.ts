// Template Excel untuk nilai satu kelas dan satu mata pelajaran: susun, baca kembali, dan periksa. Murni supaya mudah diuji.
import type { Baris } from './curricula'
import type { Lembar } from './ekspor'
import type { LembarBaca } from './templateData'
import type { Siswa } from './types'

export interface KolomNilai { key: string; label: string; title?: string; type: 'number' | 'text' | 'select'; options?: string[] }
export interface InfoNilai { id: string; mapel: string; kelas: string; semester: number; tahunAjaran: string }
type Orang = Pick<Siswa, 'id' | 'nama' | 'noInduk' | 'nisn'>

const rapat = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
const judul = (k: KolomNilai) => (k.title && k.title !== k.label ? `${k.label} - ${k.title.slice(0, 60)}` : k.label)

export function lembarNilai(cols: KolomNilai[], siswa: Orang[], data: Record<string, Baris>, info: InfoNilai): Lembar[] {
  return [
    { nama: 'Nilai', kolom: ['No', 'NIPD', 'Nama', ...cols.map(judul), 'ID (jangan diubah)'], baris: siswa.map((s, i) => [i + 1, s.noInduk, s.nama, ...cols.map((c) => data[s.id]?.[c.key] as string | number | undefined), s.id]) },
    { nama: 'Petunjuk', kolom: ['Petunjuk', 'Isi'], baris: [
      ['Mata pelajaran', info.mapel], ['Kelas', info.kelas], ['Tahun ajaran', info.tahunAjaran], ['Semester', info.semester], ['Kode lembar', info.id],
      ['Cara mengisi', 'Isi kolom nilai pada lembar "Nilai", simpan, lalu unggah kembali di menu Penilaian.'],
      ['Sel kosong', 'Tidak mengubah nilai yang sudah ada di aplikasi.'],
      ...cols.map((c) => [judul(c), c.type === 'number' ? 'Angka 0 sampai 100' : c.type === 'select' ? `Salah satu dari: ${c.options?.join(', ')}` : 'Teks bebas'] as [string, string]),
    ] },
  ]
}

export interface HasilNilai { baris: { no: number; sid?: string; nama: string; ubah: Record<string, string | number>; beda: { l: string; lama: string; baru: string }[]; catatan: string[] }[]; asing: string[] }

export function bacaNilai(lembar: LembarBaca[], cols: KolomNilai[], siswa: Orang[], data: Record<string, Baris>, info: InfoNilai): HasilNilai {
  const kode = lembar.find((l) => l.nama === 'Petunjuk')?.baris.map((b) => b.sel).find((s) => s[0]?.v === 'Kode lembar')?.[1]?.v
  if (kode && kode !== info.id) {
    const isi = (k: string) => lembar.find((l) => l.nama === 'Petunjuk')?.baris.find((b) => b.sel[0]?.v === k)?.sel[1]?.v ?? '-'
    throw new Error(`Berkas ini untuk ${isi('Mata pelajaran')} kelas ${isi('Kelas')} semester ${isi('Semester')} (${isi('Tahun ajaran')}), bukan untuk lembar yang sedang dibuka.`)
  }
  const sumber = lembar.find((l) => l.nama === 'Nilai') ?? lembar[0]
  const iJudul = sumber?.baris.findIndex((b) => b.sel.some((s) => s && ['nama', 'nipd', 'nis', 'noinduk', 'namasiswa'].includes(rapat(s.v)))) ?? -1
  if (!sumber || iJudul < 0) throw new Error('Baris judul tidak ditemukan. Berkas perlu memuat kolom NIPD atau Nama.')
  const peta: (KolomNilai | 'id' | 'nis' | 'nama' | undefined)[] = [], asing: string[] = []
  sumber.baris[iJudul].sel.forEach((s, i) => {
    const t = s?.v.trim() ?? '', r = rapat(t)
    if (!t || r === 'no') return
    if (r.startsWith('idjangan') || r === 'id') peta[i] = 'id'
    else if (r === 'nipd' || r === 'nis' || r === 'noinduk') peta[i] = 'nis'
    else if (r === 'nama' || r === 'namasiswa') peta[i] = 'nama'
    else {
      const c = cols.find((x) => rapat(judul(x)) === r) ?? cols.find((x) => rapat(x.label) === r || rapat(t.split(' - ')[0]) === rapat(x.label))
      if (c && !peta.includes(c)) peta[i] = c; else asing.push(t)
    }
  })
  if (!peta.some((p) => p && typeof p === 'object')) throw new Error('Tidak ada kolom nilai yang dikenali. Unduh template dari halaman ini lalu isi kolomnya.')
  const dipakai = new Set<string>()
  const baris = sumber.baris.slice(iJudul + 1).flatMap((b): HasilNilai['baris'] => {
    const ambil = (k: string) => { const i = peta.indexOf(k as 'id'); return i < 0 ? '' : b.sel[i]?.v.trim() ?? '' }
    const [sidIsi, nis, nama] = [ambil('id'), ambil('nis'), ambil('nama')]
    if (!sidIsi && !nis && !nama) return []
    const senama = siswa.filter((s) => rapat(s.nama) === rapat(nama))
    // Nol di depan NIPD hilang bila Excel menyimpannya sebagai angka.
    const s = siswa.find((x) => x.id === sidIsi) ?? siswa.find((x) => nis && (x.noInduk === nis || x.noInduk.replace(/^0+/, '') === nis)) ?? (senama.length === 1 ? senama[0] : undefined)
    const out: HasilNilai['baris'][number] = { no: b.no, sid: s?.id, nama: s?.nama ?? (nama || nis), ubah: {}, beda: [], catatan: [] }
    if (!s) { out.catatan.push('Siswa tidak ditemukan di kelas ini'); return [out] }
    if (dipakai.has(s.id)) { out.catatan.push('Siswa ini sudah ada di baris sebelumnya'); out.sid = undefined; return [out] }
    dipakai.add(s.id)
    peta.forEach((c, i) => {
      if (!c || typeof c !== 'object') return
      const v = b.sel[i]?.v.trim() ?? ''
      if (!v) return
      let isi: string | number = v
      if (c.type === 'number') {
        const x = Number(v.replace(',', '.'))
        if (!Number.isFinite(x) || x < 0 || x > 100) { out.catatan.push(`${c.label}: "${v}" bukan angka 0 sampai 100`); return }
        isi = Math.round(x * 100) / 100
      } else if (c.type === 'select') {
        const o = c.options?.find((q) => rapat(q) === rapat(v))
        if (!o) { out.catatan.push(`${c.label}: "${v}" bukan pilihan yang tersedia`); return }
        isi = o
      }
      const lama = data[s.id]?.[c.key]
      if (lama === isi) return
      out.ubah[c.key] = isi
      out.beda.push({ l: c.label, lama: String(lama ?? ''), baru: String(isi) })
    })
    return [out]
  })
  if (!baris.length) throw new Error('Berkas tidak memuat baris siswa.')
  return { baris, asing }
}
