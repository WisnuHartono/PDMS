import 'fake-indexeddb/auto'
import QRCode from 'qrcode'
import { beforeAll, describe, expect, it } from 'vitest'
import { bacaKode, type Gambar } from '../src/bacaKode'
import { code128Modul } from '../src/barcode'
import { IndexedDbBackend } from '../src/db'
import { cariKartu, pemilikKartu, pindai } from '../src/kartuAbsen'
import { ketikanAlat, kodeNfc } from '../src/Pemindai'
import { getState, initStore, put } from '../src/store'
import type { Pegawai, Siswa } from '../src/types'

function gambar(w: number, h: number, gelap: (x: number, y: number) => boolean): Gambar {
  const data = new Uint8ClampedArray(w * h * 4).fill(255)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (gelap(x, y)) data.fill(20, (y * w + x) * 4, (y * w + x) * 4 + 3)
  return { data, width: w, height: h }
}

describe('pembaca gambar kamera', () => {
  it('membaca barcode garis dan QR, dan diam pada gambar kosong', () => {
    const bits = code128Modul('BK-0012')
    expect(bacaKode(gambar(640, 360, (x, y) => y > 120 && y < 240 && bits[Math.floor((x - 100) / 3)] === '1'))).toBe('BK-0012')
    const qr = QRCode.create('SIS-abc', { errorCorrectionLevel: 'M' }).modules
    expect(bacaKode(gambar(400, 400, (x, y) => { const c = Math.floor((x - 60) / 8), r = Math.floor((y - 60) / 8); return c >= 0 && r >= 0 && c < qr.size && r < qr.size && !!qr.get(r, c) }))).toBe('SIS-abc')
    expect(bacaKode(gambar(320, 240, () => false))).toBeUndefined()
  })
  it('membedakan alat pindai dari orang mengetik', () => {
    expect(ketikanAlat(10, 90)).toBe(true); expect(ketikanAlat(10, 1500)).toBe(false); expect(ketikanAlat(3, 5)).toBe(false)
  })
  it('NFC: teks SIMAS didahulukan, selain itu nomor chip', () => {
    const teks = (t: string) => ({ recordType: 'text', data: new DataView(new TextEncoder().encode(t).buffer) })
    expect(kodeNfc({ serialNumber: '04:a2', message: { records: [teks('halo'), teks('PEG-1')] } })).toBe('PEG-1')
    expect(kodeNfc({ serialNumber: '04:a2', message: { records: [teks('halo')] } })).toBe('04:a2')
  })
})

describe('kartu yang didaftarkan', () => {
  const izin = { rombel: () => true, pegawai: true }
  beforeAll(async () => {
    await initStore(new IndexedDbBackend('kartu'))
    await put('siswa', { id: 'aB1', nama: 'Budi', noInduk: '77', nisn: '0012345678', status: 'Aktif' } as Siswa)
    await put('pegawai', { id: 'p1', nama: 'Ani', aktif: true, jenis: 'Guru' } as Pegawai)
  })
  it('kartu asing ditawarkan untuk didaftarkan, lalu dikenali dalam penulisan apa pun', async () => {
    expect(await pindai('04:A2:3F:11', new Date(), izin)).toMatchObject({ ok: false, baru: true, kode: '04:A2:3F:11' })
    await put('pegawai', { ...getState().pegawai[0], kartu: '04A23F11' })
    expect(cariKartu('04a23f11').pegawai?.nama).toBe('Ani')
    expect(pemilikKartu({ id: 'aB1', kartu: '04-a2-3f-11' })).toBe('Ani')
    expect(pemilikKartu({ id: 'p1', kartu: '04A23F11' })).toBeUndefined()
    expect(await pindai('04:a2:3f:11', new Date(), izin)).toMatchObject({ ok: true, nama: 'Ani' })
  })
  it('QR milik SIMAS yang tidak ada orangnya tidak bisa didaftarkan; huruf besar kecil tidak berpengaruh', async () => {
    expect((await pindai('SIS-tidakada', new Date(), izin)).baru).toBeUndefined()
    expect(cariKartu('sis-AB1').siswa?.nama).toBe('Budi')
    expect(cariKartu('0012345678').siswa?.nama).toBe('Budi')
    expect(cariKartu('---')).toEqual({ siswa: undefined, pegawai: undefined })
  })
})
