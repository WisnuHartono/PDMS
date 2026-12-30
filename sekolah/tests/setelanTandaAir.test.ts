import { describe, expect, it } from 'vitest'
import { tampilanDari } from '../src/logo'
import { cssTandaAir, setelanTandaAir, svgTandaAir } from '../src/tandaAir'
import type { TampilanSetting } from '../src/types'

const A4 = { w: 210, h: 297 }, logo = { url: 'data:image/png;base64,AA', rasio: 1 }
const css = (p: TampilanSetting) => cssTandaAir(tampilanDari({ tampilan: p }), () => logo, 'SD Uji', A4)

describe('setelan tanda air per dokumen', () => {
  it('jenis dokumen menimpa setelan umum, sisanya ikut umum', () => {
    const t = tampilanDari({ tampilan: { tandaAirUkuran: 70, tandaAirDok: { rapor: { tandaAirOpasitas: 9 } } } })
    expect(setelanTandaAir(t, 'rapor')).toMatchObject({ tandaAirUkuran: 70, tandaAirOpasitas: 9 })
    expect(setelanTandaAir(t, 'surat').tandaAirOpasitas).toBe(18)
  })
  it('satu jenis bisa dimatikan, atau hanya satu jenis yang ditampilkan', () => {
    expect(css({ tandaAirDok: { piagam: { tandaAir: false } } })).toContain('.doc.pg-doc::before,.pp-sheet:has(.pg-doc)::before{display:none}')
    const c = css({ tandaAir: false, tandaAirDok: { rapor: { tandaAir: true } } })
    expect(c).toContain('.doc.rapor::before'); expect(c).not.toContain('.doc.landscape::before')
    expect(css({ tandaAir: false })).toBe('')
  })
  it('tulisan aman dari karakter khusus dan letak berulang memenuhi lembar', () => {
    const s = setelanTandaAir(tampilanDari({ tampilan: { tandaAirIsi: 'teks', tandaAirTeks: 'A & <B>', tandaAirPosisi: 'ulang' } }))
    const v = svgTandaAir(210, 297, s, null, 'x')
    expect(v).toContain('A &amp; &lt;B&gt;'); expect(v.split('<use').length).toBeGreaterThan(8)
    expect(svgTandaAir(210, 297, { ...s, tandaAirIsi: 'logo' }, null, 'x')).toBe('')
  })
})
