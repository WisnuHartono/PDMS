import { describe, expect, it } from 'vitest'
import { bacaNik, bacaNip, emailSah, imt, lama, nisBerikut, usiaTidakLazim } from '../src/isian'

const ref = new Date(2026, 11, 22)
describe('bantuan isian', () => {
  it('membaca NIK laki-laki, perempuan, dan abad', () => {
    expect(bacaNik('3273011205150001', 0, ref)).toEqual({ tanggalLahir: '2015-05-12', jk: 'L' })
    expect(bacaNik('3273015205150001', 0, ref)).toEqual({ tanggalLahir: '2015-05-12', jk: 'P' })
    expect(bacaNik('3273011205150001', 17, ref)?.tanggalLahir).toBe('1915-05-12')
    expect(bacaNik('3273011205850001', 17, ref)?.tanggalLahir).toBe('1985-05-12')
  })
  it('menolak NIK dengan tanggal mustahil atau panjang salah', () => {
    expect(bacaNik('3273013102150001', 0, ref)).toBeUndefined()
    expect(bacaNik('327301', 0, ref)).toBeUndefined()
  })
  it('membaca NIP PNS dan PPPK', () => {
    expect(bacaNip('198505122010012003')).toEqual({ tanggalLahir: '1985-05-12', jk: 'P', tmt: '2010-01-01' })
    expect(bacaNip('198505122022211003')).toEqual({ tanggalLahir: '1985-05-12', jk: 'L', tmt: undefined })
  })
  it('menghitung lama waktu', () => {
    expect(lama('2016-08-22', ref)).toBe('10 tahun 4 bulan')
    expect(lama('2016-12-23', ref)).toBe('9 tahun 11 bulan')
    expect(lama('2026-12-01', ref)).toBe('0 bulan')
    expect(lama('2027-01-01', ref)).toBeUndefined()
  })
  it('nomor induk berikutnya mempertahankan nol di depan', () => {
    expect(nisBerikut(['0098', '0099', 'A-12'])).toBe('0100')
    expect(nisBerikut(['', 'X1'])).toBeUndefined()
  })
  it('usia, IMT, email', () => {
    expect(usiaTidakLazim('SD', 10)).toBeUndefined()
    expect(usiaTidakLazim('SD', 20)).toContain('6–13')
    expect(imt(140, 35)).toBeCloseTo(17.86, 2)
    expect(emailSah('a@b')).toBe(false); expect(emailSah('a@b.id')).toBe(true); expect(emailSah('')).toBe(true)
  })
})
