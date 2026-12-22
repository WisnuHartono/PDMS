import { useMemo, useRef, useState } from 'react'
import { FormBagian, IsianAlamat, Nomor, Pilihan, Saran, TombolWa, Usul, salahNomor, useJaga } from '../FormBagian'
import { HUBUNGAN, JARAK, KEBUTUHAN, PEKERJAAN, PENDIDIKAN, PENGHASILAN, TRANSPORTASI, bacaNik, emailSah, imt, lama, nisBerikut, usiaTidakLazim } from '../isian'
import { alamatLengkap } from '../print'
import { put, remove, useCol, useSekolah } from '../store'
import { AGAMA, JENJANG, type Jenjang, type OrangTua, type Siswa, type StatusSiswa } from '../types'
import { Avatar, Btn, Card, Empty, Field, Inp, Modal, PageHead, Ringkas, Sel, toast, tanya } from '../ui'
import { download, fmtTanggal, readFileAsText, toCsv, uid, umur } from '../util'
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
      {edit && <SiswaForm key={edit.id} initial={edit} onClose={() => setEdit(null)} onLagi={(j) => setEdit(siswaBaru(j))} />}
    </div>
  )
}

function OrtuForm({ judul, sbg, v, set, kandung, alamatSiswa }: { judul: string; sbg: string; v: OrangTua; set: (p: Partial<OrangTua>) => void; kandung?: boolean; alamatSiswa: string }) {
  return (
    <div className="fb-sub">
      <h5>{judul}{lama(v.tahunLahir && /^\d{4}$/.test(v.tahunLahir) ? `${v.tahunLahir}-01-01` : undefined) && <small>sekitar {new Date().getFullYear() - Number(v.tahunLahir)} tahun</small>}<TombolWa telepon={v.telepon} /></h5>
      <div className="form-grid">
        <Field label={`Nama ${sbg}`} span={kandung ? 2 : 3}><Inp obj={v} k="nama" set={set} /></Field>
        {kandung && <Pilihan label={`Status ${sbg} *`} obj={v} k="statusHidup" set={set} opsi={['Hidup', 'Wafat']} />}
        <Nomor label={`NIK ${sbg}`} obj={v} k="nik" set={(p) => { const b = bacaNik(p.nik, 15); set(b && !v.tahunLahir ? { ...p, tahunLahir: b.tanggalLahir.slice(0, 4) } : p) }} n={16} span={2} />
        <Field label="Tahun lahir"><Inp obj={v} k="tahunLahir" set={set} inputMode="numeric" maxLength={4} /></Field>
        <Usul label="Pendidikan" obj={v} k="pendidikan" set={set} saran={PENDIDIKAN} />
        <Usul label="Pekerjaan" obj={v} k="pekerjaan" set={set} saran={PEKERJAAN} />
        <Usul label="Penghasilan / bulan" obj={v} k="penghasilan" set={set} saran={PENGHASILAN} />
        <Field label={`Telepon / WA ${sbg}`}><Inp obj={v} k="telepon" set={set} inputMode="tel" /></Field>
        <Field label={`Alamat ${sbg}`} span={2}><Inp obj={v} k="alamat" set={set} /></Field>
      </div>
      {alamatSiswa && v.alamat !== alamatSiswa && <button type="button" className="fb-tautan" onClick={() => set({ alamat: alamatSiswa })}>Samakan alamat dengan siswa</button>}
    </div>
  )
}

