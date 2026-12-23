// Perhitungan untuk register UKS, obat, izin keluar, penjemputan, tabungan, dan alumni.
import type { Arsip, NilaiArsip, Siswa } from './types'

const n = (v: NilaiArsip) => Number(v) || 0
const sama = (v: NilaiArsip) => String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
const dari = (arsip: Arsip[], register: string) => arsip.filter((a) => a.register === register)
const urut = (a: Arsip, b: Arsip) => String(a.data.tanggal ?? '').localeCompare(String(b.data.tanggal ?? '')) || a.dibuat.localeCompare(b.dibuat)

export interface StokObat { nama: string; satuan: string; masuk: number; keluar: number; stok: number; kedaluwarsa?: string }
/** Stok = obat masuk dikurangi obat keluar dan pemakaian pada kunjungan UKS. `kecuali`: catatan yang sedang diubah. */
export function stokObat(arsip: Arsip[], kecuali = ''): StokObat[] {
  const peta = new Map<string, StokObat>(), batch = new Map<string, { tgl: string; jml: number }[]>()
  const ambil = (nama: NilaiArsip) => { const k = sama(nama); if (!peta.has(k)) peta.set(k, { nama: String(nama).trim(), satuan: '', masuk: 0, keluar: 0, stok: 0 }); return peta.get(k)! }
  for (const a of dari(arsip, 'obat').sort(urut)) {
    if (!sama(a.data.nama) || a.id === kecuali) continue
    const o = ambil(a.data.nama)
    o.satuan = String(a.data.satuan ?? '') || o.satuan
    if (a.data.jenis === 'Masuk') { o.masuk += n(a.data.jumlah); if (a.data.kedaluwarsa) batch.set(sama(a.data.nama), [...(batch.get(sama(a.data.nama)) ?? []), { tgl: String(a.data.kedaluwarsa), jml: n(a.data.jumlah) }]) } else o.keluar += n(a.data.jumlah)
  }
  for (const a of dari(arsip, 'uks')) if (sama(a.data.obat) && a.id !== kecuali && peta.has(sama(a.data.obat))) ambil(a.data.obat).keluar += n(a.data.jumlahObat) || 1
  for (const [k, o] of peta) {
    o.stok = o.masuk - o.keluar
    // Obat yang lebih dulu kedaluwarsa dianggap dipakai lebih dulu.
    let habis = o.keluar
    for (const b of (batch.get(k) ?? []).sort((x, y) => x.tgl.localeCompare(y.tgl))) { if (habis < b.jml) { o.kedaluwarsa = b.tgl; break } habis -= b.jml }
  }
  return [...peta.values()].sort((a, b) => a.nama.localeCompare(b.nama))
}
export function periksaObat(a: Arsip, arsip: Arsip[]): string[] {
  const nama = a.register === 'uks' ? a.data.obat : a.data.jenis === 'Masuk' ? undefined : a.data.nama
  if (!sama(nama)) return []
  const o = stokObat(arsip, a.id).find((x) => sama(x.nama) === sama(nama)), perlu = a.register === 'uks' ? n(a.data.jumlahObat) || 1 : n(a.data.jumlah)
  return !o ? [`Obat "${nama}" belum ada di Persediaan Obat`] : o.stok < perlu ? [`Stok ${o.nama} tinggal ${o.stok} ${o.satuan}`.trim()] : []
}

/** Orang yang boleh menjemput: ayah, ibu, dan wali dari data siswa ditambah Daftar Penjemput yang masih berlaku. */
export function penjemputSah(s: Siswa | undefined, arsip: Arsip[], tanggal: string): { nama: string; hubungan: string }[] {
  if (!s) return []
  const daftar = dari(arsip, 'penjemput').filter((a) => a.data.siswa === s.id)
  const cabut = new Set(daftar.filter((a) => a.data.status === 'Dicabut').map((a) => sama(a.data.nama)))
  return [
    ...([['Ayah', s.ayah], ['Ibu', s.ibu], ['Wali', s.wali]] as const).filter(([, o]) => o?.nama && o.statusHidup !== 'Wafat').map(([hubungan, o]) => ({ nama: o.nama!, hubungan })),
    ...daftar.filter((a) => a.data.status !== 'Dicabut' && (!a.data.berlaku || String(a.data.berlaku) >= tanggal)).map((a) => ({ nama: String(a.data.nama), hubungan: String(a.data.hubungan ?? '') })),
  ].filter((x) => !cabut.has(sama(x.nama)))
}
export function periksaJemput(a: Arsip, siswa: Siswa[], arsip: Arsip[]): string[] {
  if (!sama(a.data.penjemput)) return a.data.keperluan === 'Tugas sekolah' ? [] : ['Penjemput belum diisi']
  return penjemputSah(siswa.find((s) => s.id === a.data.siswa), arsip, String(a.data.tanggal ?? '')).some((x) => sama(x.nama) === sama(a.data.penjemput)) ? [] : [`${a.data.penjemput} tidak ada di daftar orang yang boleh menjemput. Hubungi orang tua sebelum siswa dilepas`]
}

export const mutasiTabungan = (arsip: Arsip[], siswaId: string) => { let saldo = 0; return dari(arsip, 'tabungan').filter((a) => a.data.siswa === siswaId).sort(urut).map((a) => { const tarik = a.data.jenis === 'Penarikan'; saldo += (tarik ? -1 : 1) * n(a.data.jumlah); return { a, setor: tarik ? 0 : n(a.data.jumlah), tarik: tarik ? n(a.data.jumlah) : 0, saldo } }) }
export const saldoTabungan = (arsip: Arsip[], siswaId: string, kecuali = '') => dari(arsip, 'tabungan').filter((a) => a.data.siswa === siswaId && a.id !== kecuali).reduce((s, a) => s + (a.data.jenis === 'Penarikan' ? -1 : 1) * n(a.data.jumlah), 0)
export function periksaTabungan(a: Arsip, arsip: Arsip[]): string[] {
  if (n(a.data.jumlah) <= 0) return ['Jumlah harus lebih dari nol']
  const akhir = saldoTabungan(arsip, String(a.data.siswa ?? ''), a.id) + (a.data.jenis === 'Penarikan' ? -1 : 1) * n(a.data.jumlah)
  return akhir < 0 ? [`Saldo menjadi kurang dari nol (Rp ${akhir.toLocaleString('id-ID')})`] : []
}

/** Siswa berstatus Lulus yang belum ada di Data Alumni. */
export const calonAlumni = (siswa: Siswa[], arsip: Arsip[]) => { const ada = new Set(dari(arsip, 'alumni').map((a) => a.data.siswa)); return siswa.filter((s) => s.status === 'Lulus' && !ada.has(s.id)) }
export const dataAlumni = (s: Siswa): Arsip['data'] => ({ siswa: s.id, nama: s.nama, jk: s.jk, jenjang: s.jenjang, tahun: Number(s.tanggalKeluar?.slice(0, 4)) || undefined, noIjazah: s.noIjazah, lanjut: s.melanjutkanKe ? 'Melanjutkan sekolah' : 'Belum diketahui', tempat: s.melanjutkanKe, telp: s.telepon, email: s.email, alamat: s.alamat })
