import { describe, expect, it } from 'vitest'
import { acaraPada, bacaTata, daftarAcara, hariSekolah, isiBaris, ringkasKeuangan, rpRingkas, siswaPerhatian, tataBawaan } from '../src/dasbor'
import { bacaJam, hariDari, jamPelajaran, kiniDanNanti, semuaBentrok, susunJadwal, tabelJadwal } from '../src/jadwal'
import type { Arsip, Rombel } from '../src/types'

const arsip = (id: string, register: string, data: Arsip['data']): Arsip => ({ id, register, data, dibuat: '' })
const kelas = (id: string, x: Partial<Rombel> = {}): Rombel => ({ id, nama: id, jenjang: 'SMP', tingkat: '7', tahunAjaran: '2026/2027', kurikulumId: 'merdeka', siswaIds: ['a', 'b'], ...x })
const j = (id: string, hari: string, jam: string) => arsip(id, 'jadwal', { hari, jam, rombel: 'A' })

describe('jadwal mingguan', () => {
  it('menggabung sel, menandai istirahat, dan menyatukan yang bertumpuk', () => {
    const t = tabelJadwal([j('1', 'Senin', '07.00-08.20'), j('2', 'Senin', '08.40-09.20'), j('3', 'Selasa', '07.00-07.40'), j('4', 'Rabu', '07.00-07.40'), j('5', 'Rabu', '07.20-08.20')])
    expect(t.map((b) => b.jeda)).toEqual([false, false, false, true, false])
    expect(t[0].sel.Senin).toMatchObject({ span: 3 }); expect(t[1].sel.Senin).toBeNull()
    expect(t[0].sel.Rabu?.isi.map((a) => a.id)).toEqual(['4', '5']); expect(t[0].sel.Rabu?.span).toBe(3)
    expect(tabelJadwal([])).toEqual([])
  })
  it('pelajaran kini dan berikutnya', () => {
    const d = [j('1', 'Senin', '07.00-08.00'), j('2', 'Senin', '08.00-09.00')]
    expect(hariDari('2026-12-21')).toBe('Senin'); expect(hariDari('2026-12-20')).toBeUndefined()
    const k = kiniDanNanti(d, 'Senin', 479); expect([k.kini?.a.id, k.nanti?.a.id]).toEqual(['1', '2'])
    expect(kiniDanNanti(d, 'Senin', 480).kini?.a.id).toBe('2')
  })
  it('menyusun otomatis tanpa bentrok dan tanpa menabrak istirahat', () => {
    const o = { mulai: 420, menitJp: 40, jpHari: 8, hari: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'], istirahat: [{ setelahJp: 4, menit: 20 }] }
    expect(jamPelajaran(o)[4].mulai).toBe(420 + 160 + 20)
    const ajar = Array.from({ length: 9 }, (_, i) => ({ mapelId: `m${i}`, guruId: `g${i}`, jp: i % 2 ? 3 : 5 }))
    const r = [kelas('A', { pembelajaran: ajar }), kelas('B', { pembelajaran: ajar }), kelas('C', { pembelajaran: ajar })]
    const ada = [arsip('x', 'jadwal', { hari: 'Senin', jam: '07.00-09.40', rombel: 'Z', guru: 'g0' })]
    const { hasil, sisa } = susunJadwal(r, o, ada)
    expect(sisa).toEqual([])
    const semua = [...ada, ...hasil.map((d, i) => arsip(`h${i}`, 'jadwal', d))]
    expect(semuaBentrok(semua, [...r, kelas('Z')])).toEqual([])
    expect(hasil.every((d) => { const x = bacaJam(d.jam)!; return !(x.mulai < 600 && x.selesai > 580) })).toBe(true)
    expect(hasil.reduce((a, d) => { const x = bacaJam(d.jam)!; return a + (x.selesai - x.mulai) / 40 }, 0)).toBe(3 * (5 * 5 + 4 * 3))
  })
  it('melaporkan JP yang tidak muat', () => {
    const o = { mulai: 420, menitJp: 40, jpHari: 2, hari: ['Senin'], istirahat: [] }
    expect(susunJadwal([kelas('A', { pembelajaran: [{ mapelId: 'm', jp: 5 }] })], o).sisa.reduce((a, x) => a + x.jp, 0)).toBe(3)
  })
})

describe('susunan dashboard', () => {
  const semua = () => true
  it('mengikuti peran dan hak', () => {
    expect(tataBawaan('bendahara', semua)[0].id).toBe('keuangan')
    expect(tataBawaan('admin', (h) => h !== 'keuangan' && h !== 'perpus').some((k) => ['keuangan', 'perpus'].includes(k.id))).toBe(false)
  })
  it('membuang susunan rusak', () => {
    expect(bacaTata('[{"id":"tugas","w":2},{"id":"tugas","w":3},{"id":"entah","w":2},{"id":"agenda","w":5},null]', 'admin', semua)).toEqual([{ id: 'tugas', w: 2 }])
    expect(bacaTata('{', 'guru', semua)).toEqual(tataBawaan('guru', semua))
    expect(bacaTata('[]', 'guru', semua)).toEqual([])
  })
  it('tidak menyisakan kolom kosong', () => {
    const f = (...w: number[]) => isiBaris(w.map((x) => ({ id: 'x', w: x as 2 })))
    expect(f(2, 2, 2, 4)).toEqual([2, 2, 2, 6]); expect(f(4, 3, 2)).toEqual([6, 3, 3]); expect(f(2, 6, 3, 3)).toEqual([6, 6, 3, 3]); expect(f()).toEqual([])
    for (const p of ['admin', 'kepsek', 'operator', 'wali', 'guru', 'bendahara', 'pustakawan', 'sarpras']) { const t = tataBawaan(p, semua); expect([p, isiBaris(t)]).toEqual([p, t.map((k) => k.w)]) }
  })
})

describe('isi widget', () => {
  const tg = (id: string, siswaId: string, jatuhTempo: string) => ({ id, siswaId, jenisId: 'j', nama: 'SPP', periode: '2026-12', tahunAjaran: '2026/2027', jumlah: 100000, jatuhTempo })
  const by = (tagihanId: string, tanggal: string, jumlah: number) => ({ id: tagihanId + tanggal, tagihanId, siswaId: 'a', tanggal, jumlah, metode: 'Tunai' as const, noKuitansi: '' })
  it('keuangan enam bulan lintas tahun', () => {
    const r = ringkasKeuangan([tg('1', 'a', '2027-01-01'), tg('2', 'b', '2027-02-10')], [by('1', '2026-12-05', 40000), by('1', '2027-01-03', 10000)], '2027-01-15')
    expect([r.bulanIni, r.bulanLalu, r.totalTunggak, r.belumTempo]).toEqual([10000, 40000, 50000, 100000])
    expect(r.enam.map((x) => x.bulan)).toEqual(['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01'])
    expect([rpRingkas(1250000), rpRingkas(500), rpRingkas(2e9)]).toEqual(['1,3 jt', '500', '2 M'])
  })
  it('siswa perlu perhatian', () => {
    const absen = ['01', '02', '03'].map((d) => ({ id: d, jenis: 'siswa' as const, tanggal: `2026-12-${d}`, rombelId: 'A', data: { a: { status: 'A' as const }, b: { status: d === '01' ? 'A' as const : 'H' as const }, luar: { status: 'A' as const } } }))
    const nilai = [{ id: 'n', tahunAjaran: '2026/2027', semester: 1 as const, rombelId: 'A', mapelId: 'm', tujuan: [], data: { a: { sas: 90 }, b: { sas: 50 } } }]
    const o = { rombel: [kelas('A')], absensi: absen, nilai, mapel: [{ id: 'm', kode: 'm', nama: 'IPA', jenjang: ['SMP' as const], urutan: 1, kkm: 75 }], semester: 1 as const, tunggak: [], hariIni: '2026-12-10' }
    expect(siswaPerhatian(o).map((x) => [x.siswaId, x.alpa, x.kurang])).toEqual([['a', 3, []], ['b', 0, ['IPA']]])
    expect(siswaPerhatian({ ...o, bolehMapel: () => false }).map((x) => x.siswaId)).toEqual(['a'])
  })
  it('agenda dan hari sekolah', () => {
    const a = daftarAcara([arsip('1', 'kaldik', { mulai: '2026-12-21', selesai: '2026-12-31', kegiatan: 'Libur', jenis: 'Libur semester' }), arsip('2', 'agenda', { tanggal: '2026-12-10', kegiatan: 'Rapat' }), arsip('3', 'agenda', { tanggal: '2026-12-11', kegiatan: 'X', status: 'Batal' })])
    expect(a.map((x) => x.id)).toEqual(['2', '1']); expect(acaraPada(a, '2026-12-25')).toHaveLength(1)
    expect([hariSekolah('2026-12-22', a), hariSekolah('2026-12-18', a), hariSekolah('2026-12-20', a), hariSekolah('2026-12-19', a, false)]).toEqual([false, true, false, false])
  })
})
