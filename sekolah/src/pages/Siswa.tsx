import { useMemo, useRef, useState } from 'react'
import { FormBagian, IsianAlamat } from '../FormBagian'
import { alamatLengkap } from '../print'
import { put, remove, useCol, useSekolah } from '../store'
import { AGAMA, JENJANG, type Jenjang, type OrangTua, type Siswa, type StatusSiswa } from '../types'
import { Avatar, Btn, Card, Empty, Field, Inp, Modal, PageHead, Ringkas, Sel, toast, tanya } from '../ui'
import { download, fmtTanggal, fotoKecil, readFileAsText, toCsv, uid } from '../util'
import { parseCsv } from '../csv'

const STATUS: StatusSiswa[] = ['Aktif', 'Lulus', 'Mutasi Keluar', 'Keluar', 'Meninggal']

export const siswaBaru = (jenjang: Jenjang = 'SD'): Siswa => ({
  id: uid(), noInduk: '', nama: '', jk: 'L', jenjang, status: 'Aktif', kewarganegaraan: 'WNI', ayah: {}, ibu: {}, wali: {},
})

export default function SiswaPage() {
  const siswa = useCol('siswa')
  const rombel = useCol('rombel')
  const [q, setQ] = useState('')
  const [jenjang, setJenjang] = useState('')
  const [status, setStatus] = useState('Aktif')
  const [edit, setEdit] = useState<Siswa | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const rombelOf = useMemo(() => {
    const m = new Map<string, string>()
    for (const r of [...rombel].sort((a, b) => a.tahunAjaran.localeCompare(b.tahunAjaran))) for (const id of r.siswaIds) m.set(id, r.nama)
    return m
  }, [rombel])

  const list = siswa
    .filter((s) => (!jenjang || s.jenjang === jenjang) && (!status || s.status === status))
    .filter((s) => { const x = q.toLowerCase(); return !x || s.nama.toLowerCase().includes(x) || s.noInduk.includes(x) || (s.nisn ?? '').includes(x) })
    .sort((a, b) => a.noInduk.localeCompare(b.noInduk))

  const aktif = siswa.filter((s) => s.status === 'Aktif')

  const exportCsv = () => {
    const rows = [['No Induk', 'NISN', 'Nama', 'JK', 'Tempat Lahir', 'Tanggal Lahir', 'Agama', 'Jenjang', 'Kelas', 'Status', 'Alamat', 'Nama Ayah', 'Nama Ibu', 'Telepon']]
    for (const s of list) rows.push([s.noInduk, s.nisn ?? '', s.nama, s.jk, s.tempatLahir ?? '', s.tanggalLahir ?? '', s.agama ?? '', s.jenjang, rombelOf.get(s.id) ?? '', s.status, s.alamat ?? '', s.ayah.nama ?? '', s.ibu.nama ?? '', s.telepon ?? s.ayah.telepon ?? ''])
    download('peserta-didik.csv', toCsv(rows), 'text/csv')
  }

  const importCsv = async (f: File) => {
    const rows = parseCsv(await readFileAsText(f))
    const [head, ...body] = rows
    if (!head) return
    const idx = (n: string) => head.findIndex((h) => h.trim().toLowerCase() === n.toLowerCase())
    const col = (r: string[], n: string) => { const i = idx(n); return i >= 0 ? r[i]?.trim() || undefined : undefined }
    let n = 0
    for (const r of body) {
      const nama = col(r, 'Nama')
      if (!nama) continue
      const j = (col(r, 'Jenjang') ?? 'SD').toUpperCase() as Jenjang
      const s: Siswa = {
        ...siswaBaru(JENJANG.includes(j) ? j : 'SD'),
        noInduk: col(r, 'No Induk') ?? '', nisn: col(r, 'NISN'), nama, jk: col(r, 'JK') === 'P' ? 'P' : 'L',
        tempatLahir: col(r, 'Tempat Lahir'), tanggalLahir: col(r, 'Tanggal Lahir'), agama: col(r, 'Agama'), alamat: col(r, 'Alamat'),
        telepon: col(r, 'Telepon'), ayah: { nama: col(r, 'Nama Ayah') }, ibu: { nama: col(r, 'Nama Ibu') },
      }
      await put('siswa', s)
      n++
    }
    toast(`${n} peserta didik diimpor`)
  }

  return (
    <div>
      <PageHead title="Peserta Didik" sub="Identitas siswa / peserta didik dari PAUD sampai SMA">
        <Btn icon="upload" onClick={() => fileRef.current?.click()}>Impor CSV</Btn>
        <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importCsv(f); e.target.value = '' }} />
        <Btn icon="download" onClick={exportCsv}>Ekspor CSV</Btn>
        <Btn icon="plus" kind="primary" onClick={() => setEdit(siswaBaru((jenjang || 'SD') as Jenjang))}>Tambah Siswa</Btn>
      </PageHead>
      <Ringkas butir={[
        { l: 'Peserta didik aktif', v: aktif.length, ket: `${siswa.length} seluruh data`, icon: 'siswa' },
        { l: 'Laki-laki / perempuan', v: `${aktif.filter((s) => s.jk === 'L').length} / ${aktif.filter((s) => s.jk === 'P').length}`, ket: 'siswa aktif', icon: 'anak' },
        { l: 'Belum masuk kelas', v: aktif.filter((s) => !rombelOf.has(s.id)).length, ket: 'siswa aktif tanpa rombel', icon: 'rombel', nada: aktif.some((s) => !rombelOf.has(s.id)) ? 'warn' : 'ok' },
        { l: 'NISN belum diisi', v: aktif.filter((s) => !s.nisn).length, ket: 'siswa aktif', icon: 'validasi', nada: aktif.some((s) => !s.nisn) ? 'warn' : 'ok' },
      ]} />
      <Card title={`${list.length} peserta didik`} actions={
        <div className="filters">
          <input aria-label="Cari siswa" placeholder="Cari nama / NIS / NISN" value={q} onChange={(e) => setQ(e.target.value)} />
          <select aria-label="Saring jenjang" value={jenjang} onChange={(e) => setJenjang(e.target.value)}><option value="">Semua jenjang</option>{JENJANG.map((j) => <option key={j}>{j}</option>)}</select>
          <select aria-label="Saring status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Semua status</option>{STATUS.map((j) => <option key={j}>{j}</option>)}</select>
        </div>
      }>
        {list.length === 0 ? <Empty>Belum ada data. Klik <b>Tambah Siswa</b> atau impor dari CSV (kolom: No Induk, NISN, Nama, JK, Tempat Lahir, Tanggal Lahir, Agama, Jenjang, Alamat, Nama Ayah, Nama Ibu, Telepon).</Empty> : (
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th></th><th>No Induk</th><th>NISN</th><th>Nama</th><th className="c">L/P</th><th>Tempat, Tgl Lahir</th><th className="c">Jenjang</th><th className="c">Kelas</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id} onDoubleClick={() => setEdit(s)}>
                    <td className="av"><Avatar nama={s.nama} foto={s.foto} size={24} /></td>
                    <td className="mono">{s.noInduk}</td><td className="mono">{s.nisn || <span className="muted">-</span>}</td><td className="nowrap"><b>{s.nama}</b></td><td className="c">{s.jk}</td>
                    <td className="nowrap">{s.tempatLahir}{s.tanggalLahir ? `, ${fmtTanggal(s.tanggalLahir)}` : ''}</td>
                    <td className="c">{s.jenjang}</td><td className="c">{rombelOf.get(s.id) ?? '-'}</td>
                    <td><span className={`pill ${s.status === 'Aktif' ? 'ok' : ''}`}>{s.status}</span></td>
                    <td className="row-actions">
                      <Btn icon="edit" kind="ghost" title="Ubah" onClick={() => setEdit(s)} />
                      <Btn icon="trash" kind="ghost" title="Hapus" onClick={async () => { if (await tanya(`Hapus ${s.nama}?`)) { await remove('siswa', s.id); toast('Dihapus') } }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {edit && <SiswaForm initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}

function OrtuForm({ judul, v, set, kandung, alamatSiswa }: { judul: string; v: OrangTua; set: (p: Partial<OrangTua>) => void; kandung?: boolean; alamatSiswa: string }) {
  return (
    <div className="fb-sub">
      <h5>{judul}{alamatSiswa && v.alamat !== alamatSiswa && <Btn kind="ghost" onClick={() => set({ alamat: alamatSiswa })}>Samakan alamat dengan siswa</Btn>}</h5>
      <div className="form-grid">
      {kandung && (
        <Field label="Status hidup *">
          <div className="radio-row">
            {(['Hidup', 'Wafat'] as const).map((x) => <label key={x} className="chk"><input type="radio" checked={v.statusHidup === x} onChange={() => set({ statusHidup: x })} /> {x}</label>)}
          </div>
        </Field>
      )}
      <Field label="Nama" span={kandung ? 2 : 3}><Inp obj={v} k="nama" set={set} /></Field>
      <Field label="NIK"><Inp obj={v} k="nik" set={set} inputMode="numeric" maxLength={16} /></Field>
      <Field label="Tahun lahir"><Inp obj={v} k="tahunLahir" set={set} inputMode="numeric" maxLength={4} /></Field>
      <Field label="Pendidikan"><Inp obj={v} k="pendidikan" set={set} /></Field>
      <Field label="Pekerjaan"><Inp obj={v} k="pekerjaan" set={set} /></Field>
      <Field label="Telepon / WhatsApp"><Inp obj={v} k="telepon" set={set} inputMode="tel" /></Field>
      <Field label="Alamat" span={4}><Inp obj={v} k="alamat" set={set} /></Field>
      </div>
    </div>
  )
}

export function SiswaForm({ initial, onClose }: { initial: Siswa; onClose: () => void }) {
  const [s, setS] = useState<Siswa>(initial)
  const sekolah = useSekolah()
  const set = (p: Partial<Siswa>) => setS((x) => ({ ...x, ...p }))
  const simpan = async () => {
    if (!s.nama.trim()) return toast('Nama wajib diisi')
    await put('siswa', s)
    toast('Data peserta didik disimpan')
    onClose()
  }
  return (
    <Modal title={initial.nama ? `Ubah: ${initial.nama}` : 'Peserta Didik Baru'} onClose={onClose} besar footer={<><Btn onClick={onClose}>Batal</Btn><Btn kind="primary" onClick={simpan}>Simpan</Btn></>}>
      <FormBagian kepala={<>
        <Avatar nama={s.nama || '?'} foto={s.foto} size={84} />
        <b>{s.nama || 'Siswa baru'}</b><small>{[s.jenjang, s.noInduk && `NIS ${s.noInduk}`].filter(Boolean).join(' · ')}</small>
        <label className="btn btn-ghost">Pilih foto<input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) set({ foto: await fotoKecil(f) }) }} /></label>
      </>} bagian={[
        { id: 'diri', judul: 'Data diri', ket: 'Identitas sesuai akta kelahiran dan kartu keluarga', ikon: 'siswa', isi: (
          <div className="form-grid">
            <Field label="Nama lengkap *" span={3}><Inp obj={s} k="nama" set={set} autoFocus /></Field>
            <Field label="Nama panggilan"><Inp obj={s} k="namaPanggilan" set={set} /></Field>
            <Field label="No Induk (NIS)"><Inp obj={s} k="noInduk" set={set} /></Field>
            <Field label="NISN"><Inp obj={s} k="nisn" set={set} /></Field>
            <Field label="NIK"><Inp obj={s} k="nik" set={set} /></Field>
            <Field label="Jenis kelamin"><Sel obj={s} k="jk" set={set} options={[['L', 'Laki-laki'], ['P', 'Perempuan']]} /></Field>
            <Field label="Tempat lahir"><Inp obj={s} k="tempatLahir" set={set} /></Field>
            <Field label="Tanggal lahir"><Inp obj={s} k="tanggalLahir" set={set} type="date" /></Field>
            <Field label="Agama"><Sel obj={s} k="agama" set={set} options={AGAMA} empty="-" /></Field>
            <Field label="Kewarganegaraan"><Inp obj={s} k="kewarganegaraan" set={set} /></Field>
          </div>
        ) },
        { id: 'keluarga', judul: 'Keluarga', ket: 'Kedudukan anak dalam keluarga', ikon: 'anak', isi: (
          <div className="form-grid">
            <Field label="Status dalam keluarga"><Sel obj={s} k="statusKeluarga" set={set} options={['Anak kandung', 'Anak tiri', 'Anak angkat', 'Lainnya']} empty="-" /></Field>
            <Field label="Anak ke-"><Inp obj={s} k="anakKe" set={set} type="number" /></Field>
            <Field label="Jumlah saudara"><Inp obj={s} k="jumlahSaudara" set={set} type="number" /></Field>
            <Field label="Tinggal dengan"><Sel obj={s} k="tinggalDengan" set={set} options={['Orang tua', 'Wali', 'Asrama', 'Lainnya']} empty="-" /></Field>
            <Field label="Bahasa di rumah" span={2}><Inp obj={s} k="bahasaRumah" set={set} /></Field>
          </div>
        ) },
        { id: 'kesehatan', judul: 'Kesehatan', ket: 'Data fisik dan kebutuhan khusus', ikon: 'validasi', isi: (
          <div className="form-grid">
            <Field label="Golongan darah"><Sel obj={s} k="golDarah" set={set} options={['A', 'B', 'AB', 'O']} empty="-" /></Field>
            <Field label="Tinggi badan (cm)"><Inp obj={s} k="tinggiBadan" set={set} type="number" /></Field>
            <Field label="Berat badan (kg)"><Inp obj={s} k="beratBadan" set={set} type="number" /></Field>
            <Field label="Kebutuhan khusus"><Inp obj={s} k="kebutuhanKhusus" set={set} /></Field>
            <Field label="Riwayat penyakit" span={4}><Inp obj={s} k="riwayatPenyakit" set={set} /></Field>
          </div>
        ) },
        { id: 'alamat', judul: 'Alamat & kontak', ket: 'Tempat tinggal, telepon, dan perjalanan ke sekolah', ikon: 'school', isi: (
          <>
            <IsianAlamat obj={s} set={set} dekat={sekolah.kabupaten} />
            <div className="form-grid">
              <Field label="Telepon" span={2}><Inp obj={s} k="telepon" set={set} /></Field>
              <Field label="Jarak ke sekolah"><Inp obj={s} k="jarakSekolah" set={set} /></Field>
              <Field label="Transportasi"><Inp obj={s} k="transportasi" set={set} /></Field>
            </div>
          </>
        ) },
        { id: 'ortu', judul: 'Orang tua / wali', ket: 'Status hidup ayah dan ibu kandung wajib diisi sesuai kondisi sebenarnya', ikon: 'guru', isi: (
          <>
            <OrtuForm judul="Ayah kandung" kandung v={s.ayah} set={(p) => set({ ayah: { ...s.ayah, ...p } })} alamatSiswa={alamatLengkap(s)} />
            <OrtuForm judul="Ibu kandung" kandung v={s.ibu} set={(p) => set({ ibu: { ...s.ibu, ...p } })} alamatSiswa={alamatLengkap(s)} />
            <OrtuForm judul="Wali (jika ada)" v={s.wali} set={(p) => set({ wali: { ...s.wali, ...p } })} alamatSiswa={alamatLengkap(s)} />
          </>
        ) },
        { id: 'masuk', judul: 'Riwayat masuk', ket: 'Pendaftaran dan sekolah asal', ikon: 'induk', isi: (
          <div className="form-grid">
            <Field label="Jenjang"><Sel obj={s} k="jenjang" set={set} options={JENJANG} /></Field>
            <Field label="Jenis pendaftaran"><Sel obj={s} k="jenisPendaftaran" set={set} options={['Siswa baru', 'Pindahan', 'Kembali bersekolah']} empty="-" /></Field>
            <Field label="Tanggal diterima"><Inp obj={s} k="tanggalMasuk" set={set} type="date" /></Field>
            <Field label="Diterima di kelas"><Inp obj={s} k="diterimaDiKelas" set={set} /></Field>
            <Field label="Asal sekolah" span={2}><Inp obj={s} k="asalSekolah" set={set} /></Field>
            <Field label="No ijazah / STTB asal" span={2}><Inp obj={s} k="noIjazahAsal" set={set} /></Field>
            <Field label="Pindahan dari (jika mutasi masuk)" span={2}><Inp obj={s} k="pindahanDari" set={set} /></Field>
            <Field label="Alasan pindah" span={2}><Inp obj={s} k="alasanPindah" set={set} /></Field>
            {s.jenjang === 'SMK' && (
              <>
                <Field label="Kompetensi keahlian" span={2}><Inp obj={s} k="kompetensiKeahlian" set={set} placeholder="mis. Teknik Kendaraan Ringan" /></Field>
                <Field label="Peserta Kebekerjaan LN"><select value={s.pesertaKln ? '1' : ''} onChange={(e) => set({ pesertaKln: e.target.value === '1' })}><option value="">Tidak</option><option value="1">Ya (ditetapkan Ditjen)</option></select></Field>
                {s.pesertaKln && <Field label="Negara tujuan"><Inp obj={s} k="negaraTujuan" set={set} placeholder="mis. Jepang" /></Field>}
              </>
            )}
            <Field label="Catatan" span={4}><textarea value={s.catatan ?? ''} onChange={(e) => set({ catatan: e.target.value })} rows={3} /></Field>
          </div>
        ) },
        { id: 'keluar', judul: 'Meninggalkan sekolah', ket: 'Diisi saat siswa lulus, pindah, atau keluar', ikon: 'surat', isi: (
          <div className="form-grid">
            <Field label="Status"><Sel obj={s} k="status" set={set} options={STATUS} /></Field>
            <Field label="Tanggal keluar / lulus"><Inp obj={s} k="tanggalKeluar" set={set} type="date" /></Field>
            <Field label="No ijazah" span={2}><Inp obj={s} k="noIjazah" set={set} /></Field>
            <Field label="Alasan keluar / pindah ke" span={2}><Inp obj={s} k="alasanKeluar" set={set} /></Field>
            <Field label="Melanjutkan ke" span={2}><Inp obj={s} k="melanjutkanKe" set={set} /></Field>
          </div>
        ) },
      ]} />
    </Modal>
  )
}