export function SiswaForm({ initial, onClose, onLagi }: { initial: Siswa; onClose: () => void; onLagi?: (j: Jenjang) => void }) {
  const [s, setS] = useState<Siswa>(initial)
  const sekolah = useSekolah()
  const siswa = useCol('siswa')
  const rombel = useCol('rombel')
  const pegawai = useCol('pegawai')
  const [wali, setWali] = useState(Object.values(initial.wali).some(Boolean))
  const [cariSdr, setCariSdr] = useState('')
  const [salinan, setSalinan] = useState<{ nama: string; lama: Partial<Siswa> }>()
  const set = (p: Partial<Siswa>) => setS((x) => ({ ...x, ...p }))
  const baru = !siswa.some((x) => x.id === s.id)
  const simpan = async (lagi = false) => {
    if (!s.nama.trim()) return toast('Nama wajib diisi')
    await put('siswa', { ...s, nama: s.nama.trim() })
    toast('Data peserta didik disimpan')
    if (lagi && onLagi) onLagi(s.jenjang); else onClose()
  }
  const { berubah, tutup } = useJaga(initial, s, onClose, simpan)

  const lain = siswa.filter((x) => x.id !== s.id)
  const pemilik = (k: 'nik' | 'nisn' | 'noInduk') => (s[k] ? lain.find((x) => x[k] === s[k])?.nama : undefined)
  const kelas = rombel.find((r) => r.tahunAjaran === sekolah.tahunAjaranAktif && r.siswaIds.includes(s.id))
  const waliKelas = pegawai.find((p) => p.id === kelas?.waliKelasId)
  const nik = bacaNik(s.nik)
  const nikBeda = nik && (nik.tanggalLahir !== s.tanggalLahir || nik.jk !== s.jk)
  const usia = umur(s.tanggalLahir)
  const takLazim = s.status === 'Aktif' ? usiaTidakLazim(s.jenjang, usia) : undefined
  const massa = imt(s.tinggiBadan, s.beratBadan)
  const saranNis = !s.noInduk ? nisBerikut(lain.map((x) => x.noInduk)) : undefined
  const dini = s.jenjang === 'PAUD' || s.jenjang === 'TK'
  const sama = (a?: string, b?: string) => !!a && a === b
  const saudara = lain.filter((x) => sama(x.noKk, s.noKk) || sama(x.ayah.nik, s.ayah.nik) || sama(x.ibu.nik, s.ibu.nik))
  const labelSdr = (x: Siswa) => `${x.nama} (${x.noInduk || x.jenjang})`
  const salin = (teks: string) => {
    setCariSdr(teks)
    const x = lain.find((y) => labelSdr(y) === teks)
    if (!x) return
    const ambil = (y: Siswa): Partial<Siswa> => ({ ayah: { ...y.ayah }, ibu: { ...y.ibu }, wali: { ...y.wali }, noKk: y.noKk, alamat: y.alamat, kelurahan: y.kelurahan, kecamatan: y.kecamatan, kabupaten: y.kabupaten, provinsi: y.provinsi, kodePos: y.kodePos })
    setSalinan({ nama: x.nama, lama: ambil(s) })
    set(ambil(x)); setWali(Object.values(x.wali).some(Boolean)); setCariSdr('')
  }
  const alamatSiswa = alamatLengkap(s)
  const pindah = s.jenisPendaftaran === 'Pindahan' || s.pindahanDari || s.alasanPindah
  const telepon = s.telepon || s.ibu.telepon || s.ayah.telepon || s.wali.telepon

  return (
    <Modal title={baru ? 'Peserta Didik Baru' : `Ubah: ${initial.nama}`} onClose={tutup} besar footer={<>
      <span className="fb-status">{berubah ? 'Ada perubahan belum disimpan' : 'Belum ada perubahan'}<kbd>Ctrl+S</kbd> simpan</span>
      <Btn onClick={tutup}>Batal</Btn>{baru && onLagi && <Btn onClick={() => simpan(true)}>Simpan &amp; tambah lagi</Btn>}<Btn kind="primary" onClick={() => simpan()}>Simpan</Btn>
    </>}>
      <FormBagian foto={s.foto} onFoto={(foto) => set({ foto })} nama={s.nama} sub={[s.jenjang, s.noInduk && `NIS ${s.noInduk}`].filter(Boolean).join(' · ')}
        fakta={[['Kelas', kelas?.nama ?? 'Belum ada'], ...(waliKelas ? [['Wali kelas', waliKelas.nama] as [string, string]] : []), ['Usia', lama(s.tanggalLahir) ?? '-'], ['Status', s.status]]}
        bagian={[
        { id: 'diri', judul: 'Data diri', ket: 'Sesuai akta kelahiran dan kartu keluarga', ikon: 'siswa',
          info: <>{lama(s.tanggalLahir) && <span className="pill">{lama(s.tanggalLahir)}</span>}{takLazim && <span className="pill warn">{takLazim}</span>}</>,
          cek: [{ l: 'Nama lengkap *', v: s.nama }, { l: 'No Induk (NIS)', v: s.noInduk, salah: pemilik('noInduk') && `Sama dengan ${pemilik('noInduk')}` }, ...(dini ? [] : [{ l: 'NISN', v: s.nisn, salah: salahNomor(s.nisn, 10, pemilik('nisn')) }]), { l: 'NIK', v: s.nik, salah: salahNomor(s.nik, 16, pemilik('nik')) }, { l: 'Tempat lahir', v: s.tempatLahir }, { l: 'Tanggal lahir', v: s.tanggalLahir }, { l: 'Agama', v: s.agama }],
          isi: (
          <div className="form-grid">
            <Field label="Nama lengkap *" span={3}><Inp obj={s} k="nama" set={set} autoFocus /></Field>
            <Field label="Nama panggilan"><Inp obj={s} k="namaPanggilan" set={set} /></Field>
            <Pilihan label="Jenis kelamin" obj={s} k="jk" set={set} opsi={[['L', 'Laki-laki'], ['P', 'Perempuan']]} span={2} wajib />
            <Nomor label="NIK" obj={s} k="nik" set={set} n={16} span={2} ganda={pemilik('nik')} />
            <Nomor label="NISN" obj={s} k="nisn" set={set} n={10} span={2} ganda={pemilik('nisn')} />
            <Field label="No Induk (NIS)" span={2} galat={pemilik('noInduk') && `Sama dengan ${pemilik('noInduk')}`}><Inp obj={s} k="noInduk" set={set} placeholder={saranNis && `Berikutnya ${saranNis}`} /></Field>
            {nikBeda && <Saran teks={<>NIK menunjukkan lahir <b>{fmtTanggal(nik.tanggalLahir)}</b>, <b>{nik.jk === 'L' ? 'laki-laki' : 'perempuan'}</b>.</>} aksi="Pakai" onClick={() => set(nik)} />}
            {saranNis && <Saran teks={<>Nomor induk berikutnya: <b>{saranNis}</b></>} aksi="Pakai" onClick={() => set({ noInduk: saranNis })} />}
            <Field label="Tempat lahir" span={2}><Inp obj={s} k="tempatLahir" set={set} /></Field>
            <Field label="Tanggal lahir"><Inp obj={s} k="tanggalLahir" set={set} type="date" /></Field>
            <Field label="Agama"><Sel obj={s} k="agama" set={set} options={AGAMA} empty="-" /></Field>
            <Usul label="Kewarganegaraan" obj={s} k="kewarganegaraan" set={set} saran={['WNI', 'WNA']} />
            <Field label="No. akta kelahiran"><Inp obj={s} k="noAkta" set={set} /></Field>
            <Usul label="Hobi" obj={s} k="hobi" set={set} saran={['Olahraga', 'Kesenian', 'Membaca', 'Menulis', 'Jalan-jalan', 'Memasak', 'Bermain musik']} span={3} />
            <Usul label="Cita-cita" obj={s} k="citaCita" set={set} saran={['Guru', 'Dokter', 'Polisi', 'TNI', 'PNS', 'Wiraswasta', 'Seniman', 'Ilmuwan', 'Atlet', 'Programmer']} span={3} />
          </div>
        ) },
        { id: 'keluarga', judul: 'Keluarga', ket: 'Kedudukan anak dalam keluarga', ikon: 'anak',
          info: saudara.length > 0 && <span className="pill ok" title={saudara.map(labelSdr).join(', ')}>{saudara.length} saudara di sekolah ini</span>,
          cek: [{ l: 'No. Kartu Keluarga', v: s.noKk, salah: salahNomor(s.noKk, 16) }, { l: 'Status dalam keluarga', v: s.statusKeluarga }, { l: 'Anak ke-', v: s.anakKe, salah: s.anakKe !== undefined && s.anakKe < 1 ? 'Minimal 1' : undefined }],
          isi: (
          <div className="form-grid">
            <Nomor label="No. Kartu Keluarga" obj={s} k="noKk" set={set} n={16} span={2} />
            <Field label="Status dalam keluarga"><Sel obj={s} k="statusKeluarga" set={set} options={['Anak kandung', 'Anak tiri', 'Anak angkat', 'Lainnya']} empty="-" /></Field>
            <Field label="Anak ke-"><Inp obj={s} k="anakKe" set={set} type="number" min={1} /></Field>
            <Field label="Jumlah saudara"><Inp obj={s} k="jumlahSaudara" set={set} type="number" min={0} /></Field>
            <Usul label="Bahasa di rumah" obj={s} k="bahasaRumah" set={set} saran={['Indonesia', 'Jawa', 'Sunda', 'Madura', 'Minang', 'Bugis', 'Batak', 'Bali', 'Banjar', 'Betawi', 'Aceh', 'Melayu', 'Inggris']} />
            <Pilihan label="Tinggal dengan" obj={s} k="tinggalDengan" set={set} opsi={['Orang tua', 'Wali', 'Asrama', 'Lainnya']} span={3} />
            <Pilihan label="Penerima KIP / PIP" obj={s} k="penerimaKip" set={set} opsi={['Ya', 'Tidak']} span={s.penerimaKip === 'Ya' ? 1 : 3} />
            {s.penerimaKip === 'Ya' && <Field label="No. KIP" span={2}><Inp obj={s} k="noKip" set={set} /></Field>}
          </div>
        ) },
        { id: 'ortu', judul: 'Orang tua / wali', ket: 'Status hidup ayah dan ibu kandung wajib diisi', ikon: 'guru',
          cek: [{ l: 'Nama ayah', v: s.ayah.nama }, { l: 'Status ayah *', v: s.ayah.statusHidup }, { l: 'NIK ayah', v: s.ayah.nik, salah: salahNomor(s.ayah.nik, 16) }, { l: 'Nama ibu', v: s.ibu.nama }, { l: 'Status ibu *', v: s.ibu.statusHidup }, { l: 'NIK ibu', v: s.ibu.nik, salah: salahNomor(s.ibu.nik, 16) }, { l: 'Telepon / WA ibu', v: s.ibu.telepon || s.ayah.telepon || s.wali.telepon },
            ...(s.ayah.statusHidup === 'Wafat' && s.ibu.statusHidup === 'Wafat' ? [{ l: 'Nama wali', v: s.wali.nama }] : [])],
          isi: (
          <>
            {lain.length > 0 && (
              <div className="fb-salin">
                <label htmlFor="fb-sdr">Punya saudara di sekolah ini?</label>
                <input id="fb-sdr" list="fb-sdr-l" autoComplete="off" placeholder="Ketik nama saudara untuk menyalin data orang tua dan alamat" value={cariSdr} onChange={(e) => salin(e.target.value)} />
                <datalist id="fb-sdr-l">{lain.map((x) => <option key={x.id} value={labelSdr(x)} />)}</datalist>
              </div>
            )}
            {salinan && <Saran teks={<>Data orang tua, KK, dan alamat disalin dari <b>{salinan.nama}</b>.</>} aksi="Urungkan" onClick={() => { set(salinan.lama); setSalinan(undefined) }} />}
            <div className="fb-dua">
              <OrtuForm judul="Ayah kandung" sbg="ayah" kandung v={s.ayah} set={(p) => set({ ayah: { ...s.ayah, ...p } })} alamatSiswa={alamatSiswa} />
              <OrtuForm judul="Ibu kandung" sbg="ibu" kandung v={s.ibu} set={(p) => set({ ibu: { ...s.ibu, ...p } })} alamatSiswa={alamatSiswa} />
              {wali || (s.ayah.statusHidup === 'Wafat' && s.ibu.statusHidup === 'Wafat') || s.tinggalDengan === 'Wali'
                ? <OrtuForm judul="Wali" sbg="wali" v={s.wali} set={(p) => set({ wali: { ...s.wali, ...p } })} alamatSiswa={alamatSiswa} />
                : <button type="button" className="fb-tambah" onClick={() => setWali(true)}>+ Tambah data wali</button>}
              <div className="fb-sub">
                <h5>Kontak darurat<TombolWa telepon={s.daruratTelepon} /></h5>
                <div className="form-grid">
                  <Field label="Nama kontak" span={3}><Inp obj={s} k="daruratNama" set={set} /></Field>
                  <Usul label="Hubungan" obj={s} k="daruratHubungan" set={set} saran={HUBUNGAN} />
                  <Field label="Telepon darurat" span={2}><Inp obj={s} k="daruratTelepon" set={set} inputMode="tel" /></Field>
                </div>
              </div>
            </div>
          </>
        ) },
        { id: 'alamat', judul: 'Alamat & kontak', ket: 'Tempat tinggal dan perjalanan ke sekolah', ikon: 'school', info: <TombolWa telepon={telepon} />,
          cek: [{ l: 'Alamat (jalan, nomor, RT/RW)', v: s.alamat }, { l: 'Kelurahan / desa', v: s.kelurahan }, { l: 'Kecamatan', v: s.kecamatan }, { l: 'Kabupaten / kota', v: s.kabupaten }, ...(emailSah(s.email) ? [] : [{ l: 'Email', v: s.email, salah: 'Format email belum benar' }])],
          isi: (
          <>
            <IsianAlamat obj={s} set={set} dekat={sekolah.kabupaten} />
            <div className="form-grid">
              <Field label="Telepon" span={2}><Inp obj={s} k="telepon" set={set} inputMode="tel" /></Field>
              <Field label="Email" span={2} galat={emailSah(s.email) ? undefined : 'Format email belum benar'}><Inp obj={s} k="email" set={set} type="email" /></Field>
              <Usul label="Jarak ke sekolah" obj={s} k="jarakSekolah" set={set} saran={JARAK} />
              <Usul label="Transportasi" obj={s} k="transportasi" set={set} saran={TRANSPORTASI} />
            </div>
          </>
        ) },
        { id: 'kesehatan', judul: 'Kesehatan', ket: 'Data fisik dan kebutuhan khusus', ikon: 'validasi',
          info: massa !== undefined && <span className="pill" title="Indeks massa tubuh. Kategori anak bergantung pada usia dan jenis kelamin (grafik Kemenkes/WHO).">IMT {massa.toFixed(1).replace('.', ',')}</span>,
          cek: [{ l: 'Golongan darah', v: s.golDarah }, { l: 'Tinggi badan (cm)', v: s.tinggiBadan }, { l: 'Berat badan (kg)', v: s.beratBadan }],
          isi: (
          <div className="form-grid">
            <Pilihan label="Golongan darah" obj={s} k="golDarah" set={set} opsi={['A', 'B', 'AB', 'O']} span={2} />
            <Field label="Tinggi badan (cm)"><Inp obj={s} k="tinggiBadan" set={set} type="number" min={0} /></Field>
            <Field label="Berat badan (kg)"><Inp obj={s} k="beratBadan" set={set} type="number" min={0} step="any" /></Field>
            <Usul label="Kebutuhan khusus" obj={s} k="kebutuhanKhusus" set={set} saran={KEBUTUHAN} span={2} />
            <Field label="Alergi" span={2}><Inp obj={s} k="alergi" set={set} placeholder="mis. kacang, obat tertentu" /></Field>
            <Field label="Riwayat penyakit" span={4}><Inp obj={s} k="riwayatPenyakit" set={set} /></Field>
          </div>
        ) },
        { id: 'masuk', judul: 'Riwayat masuk', ket: 'Pendaftaran dan sekolah asal', ikon: 'induk',
          info: lama(s.tanggalMasuk) && <span className="pill">Terdaftar {lama(s.tanggalMasuk)}</span>,
          cek: [{ l: 'Jenis pendaftaran', v: s.jenisPendaftaran }, { l: 'Tanggal diterima', v: s.tanggalMasuk }],
          isi: (
          <div className="form-grid">
            <Field label="Jenjang"><Sel obj={s} k="jenjang" set={set} options={JENJANG} /></Field>
            <Pilihan label="Jenis pendaftaran" obj={s} k="jenisPendaftaran" set={set} opsi={['Siswa baru', 'Pindahan', 'Kembali bersekolah']} span={3} />
            <Field label="Tanggal diterima"><Inp obj={s} k="tanggalMasuk" set={set} type="date" /></Field>
            <Field label="Diterima di kelas"><Inp obj={s} k="diterimaDiKelas" set={set} /></Field>
            <Field label="Asal sekolah" span={3}><Inp obj={s} k="asalSekolah" set={set} /></Field>
            <Field label="No ijazah / STTB asal" span={3}><Inp obj={s} k="noIjazahAsal" set={set} /></Field>
            {pindah && <>
              <Field label="Pindahan dari" span={3}><Inp obj={s} k="pindahanDari" set={set} /></Field>
              <Field label="Alasan pindah" span={3}><Inp obj={s} k="alasanPindah" set={set} /></Field>
            </>}
            {s.jenjang === 'SMK' && (
              <>
                <Field label="Kompetensi keahlian" span={3}><Inp obj={s} k="kompetensiKeahlian" set={set} placeholder="mis. Teknik Kendaraan Ringan" /></Field>
                <Field label="Peserta Kebekerjaan LN" span={s.pesertaKln ? 2 : 3}><select value={s.pesertaKln ? '1' : ''} onChange={(e) => set({ pesertaKln: e.target.value === '1' })}><option value="">Tidak</option><option value="1">Ya (ditetapkan Ditjen)</option></select></Field>
                {s.pesertaKln && <Field label="Negara tujuan"><Inp obj={s} k="negaraTujuan" set={set} placeholder="mis. Jepang" /></Field>}
              </>
            )}
            <Field label="Catatan" span={6}><textarea value={s.catatan ?? ''} onChange={(e) => set({ catatan: e.target.value })} rows={2} /></Field>
          </div>
        ) },
        { id: 'keluar', judul: 'Status siswa', ket: s.status === 'Aktif' ? 'Pilih selain Aktif bila siswa lulus, pindah, atau keluar' : 'Data saat meninggalkan sekolah', ikon: 'surat',
          cek: s.status === 'Aktif' ? [] : [{ l: 'Tanggal keluar / lulus', v: s.tanggalKeluar }],
          isi: (
          <div className="form-grid">
            <Pilihan label="Status" obj={s} k="status" set={set} opsi={STATUS} span={s.status === 'Aktif' ? 6 : 4} wajib />
            {(s.status !== 'Aktif' || s.tanggalKeluar || s.noIjazah || s.alasanKeluar || s.melanjutkanKe) && <>
              <Field label="Tanggal keluar / lulus" span={2}><Inp obj={s} k="tanggalKeluar" set={set} type="date" /></Field>
              <Field label="No ijazah" span={2}><Inp obj={s} k="noIjazah" set={set} /></Field>
              <Field label="Alasan keluar / pindah ke" span={2}><Inp obj={s} k="alasanKeluar" set={set} /></Field>
              <Field label="Melanjutkan ke" span={2}><Inp obj={s} k="melanjutkanKe" set={set} /></Field>
            </>}
          </div>
        ) },
      ]} />
    </Modal>
  )
}
