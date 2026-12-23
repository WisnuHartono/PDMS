import { expect, it } from 'vitest'
import { nilaiGelap, selektorGelap } from '../modeGelap'
import { tampilanDari } from '../src/logo'
import { luminansi, varsGelap } from '../src/tema'

it('latar terang dan tulisan gelap dibalik, warna tombol dan lapisan tipis dibiarkan', () => {
  expect(luminansi(nilaiGelap('background', '#fff')!)).toBeLessThan(0.03)
  expect(luminansi(nilaiGelap('color', '#0f172a')!)).toBeGreaterThan(0.5)
  expect(luminansi(nilaiGelap('color', '#166534')!)).toBeGreaterThan(0.3)
  for (const [p, v] of [['background', '#16a34a'], ['color', '#fff'], ['background', 'rgba(255, 255, 255, .14)'], ['background', 'var(--panel)'], ['width', '#fff']]) expect(nilaiGelap(p, v)).toBeUndefined()
})
it('selektor tetap berlaku untuk elemen semu dan akar, tidak untuk lembar cetak', () => {
  expect(selektorGelap('.a::before')).toMatch(/^:where\(\[data-gelap\]\) \.a:where\(:not\(\.doc.*\)::before$/)
  expect(selektorGelap(':root')).toBe(':root:where([data-gelap])')
  expect(selektorGelap('[data-tema="sekolah"] .b')).toMatch(/^\[data-tema="sekolah"\]:where\(\[data-gelap\]\) \.b/)
})
it('tulisan tema gelap terbaca pada semua tema', () => {
  const kontras = (a: string, b: string) => { const [x, y] = [luminansi(a), luminansi(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
  for (const tema of ['sekolah', 'modern', 'classic', 'simple'] as const) {
    const v = varsGelap(tampilanDari({ tampilan: { tema, temaPilih: true } as never }))
    expect(kontras(v['--text'], v['--panel'])).toBeGreaterThan(7); expect(kontras(v['--muted'], v['--panel'])).toBeGreaterThan(4.5); expect(kontras(v['--accent'], v['--panel'])).toBeGreaterThan(3.5); expect(kontras(v['--accent'], '#ffffff')).toBeGreaterThan(3)
  }
})
