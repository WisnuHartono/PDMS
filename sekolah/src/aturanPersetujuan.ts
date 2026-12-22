// Aturan persetujuan kepala sekolah: siapa yang boleh mengesahkan, dan daftar ajuan dari RPP, cuti, surat, dan rapor.
import type { RegisterDef } from './administrasi'
import { hash } from './bahasaRapor'
import type { Sesi } from './security/akun'
import type { Arsip, CatatanRapor, LembarNilai, Mapel, Pegawai, Rombel, Rpp, Sekolah } from './types'
import { fmtTanggal, namaPegawai } from './util'

export type JenisAjuan = 'RPP' | 'Cuti' | 'Surat' | 'Rapor'
export type StatusAjuan = 'diajukan' | 'revisi' | 'ditolak' | 'disetujui'
export const LABEL_AJUAN: Record<StatusAjuan, [string, 'warn' | 'bad' | 'ok']> = { diajukan: ['Menunggu persetujuan', 'warn'], revisi: ['Perlu revisi', 'bad'], ditolak: ['Ditolak', 'bad'], disetujui: ['Disetujui', 'ok'] }
export interface Ajuan { kunci: string; jenis: JenisAjuan; judul: string; ket: string; pengaju: string; tanggal: string; status: StatusAjuan; catatan?: string; pemeriksa?: string; tglPutusan?: string; milik: boolean; rpp?: Rpp; arsip?: Arsip }

type S = Pick<Sesi, 'akun' | 'peran'> | null
/** Kepala sekolah dan Administrator mengesahkan semuanya; waka kurikulum hanya RPP dan rapor. */
export function bolehSahkan(jenis: JenisAjuan, sesi: S, s: Pick<Sekolah, 'kepalaSekolahId' | 'wakaKurikulumId'>) {
  const pid = sesi?.akun.pegawaiId
  if (!sesi) return false
  return sesi.peran.id === 'admin' || sesi.peran.id === 'kepsek' || (!!pid && (pid === s.kepalaSekolahId || (pid === s.wakaKurikulumId && (jenis === 'RPP' || jenis === 'Rapor'))))
}

const SURAT = ['suratResmi', 'suratTugas', 'suketPegawai', 'suket', 'sk', 'undangan']
export const registerSurat = (r: Pick<RegisterDef, 'cetak'>) => !!r.cetak && SURAT.includes(r.cetak)

export const REG_RAPOR = 'setuju-rapor'
export const idRapor = (r: Pick<Rombel, 'id' | 'tahunAjaran'>, sem: 1 | 2) => `${REG_RAPOR}|${r.tahunAjaran}|${sem}|${r.id}`
/** Sidik isi rapor satu kelas: berubah bila nilai atau catatan diubah setelah disetujui. */
export function sidikRapor(r: Pick<Rombel, 'id' | 'tahunAjaran'>, sem: 1 | 2, nilai: LembarNilai[], catatan: CatatanRapor[]) {
  const cocok = (x: { rombelId: string; tahunAjaran: string; semester: 1 | 2 }) => x.rombelId === r.id && x.tahunAjaran === r.tahunAjaran && x.semester === sem
  const urut = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : 1)
  return String(hash(JSON.stringify([nilai.filter(cocok).sort(urut), catatan.filter(cocok).sort(urut)])))
}

const CUTI: Record<string, StatusAjuan> = { Disetujui: 'disetujui', Ditolak: 'ditolak' }
export function daftarAjuan(o: { sesi: S; sekolah: Sekolah; rpp: Rpp[]; arsip: Arsip[]; rombel: Rombel[]; mapel: Mapel[]; pegawai: Pegawai[]; surat: RegisterDef[] }): Ajuan[] {
  const pid = o.sesi?.akun.pegawaiId, user = o.sesi?.akun.username
  const ng = (id: unknown) => namaPegawai(o.pegawai.find((p) => p.id === id)) || '-'
  const nk = (id: unknown) => o.rombel.find((r) => r.id === id)?.nama ?? '-'
  const surat = new Map(o.surat.map((r) => [r.id, r]))
  const out: Ajuan[] = []
  for (const r of o.rpp) {
    if (r.status === 'draf' || r.tahunAjaran !== o.sekolah.tahunAjaranAktif) continue
    out.push({ kunci: `rpp|${r.id}`, jenis: 'RPP', judul: r.topik, ket: [o.mapel.find((m) => m.id === r.mapelId)?.nama, r.rombelIds.map(nk).join(', ')].filter(Boolean).join(' · '), pengaju: ng(r.guruId), tanggal: (r.status === 'diajukan' && r.tanggalStatus) || r.diubah?.slice(0, 10) || '', status: r.status, catatan: r.catatan, pemeriksa: r.pemeriksa, tglPutusan: r.tanggalStatus, milik: !!pid && r.guruId === pid, rpp: r })
  }
  for (const a of o.arsip) {
    const d = a.data, s = a.setuju
    if (a.register === 'cuti') {
      const mulai = String(d.mulai ?? ''), selesai = String(d.selesai || d.mulai || '')
      out.push({ kunci: a.id, jenis: 'Cuti', judul: `${d.jenis || 'Cuti'}: ${ng(d.pegawai)}`, ket: [`${fmtTanggal(mulai)}${selesai !== mulai ? ` s.d. ${fmtTanggal(selesai)}` : ''}`, d.alasan].filter(Boolean).join(' · '), pengaju: ng(d.pegawai), tanggal: s?.diajukan ?? a.dibuat.slice(0, 10), status: CUTI[String(d.status)] ?? 'diajukan', catatan: d.catatan ? String(d.catatan) : undefined, pemeriksa: s?.pemeriksa, tglPutusan: s?.tanggal, milik: !!pid && d.pegawai === pid, arsip: a })
    } else if (s && (a.register === REG_RAPOR || surat.has(a.register))) {
      const rapor = a.register === REG_RAPOR
      if (rapor && d.tahunAjaran !== o.sekolah.tahunAjaranAktif) continue
      out.push({
        kunci: a.id, jenis: rapor ? 'Rapor' : 'Surat', judul: rapor ? `Rapor kelas ${nk(d.rombel)}` : String(d.perihal || d.kegiatan || d.tentang || d.keperluan || surat.get(a.register)!.nama),
        ket: rapor ? `Semester ${d.semester}` : [surat.get(a.register)!.nama, d.nomor].filter(Boolean).join(' · '),
        pengaju: s.namaPengaju ?? '-', tanggal: s.diajukan ?? '', status: s.status, catatan: s.catatan, pemeriksa: s.pemeriksa, tglPutusan: s.tanggal, milik: !!user && s.pengaju === user, arsip: a,
      })
    }
  }
  return out.filter((x) => x.milik || bolehSahkan(x.jenis, o.sesi, o.sekolah)).sort((a, b) => Number(b.status === 'diajukan') - Number(a.status === 'diajukan') || b.tanggal.localeCompare(a.tanggal))
}
