import { describe, expect, it } from 'vitest'
import { BENTUK, bacaSoal, dariArsipSoal, keArsipSoal, kisiKisi, kurangSoal, pilihOtomatis, susunPaket, type IsiSoal, type Soal } from '../src/bankSoal'
import { CONTOH_TEMPEL, SOAL_CONTOH } from '../src/contohSoal'

const isi = (p: Partial<IsiSoal>): IsiSoal => ({ mapelId: 'm', jenjang: 'SD', tingkat: '4', tp: 'TP 1', materi: '', indikator: '', bentuk: 'pg', level: 'L1', sukar: 'Mudah', skor: 1, teks: 'x', opsi: [], pasangan: [], kunci: '', bahas: '', ...p })
const semua: Soal[] = bacaSoal(SOAL_CONTOH).map((x, i) => ({ ...isi(x), tp: `TP ${i % 3}`, id: `s${i}` }))

describe('membaca soal tempelan', () => {
  it('menebak bentuk, pilihan, dan kunci', () => {
    const a = bacaSoal(CONTOH_TEMPEL)
    expect(a.map((x) => x.bentuk)).toEqual(['pg', 'pgk', 'bs', 'isian', 'uraian'])
    expect(a[0]).toMatchObject({ opsi: ['493', '503', '513', '603'], kunci: 'B', skor: 1 })
    expect(a[1].kunci).toBe('A,B,D')
    expect(a[4]).toMatchObject({ skor: 5, kunci: '3 × 12 = 36 butir' })
    expect(a.every((x) => !kurangSoal(isi(x)))).toBe(true)
  })
  it('pilihan sebaris, huruf kecil, daftar bernomor di dalam soal, dan teks lanjutan', () => {
    const a = bacaSoal('Soal ulangan\n4) Perhatikan!\n1. air\n2. api\nYang padam adalah\na. 1  b. 2  c. semua\nbenar\nJawaban: b\n5) Ibu kota Jawa Barat? A. Bogor\nA. Bogor B. Bandung C. Banjar D. Bekasi\nKunci: B. Bandung')
    expect(a).toHaveLength(2)
    expect(a[0]).toMatchObject({ teks: 'Perhatikan!\n1. air\n2. api\nYang padam adalah', opsi: ['1', '2', 'semua benar'], kunci: 'B' })
    expect(a[1]).toMatchObject({ opsi: ['Bogor', 'Bandung', 'Banjar', 'Bekasi'], kunci: 'B' })
  })
  it('kunci yang hilang dilaporkan', () => {
    expect(kurangSoal(isi(bacaSoal('1. Coba\nA. x\nB. y')[0]))).toBe('Kunci jawaban belum dipilih')
    expect(kurangSoal(isi({ opsi: ['a', 'b'], kunci: 'D' }))).toBe('Kunci jawaban belum dipilih')
  })
  it('utuh setelah disimpan ke arsip', () => {
    const x = isi({ bentuk: 'jodoh', pasangan: [['a', '1'], ['b', '2']] })
    expect(dariArsipSoal({ id: 'q', register: '_soal', dibuat: '', data: keArsipSoal(x) })).toEqual({ ...x, id: 'q', gambar: undefined })
  })
})

describe('paket soal', () => {
  it('kunci mengikuti pilihan yang diacak dan hasilnya selalu sama', () => {
    for (const p of [0, 1, 2, 3]) {
      const b = susunPaket(semua, 7, p)
      expect(b).toEqual(susunPaket(semua, 7, p))
      expect(b.map((x) => x.no)).toEqual(semua.map((_, i) => i + 1))
      for (const x of b.filter((y) => y.opsi.length)) {
        const teks = (o: string[], k: string) => k.split(/, ?/).map((h) => o['ABCDE'.indexOf(h)]).sort()
        expect(teks(x.opsi, x.kunci)).toEqual(teks(x.soal.opsi, x.soal.kunci))
      }
    }
    expect(susunPaket(semua, 7, 1).map((x) => x.soal.id)).not.toEqual(susunPaket(semua, 7, 0).map((x) => x.soal.id))
  })
  it('pilihan "semua benar" tidak diacak, pasangan selalu diacak dengan kunci benar', () => {
    const q: Soal[] = [{ ...isi({ opsi: ['a', 'b', 'c', 'Semua benar'], kunci: 'D' }), id: '1' }, { ...isi({ bentuk: 'jodoh', pasangan: [['a', '1'], ['b', '2'], ['c', '3']] }), id: '2' }]
    const b = susunPaket(q, 3, 1)
    expect(b[0]).toMatchObject({ opsi: q[0].opsi, kunci: 'D' })
    b[1].kunci.split(', ').forEach((k) => { const [n, h] = k.split('-'); expect(b[1].opsi[h.charCodeAt(0) - 65]).toBe(n) })
  })
  it('pilih otomatis merata antar tujuan pembelajaran', () => {
    const id = pilihOtomatis(semua, { pg: 3, uraian: 5 }), q = semua.filter((x) => id.includes(x.id))
    expect(q.filter((x) => x.bentuk === 'pg').map((x) => x.tp).sort()).toEqual(['TP 0', 'TP 1', 'TP 2'])
    expect(q.filter((x) => x.bentuk === 'uraian')).toHaveLength(1)
  })
  it('kisi-kisi mencakup semua nomor di tiap paket dan total skornya sama', () => {
    const p = [susunPaket(semua, 7, 0), susunPaket(semua, 7, 1)], k = kisiKisi(p)
    for (const i of [0, 1]) expect(k.flatMap((b) => b.no[i]).sort((a, b) => a - b)).toEqual(semua.map((_, j) => j + 1))
    expect(k.reduce((a, b) => a + b.skor, 0)).toBe(semua.reduce((a, q) => a + q.skor, 0))
    expect(BENTUK.uraian.nama).toBe('Uraian')
  })
})
