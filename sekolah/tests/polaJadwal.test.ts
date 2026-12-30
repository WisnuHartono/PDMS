import { expect, test } from 'vitest'
import { TINGKAT_CONTOH, cariMapel, contohJadwal, menitMinggu, sebagaiArsip, strukturJp } from '../src/polaJadwal'
import { bacaJam, semuaBentrok } from '../src/jadwal'
import { MENIT_JP } from '../src/rpp'
import { JENJANG } from '../src/types'

const semua = JENJANG.flatMap((jenjang) => TINGKAT_CONTOH[jenjang].map((tingkat) => ({ id: 'k', jenjang, tingkat })))
test.each(semua)('contoh jadwal $jenjang $tingkat lengkap tanpa bentrok', (r) => {
  const { isi, sisa } = contohJadwal(r), jp = strukturJp(r.jenjang, r.tingkat)
  expect(sisa).toBe(0)
  expect(isi.length).toBeGreaterThan(3)
  expect(isi.every((d) => bacaJam(d.jam))).toBe(true)
  expect(semuaBentrok(sebagaiArsip(isi), [])).toEqual([])
  for (const [nama, n] of jp) expect(menitMinggu(isi.filter((d) => d.kegiatan === nama)), nama).toBe(n * MENIT_JP[r.jenjang])
  expect(Math.max(...isi.map((d) => bacaJam(d.jam)!.selesai))).toBeLessThanOrEqual(r.jenjang === 'PKBM' ? 19 * 60 : 16 * 60 + 15)
})
test('jumlah JP dan menit sesuai struktur kurikulum', () => {
  const n = (j: 'SD' | 'SMP' | 'SMA' | 'SMK', t: string) => strukturJp(j, t).reduce((a, [, x]) => a + x, 0)
  expect([n('SD', '1'), n('SD', '2'), n('SD', '5'), n('SMP', '7'), n('SMA', '10'), n('SMK', '10'), n('SMK', '11')]).toEqual([32, 34, 40, 41, 46, 48, 48])
  expect(menitMinggu(contohJadwal({ id: 'k', jenjang: 'TK', tingkat: 'A' }).isi)).toBe(900)
  expect(menitMinggu(contohJadwal({ id: 'k', jenjang: 'PAUD', tingkat: 'KB' }).isi)).toBe(360)
})
test('guru yang sama tidak bentrok antarkelas, dan mapel aplikasi dipakai', () => {
  const o = { mapel: (n: string) => (/^Mat/.test(n) ? 'm' : undefined), guru: (m?: string) => (m ? 'g' : undefined) }
  const a = contohJadwal({ id: 'a', jenjang: 'SMP', tingkat: '7' }, o).isi, b = contohJadwal({ id: 'b', jenjang: 'SMP', tingkat: '7' }, { ...o, ada: sebagaiArsip(a) })
  expect(b.sisa).toBe(0)
  expect(semuaBentrok(sebagaiArsip([...a, ...b.isi]), []).filter((x) => x.sebab === 'guru')).toEqual([])
  expect(b.isi.filter((d) => d.guru === 'g').every((d) => d.mapel === 'm' && !d.kegiatan)).toBe(true)
  expect(cariMapel('IPA', [{ nama: 'IPAS' }, { nama: 'Ilmu Pengetahuan Alam (IPA)' }])?.nama).toContain('(IPA)')
})
