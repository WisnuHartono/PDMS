// Foto kegiatan di rapor PAUD/TK: paling banyak empat per elemen, disusun sebaris dengan tinggi sama tanpa memotong gambar.
export const KUNCI_FOTO = ['foto', 'foto2', 'foto3', 'foto4'] as const
export const fotoDari = (b?: Record<string, unknown>) => KUNCI_FOTO.map((k) => b?.[k]).filter((x): x is string => typeof x === 'string' && !!x)
/** Isi keempat kunci dari daftar foto; kunci sisanya dikosongkan supaya tidak ada celah. */
export const simpanFoto = (xs: string[]) => Object.fromEntries(KUNCI_FOTO.map((k, i) => [k, xs[i]])) as Record<(typeof KUNCI_FOTO)[number], string | undefined>

/** Perbandingan lebar : tinggi dibaca dari kepala berkas JPEG/PNG, agar tata letak sudah pas sebelum gambar dimuat. */
export function rasioFoto(url: string): number {
  try {
    const biner = atob(url.slice(url.indexOf(',') + 1)), b = (i: number) => biner.charCodeAt(i), w = (i: number) => (b(i) << 8) | b(i + 1)
    if (biner.startsWith('\x89PNG')) return w(18) / w(22)
    for (let i = 2; i < biner.length - 9 && b(i) === 0xff; i += 2 + w(i + 2)) if (b(i + 1) >= 0xc0 && b(i + 1) <= 0xc3) return w(i + 7) / w(i + 5)
  } catch { /* bukan data URL: pakai ukuran umum */ }
  return 4 / 3
}

/** Tinggi baris paling besar (mm) menurut jumlah foto; lebar kotak membuatnya mengecil bila perlu. */
const TINGGI = [0, 46, 50, 44, 40]
export function BarisFoto({ foto, alt }: { foto: string[]; alt: string }) {
  if (!foto.length) return null
  const rasio = foto.map(rasioFoto), jumlah = rasio.reduce((a, b) => a + b, 0)
  // Atribut ukuran dipakai berkas Word, yang tidak mengenal susunan fleksibel.
  const tinggi = Math.min(TINGGI[foto.length], (165 - foto.length * 2) / jumlah) * 3.78
  return (
    <div className={`foto-baris ${foto.length === 1 ? 'satu' : ''}`} style={{ maxWidth: `${(jumlah * TINGGI[foto.length] + (foto.length - 1) * 2).toFixed(1)}mm` }}>
      {foto.map((f, i) => <img key={i} src={f} alt={foto.length > 1 ? `${alt} ${i + 1}` : alt} width={Math.round(tinggi * rasio[i])} height={Math.round(tinggi)} style={{ flex: `${rasio[i].toFixed(4)} 1 0`, aspectRatio: rasio[i].toFixed(4) }} />)}
    </div>
  )
}
