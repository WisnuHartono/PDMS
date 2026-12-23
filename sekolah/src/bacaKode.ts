// Membaca QR dan barcode garis dari satu gambar kamera. Windows tidak punya pembaca barcode bawaan browser, jadi dibaca di sini.
import jsQR from 'jsqr'
import BinaryBitmap from '@zxing/library/esm/core/BinaryBitmap'
import DecodeHintType from '@zxing/library/esm/core/DecodeHintType'
import RGBLuminanceSource from '@zxing/library/esm/core/RGBLuminanceSource'
import HybridBinarizer from '@zxing/library/esm/core/common/HybridBinarizer'
import Code128Reader from '@zxing/library/esm/core/oned/Code128Reader'
import Code39Reader from '@zxing/library/esm/core/oned/Code39Reader'
import EAN13Reader from '@zxing/library/esm/core/oned/EAN13Reader'

export interface Gambar { data: Uint8ClampedArray; width: number; height: number }
const pembaca = [new Code128Reader(), new EAN13Reader(), new Code39Reader()]
const petunjuk = new Map<DecodeHintType, unknown>([[DecodeHintType.TRY_HARDER, true]])

export function bacaKode({ data, width, height }: Gambar): string | undefined {
  const qr = jsQR(data, width, height, { inversionAttempts: 'dontInvert' })?.data
  if (qr) return qr
  const abu = new Uint8ClampedArray(width * height)
  for (let i = 0, j = 0; i < abu.length; i++, j += 4) abu[i] = (data[j] * 77 + data[j + 1] * 150 + data[j + 2] * 29) >> 8
  const peta = new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(abu, width, height)))
  // Tiga digit atau kurang hampir selalu salah baca
  for (const p of pembaca) { try { const t = p.decode(peta, petunjuk).getText(); if (t.length > 3) return t } catch { /* bukan jenis ini */ } }
  return undefined
}
