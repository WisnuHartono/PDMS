import { describe, expect, it } from 'vitest'
import { putihJadiBening, tajamkan } from '../src/logo'

describe('tanda air', () => {
  const w = 12, h = 4
  const buat = (f: (x: number) => [number, number]) => { const d = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { const [v, a] = f(i % w); d.set([v, v, v, a], i * 4) } return d }
  const px = (d: Uint8ClampedArray, x: number, k = 0) => d[(w + x) * 4 + k]
  it('menaikkan kontras tepi tanpa mengubah bidang rata', () => {
    const d = buat((x) => [x < 5 ? 60 : x > 6 ? 200 : x === 5 ? 107 : 153, 255])
    tajamkan(d, w, h, 1, 1)
    expect(px(d, 6) - px(d, 5)).toBeGreaterThanOrEqual(46)
    expect(px(d, 7) - px(d, 4)).toBeGreaterThan(140)
    expect([px(d, 0), px(d, 11)]).toEqual([60, 200])
  })
  it('tepi transparan tetap berwarna asli dan area kosong tetap kosong', () => {
    const d = buat((x) => [40, x < 6 ? 255 : x === 6 ? 128 : 0])
    tajamkan(d, w, h, 1, 1)
    expect(px(d, 2)).toBe(40); expect(px(d, 2, 3)).toBe(255); expect(px(d, 10, 3)).toBe(0)
  })
  it('putih menjadi bening; warna di atas kertas putih tidak berubah', () => {
    const d = new Uint8ClampedArray([255, 255, 255, 255, 27, 54, 93, 255, 200, 150, 30, 128])
    const kertas = (i: number, k: number) => Math.round((d[i * 4 + k] * d[i * 4 + 3] + 255 * (255 - d[i * 4 + 3])) / 255)
    const awal = [0, 1, 2].map((i) => [0, 1, 2].map((k) => kertas(i, k)))
    putihJadiBening(d)
    expect(d[3]).toBe(0)
    awal.forEach((w, i) => w.forEach((v, k) => expect(Math.abs(kertas(i, k) - v)).toBeLessThanOrEqual(2)))
  })
})
