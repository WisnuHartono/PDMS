import { expect, it } from 'vitest'
import { kolomJudul, modeTabel, type Baris } from '../src/tabelHp'

const s = (teks: string, isian = 0, tebal = false) => ({ teks, isian, tebal, gabung: false })

it('daftar menjadi kartu, tabel isian tetap tabel, tabel kecil dibiarkan', () => {
  const daftar: Baris[] = [[s(''), s('260001'), s('Raka', 0, true), s('L')]]
  expect(modeTabel(['', 'No Induk', 'Nama', 'L/P'], daftar)).toBe('kartu')
  expect(modeTabel(['No', 'Nama', 'TP1', 'TP2', 'SAS'], [[s('1'), s('Raka'), s('', 1), s('', 1), s('', 1)]])).toBe('geser')
  expect(modeTabel(['', 'Nama', 'NIS', 'Kelas'], daftar, true)).toBe('geser')
  expect(modeTabel(['Nama', 'Jumlah'], [])).toBeUndefined()
})

it('judul kartu memakai kolom nama, lalu kolom tebal, lalu kolom pertama selain nomor', () => {
  expect(kolomJudul(['No', 'NIS', 'Nama'], [])).toBe(2)
  expect(kolomJudul(['No', 'Kode', 'Barang'], [[s('1'), s('A1'), s('Meja', 0, true)]])).toBe(2)
  expect(kolomJudul(['No', 'Kode', 'Barang'], [[s('1'), s('A1'), s('Meja')]])).toBe(1)
})
