import { describe, expect, it } from 'vitest'
import { BANK_RPP, jadikanRpp, kelasCocok, MAPEL_DRAF } from '../src/bankRpp'
import { anakUsiaDini, DIMENSI, kolomUntuk, KOLOM, modelUntuk, periksaRpp } from '../src/rpp'
import type { Mapel, Rombel } from '../src/types'

const kelas = (id: string, jenjang: Rombel['jenjang'], tingkat: string, x: Partial<Rombel> = {}): Rombel => ({ id, nama: id, jenjang, tingkat, tahunAjaran: 't', kurikulumId: 'merdeka', siswaIds: [], waliKelasId: 'w', ...x })

describe('bank RPP siap pakai', () => {
  it('semua draf lengkap, sah, dan unik', () => {
    expect(new Set(BANK_RPP.map((d) => d.id)).size).toBe(BANK_RPP.length)
    for (const d of BANK_RPP) {
      const ud = anakUsiaDini(d.jenjang), r = jadikanRpp(d, { tahunAjaran: 't', kelas: [kelas('k', d.jenjang, d.tingkat[0])], mapelId: ud ? undefined : 'm', guruId: 'g' })
      const kolom = new Set((Object.keys(KOLOM) as (keyof typeof KOLOM)[]).flatMap((b) => kolomUntuk(b, d.jenjang).map((f) => f.k)))
      expect(ud || !!MAPEL_DRAF[d.kunci], d.id).toBe(true)
      expect(modelUntuk(d.jenjang).some((m) => m.id === d.model), d.id).toBe(true)
      expect(d.dimensi.filter((x) => !DIMENSI.includes(x)), d.id).toEqual([])
      expect(Object.keys(d.isi).filter((k) => !kolom.has(k)), d.id).toEqual([])
      expect(['tujuan', 'materi', 'kesiapan', 'lkpd', ...(ud ? [] : ['soal'])].filter((k) => !d.isi[k]), d.id).toEqual([])
      if (!ud) expect(d.isi.soal, d.id).toMatch(/kunci/i)
      expect(d.pertemuan.every((p) => p.topik && p.A.length && p.M.length && p.L.length && p.R.length), d.id).toBe(true)
      expect(d.rubrik.length > 1 && d.rubrik.every((x) => x.aspek && x.a && x.b && x.c && x.d), d.id).toBe(true)
      expect(periksaRpp(r).pokok, d.id).toEqual([])
      expect(periksaRpp(r).anjuran.filter((x) => !/Capaian|konsentrasi/i.test(x)), d.id).toEqual([])
      expect(JSON.stringify(r), d.id).not.toMatch(/undefined|\{topik\}/)
      expect(r.isi.cp).toBeUndefined()
    }
  })
  it('mencocokkan kelas, mapel, dan pengampu', () => {
    const mapel: Mapel[] = [{ id: 'mtk', kode: '', nama: 'Matematika', jenjang: ['SD'], urutan: 1 }, { id: 'ipas', kode: '', nama: 'Ilmu Pengetahuan Alam dan Sosial', jenjang: ['SD'], urutan: 2 }]
    const d = BANK_RPP.find((x) => x.topik === 'Pecahan senilai')!, ipas = BANK_RPP.find((x) => x.topik === 'Gaya di sekitar kita')!
    const p = (g: string) => [{ mapelId: 'mtk', guruId: g, jp: 4 }]
    const k = [kelas('4A', 'SD', '4', { pembelajaran: p('a') }), kelas('4B', 'SD', '4', { pembelajaran: p('a') }), kelas('4C', 'SD', '4', { pembelajaran: p('b') }), kelas('5A', 'SD', '5'), kelas('4D', 'SD', '4')]
    const c = { ajar: (r: Rombel) => r.pembelajaran ?? [], boleh: () => true }
    expect(kelasCocok(d, k, mapel, c).map((g) => [g.kelas.map((x) => x.nama).join(), g.mapelId, g.guruId])).toEqual([['4A,4B', 'mtk', 'a'], ['4C', 'mtk', 'b'], ['4D', 'mtk', 'w']])
    expect(kelasCocok(d, k, mapel, { ...c, pid: 'b' }).map((g) => g.kelas[0].nama)).toEqual(['4C'])
    expect(kelasCocok(ipas, k, mapel, c).map((g) => g.kelas[0].nama)).toEqual(['4D'])
    expect(MAPEL_DRAF.ipa[1].test('Ilmu Pengetahuan Alam dan Sosial')).toBe(false)
  })
})
