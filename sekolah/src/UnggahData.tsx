import { useMemo, useState } from 'react'
import { MIME_XLSX } from './ekspor'
import { Icon } from './icons'
import type { JenisData } from './kolomData'
import { bacaBerkas, buatTemplate, cocokkan, rombelBaru, type Acuan, type BarisHasil, type HasilBaca } from './templateData'
import { getSekolah, getState, putMany } from './store'
import type { Pegawai, Siswa } from './types'
import { Btn, Modal, Ringkas, toast } from './ui'
import { download, today } from './util'

const acuan = (): Acuan => { const s = getState(), p = getSekolah(); return { siswa: s.siswa, pegawai: s.pegawai, rombel: s.rombel, mapel: s.mapel, tahunAjaran: p.tahunAjaranAktif, sekolah: p.nama, tugasTambahan: p.tugasTambahan } }
const LABEL: Record<BarisHasil['aksi'], [string, string]> = { baru: ['Data baru', 'ok'], ubah: ['Diperbarui', 'warn'], sama: ['Tidak berubah', ''], galat: ['Perlu diperbaiki', 'bad'] }

export function UnggahData({ jenis, onClose }: { jenis: JenisData; onClose: () => void }) {
  const orang = jenis === 'siswa' ? 'peserta didik' : 'guru/karyawan'
  const berkas = jenis === 'siswa' ? 'peserta-didik' : 'guru-karyawan'
  const ada = getState()[jenis].length
  const [hasil, setHasil] = useState<HasilBaca>()
  const [nama, setNama] = useState('')
  const [galat, setGalat] = useState('')
  const [pilih, setPilih] = useState<Set<number>>(new Set())
  const [saring, setSaring] = useState<BarisHasil['aksi'] | ''>('')
  const [sibuk, setSibuk] = useState(false)
  const [atas, setAtas] = useState(false)

  const unduh = (isi: boolean) => {
    const a = acuan()
    const dok = isi ? [...a[jenis]].sort((x, y) => x.nama.localeCompare(y.nama, 'id')) : []
    download(`${isi ? 'data' : 'template'}-${berkas}${isi ? `-${today()}` : ''}.xlsx`, new Blob([buatTemplate(jenis, a, dok) as BlobPart], { type: MIME_XLSX }))
  }
  const baca = async (f?: File) => {
    if (!f) return
    setGalat(''); setHasil(undefined); setSaring('')
    if (f.size > 15 * 1024 * 1024) return setGalat('Ukuran berkas lebih dari 15 MB.')
    setSibuk(true)
    try {
      const h = cocokkan(jenis, await bacaBerkas(f.name, new Uint8Array(await f.arrayBuffer())), acuan())
      setNama(f.name); setHasil(h)
      setPilih(new Set(h.baris.filter((b) => (b.aksi === 'baru' || b.aksi === 'ubah') && !b.ragu).map((b) => b.no)))
    } catch (e) { setGalat((e as Error).message) } finally { setSibuk(false) }
  }
  const jml = useMemo(() => { const n = { baru: 0, ubah: 0, sama: 0, galat: 0 }; hasil?.baris.forEach((b) => n[b.aksi]++); return n }, [hasil])
  const bisa = hasil?.baris.filter((b) => b.dok && b.aksi !== 'sama') ?? []
  const simpan = async () => {
    const b = bisa.filter((x) => pilih.has(x.no))
    setSibuk(true)
    try {
      const rombel = rombelBaru(acuan(), b)
      if (jenis === 'siswa') await putMany('siswa', b.map((x) => x.dok as Siswa)); else await putMany('pegawai', b.map((x) => x.dok as Pegawai))
      await putMany('rombel', rombel)
      toast(`${b.filter((x) => x.aksi === 'baru').length} data baru dan ${b.filter((x) => x.aksi === 'ubah').length} pembaruan disimpan`)
      onClose()
    } catch (e) { toast(`Gagal menyimpan: ${(e as Error).message}`); setSibuk(false) }
  }
  const alih = (no: number) => setPilih((p) => { const n = new Set(p); if (!n.delete(no)) n.add(no); return n })
  const urut = (b: BarisHasil) => (b.aksi === 'galat' ? 0 : b.catatan.length ? 1 : b.aksi === 'sama' ? 3 : 2) // yang perlu dilihat di atas
  const tampil = (hasil?.baris.filter((b) => !saring || b.aksi === saring) ?? []).sort((a, b) => urut(a) - urut(b) || a.no - b.no)
  const catatan = hasil?.baris.filter((b) => b.catatan.length).length ?? 0

  return (
    <Modal wide title={`Template & unggah data ${orang}`} onClose={onClose} footer={<>
      {hasil && <span className="muted small" style={{ marginRight: 'auto' }}>{pilih.size} dari {bisa.length} baris dipilih</span>}
      <Btn onClick={onClose}>Tutup</Btn>
      {hasil && <Btn onClick={() => { setHasil(undefined); setNama('') }}>Ganti berkas</Btn>}
      {hasil && <Btn kind="primary" icon="cek" disabled={!pilih.size || sibuk} onClick={simpan}>{sibuk ? 'Menyimpan…' : `Simpan ${pilih.size} data`}</Btn>}
    </>}>
      {!hasil ? (
        <div className="ud-dua">
          <section>
            <h4 className="sec">1. Unduh template Excel</h4>
            <button type="button" className="ud-unduh" onClick={() => unduh(false)}>
              <Icon name="download" size={20} /><span><b>Template kosong</b><small>Untuk memasukkan {orang} baru</small></span>
            </button>
            <button type="button" className="ud-unduh" onClick={() => unduh(true)} disabled={!ada}>
              <Icon name="edit" size={20} /><span><b>Template berisi data saat ini</b><small>{ada ? `Untuk memperbarui ${ada} data yang sudah ada` : 'Belum ada data'}</small></span>
            </button>
            <p className="muted small">Template memuat semua isian formulir, pilihan siap pakai, dan lembar petunjuk. Foto tetap diunggah lewat formulir.</p>
          </section>
          <section>
            <h4 className="sec">2. Unggah yang sudah diisi</h4>
            <label className={`ud-jatuh ${atas ? 'on' : ''}`} onDragOver={(e) => { e.preventDefault(); setAtas(true) }} onDragLeave={() => setAtas(false)} onDrop={(e) => { e.preventDefault(); setAtas(false); void baca(e.dataTransfer.files[0]) }}>
              <Icon name="upload" size={26} /><b>{sibuk ? 'Membaca berkas…' : 'Pilih berkas atau seret ke sini'}</b><small>Excel .xlsx atau .csv, maks. 15 MB</small>
              <input type="file" accept=".xlsx,.csv" disabled={sibuk} onChange={(e) => { void baca(e.target.files?.[0]); e.target.value = '' }} />
            </label>
            {galat && <p className="ud-galat" role="alert">{galat}</p>}
            <p className="muted small">Isi berkas diperiksa dan ditampilkan dahulu. Data baru berubah setelah Anda menekan Simpan.</p>
          </section>
        </div>
      ) : (
        <>
          <Ringkas butir={[
            { l: 'Data baru', v: jml.baru, icon: 'plus', nada: 'ok' },
            { l: 'Diperbarui', v: jml.ubah, icon: 'edit' },
            { l: 'Tidak berubah', v: jml.sama, icon: 'cek' },
            { l: 'Perlu diperbaiki', v: jml.galat, icon: 'validasi', nada: jml.galat ? 'bad' : 'ok' },
          ]} />
          <div className="filters ud-saring">
            <b className="ud-nama">{nama}</b>
            <select aria-label="Saring hasil" value={saring} onChange={(e) => setSaring(e.target.value as typeof saring)}>
              <option value="">Semua baris ({hasil.baris.length})</option>{(Object.keys(LABEL) as BarisHasil['aksi'][]).map((k) => <option key={k} value={k}>{LABEL[k][0]} ({jml[k]})</option>)}
            </select>
          </div>
          {hasil.asing.length > 0 && <p className="small">Kolom tidak dikenal dan dilewati: {hasil.asing.join(', ')}.</p>}
          {catatan > 0 && <p className="small">{catatan} baris memiliki catatan. Isian yang tidak sah dilewati, isian lain di baris itu tetap disimpan.</p>}
          <div className="table-wrap ud-tabel">
            <table className="tbl">
              <thead><tr>
                <th className="c"><input type="checkbox" aria-label="Pilih semua" checked={bisa.length > 0 && pilih.size === bisa.length} onChange={(e) => setPilih(new Set(e.target.checked ? bisa.map((b) => b.no) : []))} /></th>
                <th className="c">Baris</th><th>Nama</th><th>Hasil</th><th>Perubahan dan catatan</th>
              </tr></thead>
              <tbody>
                {tampil.map((b) => (
                  <tr key={b.no}>
                    <td className="c">{b.dok && b.aksi !== 'sama' && <input type="checkbox" aria-label={`Pilih ${b.nama}`} checked={pilih.has(b.no)} onChange={() => alih(b.no)} />}</td>
                    <td className="c">{b.no}</td><td><b>{b.nama}</b></td>
                    <td className="nowrap"><span className={`pill ${LABEL[b.aksi][1]}`}>{LABEL[b.aksi][0]}</span></td>
                    <td className="ud-beda">
                      {b.aksi === 'baru' && <span>{b.beda.length} isian terisi</span>}
                      {b.aksi === 'ubah' && <ul>{b.beda.slice(0, 6).map((d) => <li key={d.l}>{d.l}: {d.lama && <><s>{d.lama}</s> → </>}<b>{d.baru || '(dihapus)'}</b></li>)}{b.beda.length > 6 && <li className="muted" title={b.beda.slice(6).map((d) => `${d.l}: ${d.baru}`).join('\n')}>dan {b.beda.length - 6} isian lain</li>}</ul>}
                      {b.catatan.length > 0 && <ul className="ud-cat">{b.catatan.map((c) => <li key={c}>{c}</li>)}</ul>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Modal>
  )
}
