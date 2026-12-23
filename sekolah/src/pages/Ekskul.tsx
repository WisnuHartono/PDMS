import { useState } from 'react'
import { put, remove, useCol, useSekolah } from '../store'
import { Btn, Card, Empty, PageHead, Ringkas, tanya, toast } from '../ui'
import { namaPegawai, uid } from '../util'

export default function EkskulPage() {
  const sekolah = useSekolah()
  const ekskul = useCol('ekskul')
  const pegawai = useCol('pegawai')
  const rapor = useCol('rapor').filter((r) => r.tahunAjaran === sekolah.tahunAjaranAktif && r.semester === sekolah.semesterAktif)
  const [nama, setNama] = useState('')
  const tambah = async () => {
    const n = nama.trim()
    if (!n) return
    if (ekskul.some((e) => e.nama.toLowerCase() === n.toLowerCase())) return toast(`${n} sudah ada`)
    await put('ekskul', { id: uid(), nama: n })
    setNama('')
  }
  // Peserta dibaca dari isian ekstrakurikuler pada catatan rapor semester aktif.
  const peserta = (n: string) => rapor.filter((r) => r.ekskul?.some((x) => x.nama === n)).length
  const tanpaPembina = ekskul.filter((e) => !e.pembinaId).length
  return (
    <div>
      <PageHead title="Ekstrakurikuler" sub="Daftar kegiatan ekstrakurikuler yang muncul di rapor" />
      <Ringkas butir={[
        { l: 'Kegiatan', v: ekskul.length, ket: 'ekstrakurikuler', icon: 'ekskul' },
        { l: 'Siswa peserta', v: rapor.filter((r) => r.ekskul?.length).length, ket: `Semester ${sekolah.semesterAktif}, dari catatan rapor`, icon: 'siswa' },
        { l: 'Tanpa pembina', v: tanpaPembina, ket: 'kegiatan', icon: 'guru', nada: tanpaPembina ? 'warn' : 'ok' },
      ]} />
      <Card title={`${ekskul.length} kegiatan`} actions={
        <div className="filters">
          <input aria-label="Nama ekstrakurikuler baru" placeholder="Nama ekstrakurikuler baru" value={nama} onChange={(e) => setNama(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void tambah()} />
          <Btn icon="plus" kind="primary" onClick={() => void tambah()} disabled={!nama.trim()}>Tambah</Btn>
        </div>
      }>
        {!ekskul.length ? <Empty icon="ekskul">Belum ada ekstrakurikuler. Ketik nama kegiatan di kanan atas, lalu tekan <b>Tambah</b>.</Empty> : (
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th className="num">No</th><th style={{ width: '42%' }}>Nama kegiatan</th><th style={{ width: '34%' }}>Pembina</th><th className="c">Peserta</th><th></th></tr></thead>
              <tbody>
                {ekskul.map((e, i) => (
                  <tr key={e.id}>
                    <td className="num">{i + 1}</td>
                    <td><input style={{ width: '100%' }} aria-label={`Nama kegiatan ${i + 1}`} value={e.nama} onChange={(x) => put('ekskul', { ...e, nama: x.target.value })} /></td>
                    <td>
                      <select style={{ width: '100%' }} aria-label={`Pembina ${e.nama}`} value={e.pembinaId ?? ''} onChange={(x) => put('ekskul', { ...e, pembinaId: x.target.value || undefined })}>
                        <option value="">Pilih pembina…</option>
                        {pegawai.filter((p) => p.aktif || p.id === e.pembinaId).map((p) => <option key={p.id} value={p.id}>{namaPegawai(p)}</option>)}
                      </select>
                    </td>
                    <td className="c">{peserta(e.nama)} siswa</td>
                    <td className="row-actions"><Btn icon="trash" kind="ghost" title={`Hapus ${e.nama}`} onClick={async () => { if (await tanya(`Hapus kegiatan "${e.nama}"? Isian pada rapor yang sudah ada tidak berubah.`, 'Hapus')) await remove('ekskul', e.id) }} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted small">Jumlah peserta dan predikat diisi per siswa di Cetak Rapor → Catatan.</p>
      </Card>
    </div>
  )
}
