import { describe, expect, it } from 'vitest'
import { bankBawaan, bawaanUntuk, jadikanSoal } from '../src/bankSoalBawaan'
import { AGAMA_SOAL, agamaSoal, cocokAgama } from '../src/agama'
import { HURUF, kurangSoal } from '../src/bankSoal'

const l = { mapelId: 'm', jenjang: 'SD' as const, tingkat: '4' }
describe('bank soal bawaan', () => {
  const b = bankBawaan()
  it('setiap soal lengkap, pilihannya berbeda, dan kuncinya menunjuk jawaban benar', () => {
    const salah = b.filter((q) => {
      const s = jadikanSoal(q, l)
      return kurangSoal(s) || /NaN|undefined|Infinity|\|/.test(JSON.stringify([s.teks, s.opsi, s.kunci])) || (q.bentuk === 'pg' && (q.salah.length !== 3 || new Set(s.opsi).size !== 4 || s.opsi[HURUF.indexOf(s.kunci)] !== q.jawab)) || (q.bentuk === 'bs' && !/^(Benar|Salah)$/.test(q.jawab)) || (q.bentuk === 'uraian' && !q.bahas)
    })
    expect(salah.map((q) => [q.teks, q.jawab, q.salah])).toEqual([])
  })
  it('tidak ada pertanyaan kembar pada mapel yang sama', () => {
    const n = new Map<string, number>(); for (const q of b) { const k = `${q.kunciMapel}|${q.awal}|${q.teks}`; n.set(k, (n.get(k) ?? 0) + 1) }
    expect([...n].filter(([, v]) => v > 1)).toEqual([])
  })
  it('tersedia untuk mapel dan kelas yang umum', () => {
    const kurang = ([['Matematika', ['1', '6', '9', '12']], ['Bahasa Indonesia', ['1', '4', '6', '8', '11']], ['Ilmu Pengetahuan Alam dan Sosial', ['3', '5']], ['Ilmu Pengetahuan Alam', ['7', '8', '9']], ['Ilmu Pengetahuan Sosial', ['8']], ['Pendidikan Pancasila', ['2', '5', '8', '11']], ['Bahasa Inggris', ['2', '5', '8', '11']], ['Matematika', ['Paket A', 'Paket C']]] as [string, string[]][]).flatMap(([m, t]) => t.filter((x) => bawaanUntuk(m, x).length < 10).map((x) => `${m} ${x}`))
    expect(kurang).toEqual([])
    expect(bawaanUntuk('Ilmu Pengetahuan Alam dan Sosial', '5').every((q) => q.kunciMapel === 'ipas')).toBe(true)
    console.log('jumlah', b.length, JSON.stringify(b.reduce<Record<string, number>>((a, q) => ({ ...a, [q.kunciMapel]: (a[q.kunciMapel] ?? 0) + 1 }), {})))
  })
  it('memuat enam agama dan memisahkannya menurut nama mapel', () => {
    for (const kelas of ['1', '5', '8', '11']) for (const [kunci, nama] of Object.entries(AGAMA_SOAL)) {
      const q = bawaanUntuk(`Pendidikan Agama ${nama} dan Budi Pekerti`, kelas)
      expect([nama, kelas, q.length >= 8, q.every((x) => x.kunciMapel === kunci && agamaSoal(jadikanSoal(x, l, 'TP guru')) === nama)]).toEqual([nama, kelas, true, true])
    }
    expect(new Set(bawaanUntuk('Pendidikan Agama dan Budi Pekerti', '5').map((q) => q.kunciMapel)).size).toBe(6)
    expect(bawaanUntuk('Bahasa Indonesia', '5').some((q) => AGAMA_SOAL[q.kunciMapel])).toBe(false)
  })
  it('mapel khusus satu agama hanya untuk siswa seagama', () => {
    const m = 'Pendidikan Agama Khonghucu dan Budi Pekerti'
    expect([cocokAgama(m, 'Konghucu'), cocokAgama(m, 'Islam'), cocokAgama(m, undefined), cocokAgama('Pendidikan Agama dan Budi Pekerti', 'Hindu'), cocokAgama('Matematika', 'Hindu')]).toEqual([true, false, true, true, true])
  })
})
