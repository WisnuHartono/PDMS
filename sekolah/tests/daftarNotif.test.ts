import { describe, expect, it } from 'vitest'
import type { Ajuan } from '../src/aturanPersetujuan'
import { catat, notifAjuan, notifHarian, yangBaru } from '../src/daftarNotif'
import type { Absensi, Arsip, Pegawai, Sekolah, Siswa } from '../src/types'

const sesi = (peran: string, pegawaiId?: string) => ({ akun: { username: 'u', pegawaiId }, peran: { id: peran } }) as never
const a = (o: Partial<Ajuan>): Ajuan => ({ kunci: 'c1', jenis: 'Cuti', judul: 'Izin: Ani', ket: '23 Des', pengaju: 'Ani', tanggal: '2026-12-23', status: 'diajukan', milik: false, ...o })
const sk = {} as Sekolah, hari = '2026-12-23'

describe('notifikasi ajuan', () => {
  it('kepala sekolah melihat yang menunggu, pengaju melihat keputusannya selama 7 hari', () => {
    expect(notifAjuan([a({})], sesi('kepsek'), sk, hari)[0]).toMatchObject({ judul: 'Izin: Ani', ajuan: { kunci: 'c1' } })
    expect(notifAjuan([a({ milik: true })], sesi('guru', 'p1'), sk, hari)).toEqual([])
    const putus = a({ milik: true, status: 'disetujui', tglPutusan: '2026-12-22' })
    expect(notifAjuan([putus], sesi('guru', 'p1'), sk, hari)[0]).toMatchObject({ judul: 'Cuti atau izin Anda disetujui', kabar: true, nada: 'ok' })
    expect(notifAjuan([{ ...putus, tglPutusan: '2026-12-10' }], sesi('guru', 'p1'), sk, hari)).toEqual([])
    expect(notifAjuan([{ ...putus, milik: false }], sesi('kepsek'), sk, hari)).toEqual([])
  })
  it('muncul sekali, muncul lagi bila bertambah atau diajukan ulang', () => {
    const x = notifAjuan([a({})], sesi('kepsek'), sk, hari), jejak = catat(x)
    expect(yangBaru(x, {})).toHaveLength(1); expect(yangBaru(x, jejak)).toHaveLength(0)
    expect(yangBaru([{ ...x[0], n: 2 }], jejak)).toHaveLength(1)
    expect(yangBaru(x, catat([]))).toHaveLength(1)
  })
})

it('izin dan ketidakhadiran hari ini mengikuti hak akses', () => {
  const absensi = [{ id: 'x', jenis: 'siswa', tanggal: hari, data: { s1: { status: 'I' }, s2: { status: 'A' }, s3: { status: 'S' } } }] as Absensi[]
  const arsip = [{ id: 'c', register: 'cuti', dibuat: '', data: { pegawai: 'p1', status: 'Disetujui', jenis: 'Cuti tahunan', mulai: '2026-12-22', selesai: '2026-12-24' } }] as Arsip[]
  const o = { hari, absensi, arsip, siswa: new Map(['s1', 's2', 's3'].map((id) => [id, { id, nama: id } as Siswa])), pegawai: [{ id: 'p1', nama: 'Ani', aktif: true } as Pegawai] }
  const n = notifHarian({ ...o, bolehSiswa: (id) => id !== 's3', lihatPegawai: true })
  expect(n.map((x) => [x.id.split('|')[0], x.n])).toEqual([['alpa', 1], ['izin', 1], ['pegawai', 1]])
  expect(n[2].ket).toBe('Ani (cuti tahunan)')
  expect(notifHarian({ ...o, lihatPegawai: false })).toEqual([])
})
