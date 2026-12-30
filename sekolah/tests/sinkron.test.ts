import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mem = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) })

const cloud = { waktu: undefined as string | undefined, isi: '', timpaan: 0 }
const lis = { punya: undefined as { serial: string; kode: string } | undefined }
vi.mock('../src/lisensi', () => ({
  lisensiBersama: async () => lis.punya,
  lebihBaru: async (a?: { serial: string }, b?: { serial: string }) => !!a && (!b || a.serial > b.serial),
  terimaLisensi: async (l?: { serial: string; kode: string }) => { if (l && (!lis.punya || l.serial > lis.punya.serial)) lis.punya = l },
}))
vi.mock('../src/cloud', () => ({
  aktifkanAkses: async () => {},
  googleTerhubung: () => true,
  cariBerkas: async () => (cloud.waktu ? { id: 'x', nama: 'sinkron-simas.simas.json', waktu: cloud.waktu } : undefined),
  timpa: async (_c: unknown, _n: string, isi: string) => { cloud.isi = isi; cloud.timpaan++; cloud.waktu = new Date(Date.now() + cloud.timpaan * 10000).toISOString() },
  unduh: async () => cloud.isi,
}))

import { IndexedDbBackend } from '../src/db'
import { getState, initStore, put, remove } from '../src/store'
import { ambilLisensi, bagikanLisensi, gabungCloud, sinkronSekarang, ubahStatus } from '../src/sinkron'
import type { CloudSetting, Siswa } from '../src/types'

const C: CloudSetting = { tujuan: 'webdav', sinkron: true, sandiOto: 'kata-sandi-sinkron-1' }
const murid = (id: string, nama: string) => ({ id, nama }) as unknown as Siswa

describe('sinkronisasi otomatis', () => {
  beforeEach(async () => {
    mem.clear(); cloud.waktu = undefined; cloud.isi = ''; cloud.timpaan = 0
    await initStore(new IndexedDbBackend(`sinkron-${Math.random()}`))
    ubahStatus({ fase: 'mati', kotor: 0 })
  })

  it('mengunggah data baru ke cloud lalu tersinkron', async () => {
    await put('siswa', murid('1', 'Budi'))
    mem.set('simas.sync.kotor', '1')
    await sinkronSekarang(C)
    expect(cloud.timpaan).toBe(1)
    expect(cloud.isi).toContain('terenkripsi')
    expect(cloud.isi).not.toContain('Budi')
    expect(mem.has('simas.sync.kotor')).toBe(false)
  })

  it('lisensi yang diaktifkan kemudian ikut terkirim sekali, lalu terbaca perangkat lain tanpa kata sandi', async () => {
    lis.punya = undefined
    await put('siswa', murid('1', 'Budi')); mem.set('simas.sync.kotor', '1')
    await sinkronSekarang(C); await sinkronSekarang(C)
    expect(cloud.timpaan).toBe(1)
    await expect(ambilLisensi({ ...C, sandiOto: undefined })).rejects.toThrow('Belum ada lisensi')
    lis.punya = { serial: 'S1', kode: 'K' }; bagikanLisensi()
    await sinkronSekarang(C); await sinkronSekarang(C); await sinkronSekarang(C)
    expect(cloud.timpaan).toBe(2)
    lis.punya = undefined
    await ambilLisensi({ ...C, sandiOto: undefined })
    expect(lis.punya).toEqual({ serial: 'S1', kode: 'K' })
    lis.punya = undefined
  })

  it('dua perangkat yang bekerja bersamaan mendapat gabungan, termasuk hapusan', async () => {
    const memA = new Map<string, string>(), memB = new Map<string, string>(), dbA = `A-${Math.random()}`, dbB = `B-${Math.random()}`
    let kini = mem
    const pakai = async (db: string, m: Map<string, string>) => {
      if (kini !== mem) { kini.clear(); mem.forEach((v, k) => kini.set(k, v)) }
      mem.clear(); m.forEach((v, k) => mem.set(k, v)); kini = m
      await initStore(new IndexedDbBackend(db)); ubahStatus({ fase: 'siap' })
    }
    const nama = () => getState().siswa.map((s) => s.nama).sort()
    const kotor = () => mem.set('simas.sync.kotor', '1')
    await pakai(dbA, memA)
    await put('siswa', murid('1', 'Budi')); await put('siswa', murid('2', 'Ani')); kotor()
    await sinkronSekarang(C)
    await pakai(dbB, memB) // perangkat kosong mengambil data bersama
    await sinkronSekarang(C)
    expect(nama()).toEqual(['Ani', 'Budi'])
    await put('siswa', murid('3', 'dari B')); await remove('siswa', '2'); kotor()
    await sinkronSekarang(C)
    await pakai(dbA, memA)
    await put('siswa', { ...murid('1', 'Budi'), telepon: '08' } as Siswa); kotor()
    await sinkronSekarang(C)
    expect(nama()).toEqual(['Budi', 'dari B'])
    await pakai(dbB, memB)
    await sinkronSekarang(C)
    expect(nama()).toEqual(['Budi', 'dari B'])
    expect(getState().siswa.find((s) => s.id === '1')!.telepon).toBe('08')
    const n = cloud.timpaan
    await sinkronSekarang(C)
    expect(cloud.timpaan).toBe(n) // tidak ada unggahan berulang tanpa perubahan
  })

  it('perangkat berisi data tidak digabung diam-diam saat pertama kali bertemu data bersama', async () => {
    await put('siswa', murid('1', 'Budi')); mem.set('simas.sync.kotor', '1')
    await sinkronSekarang(C)
    mem.clear()
    await initStore(new IndexedDbBackend(`lain-${Math.random()}`))
    await put('siswa', murid('9', 'Lokal')); mem.set('simas.sync.kotor', '1')
    const n = cloud.timpaan
    await sinkronSekarang(C)
    expect([cloud.timpaan, getState().siswa.length]).toEqual([n, 1])
    await gabungCloud(C)
    expect(getState().siswa.length).toBe(2)
  })

  it('tidak berjalan tanpa kata sandi yang cukup', async () => {
    await sinkronSekarang({ ...C, sandiOto: 'pendek' })
    expect(cloud.timpaan).toBe(0)
  })
})
