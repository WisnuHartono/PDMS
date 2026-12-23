import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { TEMA_JADWAL, bacaTema } from '../src/temaJadwal'

it('setiap tema jadwal punya gaya, dan pilihan tak dikenal kembali ke bawaan', () => {
  const css = readFileSync('src/styles.css', 'utf8')
  for (const [k] of TEMA_JADWAL) { expect(css).toContain(`.tj-${k} {`); expect(bacaTema(k)).toBe(k) }
  expect(bacaTema('entah')).toBe('ceria'); expect(bacaTema(null)).toBe('ceria')
})
