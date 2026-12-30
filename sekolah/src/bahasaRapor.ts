// Perangkat kalimat rapor: menghaluskan TP, menyebut nama secukupnya, dan memilih kalimat secara tetap.
const DIRI = /^(Pancasila|Indonesia|Inggris|Allah|Tuhan|Yesus|Nabi|Rasul|Islam|Kristen|Katolik|Hindu|Buddha|Khonghucu|Al-|Al |Jawa|Sunda|Bali|Nusantara|Undang|UUD|Asia|Eropa|Alkitab|Quran)/
/** "Peserta didik mampu memahami daur air." menjadi "memahami daur air", agar pas di tengah kalimat. */
export function haluskanTp(t: string) {
  const s = t.trim().replace(/^(TP|KD)?\s*\d+([.]\d+)*\s*[.):-]?\s+(?=\D)/i, '').replace(/^((peserta didik|murid|siswa|anak|ananda)\s+)?((sudah|telah)\s+)?(mampu|dapat|bisa)\s+(untuk\s+)?/i, '').replace(/^(peserta didik|murid|siswa|anak|ananda)\s+(?=(me|ber|ter)[a-z])/i, '').replace(/[.;,\s]+$/, '')
  return DIRI.test(s) || /^[A-Z]([A-Z]|\b)/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1)
}
export const gabung = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')}${xs.some((x) => /\bdan\b|,/.test(x)) ? ' serta ' : ' dan '}${xs[xs.length - 1]}` : xs[0] ?? '')
export function hash(s: string) {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return (h ^ (h >>> 13)) >>> 0
}
/** Pilihan tetap untuk benih yang sama; menaikkan `variasi` selalu memberi kalimat berikutnya. */
export const pilihTetap = <T,>(xs: T[], benih: string, variasi = 0) => xs[(hash(benih) + variasi) % xs.length]
/** Nama disebut di awal, lalu bergantian dengan "Ia" bila menjadi subjek kalimat berikutnya. */
export function sebutNama(teks: string, nama: string) {
  let subjek = 0, ada = false
  return teks.replace(/(^|[.!?]\s+)?\{nama\}/g, (_, awal: string | undefined) => {
    if (awal === undefined) { ada = true; return nama }
    const ia = ada && subjek++ % 2 === 0
    ada = true
    return awal + (ia ? 'Ia' : nama)
  })
}
/** Ungkapan yang membuat narasi terdengar seperti buatan mesin; dipakai uji bank kalimat dan petunjuk AI. */
export const FRASA_KAKU = ['senantiasa', 'luar biasa', 'diharapkan terus', 'dalam hal ini', 'secara signifikan', 'secara optimal', 'secara holistik', 'potensi yang luar biasa', 'sangat memuaskan', 'tidak hanya', 'bukan hanya', 'terbuka ruang', 'semakin matang', 'menunjukkan penguasaan', 'berperan penting', 'perjalanan belajar', 'terus berkembang', 'mari terus', 'patut diapresiasi', 'tentunya']
