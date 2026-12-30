import { describe, expect, it } from 'vitest'
import { polaPengaman, WARNA_PENGAMAN, type WarnaPengaman } from '../src/pengaman'

describe('latar pengaman', () => {
  it('nama sekolah aman di dalam SVG, tanpa angka rusak, dan ukurannya tetap kecil', () => {
    for (const [w, h] of [[180, 259], [198, 88]]) for (const c of Object.keys(WARNA_PENGAMAN) as WarnaPengaman[]) {
      const s = polaPengaman(w, h, c, 'SD "A" & <B>', h < 100, 0.4)
      expect(s).toContain('SD &quot;A&quot; &amp; &lt;B&gt;')
      expect(s).not.toMatch(/NaN|undefined|Infinity/)
      expect(s.length).toBeLessThan(60000)
    }
  })
})
