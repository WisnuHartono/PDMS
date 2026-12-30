import { useState } from 'react'
import { nisBerikut } from './isian'
import { pendaftarJadiSiswa, siapDiterima, sudahTerdata } from './spmb'
import { getState, put, useCol, useSekolah } from './store'
import { type Jenjang } from './types'
import { Btn, Empty, Field, Modal, toast } from './ui'
import { fmtTanggal, today, uid } from './util'
import { rombelUtama } from './validasi'

/** Pendaftar SPMB berstatus Diterima dijadikan peserta didik, sekaligus ditempatkan di kelas. */
export function TerimaSiswa({ onClose }: { onClose: () => void }) {
  const sekolah = useSekolah()
  const arsip = useCol('arsip'), siswa = useCol('siswa'), rombel = useCol('rombel')
  const daftar = siapDiterima(arsip, siswa)
  const [lepas, setLepas] = useState<Set<string>>(new Set())
  const [kelas, setKelas] = useState<Record<string, string>>({})
  const [semua, setSemua] = useState('')
  const [jenjang, setJenjang] = useState<Jenjang>(sekolah.jenjang[0] ?? 'SD')
  const [nis, setNis] = useState(() => nisBerikut(siswa.map((s) => s.noInduk)) ?? '')
  const [masuk, setMasuk] = useState(today())
  const [sibuk, setSibuk] = useState(false)
  const opsi = rombel.filter((r) => r.tahunAjaran >= sekolah.tahunAjaranAktif && rombelUtama(r)).sort((a, b) => a.tahunAjaran.localeCompare(b.tahunAjaran) || a.nama.localeCompare(b.nama, 'id', { numeric: true }))
  const pilih = daftar.filter((a) => !lepas.has(a.id))
  const idKelas = (id: string) => kelas[id] ?? semua

  const simpan = async () => {
    if (!masuk) return toast('Isi tanggal masuk dahulu.')
    setSibuk(true)
    let baru = 0, tertaut = 0, nomor = nis.trim()
    try {
      for (const a of pilih) {
        const lama = sudahTerdata(a, getState().siswa)
        const r = getState().rombel.find((x) => x.id === idKelas(a.id))
        const s = lama ?? pendaftarJadiSiswa(a, { id: uid(), jenjang: (a.data.jenjang as Jenjang) || jenjang, noInduk: nomor, tanggalMasuk: masuk, kelas: r })
        if (lama) tertaut++
        else {
          await put('siswa', s); baru++
          if (r && !r.siswaIds.includes(s.id)) await put('rombel', { ...r, siswaIds: [...r.siswaIds, s.id] })
          nomor = nisBerikut([nomor]) ?? ''
        }
        await put('arsip', { ...a, data: { ...a.data, siswaId: s.id } })
      }
      toast(`${baru} peserta didik ditambahkan${tertaut ? `, ${tertaut} dihubungkan ke data yang sudah ada` : ''}`)
      onClose()
    } catch (e) { toast(`Gagal menyimpan: ${(e as Error).message}`) } finally { setSibuk(false) }
  }

  return (
    <Modal wide title="Jadikan peserta didik" onClose={onClose} footer={<><Btn onClick={onClose}>Batal</Btn><Btn kind="primary" icon="cek" disabled={!pilih.length || sibuk} onClick={() => void simpan()}>{sibuk ? 'Menyimpan…' : `Simpan ${pilih.length} peserta didik`}</Btn></>}>
      {!daftar.length ? <Empty>Tidak ada pendaftar berstatus Diterima yang menunggu.</Empty> : (
        <>
          <div className="form-grid">
            <Field label="Kelas untuk semua"><select value={semua} onChange={(e) => { setSemua(e.target.value); setKelas({}) }}><option value="">Belum ditempatkan</option>{opsi.map((r) => <option key={r.id} value={r.id}>{r.nama} · {r.tahunAjaran}</option>)}</select></Field>
            <Field label="Jenjang bila belum diisi"><select value={jenjang} onChange={(e) => setJenjang(e.target.value as Jenjang)}>{sekolah.jenjang.map((j) => <option key={j}>{j}</option>)}</select></Field>
            <Field label="NIPD mulai dari"><input value={nis} onChange={(e) => setNis(e.target.value)} placeholder="Kosongkan bila diisi nanti" /></Field>
            <Field label="Tanggal masuk"><input type="date" value={masuk} onChange={(e) => setMasuk(e.target.value)} /></Field>
          </div>
          <div className="table-wrap mt">
            <table className="tbl">
              <thead><tr><th className="c"><input type="checkbox" aria-label="Pilih semua" checked={!lepas.size} onChange={(e) => setLepas(new Set(e.target.checked ? [] : daftar.map((a) => a.id)))} /></th><th>No. pendaftaran</th><th>Nama</th><th>Tanggal lahir</th><th>Kelas</th></tr></thead>
              <tbody>{daftar.map((a) => {
                const ada = sudahTerdata(a, siswa)
                return (
                  <tr key={a.id}>
                    <td className="c"><input type="checkbox" aria-label={`Pilih ${a.data.nama}`} checked={!lepas.has(a.id)} onChange={() => setLepas((o) => { const n = new Set(o); if (!n.delete(a.id)) n.add(a.id); return n })} /></td>
                    <td>{a.data.noDaftar}</td><td><b>{a.data.nama}</b></td><td className="nowrap">{a.data.tglLahir ? fmtTanggal(String(a.data.tglLahir)) : '-'}</td>
                    <td>{ada ? <span className="pill warn">Sudah terdata: {ada.nama}{ada.noInduk ? ` (${ada.noInduk})` : ''}</span>
                      : <select aria-label={`Kelas ${a.data.nama}`} value={idKelas(a.id)} onChange={(e) => setKelas((o) => ({ ...o, [a.id]: e.target.value }))}><option value="">Belum ditempatkan</option>{opsi.map((r) => <option key={r.id} value={r.id}>{r.nama} · {r.tahunAjaran}</option>)}</select>}</td>
                  </tr>
                )
              })}</tbody>
            </table>
          </div>
          <p className="muted small">Data pendaftaran disalin ke Peserta Didik. Isian lain dapat dilengkapi di sana. Pendaftar yang sudah terdata hanya dihubungkan, datanya tidak diubah.</p>
        </>
      )}
    </Modal>
  )
}
