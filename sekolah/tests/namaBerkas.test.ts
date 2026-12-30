import { readdirSync } from 'node:fs'
import { expect, it } from 'vitest'

it('tidak ada modul yang namanya hanya beda huruf besar-kecil (gagal dibangun di Windows)', () => {
  const nama = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => f.replace(/\.tsx?$/, '').toLowerCase())
  expect(nama.filter((n, i) => nama.indexOf(n) !== i)).toEqual([])
})
