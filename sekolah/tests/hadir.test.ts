import { expect, test } from 'vitest'
import { belumTercatat, lembarSebelum, sisanyaHadir, statusTombol, terapkan } from '../src/hadir'
import { STATUS_HADIR_PEGAWAI, STATUS_HADIR_SISWA, type Absensi } from '../src/types'

test('sisanya hadir tidak menimpa catatan yang sudah ada', () => {
  const data = { a: { status: 'S' as const, ket: 'Demam' } }
  const hasil = terapkan(data, sisanyaHadir(['a', 'b'], data))
  expect(hasil).toEqual({ a: { status: 'S', ket: 'Demam' }, b: { status: 'H' } })
  expect(belumTercatat(['a', 'b', 'c'], { data: hasil })).toBe(1)
  expect(belumTercatat(['a'])).toBe(1)
  expect(terapkan(hasil, { b: undefined })).toEqual(data)
})
test('lembar sebelumnya diambil dari kelas yang sama', () => {
  const l = (tanggal: string, rombelId?: string): Absensi => ({ id: tanggal + rombelId, jenis: rombelId ? 'siswa' : 'pegawai', tanggal, rombelId, data: {} })
  const s = [l('2026-12-17', 'x'), l('2026-12-18', 'x'), l('2026-12-21', 'y'), l('2026-12-22', 'x'), l('2026-12-21')]
  expect(lembarSebelum(s, 'siswa', '2026-12-22', 'x')?.tanggal).toBe('2026-12-18')
  expect(lembarSebelum(s, 'pegawai', '2026-12-22')?.tanggal).toBe('2026-12-21')
  expect(lembarSebelum(s, 'siswa', '2026-12-17', 'x')).toBeUndefined()
})
test('huruf papan ketik', () => {
  expect(statusTombol('s', STATUS_HADIR_SISWA)).toBe('S')
  expect(statusTombol('d', STATUS_HADIR_PEGAWAI)).toBe('DL')
  expect(statusTombol('d', STATUS_HADIR_SISWA)).toBeUndefined()
})
