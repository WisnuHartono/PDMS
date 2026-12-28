import { expect, it } from 'vitest'
import { TUGAS_TAMBAHAN, pilihanTugas, pisahTugas } from '../src/isian'

it('memisah tugas dan menggabung pilihan tanpa ganda', () => {
  expect(pisahTugas(' Wakasek Humas, Pembina UKS,,Wakasek Humas ')).toEqual(['Wakasek Humas', 'Pembina UKS'])
  expect(pilihanTugas(undefined, [])).toEqual(TUGAS_TAMBAHAN)
  expect(pilihanTugas(['Pembina UKS'], ['Pembina UKS, Bendahara BOS', undefined])).toEqual(['Pembina UKS', 'Bendahara BOS'])
})
