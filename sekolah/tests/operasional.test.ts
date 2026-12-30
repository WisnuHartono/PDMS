import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { bolehSahkan, daftarAjuan, idRapor, REG_RAPOR, sidikRapor } from '../src/aturanPersetujuan'
import { buatTugas, guruAbsen, isiPengganti, jamKosong } from '../src/cariPengganti'
import { dataBulanan } from '../src/dataBulanan'
import { IndexedDbBackend } from '../src/db'
import { langkahAwal } from '../src/langkahAwal'
import type { Sesi } from '../src/security/akun'
import { exportTerenkripsi, getState, initStore, put, ujiCadangan } from '../src/store'
import type { Absensi, Arsip, LembarNilai, Pegawai, Rombel, Sekolah, Siswa } from '../src/types'

const TA = '2026/2027', SENIN = '2026-12-21'
const arsip = (id: string, register: string, data: Arsip['data'], x: Partial<Arsip> = {}): Arsip => ({ id, register, data, dibuat: '2026-12-01', ...x })
const kelas = (id: string, x: Partial<Rombel> = {}): Rombel => ({ id, nama: id, jenjang: 'SMP', tingkat: '7', tahunAjaran: TA, kurikulumId: 'merdeka', siswaIds: ['a', 'b'], ...x })
const guru = (id: string, x: Partial<Pegawai> = {}) => ({ id, nama: id, jenis: 'Guru', aktif: true, ...x }) as Pegawai
const jadwal = (id: string, rombel: string, jam: string, g: string, mapel: string) => arsip(id, 'jadwal', { hari: 'Senin', jam, rombel, guru: g, mapel })
const hadir = (data: Record<string, string>): Absensi => ({ id: 'p', jenis: 'pegawai', tanggal: SENIN, data: Object.fromEntries(Object.entries(data).map(([k, status]) => [k, { status }])) }) as unknown as Absensi
const sesi = (peran: string, pegawaiId?: string) => ({ akun: { username: `u-${pegawaiId ?? peran}`, pegawaiId }, peran: { id: peran, halaman: [] } }) as unknown as Sesi

describe('guru pengganti', () => {
  const dasar = { tgl: SENIN, rombel: [kelas('7A'), kelas('7B')], ta: TA, pegawai: [guru('g1'), guru('g2'), guru('g3'), guru('g4', { aktif: false })] }
  const jdw = [jadwal('1', '7A', '07.00-08.00', 'g1', 'mtk'), jadwal('2', '7B', '07.30-08.30', 'g2', 'ipa'), jadwal('3', '7B', '09.00-10.00', 'g1', 'mtk'), jadwal('4', '7B', '10.00-11.00', 'g3', 'mtk')]
  it('cuti disetujui dihitung tidak hadir, absensi hadir mengalahkannya', () => {
    const cuti = (status: string) => arsip('c', 'cuti', { pegawai: 'g1', jenis: 'Izin', mulai: '2026-12-20', selesai: '2026-12-22', status })
    expect(guruAbsen(SENIN, [], [cuti('Disetujui')]).get('g1')).toBe('Izin')
    expect(guruAbsen(SENIN, [], [cuti('Diajukan')]).size).toBe(0)
    expect(guruAbsen(SENIN, [hadir({ g1: 'H' })], [cuti('Disetujui')]).size).toBe(0)
  })
  it('tidak menawarkan guru yang bentrok, dan mendahulukan mapel yang sama', () => {
    const k = jamKosong({ ...dasar, arsip: jdw, absensi: [hadir({ g1: 'S' })] })
    expect(k.map((x) => x.jadwal.id)).toEqual(['1', '3'])
    expect(k[0].calon.map((c) => c.id)).toEqual(['g3']) // g2 mengajar 07.30, g4 tidak aktif
    expect(k[1].calon[0]).toMatchObject({ id: 'g3', semapel: true })
  })
  it('isi otomatis tidak memakai satu guru di dua kelas pada jam yang sama', () => {
    const a = [jadwal('1', '7A', '07.00-08.00', 'g1', 'mtk'), jadwal('2', '7B', '07.30-08.30', 'g2', 'mtk')]
    const b = isiPengganti({ ...dasar, arsip: a, absensi: [hadir({ g1: 'S', g2: 'A' })] })
    expect(b).toHaveLength(1); expect(b[0].data.pengganti).toBe('g3')
  })
  it('menukar pengganti mempertahankan tugas siswa', () => {
    const k = jamKosong({ ...dasar, arsip: jdw, absensi: [hadir({ g1: 'S' })] })[0]
    const t = buatTugas(SENIN, k, 'g3'); t.data.tugas = 'LKPD 1'
    const k2 = jamKosong({ ...dasar, arsip: [...jdw, t], absensi: [hadir({ g1: 'S' })] })[0]
    expect(k2.tugas?.id).toBe(t.id); expect(buatTugas(SENIN, k2, 'g2').data).toMatchObject({ tugas: 'LKPD 1', pengganti: 'g2' })
  })
})

