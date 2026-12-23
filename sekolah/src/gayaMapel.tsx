// Warna dan gambar tetap untuk tiap mata pelajaran, dikenali dari namanya sehingga sama di semua kelas dan jenjang.
import type { CSSProperties } from 'react'

const G = {
  hati: 'M12 20s-7-4.400-7-10a4 4 0 0 1 7-2.600A4 4 0 0 1 19 10c0 5.600-7 10-7 10z',
  perisai: 'M12 3l7 2.500v5.500c0 4.500-3 8-7 10-4-2-7-5.500-7-10V5.500zM9 12l2 2 4-4',
  buku: 'M12 6c-2-1.500-5-2-8-1.500v13c3-.500 6 0 8 1.500 2-1.500 5-2 8-1.500v-13C17 4 14 4.500 12 6zM12 6v13',
  hitung: 'M5 8h6M8 5v6M14 8h5M5 14l5 5M10 14l-5 5M14 15h5M14 18h5',
  labu: 'M10 3h4M11 3v6l-5.500 9a2 2 0 0 0 1.700 3h9.600a2 2 0 0 0 1.700-3L13 9V3M8 15h8',
  bola: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3.500 4 3.500 14 0 18M12 3c-3.500 4-3.500 14 0 18',
  bicara: 'M4 5h16v11H10l-4 4v-4H4zM8 9h8M8 12h5',
  lari: 'M14.500 4.500a1.500 1.500 0 1 0 0 .010M6 10l4-3 4 2-3 5 4 2 1 5M11 14l-2 3-4 1M14 9l2 2h3',
  palet: 'M12 3a9 9 0 0 0 0 18c1.500 0 2-1 1.500-2s0-2.500 1.500-2.500h3a3 3 0 0 0 3-3C21 7 17 3 12 3zM7.500 12h.010M9.500 7.500h.010M14.500 7.500h.010M17 11h.010',
  layar: 'M4 5h16v11H4zM9 20h6M12 16v4M10 8.500l-2 2 2 2M14 8.500l2 2-2 2',
  daun: 'M5 19C4 10 10 4 20 4c0 10-6 16-15 15zM5 19l8-8',
  kunci: 'M14.500 6.500a4 4 0 0 1 5-1L17 8l1.500 1.500L21 7a4 4 0 0 1-5.500 5L8 19.500a2 2 0 0 1-3-3L12.500 9a4 4 0 0 1 2-2.500z',
  lampu: 'M9 18h6M10 21h4M8.500 14a5.500 5.500 0 1 1 7 0c-.600.600-1 1.500-1 2.500h-5c0-1-.400-1.900-1-2.500z',
  bendera: 'M6 21V4M6 5h12l-3 4 3 4H6',
  balok: 'M4 13h7v7H4zM13 13h7v7h-7zM8.500 4h7v7h-7z',
  cangkir: 'M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 9h2a2.500 2.500 0 0 1 0 5h-2M8 3v2M12 3v2',
  grafik: 'M3 20h18M6 20V11M12 20V5M18 20v-6',
  waktu: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.500 2',
  bulan: 'M19 14.500A8 8 0 0 1 9.500 5a8 8 0 1 0 9.500 9.500z',
  matahari: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300L19 19M5 19l1.700-1.700M17.300 6.700L19 5',
  bintang: 'M12 4l2.500 5 5.500.800-4 3.900 1 5.500-5-2.700-5 2.700 1-5.500-4-3.900 5.500-.800z',
}
/** Aturan pertama yang cocok dipakai; rona dalam derajat. */
const ATURAN: [RegExp, number, keyof typeof G][] = [
  [/upacara|bendera/i, 2, 'bendera'], [/makan|kudapan|istirahat/i, 32, 'cangkir'], [/tidur/i, 240, 'bulan'], [/senam|penyambutan|jalan pagi|ikrar/i, 40, 'matahari'],
  [/agama|ibadah|doa|salat/i, 152, 'hati'], [/pancasila|ppkn|kewarganegaraan/i, 2, 'perisai'], [/jati diri/i, 285, 'bintang'], [/sains, teknologi/i, 215, 'lampu'],
  [/lokal|mulok|daerah|jawa|sunda|bali/i, 75, 'daun'], [/inggris|arab|mandarin|jepang|jerman|korea|prancis/i, 265, 'bicara'], [/matematika|numerasi|berhitung/i, 215, 'hitung'], [/bahasa|literasi|membaca|menulis|dongeng/i, 26, 'buku'],
  [/ipas|alam dan sosial/i, 172, 'bola'], [/^ipa|alam|fisika|kimia|biologi/i, 188, 'labu'], [/ekonomi|kewirausahaan|akuntansi|pemberdayaan/i, 48, 'grafik'], [/sejarah/i, 18, 'waktu'], [/ips|sosial|sosiologi|geografi|antropologi/i, 95, 'bola'],
  [/pjok|jasmani|olahraga/i, 125, 'lari'], [/informatika|koding|komputer|teknologi/i, 200, 'layar'], [/seni|musik|rupa|tari|teater|prakarya|melukis|bernyanyi/i, 330, 'palet'], 
  [/kejuruan|keahlian|keterampilan|vokasi/i, 230, 'kunci'], [/kokurikuler|projek|p5/i, 300, 'lampu'], [/bermain|balok|peran/i, 52, 'balok'], [/pilihan/i, 285, 'bintang'],
]
const RONA = [255, 60, 345, 165, 205, 310]
export function gayaMapel(nama: string): { h: number; ikon: string; gaya: CSSProperties } {
  const a = ATURAN.find(([p]) => p.test(nama)), h = a?.[1] ?? RONA[[...nama].reduce((n, c) => n + c.charCodeAt(0), 0) % RONA.length]
  return { h, ikon: G[a?.[2] ?? 'bintang'], gaya: { '--h': h } as CSSProperties }
}
export const IkonMapel = ({ nama, size = 16 }: { nama: string; size?: number }) => (
  <svg className="ik-mapel" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={gayaMapel(nama).ikon} /></svg>
)
