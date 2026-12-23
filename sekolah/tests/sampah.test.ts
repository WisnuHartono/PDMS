import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { IndexedDbBackend } from '../src/db'
import { buangSampahLama, getState, initStore, pantauHapus, pulihkanSampah, put, remove } from '../src/store'

const buku = (id: string) => ({ id, kode: id, judul: `Buku ${id}`, jumlah: 1 })
let n = 0
beforeEach(async () => { await initStore(new IndexedDbBackend(`sampah-${n++}`)) })

it('data yang dihapus bisa diurungkan per tindakan', async () => {
  let grup = ''
  pantauHapus((g) => { grup = g })
  await put('buku', buku('a')); await put('buku', buku('b'))
  await remove('buku', 'a'); await remove('buku', 'b')
  expect(new Set(getState().sampah.map((s) => s.grup))).toEqual(new Set([grup]))
  expect(await pulihkanSampah((s) => s.grup === grup)).toEqual({ pulih: 2, lewat: 0 })
  expect(getState().buku.map((b) => b.judul)).toEqual(['Buku a', 'Buku b'])
  expect(getState().sampah).toEqual([])
})
it('tidak menimpa data yang sudah dibuat lagi', async () => {
  await put('buku', buku('a')); await remove('buku', 'a')
  await put('buku', { ...buku('a'), judul: 'Baru' })
  expect(await pulihkanSampah(() => true)).toEqual({ pulih: 0, lewat: 1 })
  expect(getState().buku[0].judul).toBe('Baru')
})
it('penghapusan tetap tidak masuk tempat sampah, yang lewat 30 hari dibuang', async () => {
  await put('buku', buku('a')); await remove('buku', 'a', true)
  expect(getState().sampah).toEqual([])
  await put('buku', buku('c')); await remove('buku', 'c')
  await buangSampahLama(Date.now() + 29 * 864e5); expect(getState().sampah).toHaveLength(1)
  await buangSampahLama(Date.now() + 31 * 864e5); expect(getState().sampah).toHaveLength(0)
})
