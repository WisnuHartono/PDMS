// Pendaftar SPMB yang diterima → data peserta didik.
import type { Arsip, Jenjang, Rombel, Siswa } from './types'

export const siswaDariPendaftar = (a: Arsip, siswa: Siswa[]) => siswa.find((s) => s.id === a.data.siswaId)
/** Pendaftar berstatus Diterima yang belum menjadi peserta didik. */
export const siapDiterima = (arsip: Arsip[], siswa: Siswa[]) => arsip.filter((a) => a.register === 'spmb' && a.data.hasil === 'Diterima' && !siswaDariPendaftar(a, siswa))

const teks = (v: unknown) => (v === undefined || v === '' ? undefined : String(v).trim())
/** Orang yang sama sudah ada di data: NIK/NISN sama, atau nama dan tanggal lahir sama. */
export function sudahTerdata(a: Arsip, siswa: Siswa[]) {
  const nik = teks(a.data.nik), nisn = teks(a.data.nisn), nama = teks(a.data.nama)?.toLowerCase(), lahir = teks(a.data.tglLahir)
  return siswa.find((s) => (nik && s.nik === nik) || (nisn && s.nisn === nisn) || (nama && lahir && s.nama.trim().toLowerCase() === nama && s.tanggalLahir === lahir))
}

export function pendaftarJadiSiswa(a: Arsip, o: { id: string; jenjang: Jenjang; noInduk: string; tanggalMasuk: string; kelas?: Rombel }): Siswa {
  const d = a.data
  const pindahan = d.jalur === 'Mutasi'
  const ortu = { nama: teks(d.ortu), telepon: teks(d.telp) }
  const jenjang = o.kelas?.jenjang ?? o.jenjang
  return {
    id: o.id, noInduk: o.noInduk, nama: teks(d.nama) ?? '', jk: d.jk === 'P' ? 'P' : 'L', jenjang, status: 'Aktif', kewarganegaraan: 'WNI',
    tempatLahir: teks(d.tmpLahir), tanggalLahir: teks(d.tglLahir), nik: teks(d.nik), nisn: teks(d.nisn), alamat: teks(d.alamat),
    asalSekolah: teks(d.asal), jenisPendaftaran: pindahan ? 'Pindahan' : 'Siswa baru', pindahanDari: pindahan ? teks(d.asal) : undefined,
    tanggalMasuk: o.tanggalMasuk, diterimaDiKelas: o.kelas?.tingkat,
    ayah: d.hubungan === 'Ayah' ? ortu : {}, ibu: d.hubungan === 'Ibu' ? ortu : {}, wali: d.hubungan === 'Ayah' || d.hubungan === 'Ibu' ? {} : ortu,
  }
}
