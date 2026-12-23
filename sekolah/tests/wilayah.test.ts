import { beforeAll, describe, expect, it } from 'vitest'
import { cariWilayah, muatWilayah, tebakAlamat, type Wilayah } from '../src/wilayah'

describe('wilayah', () => {
  let d: Wilayah[]
  beforeAll(async () => { d = await muatWilayah() })
  const dago = { kelurahan: 'Dago', kecamatan: 'Coblong', kabupaten: 'Kota Bandung', provinsi: 'Jawa Barat', kodePos: '40135' }

  it('data lengkap dan kode pos turunan benar', () => {
    expect(d).toHaveLength(83762)
    expect(d.every((w) => /^\d{5}$/.test(w.pos))).toBe(true)
  })
  it('memecah alamat lengkap dalam berbagai penulisan', () => {
    for (const t of [
      'Jl. Dago No. 10 RT 01/02, Dago, Coblong, Bandung',
      'Jl. Dago No. 10 RT 01/02 Kel. Dago Kec. Coblong Kota Bandung 40135',
      'Jl. Dago No. 10 RT 01/02, Kelurahan Dago, Kecamatan Coblong, Kota Bandung, Provinsi Jawa Barat, Kode Pos 40135',
      'Jl. Dago No. 10 RT 01/02, DAGO, COBLONG, KOTA BANDUNG, JAWA BARAT',
    ]) expect(tebakAlamat(d, t).isi, t).toEqual({ alamat: 'Jl. Dago No. 10 RT 01/02', ...dago })
  })
  it('tidak menebak dari nama jalan saja', () => {
    expect(tebakAlamat(d, 'Jl. Melati No. 33')).toEqual({ pilihan: [] })
    expect(tebakAlamat(d, 'Jl. Merdeka 5, Bandung').isi).toBeUndefined()
  })
  it('kecamatan tanpa kelurahan: kelurahan dibiarkan kosong', () => {
    const r = tebakAlamat(d, 'Jl. X 1, Kec. Coblong, Kota Bandung')
    expect(r.isi).toMatchObject({ kelurahan: undefined, kecamatan: 'Coblong', kabupaten: 'Kota Bandung' })
    expect(r.pilihan.length).toBeGreaterThan(1)
  })
  it('kabupaten dan kota bernama sama dibedakan', () => {
    expect(tebakAlamat(d, 'Jl. X 1, Dago, Coblong, Kabupaten Bandung').isi).toBeUndefined()
  })
  it('pencarian: nama, kode pos, dan kedekatan dengan sekolah', () => {
    expect(cariWilayah(d, 'dago coblong')[0]).toMatchObject({ desa: 'Dago', kec: 'Coblong' })
    expect(cariWilayah(d, 'dago', 'Kota Bandung')[0].kab).toBe('Kota Bandung')
    expect(cariWilayah(d, '40135').every((w) => w.pos === '40135')).toBe(true)
    expect(cariWilayah(d, 'da')).toEqual([])
  })
})
