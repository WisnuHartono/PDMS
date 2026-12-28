// Absensi dengan kartu identitas: QR berisi SIS-<id> atau PEG-<id>. Penyimpanan langsung per pindaian.
import { getSekolah, getState, put } from './store'
import type { Absensi, CatatanHadir, Pegawai, Rombel, Siswa } from './types'
import { namaPegawai } from './util'

export const kodeKartu = (jenis: 'siswa' | 'pegawai', id: string) => `${jenis === 'siswa' ? 'SIS' : 'PEG'}-${id}`
export const JAM_MASUK = '07:00'
const menit = (j: string) => Number(j.slice(0, 2)) * 60 + Number(j.slice(3, 5))
/** Pindaian kedua dianggap pulang bila sudah lewat satu jam sejak masuk; sebelum itu dianggap kartu terpindai dua kali. */
const JEDA_PULANG = 60

export function catatanPindai(lama: CatatanHadir | undefined, jam: string, jamMasuk: string): { catatan: CatatanHadir; hasil: 'hadir' | 'terlambat' | 'pulang' | 'ganda' } {
  if (lama?.masuk) {
    if (menit(jam) - menit(lama.masuk) < JEDA_PULANG) return { catatan: lama, hasil: 'ganda' }
    return { catatan: { ...lama, pulang: jam }, hasil: 'pulang' }
  }
  const telat = jam > jamMasuk
  return { catatan: { ...lama, kabar: undefined, status: telat ? 'T' : 'H', masuk: jam }, hasil: telat ? 'terlambat' : 'hadir' }
}

export interface HasilPindai { ok: boolean; pesan: string; nama?: string; foto?: string; ket?: string; kode?: string; /** Kartu asing yang dapat didaftarkan ke seseorang. */ baru?: boolean; hasil?: ReturnType<typeof catatanPindai>['hasil']; jam?: string }
/** Nomor kartu tanpa pemisah: 04:A2:3F dan 04a23f dianggap sama. */
export const nomorKartu = (k: string) => k.toUpperCase().replace(/[^A-Z0-9]/g, '')
/** Cari pemilik kartu dari QR, nomor chip atau barcode yang didaftarkan, NIPD/NISN, atau NIP. */
export function cariKartu(kode: string): { siswa?: Siswa; pegawai?: Pegawai } {
  const k = kode.trim(), st = getState()
  if (/^SIS-/i.test(k)) return { siswa: st.siswa.find((s) => s.id.toLowerCase() === k.slice(4).toLowerCase()) }
  if (/^PEG-/i.test(k)) return { pegawai: st.pegawai.find((p) => p.id.toLowerCase() === k.slice(4).toLowerCase()) }
  const no = nomorKartu(k), punya = (o: { kartu?: string }) => !!no && !!o.kartu && nomorKartu(o.kartu) === no
  const s1 = st.siswa.find(punya), p1 = s1 ? undefined : st.pegawai.find(punya)
  if (s1 || p1) return { siswa: s1, pegawai: p1 }
  const siswa = st.siswa.find((s) => s.status === 'Aktif' && (s.noInduk === k || s.nisn === k))
  return siswa ? { siswa } : { pegawai: st.pegawai.find((p) => p.aktif && (p.nip === k || p.nuptk === k)) }
}

