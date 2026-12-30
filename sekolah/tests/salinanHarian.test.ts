import 'fake-indexeddb/auto'
import { beforeAll, expect, it } from 'vitest'
import { SEBELUM_PULIH, bukaHarian, cekCadanganHarian, daftarHarian, gantiDenganSalinan, kembalikan, simpanHarian, yangHilang } from '../src/salinanHarian'
import { jatuhTempo, slotTerakhir } from '../src/cloud'
import { IndexedDbBackend } from '../src/db'
import { setSesi } from '../src/security/sesi'
import { getState, initStore, put, remove, resetAll } from '../src/store'
import { isoDate } from '../src/util'

beforeAll(async () => {
  const dek = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
  setSesi({ akun: { id: 'a', nama: 'Admin', peran: 'admin' }, dek } as never)
  await initStore(new IndexedDbBackend('harian'))
})
it('jadwal: jam yang belum tiba memakai slot kemarin', () => {
  expect(isoDate(slotTerakhir('15:00', new Date(2026, 11, 23, 14, 59)))).toBe('2026-12-22')
  expect(isoDate(slotTerakhir('15:00', new Date(2026, 11, 23, 15, 0)))).toBe('2026-12-23')
  const c = { tujuan: 'hub' as const, otomatis: 'harian' as const, sandiOto: 'kata-sandi-panjang', jamCadangan: '15:00', terakhir: new Date(2026, 11, 22, 15, 2).toISOString() }
  expect(jatuhTempo(c, new Date(2026, 11, 23, 14, 0))).toBe(false)
  expect(jatuhTempo(c, new Date(2026, 11, 23, 15, 5))).toBe(true)
})
it('satu salinan per hari, data terhapus bisa diambil tanpa mengubah yang lain', async () => {
  await cekCadanganHarian(new Date(2026, 11, 20, 16))
  expect(await daftarHarian()).toHaveLength(0) // belum ada isi
  await put('ekskul', { id: 'e1', nama: 'Pramuka' }); await put('ekskul', { id: 'e2', nama: 'Futsal' })
  await cekCadanganHarian(new Date(2026, 11, 21, 16)); await cekCadanganHarian(new Date(2026, 11, 21, 18))
  expect((await daftarHarian()).map((x) => x.tgl)).toEqual(['2026-12-21'])
  await remove('ekskul', 'e1'); await put('ekskul', { id: 'e2', nama: 'Futsal Putra' })
  const h = yangHilang(await bukaHarian('2026-12-21'))
  expect(h).toEqual([{ col: 'ekskul', isi: [{ id: 'e1', nama: 'Pramuka' }] }])
  expect(await kembalikan(h)).toBe(1)
  expect(getState().ekskul.map((e) => e.nama).sort()).toEqual(['Futsal Putra', 'Pramuka'])
  expect(getState().sampah).toHaveLength(0)
})
it('salinan selamat dari Hapus semua data, dan pemulihan penuh bisa dibatalkan', async () => {
  await resetAll()
  await cekCadanganHarian(new Date(2026, 11, 22, 16)) // data kosong tidak menggantikan apa pun
  expect((await daftarHarian()).map((x) => x.tgl)).toEqual(['2026-12-21'])
  await put('ekskul', { id: 'e9', nama: 'Baru' })
  await gantiDenganSalinan(await bukaHarian('2026-12-21'))
  expect(getState().ekskul.map((e) => e.id).sort()).toEqual(['e1', 'e2'])
  expect((await bukaHarian(SEBELUM_PULIH)).ekskul).toEqual([{ id: 'e9', nama: 'Baru' }])
})
it('hanya menyimpan sejumlah hari yang dipilih', async () => {
  for (const d of ['2026-12-23', '2026-12-24', '2026-12-25']) { await new Promise((r) => setTimeout(r, 3)); await simpanHarian(d, 2) }
  expect((await daftarHarian()).map((x) => x.tgl)).toEqual(['2026-12-25', '2026-12-24', SEBELUM_PULIH])
})
