import { expect, it } from 'vitest'
import { simpanHp } from '../src/hp'

it('berkas besar dikirim bertahap ke Android tanpa berubah isinya', async () => {
  const asli = new Uint8Array(3 * 256 * 1024 + 5).map((_, i) => i % 251), potong: Buffer[] = []
  let selesai = ''
  await simpanHp('data.bin', new Blob([asli], { type: 'text/csv;charset=utf-8' }), {
    simpanMulai: () => true, simpanIsi: (b) => { potong.push(Buffer.from(b, 'base64')); return true }, simpanSelesai: (n, m) => { selesai = `${n} ${m}` },
  } as never)
  expect(potong.length).toBe(2)
  expect(Buffer.concat(potong).equals(Buffer.from(asli))).toBe(true)
  expect(selesai).toBe('data.bin text/csv')
})

it('nama bawaan lama yang tersimpan ikut berganti; nama pilihan sekolah tetap', async () => {
  const { tampilanDari } = await import('../src/logo')
  expect(tampilanDari({ tampilan: { appNama: 'SIMAS' } }).appNama).toBe('Jejak Tumbuh')
  expect(tampilanDari({ tampilan: { appNama: 'Sekolahku' } }).appNama).toBe('Sekolahku')
})
