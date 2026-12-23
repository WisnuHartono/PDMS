import { describe, expect, it } from 'vitest'
import { bandingNilai, buatRiwayat, idRemedial, isiRiwayat, perluRemedial, selarasRemedial } from '../src/legerNilai'
import type { LembarNilai, Rombel } from '../src/types'

const r = { id: 'k', nama: '4A', jenjang: 'SD', tingkat: '4', tahunAjaran: '2026/2027', kurikulumId: 'merdeka', siswaIds: ['a', 'b', 'c'] } as Rombel
const l = (data: LembarNilai['data'], tujuan = ['Pecahan', 'Luas']): LembarNilai => ({ id: 'L', tahunAjaran: '2026/2027', semester: 1, rombelId: 'k', mapelId: 'm', tujuan, data })

describe('remedial otomatis', () => {
  const lembar = l({ a: { tp0: 60, tp1: 72 }, b: { tp0: 90, tp1: 80 }, c: {} })
  it('hanya siswa bernilai di bawah KKTP, dengan tujuan yang belum tuntas', () => {
    expect(perluRemedial(lembar, r, 70)).toEqual([{ siswaId: 'a', nilai: 66, kkm: 70, tp: 'Pecahan (60)' }])
  })
  it('menghapus catatan kosong bila sudah tuntas, tetapi menjaga yang sudah diisi guru', () => {
    const [a] = selarasRemedial(lembar, r, 70, [], '2026-12-23').tulis
    expect(a.id).toBe(idRemedial('L', 'a'))
    expect(selarasRemedial(lembar, r, 70, [a], '2026-12-23')).toEqual({ tulis: [], hapus: [] })
    const lulus = l({ a: { tp0: 80, tp1: 80 } })
    expect(selarasRemedial(lulus, r, 70, [a], '').hapus).toEqual([a.id])
    expect(selarasRemedial(lulus, r, 70, [{ ...a, data: { ...a.data, hasil: '80' } }], '')).toEqual({ tulis: [], hapus: [] })
  })
})

describe('riwayat nilai', () => {
  it('mencatat isi lama dan baru, tanpa menyimpan foto', () => {
    const u = bandingNilai(l({ a: { tp0: 60, foto: 'data:lama', variasiDesk: 1 }, b: { tp0: 70 } }), l({ a: { tp0: 75, foto: 'data:baru', variasiDesk: 2 }, b: { tp0: undefined } }, ['Pecahan', 'Volume']))
    expect(u).toEqual([{ s: '', k: 'tp1', l: 'Luas', n: 'Volume' }, { s: 'a', k: 'tp0', l: '60', n: '75' }, { s: 'a', k: 'foto', l: 'ada foto', n: 'foto diganti' }, { s: 'b', k: 'tp0', l: '70', n: undefined }])
    const a = buatRiwayat('x', l({}), u, { username: 'budi', nama: 'Budi' })
    expect(a.oleh).toBe('budi')
    expect(isiRiwayat(a)).toHaveLength(4)
  })
  it('tidak mencatat apa pun bila tidak ada yang berubah', () => expect(bandingNilai(l({ a: { tp0: 1 } }), l({ a: { tp0: 1, tp1: undefined } }))).toEqual([]))
})
