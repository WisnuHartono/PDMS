// Tempat sampah: dokumen yang dihapus dalam 30 hari terakhir dan bisa dikembalikan.
import { useMemo, useState } from 'react'
import { registerById } from './administrasi'
import { NAMA_KOLEKSI } from './ekspor'
import { HARI_SAMPAH, getState, pulihkanSampah, remove, useCol } from './store'
import type { Sampah } from './types'
import { Btn, Card, Empty, tanya, toast } from './ui'
import { fmtTanggal } from './util'

type Isi = Record<string, unknown> & { data?: Record<string, unknown>; register?: string }
const NAMA_REG: Record<string, string> = { _soal: 'Bank Soal', _naskah: 'Naskah Ujian', _ujian: 'Ujian Digital', _latar: 'Latar Piagam', _dok: 'Dokumen Wajib', _dokdef: 'Dokumen Wajib', _bidang: 'Bidang Administrasi' }
export const jenisSampah = (s: Sampah) => { const r = (s.isi as Isi).register; return r ? NAMA_REG[r] ?? registerById(r)?.nama ?? NAMA_KOLEKSI[s.col] : NAMA_KOLEKSI[s.col] }
export function namaSampah(s: Sampah): string {
  const x = s.isi as Isi, d = x.data ?? {}
  const t = [x.nama, x.judul, x.topik, x.noKuitansi, d.nama, d.judul, d.perihal, d.kegiatan, d.uraian, d.teks, d.noKw, d.nomor].find((v) => typeof v === 'string' && v.trim())
  const orang = getState().siswa.find((o) => o.id === (x.siswaId ?? d.siswa)) ?? getState().pegawai.find((o) => o.id === (d.pegawai ?? d.guru))
  return [t && String(t).slice(0, 90), orang?.nama].filter(Boolean).join(' · ') || '(tanpa nama)'
}

export function TempatSampah() {
  const sampah = useCol('sampah'), [cari, setCari] = useState(''), [n, setN] = useState(20)
  const kelompok = useMemo(() => {
    const m = new Map<string, Sampah[]>()
    for (const s of sampah) m.set(s.grup, [...(m.get(s.grup) ?? []), s])
    return [...m.values()].map((isi) => ({ isi, utama: isi.find((x) => x.col !== 'arsip' || (x.isi as Isi).register !== 'bku') ?? isi[0] }))
      .filter(({ isi }) => !cari || isi.some((s) => `${namaSampah(s)} ${jenisSampah(s)}`.toLowerCase().includes(cari.toLowerCase())))
      .sort((a, b) => b.utama.waktu.localeCompare(a.utama.waktu))
  }, [sampah, cari])
  const pulih = async (grup: string) => {
    const r = await pulihkanSampah((s) => s.grup === grup)
    toast(r.lewat ? `${r.pulih} data dikembalikan, ${r.lewat} dilewati karena datanya sudah ada lagi` : `${r.pulih} data dikembalikan`)
  }
  const buang = async (pilih: Sampah[], pesan: string) => { if (await tanya(pesan, 'Hapus permanen')) { for (const s of pilih) await remove('sampah', s.id); toast('Dihapus permanen') } }
  return <Card title={`Tempat sampah (${sampah.length})`} className="mt" actions={sampah.length > 0 && <div className="filters"><input aria-label="Cari di tempat sampah" placeholder="Cari…" value={cari} onChange={(e) => setCari(e.target.value)} /><Btn kind="ghost" onClick={() => buang(sampah, `Hapus permanen ${sampah.length} data di tempat sampah? Setelah ini tidak bisa dikembalikan.`)}>Kosongkan</Btn></div>}>
    {!kelompok.length ? <Empty>{cari ? 'Tidak ada yang cocok.' : `Tempat sampah kosong. Data yang dihapus disimpan di sini selama ${HARI_SAMPAH} hari.`}</Empty> : <>
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Data</th><th>Jenis</th><th>Dihapus</th><th>Oleh</th><th className="r">Sisa hari</th><th /></tr></thead>
        <tbody>{kelompok.slice(0, n).map(({ isi, utama: u }) => <tr key={u.grup}>
          <td className="wide"><b>{namaSampah(u)}</b>{isi.length > 1 && <div className="muted small">beserta {isi.length - 1} data lain yang terhapus bersamaan</div>}</td>
          <td>{jenisSampah(u)}</td><td className="nowrap">{fmtTanggal(u.waktu.slice(0, 10))}</td><td>{u.oleh ?? '-'}</td>
          <td className="r">{Math.max(0, Math.ceil(HARI_SAMPAH - (Date.now() - Date.parse(u.waktu)) / 864e5))}</td>
          <td className="row-actions nowrap"><Btn icon="refresh" onClick={() => pulih(u.grup)}>Kembalikan</Btn><Btn icon="trash" kind="ghost" title="Hapus permanen" onClick={() => buang(isi, `Hapus permanen "${namaSampah(u)}"?`)} /></td>
        </tr>)}</tbody></table></div>
      {kelompok.length > n && <div className="bks-lagi"><Btn onClick={() => setN(n + 40)}>Tampilkan lagi</Btn></div>}
    </>}
  </Card>
}
