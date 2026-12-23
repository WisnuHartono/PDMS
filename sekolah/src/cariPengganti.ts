// Guru pengganti: siapa yang tidak hadir, jam mana yang kosong, dan guru yang jamnya senggang.
import { bacaJam, hariDari, tulisJam } from './jadwal'
import { STATUS_HADIR_LABEL, type Absensi, type Arsip, type Pegawai, type Rombel } from './types'

export const REG_PENGGANTI = 'pengganti'
export const idPengganti = (tgl: string, jadwalId: string) => `${REG_PENGGANTI}|${tgl}|${jadwalId}`

/** Guru yang tidak hadir beserta alasannya. Absensi hari itu mengalahkan cuti yang sudah disetujui. */
export function guruAbsen(tgl: string, absensi: Absensi[], arsip: Arsip[]): Map<string, string> {
  const m = new Map<string, string>()
  for (const { register, data: d } of arsip) if (register === 'cuti' && d.status === 'Disetujui' && String(d.mulai) <= tgl && tgl <= String(d.selesai || d.mulai)) m.set(String(d.pegawai), String(d.jenis || 'Cuti'))
  for (const [id, c] of Object.entries(absensi.find((a) => a.jenis === 'pegawai' && a.tanggal === tgl)?.data ?? {})) {
    if (c.status === 'H' || c.status === 'T') m.delete(id)
    else if (!m.has(id) || c.status !== 'C') m.set(id, STATUS_HADIR_LABEL[c.status])
  }
  return m
}

export interface Calon { id: string; semapel: boolean; sekelas: boolean; jamHari: number; bulanIni: number }
export interface JamKosong { jadwal: Arsip; jam: string; mulai: number; selesai: number; guru: string; alasan: string; tugas?: Arsip; calon: Calon[] }
interface Bahan { tgl: string; arsip: Arsip[]; rombel: Rombel[]; pegawai: Pegawai[]; absensi: Absensi[]; ta: string }

export function jamKosong({ tgl, arsip, rombel, pegawai, absensi, ta }: Bahan): JamKosong[] {
  const absen = guruAbsen(tgl, absensi, arsip), hari = hariDari(tgl)
  if (!absen.size || !hari) return []
  const kelas = new Set(rombel.filter((r) => r.tahunAjaran === ta).map((r) => r.id))
  const jadwal = arsip.filter((a) => a.register === 'jadwal' && kelas.has(String(a.data.rombel)))
  const hariIni = jadwal.flatMap((a) => { const j = a.data.hari === hari ? bacaJam(a.data.jam) : undefined; return j ? [{ a, ...j }] : [] }).sort((x, y) => x.mulai - y.mulai)
  const petaJam = new Map(hariIni.map((x) => [idPengganti(tgl, x.a.id), x]))
  const ganti = arsip.filter((a) => a.register === REG_PENGGANTI && a.data.pengganti)
  const terpakai = ganti.flatMap((g) => { const x = petaJam.get(g.id); return x ? [{ g, ...x }] : [] })
  return hariIni.filter((x) => absen.has(String(x.a.data.guru))).map((x) => {
    const bentrok = (y: { mulai: number; selesai: number }) => x.mulai < y.selesai && y.mulai < x.selesai
    const sibuk = new Set(hariIni.filter(bentrok).map((y) => String(y.a.data.guru)))
    // Kelas rangkap: satu guru untuk beberapa kelas pada jam yang sama, jadi penggantinya juga boleh satu orang.
    for (const y of terpakai) if (y.a.id !== x.a.id && bentrok(y) && y.a.data.guru !== x.a.data.guru) sibuk.add(String(y.g.data.pengganti))
    const calon = pegawai.filter((p) => p.aktif && p.jenis === 'Guru' && !absen.has(p.id) && !sibuk.has(p.id)).map((p): Calon => ({
      id: p.id,
      semapel: !!x.a.data.mapel && (!!p.mapelIds?.includes(String(x.a.data.mapel)) || jadwal.some((a) => a.data.guru === p.id && a.data.mapel === x.a.data.mapel)),
      sekelas: jadwal.some((a) => a.data.guru === p.id && a.data.rombel === x.a.data.rombel),
      jamHari: hariIni.filter((y) => y.a.data.guru === p.id).length + terpakai.filter((y) => y.g.data.pengganti === p.id && y.a.id !== x.a.id).length,
      bulanIni: ganti.filter((g) => g.data.pengganti === p.id && String(g.data.tanggal).startsWith(tgl.slice(0, 7))).length,
    })).sort((a, b) => Number(b.semapel) - Number(a.semapel) || Number(b.sekelas) - Number(a.sekelas) || a.jamHari - b.jamHari || a.bulanIni - b.bulanIni || a.id.localeCompare(b.id))
    return { jadwal: x.a, jam: tulisJam(x), mulai: x.mulai, selesai: x.selesai, guru: String(x.a.data.guru), alasan: absen.get(String(x.a.data.guru))!, tugas: ganti.find((g) => g.id === idPengganti(tgl, x.a.id)), calon }
  })
}

export const buatTugas = (tgl: string, k: JamKosong, pengganti: string): Arsip => ({
  id: idPengganti(tgl, k.jadwal.id), register: REG_PENGGANTI, dibuat: k.tugas?.dibuat ?? new Date().toISOString(),
  data: { ...k.tugas?.data, tanggal: tgl, jam: k.jam, rombel: k.jadwal.data.rombel, mapel: k.jadwal.data.mapel, guru: k.guru, alasan: k.alasan, pengganti },
})

/** Isi semua jam yang belum ada penggantinya, satu per satu supaya guru yang baru ditunjuk tidak dipakai dua kali. */
export function isiPengganti(b: Bahan): Arsip[] {
  const baru: Arsip[] = [], lewati = new Set<string>()
  for (;;) {
    const k = jamKosong({ ...b, arsip: [...b.arsip.filter((a) => !baru.some((x) => x.id === a.id)), ...baru] }).find((x) => !x.tugas && !lewati.has(x.jadwal.id))
    if (!k) return baru
    if (k.calon[0]) baru.push(buatTugas(b.tgl, k, k.calon[0].id)); else lewati.add(k.jadwal.id)
  }
}
