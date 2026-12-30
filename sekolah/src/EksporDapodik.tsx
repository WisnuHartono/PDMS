// Ekspor data siswa dengan susunan kolom Dapodik dan daftar data yang belum lengkap.
import { useMemo, useState } from 'react'
import { Atur, Centang } from './AlatDasar'
import { KOLOM_DAPODIK, barisDapodik, kurangDapodik } from './dapodik'
import { MIME_XLSX, buatXlsx } from './ekspor'
import { useCakupan } from './security/cakupan'
import { useCol, useSekolah } from './store'
import { Btn, Card, Empty, Field, Ringkas } from './ui'
import { download, today } from './util'

export function EksporDapodik() {
  const sekolah = useSekolah(), siswa = useCol('siswa'), rombel = useCol('rombel'), cak = useCakupan(), [rid, setRid] = useState(''), [kurangSaja, setKurangSaja] = useState(true)
  const kelas = useMemo(() => rombel.filter((r) => r.tahunAjaran === sekolah.tahunAjaranAktif && cak.rombel(r)).sort((a, b) => a.nama.localeCompare(b.nama, 'id', { numeric: true })), [rombel, sekolah.tahunAjaranAktif, cak])
  const data = useMemo(() => {
    const peta = new Map(siswa.map((s) => [s.id, s]))
    return kelas.filter((k) => !rid || k.id === rid).flatMap((k) => k.siswaIds.map((id) => peta.get(id)).filter((s) => s?.status === 'Aktif').map((s) => ({ s: s!, k, kurang: kurangDapodik(s!) })).sort((a, b) => a.s.nama.localeCompare(b.s.nama)))
  }, [siswa, kelas, rid])
  const kurang = data.filter((x) => x.kurang.length), tampil = kurangSaja ? kurang : data
  const unduh = () => download(`data-siswa-format-dapodik-${today()}.xlsx`, new Blob([buatXlsx([
    { nama: 'Daftar Peserta Didik', kolom: KOLOM_DAPODIK, baris: data.map((x, i) => barisDapodik(x.s, i + 1, x.k)) },
    { nama: 'Belum lengkap', kolom: ['No', 'Nama', 'Kelas', 'Data yang perlu dilengkapi'], baris: kurang.map((x, i) => [i + 1, x.s.nama, x.k.nama, x.kurang.join(', ')]) },
  ]) as BlobPart], { type: MIME_XLSX }))
  return <>
    <Atur aksi={<><Btn icon="download" kind="primary" onClick={unduh} disabled={!data.length}>Unduh Excel ({data.length})</Btn><Centang v={kurangSaja} set={setKurangSaja}>Hanya yang belum lengkap</Centang></>}>
      <Field label="Kelas"><select value={rid} onChange={(e) => setRid(e.target.value)}><option value="">Semua kelas</option>{kelas.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}</select></Field>
    </Atur>
    <Ringkas butir={[
      { l: 'Siswa aktif', v: data.length, ket: `Tahun Ajaran ${sekolah.tahunAjaranAktif}`, icon: 'alRekap' },
      { l: 'Data pokok lengkap', v: data.length - kurang.length, ket: 'siap dicocokkan', icon: 'rapor', nada: 'ok' },
      { l: 'Perlu dilengkapi', v: kurang.length, ket: 'lihat daftar di bawah', icon: 'alBlanko', nada: kurang.length ? 'warn' : 'ok' },
    ]} />
    <p className="muted ak-ket">Berkas ini membantu operator mencocokkan dan menyalin data. Dapodik tetap diisi melalui aplikasinya. Susunan kolom belum diuji dengan berkas asli dari sekolah, jadi bandingkan dengan unduhan Dapodik Anda sebelum dipakai.</p>
    <Card title={kurangSaja ? 'Data yang perlu dilengkapi' : 'Semua siswa'} className="mt">
      {tampil.length ? <div className="table-wrap"><table className="tbl"><thead><tr><th className="num">No</th><th>Nama</th><th>Kelas</th><th>NISN</th><th>Perlu dilengkapi</th></tr></thead>
        <tbody>{tampil.map((x, i) => <tr key={x.s.id}><td className="num">{i + 1}</td><td>{x.s.nama}</td><td>{x.k.nama}</td><td>{x.s.nisn || '-'}</td><td>{x.kurang.join(', ') || 'Lengkap'}</td></tr>)}</tbody></table></div>
        : <Empty>{data.length ? 'Data pokok semua siswa sudah lengkap.' : 'Belum ada siswa aktif di kelas ini.'}</Empty>}
    </Card>
  </>
}
