import type { Sekolah } from './types'

/** Ukuran kertas standar untuk semua cetakan (potret; lanskap = ditukar). */
export const KERTAS = {
  A3: { nama: 'A3', w: 297, h: 420 },
  A4: { nama: 'A4', w: 210, h: 297 },
  A5: { nama: 'A5', w: 148, h: 210 },
  B5: { nama: 'B5', w: 176, h: 250 },
  F4: { nama: 'F4 / Folio', w: 215, h: 330 },
  Letter: { nama: 'Letter', w: 216, h: 279 },
  Legal: { nama: 'Legal', w: 216, h: 356 },
} as const
export type IdKertas = keyof typeof KERTAS

/** Margin halaman cetak (mm): potret dan lanskap. Sisa halaman diisi isi dokumen, lalu otomatis pindah ke halaman berikutnya. */
export const MARGIN = { potret: { y: 14, b: 24, x: 15 }, lanskap: { y: 10, b: 20, x: 12 } }

export const kertasDari = (s: Pick<Sekolah, 'ukuranKertas'>) => KERTAS[(s.ukuranKertas ?? 'A4') as IdKertas] ?? KERTAS.A4

/** Dokumen sampai sekian halaman memakai satu lapis latar per halaman; `repeat-y` membuat gambarnya disalin ulang di PDF tiap halaman. */
export const HAL_PENDEK = 6
/** Lapisan latar cetak: `gambar` (nilai CSS url/var) seukuran w × h mm, satu per halaman. */
export const latarPerHalaman = (gambar: string, w: number, h: number) => Array.from({ length: HAL_PENDEK }, (_, i) => `${gambar} 0 ${Math.round(i * h * 100) / 100}mm/${w}mm ${h}mm no-repeat`).join(',')
