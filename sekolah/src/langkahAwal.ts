// Langkah persiapan sekolah baru. Status dibaca dari data yang ada, tidak dicentang manual.
import type { Arsip, Pegawai, Rombel, Sekolah, Siswa } from './types'
import type { PageId } from './ui'

export interface Langkah { id: string; judul: string; ket: string; beres: boolean; page: PageId; tab?: string; jadwal?: boolean }
export function langkahAwal(o: { sekolah: Sekolah; pegawai: Pegawai[]; siswa: Siswa[]; rombel: Rombel[]; arsip: Arsip[]; akun: number; ta: string; semester: 1 | 2 }): Langkah[] {
  const s = o.sekolah, kelas = o.rombel.filter((r) => r.tahunAjaran === s.tahunAjaranAktif)
  const guru = o.pegawai.filter((p) => p.aktif && p.jenis === 'Guru').length, aktif = o.siswa.filter((x) => x.status === 'Aktif')
  const berkelas = new Set(kelas.flatMap((r) => r.siswaIds)), tanpa = aktif.filter((x) => !berkelas.has(x.id)).length
  const jadwal = o.arsip.some((a) => a.register === 'jadwal' && kelas.some((r) => r.id === a.data.rombel))
  const taBenar = s.tahunAjaranAktif === o.ta && s.semesterAktif === o.semester
  return [
    { id: 'profil', judul: 'Isi profil sekolah', ket: 'Nama, NPSN, jenjang, dan alamat', beres: !!s.npsn && s.nama !== 'Nama Sekolah' && !!s.alamat, page: 'pengaturan', tab: 'identitas' },
    { id: 'ta', judul: 'Periksa tahun ajaran', ket: taBenar ? `${s.tahunAjaranAktif} semester ${s.semesterAktif}` : `Tertulis ${s.tahunAjaranAktif} semester ${s.semesterAktif}, menurut tanggal ${o.ta} semester ${o.semester}`, beres: taBenar, page: 'pengaturan', tab: 'cetak' },
    { id: 'guru', judul: 'Masukkan guru dan pegawai', ket: guru ? `${guru} guru terdaftar` : 'Impor dari template atau isi satu per satu', beres: guru > 0, page: 'pegawai' },
    { id: 'kepsek', judul: 'Pilih kepala sekolah', ket: 'Dipakai pada tanda tangan dan persetujuan', beres: !!o.pegawai.some((p) => p.id === s.kepalaSekolahId), page: 'pengaturan', tab: 'pejabat' },
    { id: 'siswa', judul: 'Impor peserta didik', ket: aktif.length ? `${aktif.length} siswa aktif` : 'Unduh template, isi, lalu impor', beres: aktif.length > 0, page: 'siswa' },
    { id: 'kelas', judul: 'Bagi siswa ke kelas', ket: !kelas.length ? 'Buat kelas untuk tahun ajaran ini' : tanpa ? `${tanpa} siswa belum masuk kelas` : `${kelas.length} kelas siap`, beres: kelas.length > 0 && aktif.length > 0 && !tanpa, page: 'rombel' },
    { id: 'jadwal', judul: 'Susun jadwal pelajaran', ket: 'Dipakai untuk pengingat dan guru pengganti', beres: jadwal, page: 'administrasi', jadwal: true },
    { id: 'akun', judul: 'Buat akun guru', ket: o.akun ? `${o.akun} akun terhubung ke data guru` : 'Hubungkan setiap akun ke data gurunya', beres: o.akun > 0, page: 'akun' },
    { id: 'cadangan', judul: 'Buat dan uji cadangan', ket: 'Pastikan data bisa dibuka kembali', beres: !!s.cloud?.diuji, page: 'pengaturan', tab: 'data' },
  ]
}