export async function pindai(kode: string, waktu: Date, boleh: { rombel: (r: Rombel) => boolean; pegawai: boolean }): Promise<HasilPindai> {
  const { siswa, pegawai } = cariKartu(kode), st = getState(), sk = getSekolah()
  const p2 = (n: number) => String(n).padStart(2, '0')
  const tgl = `${waktu.getFullYear()}-${p2(waktu.getMonth() + 1)}-${p2(waktu.getDate())}`, jam = `${p2(waktu.getHours())}:${p2(waktu.getMinutes())}`
  let id: string, oid: string, nama: string, foto: string | undefined, ket: string, dasar: Omit<Absensi, 'id' | 'data'>
  if (siswa) {
    if (siswa.status !== 'Aktif') return { ok: false, pesan: `${siswa.nama} berstatus ${siswa.status}` }
    const milik = st.rombel.filter((x) => x.tahunAjaran === sk.tahunAjaranAktif && x.siswaIds.includes(siswa.id))
    const r = milik.find((x) => (x.jenis ?? 'Reguler') === 'Reguler') ?? milik[0]
    if (!r) return { ok: false, pesan: `${siswa.nama} belum masuk kelas tahun ajaran ini` }
    if (!boleh.rombel(r)) return { ok: false, pesan: `${siswa.nama} (${r.nama}) di luar kelas yang Anda tangani` }
    id = `siswa|${tgl}|${r.id}`; oid = siswa.id; nama = siswa.nama; foto = siswa.foto; ket = `Kelas ${r.nama}`; dasar = { jenis: 'siswa', tanggal: tgl, rombelId: r.id }
  } else if (pegawai) {
    if (!boleh.pegawai) return { ok: false, pesan: 'Akun ini tidak dapat mengisi absensi guru dan pegawai' }
    if (!pegawai.aktif) return { ok: false, pesan: `${pegawai.nama} tidak aktif` }
    id = `pegawai|${tgl}|pegawai`; oid = pegawai.id; nama = namaPegawai(pegawai); foto = pegawai.foto; ket = pegawai.jabatan ?? pegawai.jenis; dasar = { jenis: 'pegawai', tanggal: tgl }
  } else return /^(SIS|PEG)-/i.test(kode.trim()) || !nomorKartu(kode) || kode.length > 64 ? { ok: false, kode, pesan: 'Kartu tidak dikenal' } : { ok: false, kode, baru: true, pesan: 'Kartu belum terdaftar' }
  const ada = st.absensi.find((a) => a.id === id)
  const { catatan, hasil } = catatanPindai(ada?.data[oid], jam, sk.jamMasuk || JAM_MASUK)
  if (hasil !== 'ganda') await put('absensi', { ...dasar, ...ada, id, data: { ...ada?.data, [oid]: catatan } })
  return { ok: true, nama, foto, ket, hasil, jam: hasil === 'pulang' ? catatan.pulang : catatan.masuk, pesan: { hadir: 'Hadir', terlambat: 'Terlambat', pulang: 'Pulang', ganda: `Sudah tercatat pukul ${catatan.masuk}` }[hasil] }
}

/** Tandai siswa aktif yang belum punya catatan hari itu sebagai alpa. Mengembalikan jumlahnya. */
export async function tandaiAlpa(rombel: Rombel[], tgl: string): Promise<number> {
  let n = 0
  const aktif = new Set(getState().siswa.filter((s) => s.status === 'Aktif').map((s) => s.id))
  for (const r of rombel) {
    const id = `siswa|${tgl}|${r.id}`, ada = getState().absensi.find((a) => a.id === id)
    const baru = r.siswaIds.filter((s) => aktif.has(s) && !ada?.data[s])
    if (!baru.length) continue
    n += baru.length
    await put('absensi', { jenis: 'siswa', tanggal: tgl, rombelId: r.id, ...ada, id, data: { ...ada?.data, ...Object.fromEntries(baru.map((s) => [s, { status: 'A' as const }])) } })
  }
  return n
}

export const pesanAlpa = (o: { sekolah: string; siswa: string; kelas: string; tanggal: string; kontak?: string }) => [
  `Yth. Orang Tua/Wali dari ${o.siswa} (Kelas ${o.kelas}),`, '',
  `Kami dari ${o.sekolah} menginformasikan bahwa ananda tidak hadir di sekolah pada ${o.tanggal} dan kami belum menerima keterangan.`, '',
  'Mohon konfirmasi mengenai ketidakhadiran tersebut. Bila ananda sakit atau izin, silakan balas pesan ini.',
  ...(o.kontak ? [`Informasi: ${o.kontak}`] : []), 'Terima kasih.',
].join('\n')

/** Nama orang lain yang sudah memakai nomor kartu ini, siswa maupun pegawai. */
export function pemilikKartu(o: { id: string; kartu?: string }): string | undefined {
  const no = nomorKartu(o.kartu ?? ''), st = getState()
  return no ? [...st.siswa, ...st.pegawai].find((x) => x.id !== o.id && !!x.kartu && nomorKartu(x.kartu) === no)?.nama : undefined
}
