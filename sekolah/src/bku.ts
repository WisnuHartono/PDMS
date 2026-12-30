// Penghubung pembayaran siswa → Buku Kas Umum. Satu pembayaran = satu baris penerimaan dengan id tetap, sehingga tidak tercatat dua kali.
import { namaPeriode } from './keuangan'
import { getState, put, remove } from './store'
import type { Arsip, Pembayaran } from './types'

export const SUMBER_BAYAR = 'Komite/Orang Tua'
export const bkuId = (asalId: string) => `bku|${asalId}`

export function barisBku(b: Pembayaran): Arsip {
  const st = getState()
  const t = st.tagihan.find((x) => x.id === b.tagihanId)
  const s = st.siswa.find((x) => x.id === b.siswaId)
  const kelas = st.rombel.find((r) => r.tahunAjaran === t?.tahunAjaran && r.siswaIds.includes(b.siswaId))?.nama
  return {
    id: bkuId(b.id), register: 'bku', dibuat: new Date().toISOString(),
    data: {
      tanggal: b.tanggal, bukti: b.noKuitansi, masuk: b.jumlah,
      uraian: `Pembayaran ${[t?.nama ?? 'siswa', t && namaPeriode(t.periode)].filter(Boolean).join(' ')} · ${s?.nama ?? 'siswa'}${kelas ? ` (${kelas})` : ''}`,
      sumber: st.jenisBayar.find((j) => j.id === t?.jenisId)?.sumber || SUMBER_BAYAR,
    },
  }
}

/** Pembayaran yang belum ada di BKU, baik otomatis maupun dicatat sendiri dengan nomor kuitansi yang sama. */
export function belumDiBku(bayar: Pembayaran[], arsip: Arsip[]) {
  const bku = arsip.filter((a) => a.register === 'bku')
  const ada = new Set(bku.flatMap((a) => [a.id, String(a.data.bukti ?? '').trim()]))
  return bayar.filter((b) => !ada.has(bkuId(b.id)) && !ada.has(b.noKuitansi))
}
export const catatBku = (b: Pembayaran) => put('arsip', barisBku(b))
export const hapusBku = (asalId: string) => remove('arsip', bkuId(asalId))

export async function hapusPembayaran(id: string) { await remove('pembayaran', id); await hapusBku(id) }

/** Register "Pembayaran Peserta Didik" di Administrasi Keuangan. */
export async function bkuDariRegister(a: Arsip) {
  const d = a.data
  const s = getState().siswa.find((x) => x.id === d.siswa)
  const lama = getState().arsip.find((x) => x.id === bkuId(a.id))
  await put('arsip', {
    id: bkuId(a.id), register: 'bku', dibuat: lama?.dibuat ?? new Date().toISOString(),
    data: { sumber: SUMBER_BAYAR, ...lama?.data, tanggal: d.tanggal, bukti: d.noKw, masuk: d.jumlah, uraian: `Pembayaran ${[d.jenis ?? 'siswa', d.periode].filter(Boolean).join(' ')} · ${s?.nama ?? 'siswa'}` },
  })
}
