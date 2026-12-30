import { useState } from 'react'
import type { Baris } from './curricula'
import { MIME_XLSX, buatXlsx } from './ekspor'
import { Icon } from './icons'
import { bacaNilai, lembarNilai, type HasilNilai, type InfoNilai, type KolomNilai } from './nilaiExcel'
import { bacaBerkas } from './templateData'
import type { Siswa } from './types'
import { Btn, Modal, toast } from './ui'
import { download } from './util'

export function NilaiExcel({ cols, siswa, data, info, catatan, onClose, onTerap }: { cols: KolomNilai[]; siswa: Siswa[]; data: Record<string, Baris>; info: InfoNilai; catatan: string; onClose: () => void; onTerap: (b: HasilNilai['baris']) => void }) {
  const [h, setH] = useState<HasilNilai>(), [nama, setNama] = useState(''), [galat, setGalat] = useState(''), [sibuk, setSibuk] = useState(false), [atas, setAtas] = useState(false)
  const unduh = () => download(`nilai-${info.mapel}-${info.kelas}-semester-${info.semester}.xlsx`.replace(/[\\/:*?"<>|]+/g, '-'), new Blob([buatXlsx(lembarNilai(cols, siswa, data, info)) as BlobPart], { type: MIME_XLSX }))
  const baca = async (f?: File) => {
    if (!f) return
    setGalat(''); setH(undefined)
    if (f.size > 15 * 1024 * 1024) return setGalat('Ukuran berkas lebih dari 15 MB.')
    setSibuk(true)
    try { setH(bacaNilai(await bacaBerkas(f.name, new Uint8Array(await f.arrayBuffer())), cols, siswa, data, info)); setNama(f.name) } catch (e) { setGalat((e as Error).message) } finally { setSibuk(false) }
  }
  const ubah = h?.baris.filter((b) => b.sid && b.beda.length) ?? []
  const sel = ubah.reduce((a, b) => a + b.beda.length, 0)
  const tampil = h?.baris.filter((b) => b.beda.length || b.catatan.length) ?? []
  return (
    <Modal wide title={`Nilai dari Excel · ${info.mapel} · ${info.kelas}`} onClose={onClose} footer={<>
      <Btn onClick={onClose}>Tutup</Btn>
      {h && <Btn onClick={() => setH(undefined)}>Ganti berkas</Btn>}
      {h && <Btn kind="primary" icon="cek" disabled={!sel} onClick={() => { onTerap(ubah); toast(`${sel} nilai dimasukkan. Periksa, lalu tekan Simpan nilai.`); onClose() }}>Masukkan {sel} nilai</Btn>}
    </>}>
      {!h ? (
        <div className="ud-dua">
          <section>
            <h4 className="sec">1. Unduh template</h4>
            <button type="button" className="ud-unduh" onClick={unduh}><Icon name="download" size={20} /><span><b>Template nilai {info.kelas}</b><small>{siswa.length} siswa, {cols.length} kolom nilai, semester {info.semester}</small></span></button>
            {catatan && <p className="notice warn">{catatan}</p>}
            <p className="muted small">Template berisi nama siswa dan nilai yang sudah ada. Isi kolom nilainya, lalu simpan berkas.</p>
          </section>
          <section>
            <h4 className="sec">2. Unggah yang sudah diisi</h4>
            <label className={`ud-jatuh ${atas ? 'on' : ''}`} onDragOver={(e) => { e.preventDefault(); setAtas(true) }} onDragLeave={() => setAtas(false)} onDrop={(e) => { e.preventDefault(); setAtas(false); void baca(e.dataTransfer.files[0]) }}>
              <Icon name="upload" size={26} /><b>{sibuk ? 'Membaca berkas…' : 'Pilih berkas atau seret ke sini'}</b><small>Excel .xlsx atau .csv, maks. 15 MB</small>
              <input type="file" accept=".xlsx,.csv" disabled={sibuk} onChange={(e) => { void baca(e.target.files?.[0]); e.target.value = '' }} />
            </label>
            {galat && <p className="ud-galat" role="alert">{galat}</p>}
            <p className="muted small">Sel kosong tidak mengubah nilai yang sudah ada.</p>
          </section>
        </div>
      ) : (
        <>
          <p><b className="ud-nama">{nama}</b> · {sel} nilai berubah pada {ubah.length} siswa{h.baris.some((b) => b.catatan.length) ? ` · ${h.baris.filter((b) => b.catatan.length).length} baris memiliki catatan` : ''}</p>
          {h.asing.length > 0 && <p className="small">Kolom tidak dikenal dan dilewati: {h.asing.join(', ')}.</p>}
          {!tampil.length ? <p className="muted">Isi berkas sama dengan nilai di aplikasi.</p> : (
            <div className="table-wrap ud-tabel"><table className="tbl"><thead><tr><th className="c">Baris</th><th>Nama</th><th>Perubahan dan catatan</th></tr></thead>
              <tbody>{tampil.map((b) => <tr key={b.no}><td className="c">{b.no}</td><td><b>{b.nama}</b></td><td className="ud-beda">
                {b.beda.length > 0 && <ul>{b.beda.map((d) => <li key={d.l}>{d.l}: {d.lama && <><s>{d.lama}</s> → </>}<b>{d.baru}</b></li>)}</ul>}
                {b.catatan.length > 0 && <ul className="ud-cat">{b.catatan.map((c) => <li key={c}>{c}</li>)}</ul>}
              </td></tr>)}</tbody></table></div>
          )}
        </>
      )}
    </Modal>
  )
}
