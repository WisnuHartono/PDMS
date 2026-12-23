import { describe, expect, it } from 'vitest'
import { butirPustaka, butirTeks, cariKodeBuku, kodeTeksBerikut, sandiPengarang, susunLabel } from '../src/kodeBuku'
import type { Arsip, Buku } from '../src/types'

describe('label buku', () => {
  it('sandi pengarang', () => {
    expect(['Andrea Hirata', 'Hirata, Andrea', 'Andrea Hirata, S.E.', 'Andrea Hirata dan Tere Liye', '', 'R. A. Kartini'].map((p) => sandiPengarang(p, 'Laskar Pelangi'))).toEqual(['HIR', 'HIR', 'HIR', 'HIR', 'LAS', 'KAR'])
  })
  it('nomor tiap eksemplar dan hasil pindai', () => {
    const buku = [{ id: 'a', kode: 'BK-0001', judul: 'Laskar Pelangi', pengarang: 'Andrea Hirata', klasifikasi: '813', jumlah: 3 }, { id: 'b', kode: '5/12', judul: 'X', jumlah: 1 }] as Buku[]
    const [a] = butirPustaka(buku)
    expect(a.punggung).toEqual(['813', 'HIR', 'l'])
    expect(susunLabel([a], true).map((l) => l.kode)).toEqual(['BK-0001/01', 'BK-0001/02', 'BK-0001/03'])
    expect(susunLabel([a], true, 3)).toHaveLength(1); expect(susunLabel([a], false)[0].kode).toBe('BK-0001')
    expect([cariKodeBuku(buku, ' bk-0001/02 ')?.id, cariKodeBuku(buku, '5/12')?.id, cariKodeBuku(buku, 'BK-0009/01')]).toEqual(['a', 'b', undefined])
  })
  it('buku teks', () => {
    const x = [{ id: '1', register: 'buku-teks', dibuat: '', data: { judul: 'IPA', kelas: '7', mapel: 'IPA', jumlah: 2, kode: 'BT-0007' } }, { id: '2', register: 'lain', dibuat: '', data: { kode: 'BT-0099' } }] as Arsip[]
    expect(kodeTeksBerikut(x)).toBe(8); expect(kodeTeksBerikut([])).toBe(1); expect(butirTeks(x)[0].punggung).toEqual(['IPA', 'Kelas 7'])
  })
})
