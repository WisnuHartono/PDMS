// Butir akreditasi menurut Kepmendikbudristek 246/O/2024 beserta usulan bukti yang sudah tersimpan di aplikasi.
import { bidangEfektif, dokId } from './administrasi'
import type { Arsip, CollectionName, Jenjang } from './types'

export const REG_AKREDITASI = '_akreditasi'
export interface Butir { no: number; komponen: 1 | 2 | 3 | 4; nama: string; bukti: string; hanya?: Jenjang }
export const KOMPONEN = { 1: 'Kinerja pendidik dalam mengelola proses pembelajaran', 2: 'Kepemimpinan kepala satuan pendidikan', 3: 'Iklim lingkungan belajar', 4: 'Hasil belajar peserta didik' }

// Bukti: "#x" koleksi data, "dok:x" dokumen kelembagaan, selain itu id register administrasi.
const BUTIR: Butir[] = [
  { no: 1, komponen: 1, nama: 'Pendidik memberi dukungan sosial emosional kepada peserta didik', bukti: 'bk anekdot penghubung #rapor' },
  { no: 2, komponen: 1, nama: 'Pendidik mengelola kelas sehingga tercipta suasana belajar yang aman dan nyaman', bukti: 'jurnal tatib #absensi supervisi' },
  { no: 3, komponen: 1, nama: 'Pendidik mengelola proses pembelajaran secara efektif dan bermakna', bukti: '#rpp atp prota #nilai remedial dok:kktp dok:pedoman-asesmen supervisi' },
  { no: 4, komponen: 1, nama: 'Pendidik memfasilitasi keimanan, kebangsaan, nalar, pemecahan masalah, dan karakter peserta didik', bukti: '#rpp #ekskul prestasi agenda' },
  { no: 5, komponen: 2, nama: 'Kepala satuan pendidikan menerapkan budaya refleksi dan perbaikan melalui evaluasi kinerja', bukti: 'supervisi kinerja pembinaan pbd dok:rapor-pend dok:pkks dok:prog-supervisi' },
  { no: 6, komponen: 2, nama: 'Kepala satuan pendidikan menghadirkan layanan belajar yang partisipatif dan kolaboratif', bukti: 'komite notulen mou humas penghubung dok:adart-komite' },
  { no: 7, komponen: 2, nama: 'Kepala satuan pendidikan mengelola anggaran secara transparan dan akuntabel', bukti: 'rkas bku dok:rkt dok:lap-bosp dok:spj dok:sk-bendahara' },
  { no: 8, komponen: 2, nama: 'Kepala satuan pendidikan memimpin pengelolaan sarana dan prasarana sesuai kebutuhan peserta didik', bukti: 'inventaris pelihara #ruang #buku dok:denah' },
  { no: 9, komponen: 2, nama: 'Kepala satuan pendidikan mengembangkan kurikulum di tingkat satuan pendidikan', bukti: 'dok:kosp dok:visi-misi dok:rkjm prokerks diklat' },
  { no: 10, komponen: 3, nama: 'Satuan pendidikan memastikan iklim lingkungan belajar yang menjunjung kebinekaan', bukti: 'dok:tatib-sekolah agenda #ekskul' },
  { no: 11, komponen: 3, nama: 'Satuan pendidikan mewujudkan iklim lingkungan belajar yang inklusif', bukti: 'dok:pedoman-spmb bk #siswa' },
  { no: 12, komponen: 3, nama: 'Satuan pendidikan mewujudkan iklim lingkungan belajar yang aman secara psikis', bukti: 'dok:tatib-siswa tatib bk dok:sop' },
  { no: 13, komponen: 3, nama: 'Satuan pendidikan menjamin keselamatan peserta didik', bukti: 'izin-keluar penjemput pelihara dok:sop dok:denah' },
  { no: 14, komponen: 3, nama: 'Satuan pendidikan menjamin lingkungan belajar yang sehat', bukti: 'uks obat pelihara #ruang' },
  { no: 15, komponen: 4, nama: 'Peserta didik memperoleh pembelajaran yang relevan dengan dunia kerja', bukti: 'mou alumni #rpp', hanya: 'SMK' },
  { no: 16, komponen: 4, nama: 'Lulusan memiliki kompetensi sesuai bidang keahliannya', bukti: 'alumni prestasi #nilai', hanya: 'SMK' },
]
const PAUD: Record<number, string> = {
  4: 'Pendidik memfasilitasi pengembangan kemampuan fondasional anak', 14: 'Satuan pendidikan menjamin lingkungan belajar yang sehat dan pemenuhan kebutuhan esensial anak',
}
export const butirUntuk = (j: Jenjang): Butir[] => BUTIR.filter((b) => !b.hanya || b.hanya === j).map((b) => ((j === 'PAUD' || j === 'TK') && PAUD[b.no] ? { ...b, nama: PAUD[b.no] } : b))

const NAMA_KOLEKSI: Partial<Record<CollectionName, string>> = {
  rapor: 'Catatan rapor', absensi: 'Kehadiran siswa', rpp: 'RPP dan modul ajar', nilai: 'Nilai peserta didik', ekskul: 'Ekstrakurikuler', ruang: 'Data ruang', buku: 'Koleksi perpustakaan', siswa: 'Data peserta didik',
}
export interface Bukti { kunci: string; nama: string; tempat: string; jumlah: number }
/** Mengubah kunci bukti menjadi nama, tempat, dan jumlah isian yang sudah tersimpan. Kunci yang bidangnya dihapus sekolah dilewati. */
export function periksaBukti(b: Butir, arsip: Arsip[], jumlah: (k: CollectionName) => number): Bukti[] {
  const bidang = bidangEfektif(arsip, true)
  return b.bukti.split(' ').flatMap((kunci): Bukti[] => {
    if (kunci[0] === '#') { const k = kunci.slice(1) as CollectionName; return [{ kunci, nama: NAMA_KOLEKSI[k] ?? k, tempat: 'Data sekolah', jumlah: jumlah(k) }] }
    const dok = kunci.startsWith('dok:') ? kunci.slice(4) : ''
    for (const x of bidang) for (const i of x.items) {
      if (dok && i.jenis === 'dokumen' && i.id === dok) return [{ kunci, nama: i.nama, tempat: x.nama, jumlah: arsip.some((a) => a.id === dokId(dok) && a.data.status === 'Ada') ? 1 : 0 }]
      if (!dok && i.jenis === 'register' && i.reg.id === kunci) return [{ kunci, nama: i.reg.nama, tempat: x.nama, jumlah: arsip.filter((a) => a.register === kunci).length }]
    }
    return []
  })
}