describe('persetujuan', () => {
  const sekolah = { kepalaSekolahId: 'k', wakaKurikulumId: 'w', tahunAjaranAktif: TA } as Sekolah
  it('hanya pengesah yang berhak', () => {
    expect(bolehSahkan('Cuti', sesi('guru', 'k'), sekolah)).toBe(true)
    expect([bolehSahkan('Rapor', sesi('guru', 'w'), sekolah), bolehSahkan('Cuti', sesi('guru', 'w'), sekolah)]).toEqual([true, false])
    expect([bolehSahkan('RPP', sesi('operator'), sekolah), bolehSahkan('RPP', null, sekolah), bolehSahkan('Surat', sesi('guru'), {} as Sekolah)]).toEqual([false, false, false])
  })
  it('guru hanya melihat ajuannya sendiri', () => {
    const a = [arsip('1', 'cuti', { pegawai: 'g1', mulai: SENIN, status: 'Diajukan' }), arsip('2', 'cuti', { pegawai: 'g2', mulai: SENIN, status: 'Disetujui' })]
    const o = { sekolah, rpp: [], arsip: a, rombel: [], mapel: [], pegawai: [guru('g1'), guru('g2')], surat: [] }
    expect(daftarAjuan({ ...o, sesi: sesi('guru', 'g1') }).map((x) => x.kunci)).toEqual(['1'])
    expect(daftarAjuan({ ...o, sesi: sesi('kepsek') }).map((x) => [x.kunci, x.status])).toEqual([['1', 'diajukan'], ['2', 'disetujui']])
  })
  it('sidik rapor berubah hanya bila nilai kelas dan semester itu berubah', () => {
    const r = kelas('7A'), n = (sem: 1 | 2, v: number) => ({ id: `n${sem}`, rombelId: '7A', mapelId: 'm', tahunAjaran: TA, semester: sem, data: { a: { v } } }) as unknown as LembarNilai
    const s = sidikRapor(r, 1, [n(1, 80), n(2, 70)], [])
    expect(sidikRapor(r, 1, [n(2, 71), n(1, 80)], [])).toBe(s); expect(sidikRapor(r, 1, [n(1, 81)], [])).not.toBe(s)
    expect(idRapor(r, 1)).toBe(`${REG_RAPOR}|${TA}|1|7A`)
  })
})

describe('data sekolah', () => {
  it('panduan awal membaca keadaan data', () => {
    const o = { sekolah: { nama: 'Nama Sekolah', tahunAjaranAktif: TA, semesterAktif: 1 } as Sekolah, pegawai: [], siswa: [] as Siswa[], rombel: [] as Rombel[], arsip: [], akun: 0, ta: TA, semester: 1 as const }
    expect(langkahAwal(o).filter((l) => l.beres).map((l) => l.id)).toEqual(['ta'])
    const siswa = [{ id: 'a', status: 'Aktif' }, { id: 'c', status: 'Aktif' }] as Siswa[]
    expect(langkahAwal({ ...o, siswa, rombel: [kelas('7A')] }).find((l) => l.id === 'kelas')).toMatchObject({ beres: false, ket: '1 siswa belum masuk kelas' })
  })
  it('menguji cadangan tanpa mengubah data, dan laporan bulanan menghitung bulan itu saja', async () => {
    await initStore(new IndexedDbBackend('operasional'))
    await put('siswa', { id: 'a', nama: 'Ani', status: 'Aktif' } as Siswa)
    await put('rombel', kelas('7A', { siswaIds: ['a'] }))
    for (const [t, status] of [['2026-11-30', 'A'], ['2026-12-01', 'H'], ['2026-12-02', 'A'], ['2026-12-03', 'S'], ['2026-12-04', 'H']]) await put('absensi', { id: t, jenis: 'siswa', rombelId: '7A', tanggal: t, data: { a: { status } } } as unknown as Absensi)
    const d = dataBulanan(getState(), '2026-12', '2026-12-22')
    expect([d.kelas[0].hari, d.totalSiswa.A, d.persenSiswa]).toEqual([4, 1, 50])
    expect(dataBulanan(getState(), '2026-08', '2026-12-22').persenSiswa).toBeUndefined()

    const teks = await exportTerenkripsi('sandi-cadangan-1'), awal = getState().siswa
    await put('siswa', { id: 'b', nama: 'Budi', status: 'Aktif' } as Siswa)
    const h = await ujiCadangan(teks, 'sandi-cadangan-1')
    expect(h.utuh).toBe(true); expect(h.baris.find((b) => b.col === 'siswa')).toMatchObject({ berkas: awal.length, kini: awal.length + 1, rusak: 0 })
    expect(getState().siswa).toHaveLength(awal.length + 1)
    await expect(ujiCadangan(teks, 'sandi-salah-123')).rejects.toThrow()
    await expect(ujiCadangan(teks.slice(0, 200), 'sandi-cadangan-1')).rejects.toThrow('Berkas rusak')
  })
})
