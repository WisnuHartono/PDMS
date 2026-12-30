import { describe, expect, it } from 'vitest'
import { catat, gabungDok, gabungDraf, gabungSemua, type Data, type PetaJejak } from '../src/gabung'
import { COLLECTIONS } from '../src/types'

const kosong = () => Object.fromEntries(COLLECTIONS.map((c) => [c, []])) as unknown as Data
const D = (o: Record<string, unknown>) => o as { id: string }

describe('penggabungan data', () => {
  it('absensi diisi dua guru untuk siswa berbeda: keduanya bertahan', () => {
    const awal = D({ id: 'a', data: { s1: { status: 'H' } } }), j = { t: 10 }
    const a = D({ id: 'a', data: { s1: { status: 'H' }, s2: { status: 'A' } } }), b = D({ id: 'a', data: { s1: { status: 'S' } } })
    const r = gabungDok('absensi', a, catat('absensi', awal, a, j, 20), b, catat('absensi', awal, b, j, 21))
    expect(r.dok).toEqual({ id: 'a', data: { s1: { status: 'S' }, s2: { status: 'A' } } })
    expect([r.bedaA, r.bedaB]).toEqual([true, true])
  })
  it('isian yang dihapus tidak hidup lagi; anggota kelas digabung per siswa', () => {
    const awal = D({ id: 'r', nama: '7A', ket: 'x', siswaIds: ['1', '2'] }), j = { t: 1 }
    const a = D({ id: 'r', nama: '7A', siswaIds: ['2', '3'] }), b = D({ id: 'r', nama: '7A', ket: 'x', siswaIds: ['1', '2', '4'] })
    const r = gabungDok('rombel', a, catat('rombel', awal, a, j, 5), b, catat('rombel', awal, b, j, 6)).dok as unknown as { siswaIds: string[]; ket?: string }
    expect([...r.siswaIds].sort()).toEqual(['2', '3', '4'])
    expect(r.ket).toBeUndefined()
  })
  it('hapus menang atas isian lama, kalah dari perubahan sesudahnya', () => {
    const d = D({ id: 'x', nama: 'B' })
    expect(gabungDok('siswa', undefined, { t: 9, h: 9 }, d, { t: 5 }).dok).toBeUndefined()
    expect(gabungDok('siswa', undefined, { t: 9, h: 9 }, d, { t: 5, f: { nama: 12 } }).dok).toEqual(d)
  })
  it('pengaturan cloud tetap milik perangkat', () => {
    const a = D({ id: 'profil', nama: 'Lama', cloud: { tujuan: 'folder', folder: 'C:/x' } }), b = D({ id: 'profil', nama: 'Baru' })
    expect(gabungDok('sekolah', a, { t: 1 }, b, { t: 2 }).dok).toEqual({ id: 'profil', nama: 'Baru', cloud: { tujuan: 'folder', folder: 'C:/x' } })
  })
  it('tiga perangkat berakhir dengan isi yang sama lewat cloud (acak)', () => {
    let s = 7; const acak = (n: number) => (s = (s * 1103515245 + 12345) % 2147483648) % n
    for (let u = 0; u < 200; u++) {
      const alat = [0, 1, 2].map(() => ({ d: kosong(), j: {} as PetaJejak }))
      let w = 1
      for (let i = 0; i < 25; i++) {
        const x = alat[acak(3)], id = `s${acak(3)}`, k = `siswa|${id}`, lama = x.d.siswa.find((q) => q.id === id) as unknown as Record<string, unknown> | undefined
        w += acak(2) // sebagian perubahan berwaktu sama
        if (lama && acak(5) === 0) { x.d = { ...x.d, siswa: x.d.siswa.filter((q) => q.id !== id) }; x.j[k] = { t: w, h: w }; continue }
        const baru = { ...lama, id, [`f${acak(3)}`]: acak(4) || undefined } as Record<string, unknown>
        x.j[k] = catat('siswa', lama, baru, x.j[k], w)
        x.d = { ...x.d, siswa: [...x.d.siswa.filter((q) => q.id !== id), baru as never] }
      }
      const rapi = (d: Data) => JSON.stringify(JSON.parse(JSON.stringify(d.siswa)).map((q: object) => Object.entries(q).sort()).sort())
      const g = (p: typeof alat[0], q: typeof alat[0]) => { const r = gabungSemua(p.d, p.j, q.d, q.j); return { d: r.data, j: r.jejak, r } }
      // cloud sebagai titik temu: setelah beberapa putaran semua perangkat dan cloud harus berisi sama
      let cloud = { d: kosong(), j: {} as PetaJejak }
      for (const n of [0, 1, 2, acak(3), 0, 1, 2]) { const r = g(alat[n], cloud); alat[n] = { d: r.d, j: r.j }; if (r.r.bedaCloud) cloud = { d: r.d, j: r.j } }
      for (const x of alat) {
        expect(rapi(x.d)).toBe(rapi(cloud.d))
        const r = g(x, cloud).r
        expect([r.ubahLokal.length, r.bedaCloud]).toEqual([0, false])
      }
    }
  })
  it('draf yang sedang diketik dipertahankan', () => {
    expect(gabungDraf({ a: { x: 1 }, b: { x: 1 } }, { a: { x: 9 }, b: { x: 1 } }, { a: { x: 1, y: 2 }, b: { x: 5 }, c: { x: 3 } } as never)).toEqual({ a: { x: 9, y: 2 }, b: { x: 5 }, c: { x: 3 } })
  })
})
