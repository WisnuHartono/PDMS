import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { pengacak } from '../src/bankSoal'
import { kolamGambar } from '../src/gambarAnak'
import { ELEMEN, IDE_MAIN } from '../src/kegiatanMain'
import { KEGIATAN, jalanAcak, jarak, labirin, maju, papanRintangan, type Arah, type Usia } from '../src/lembarKerja'

describe('lembar kerja anak', () => {
  it('semua kegiatan tergambar untuk setiap usia dan tema', () => {
    for (const lv of [1, 2, 3] as Usia[]) for (const t of ['semua', 'hewan', 'buah', 'benda', 'alam'] as const) for (const k of KEGIATAN) for (let s = 1; s < 4; s++) {
      const h = renderToStaticMarkup(<svg>{k.isi({ r: pengacak(s * 97), lv, kolam: kolamGambar(t), gaya: 'warna', nama: "Nur A'ini", huruf: '', angka: 0 })}</svg>)
      expect(/NaN|undefined|Infinity/.test(h), `${k.id} ${lv} ${t}`).toBe(false); expect(h.length).toBeGreaterThan(300)
    }
  })
  it('papan coding selalu punya jalan dan panahnya mengarah ke kotak akhir', () => {
    for (let s = 1; s < 200; s++) {
      const p = papanRintangan(5, 7, pengacak(s)); expect(p.langkah).toBeGreaterThanOrEqual(8); expect(p.halang.has(p.a) || p.halang.has(p.b)).toBe(false)
      const j = jalanAcak(4, 5, pengacak(s)); expect(j.arah.reduce((q, a) => maju(q, a, 4), j.kotak[0])).toBe(j.kotak[5]); expect(new Set(j.kotak).size).toBe(6)
    }
    expect(jarak(2, 2, 1, new Set([0, 3]))).toBe(-1)
  })
  it('labirin menghubungkan pintu masuk dengan tujuan', () => {
    const n = 10, b = labirin(n, pengacak(5)), lihat = new Set([0]), antre = [0]
    for (const p of antre) for (const h of [0, 1, 2, 3] as Arah[]) { const q = maju(p, h, n); if (b.has(`${p}|${h}`) && !lihat.has(q)) { lihat.add(q); antre.push(q) } }
    expect(lihat.size).toBe(100)
  })
  it('ide kegiatan main lengkap', () => { for (const x of IDE_MAIN) { expect(x.elemen in ELEMEN && x.langkah.length > 1 && !!x.amati && x.awal <= x.akhir, x.judul).toBe(true) } })
})
