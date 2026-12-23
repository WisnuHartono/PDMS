import 'fake-indexeddb/auto'
import { beforeEach, expect, it, vi } from 'vitest'
import { _simpanAkun, pasangAwal, type Sesi } from '../src/security/akun'
import { bungkusDek, dekBaru } from '../src/security/crypto'
import { lupakanSesi, pulihkanSesi, simpanSesi } from '../src/security/lanjutSesi'

const isi = new Map<string, string>()
vi.stubGlobal('sessionStorage', { getItem: (k: string) => isi.get(k) ?? null, setItem: (k: string, v: string) => void isi.set(k, v), removeItem: (k: string) => void isi.delete(k) })
let s: Sesi
beforeEach(async () => { s ??= (await pasangAwal({ username: 'admin', nama: 'Admin', password: 'qZ7#vLm9$Xr2@Tp8wN' })).sesi; await simpanSesi(s) })

it('sesi pulih setelah disegarkan dengan kunci data yang sama, dan kuncinya tidak tersimpan terbuka', async () => {
  const p = await pulihkanSesi(), raw = async (k: CryptoKey) => Buffer.from(await crypto.subtle.exportKey('raw', k)).toString('base64')
  expect(p?.akun.id).toBe(s.akun.id)
  expect(await raw(p!.dek)).toBe(await raw(s.dek))
  expect([...isi.values()].join()).not.toContain(await raw(s.dek))
})
it('tidak pulih setelah keluar, setelah lama diam, atau tanpa catatan aktivitas', async () => {
  lupakanSesi(); expect(await pulihkanSesi()).toBeUndefined()
  await simpanSesi(s); isi.set('simas.sesiAktif', String(Date.now() - 16 * 60_000)); expect(await pulihkanSesi()).toBeUndefined()
  expect(isi.size).toBe(0)
  await simpanSesi(s); isi.delete('simas.sesiAktif'); expect(await pulihkanSesi()).toBeUndefined()
})
it('tidak pulih bila kata sandi diganti atau akun dinonaktifkan', async () => {
  await _simpanAkun({ ...s.akun, aktif: false }); expect(await pulihkanSesi()).toBeUndefined()
  await simpanSesi(s); await _simpanAkun({ ...s.akun, dekWrap: await bungkusDek(s.dek, await dekBaru()) }); expect(await pulihkanSesi()).toBeUndefined()
})
