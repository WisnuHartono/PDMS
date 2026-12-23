import { describe, expect, it } from 'vitest'
import { bagiWaktu, KOLOM, kolomUntuk, modelUntuk, periksaRpp, pertemuanKosong, susunOtomatis, terapkanAi, totalMenit, MENIT_JP } from '../src/rpp'
import { PERAN_BAWAAN } from '../src/security/akun'
import type { Jenjang, Rpp } from '../src/types'

const J: Jenjang[] = ['PAUD', 'TK', 'SD', 'SMP', 'SMA', 'SMK', 'PKBM']
const buat = (jenjang: Jenjang, x: Partial<Rpp> = {}): Rpp => ({ id: '1', tahunAjaran: '2026/2027', semester: 1, jenjang, tingkat: '4', rombelIds: ['r'], mapelId: 'm', guruId: 'g', topik: 'Air', jp: 2, menitJp: MENIT_JP[jenjang], dimensi: [], isi: {}, pertemuan: [pertemuanKosong(70), pertemuanKosong(70)], rubrik: [], status: 'draf', ...x })

describe('RPP', () => {
  it('pembagian waktu selalu sama dengan total dan tidak ada tahap nol', () => {
    for (let t = 5; t <= 480; t++) { const m = bagiWaktu(t); expect(m.reduce((a, b) => a + b, 0)).toBe(t); expect(Math.min(...m)).toBeGreaterThan(0) }
    expect(totalMenit({ jp: 2, menitJp: 35 })).toBe(70)
  })
  it('isi otomatis melengkapi semua komponen pokok pada setiap jenjang tanpa sisa penanda', () => {
    for (const j of J) for (const m of modelUntuk(j)) {
      const kosong = buat(j, { model: m.id }), r = susunOtomatis(kosong)
      expect(periksaRpp(kosong).pokok).toEqual(expect.arrayContaining(['Tujuan pembelajaran', 'Langkah pembelajaran', 'Asesmen']))
      expect(periksaRpp(r).pokok).toEqual([])
      expect(JSON.stringify(r)).not.toMatch(/\{topik\}|undefined/)
      expect(Object.keys(r.isi).every((k) => (Object.keys(KOLOM) as (keyof typeof KOLOM)[]).some((b) => kolomUntuk(b, j).some((f) => f.k === k)))).toBe(true)
      expect(r.isi.cp).toBeUndefined() // CP harus disalin dari naskah resmi, tidak dikarang
    }
  })
  it('tulisan pendidik tidak ditimpa oleh isi otomatis maupun AI', () => {
    const r = buat('SD', { isi: { tujuan: 'Tujuan saya' } }); r.pertemuan[0].awal = 'Awal saya'
    const o = susunOtomatis(r)
    expect([o.isi.tujuan, o.pertemuan[0].awal]).toEqual(['Tujuan saya', 'Awal saya'])
    const a = terapkanAi(r, '```json\n{"isi":{"tujuan":"X","kesiapan":["a","b"],"asing":"z"},"pertemuan":[{"awal":"Y","memahami":"M"}]}\n```')
    expect(a.isi).toEqual({ tujuan: 'Tujuan saya', kesiapan: '- a\n- b' })
    expect([a.pertemuan[0].awal, a.pertemuan[0].memahami, a.pertemuan[1].awal]).toEqual(['Awal saya', 'M', ''])
    expect(() => terapkanAi(r, 'maaf')).toThrow()
  })
  it('tujuan dari Penilaian hanya dipakai bila berkaitan dengan topik', () => {
    const tujuan = ['Menyelesaikan operasi hitung pecahan', 'Menyajikan data dalam diagram batang']
    expect(susunOtomatis(buat('SD', { topik: 'Pecahan senilai' }), { tujuan }).isi.tujuan).toBe(tujuan[0])
    expect(susunOtomatis(buat('SD', { topik: 'Air' }), { tujuan }).isi.tujuan).toContain('Air')
  })
  it('guru dan wali kelas mendapat menu RPP, bendahara tidak', () => {
    const p = (id: string) => PERAN_BAWAAN.find((x) => x.id === id)!.halaman.includes('rpp')
    expect([p('admin'), p('kepsek'), p('wali'), p('guru'), p('bendahara')]).toEqual([true, true, true, true, false])
  })
})
