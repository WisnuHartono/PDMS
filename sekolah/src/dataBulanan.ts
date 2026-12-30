// Laporan bulanan kepala sekolah: kehadiran, keuangan, dan akademik satu bulan.
import { getKurikulum } from './curricula'
import { REG_PENGGANTI } from './cariPengganti'
import { daftarAcara } from './dasbor'
import { daftarTunggakan } from './keuangan'
import { laporanKas, penerimaanSiswa } from './laporanKas'
import type { Collections, CollectionName, StatusHadir } from './types'
import { daysInMonth, namaPegawai, rekapAbsensi, rekapKosong, type Rekap } from './util'

const jumlah = (r: Rekap) => Object.values(r).reduce((a, b) => a + b, 0)
const persen = (r: Rekap) => { const n = jumlah(r); return n ? Math.round(((r.H + r.T) / n) * 1000) / 10 : undefined }
const tambah = (a: Rekap, b: Rekap) => { for (const k of Object.keys(b) as StatusHadir[]) a[k] += b[k]; return a }

export function dataBulanan(st: { [K in CollectionName]: Collections[K][] }, bln: string, hariIni: string) {
  const [y, m] = bln.split('-').map(Number)
  const dari = `${bln}-01`, sampai = `${bln}-${String(daysInMonth(y, m - 1)).padStart(2, '0')}`
  const ta = m >= 7 ? `${y}/${y + 1}` : `${y - 1}/${y}`, semester: 1 | 2 = m >= 7 ? 1 : 2
  const aktif = new Map(st.siswa.filter((s) => s.status === 'Aktif').map((s) => [s.id, s]))
  const rombel = st.rombel.filter((r) => r.tahunAjaran === ta).sort((a, b) => a.nama.localeCompare(b.nama, 'id', { numeric: true }))
  const nk = (id: string) => rombel.find((r) => r.siswaIds.includes(id))?.nama ?? '-'

  const siswaRek = rekapAbsensi(st.absensi, dari, sampai, (a) => a.jenis === 'siswa' && rombel.some((r) => r.id === a.rombelId))
  const kelas = rombel.map((r) => {
    const lembar = st.absensi.filter((a) => a.jenis === 'siswa' && a.rombelId === r.id && a.tanggal >= dari && a.tanggal <= sampai)
    const rek = Object.values(rekapAbsensi(lembar, dari, sampai)).reduce(tambah, rekapKosong())
    const kur = getKurikulum(r.kurikulumId), mapel = st.mapel.filter((x) => x.jenjang.includes(r.jenjang))
    const nilai: number[] = []
    let terisi = 0
    for (const x of mapel) {
      const l = st.nilai.find((n) => n.rombelId === r.id && n.mapelId === x.id && n.tahunAjaran === ta && n.semester === semester)
      if (!l || !Object.keys(l.data).length) continue
      terisi++
      if (!kur.naratif) for (const id of r.siswaIds) { const n = kur.hitung(l.data[id], l.tujuan, x.kkm ?? 70).nilai; if (typeof n === 'number') nilai.push(n) }
    }
    return { id: r.id, nama: r.nama, wali: namaPegawai(st.pegawai.find((p) => p.id === r.waliKelasId)), siswa: r.siswaIds.filter((i) => aktif.has(i)).length, hari: lembar.length, rek, persen: persen(rek), mapel: mapel.length, terisi, rata: nilai.length ? Math.round((nilai.reduce((a, b) => a + b, 0) / nilai.length) * 10) / 10 : undefined }
  })
  const totalSiswa = kelas.reduce((a, k) => tambah(a, k.rek), rekapKosong())

  const pegRek = rekapAbsensi(st.absensi, dari, sampai, (a) => a.jenis === 'pegawai')
  const pegawai = st.pegawai.filter((p) => p.aktif && pegRek[p.id]).map((p) => ({ id: p.id, nama: namaPegawai(p), jabatan: p.jabatan || p.jenis, rek: pegRek[p.id], persen: persen(pegRek[p.id]) })).sort((a, b) => a.nama.localeCompare(b.nama, 'id'))
  const totalPegawai = pegawai.reduce((a, p) => tambah(a, p.rek), rekapKosong())

  const batas = sampai < hariIni ? sampai : hariIni
  const tunggak = daftarTunggakan(st.tagihan, st.pembayaran.filter((b) => b.tanggal <= batas), batas)
  const diBulan = (reg: string) => st.arsip.filter((a) => a.register === reg && String(a.data.tanggal ?? '').startsWith(bln))
  const rpp = st.rpp.filter((r) => r.tahunAjaran === ta && r.semester === semester)
  return {
    dari, sampai, ta, semester, kelas, totalSiswa, persenSiswa: persen(totalSiswa), pegawai, totalPegawai, persenPegawai: persen(totalPegawai),
    siswaAktif: aktif.size, guru: st.pegawai.filter((p) => p.aktif && p.jenis === 'Guru').length, tendik: st.pegawai.filter((p) => p.aktif && p.jenis !== 'Guru').length,
    masuk: st.siswa.filter((s) => s.tanggalMasuk?.startsWith(bln)).length,
    kas: laporanKas(st.arsip, dari, sampai), bayar: penerimaanSiswa(st.pembayaran, st.tagihan, dari, sampai),
    tunggak: { siswa: tunggak.length, total: tunggak.reduce((a, t) => a + t.total, 0) },
    rpp: { total: rpp.length, setuju: rpp.filter((r) => r.status === 'disetujui').length, tunggu: rpp.filter((r) => r.status === 'diajukan').length },
    jurnal: diBulan('jurnal').length, pengganti: diBulan(REG_PENGGANTI).filter((a) => a.data.pengganti).length,
    alpa: Object.entries(siswaRek).filter(([id, r]) => r.A >= 3 && aktif.has(id)).map(([id, r]) => ({ id, nama: aktif.get(id)!.nama, kelas: nk(id), alpa: r.A })).sort((a, b) => b.alpa - a.alpa),
    acara: daftarAcara(st.arsip).filter((a) => !a.libur && a.mulai <= sampai && a.selesai >= dari).sort((a, b) => a.mulai.localeCompare(b.mulai)),
  }
}
export type DataBulanan = ReturnType<typeof dataBulanan>
