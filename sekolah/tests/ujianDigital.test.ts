import { expect, it } from 'vitest'
import type { Soal } from '../src/bankSoal'
import { bacaKode, buatKode, halamanUjian, periksaUjian, skorButir, type Ujian } from '../src/ujianDigital'

const q = (bentuk: Soal['bentuk'], kunci: string, x: Partial<Soal> = {}) => ({ id: bentuk, bentuk, teks: `Soal ${bentuk} </script>`, opsi: [], pasangan: [], kunci, skor: 2, ...x }) as unknown as Soal
const soal = [q('pg', 'B', { opsi: ['a', 'b', 'c'] }), q('pgk', 'A,C', { opsi: ['a', 'b', 'c'] }), q('bs', 'Benar'), q('jodoh', '', { pasangan: [['Bali', 'Denpasar'], ['Riau', 'Pekanbaru']] }), q('isian', '3,5 ; tiga koma lima'), q('uraian', 'RAHASIAKUNCI')]
const u = { id: '_ujian|1', judul: 'PH 1', soal, hasil: {}, waktu: 30, acak: true, wa: '0812' } as unknown as Ujian

it('kode jawaban utuh walau bercampur pesan atau terpecah baris, yang terpotong ditolak', () => {
  const k = { u: 'x', s: 'é1', j: ['B', ['A'], null], m: 'a', k: 'b', p: 2 }, kode = buatKode(k)
  expect(bacaKode(`Halo Bu\n${kode}\n[10.00] Budi: ${kode.slice(0, 30)}\n${kode.slice(30)}`)).toEqual({ kiriman: [k, k], rusak: 0 })
  expect(bacaKode(kode.slice(0, -9))).toEqual({ kiriman: [], rusak: 1 })
  expect(bacaKode('tidak ada')).toEqual({ kiriman: [], rusak: 0 })
})
it('memeriksa tiap bentuk soal', () => {
  const p = periksaUjian(u, { j: ['B', ['A'], 'Salah', ['Denpasar', 'Denpasar'], ' 3.5. ', 'uraian saya'], m: '', k: '', p: 0 })
  expect(p.butir).toEqual([2, 1, 0, 1, 2, undefined]); expect([p.perlu, p.nilai]).toEqual([1, 50])
  expect(skorButir(soal[1], ['A', 'B', 'C'])).toBe(1); expect(skorButir(soal[5], '')).toBe(0); expect(skorButir(soal[5], 'x', 1.5)).toBe(1.5)
})
it('berkas ujian tidak memuat kunci dan aman dari penutup skrip di teks soal', () => {
  const h = halamanUjian({ u, soal, mapel: 'IPS', kelas: '4A', sekolah: 'SD', petunjuk: '', seed: 1, peserta: [{ id: 'a', nama: 'Ani' }], warna: '#123456' })
  expect(h).not.toContain('RAHASIAKUNCI'); expect(h).not.toContain('tiga koma lima'); expect(h.match(/<\/script>/g)).toHaveLength(1); expect(h).toContain('62812')
})
