import { pemilikKartu } from '../kartuAbsen'
import { useState } from 'react'
import { useCari } from '../kelas'
import { FormBagian, Hitungan, IsianAlamat, Nomor, Pilihan, Saran, StatusForm, TombolWa, Usul, salahNomor, useJaga } from '../FormBagian'
import { GOLONGAN, HUBUNGAN, JABATAN, PENDIDIKAN, TUGAS_TAMBAHAN, bacaNik, bacaNip, emailSah, lama, tahunPensiun } from '../isian'
import { KartuIdentitas } from '../kartu'
import { UnggahData } from '../UnggahData'
import { put, remove, useCol, useSekolah } from '../store'
import { AGAMA, type JenisPegawai, type Pegawai, type StatusKepegawaian } from '../types'
import { Avatar, Btn, Card, Empty, Field, Inp, Modal, PageHead, Ringkas, Sel, toast, tanya } from '../ui'
import { download, fmtTanggal, namaPegawai, toCsv, uid } from '../util'

const JENIS: JenisPegawai[] = ['Guru', 'Tenaga Kependidikan', 'Yayasan']
const STATUS: StatusKepegawaian[] = ['PNS', 'PPPK', 'GTY/PTY', 'GTT/PTT', 'Honorer', 'Kontrak', 'Lainnya']

const pegawaiBaru = (jenis: JenisPegawai): Pegawai => ({ id: uid(), nama: '', jenis, jk: 'L', aktif: true })

export default function PegawaiPage() {
  const pegawai = useCol('pegawai')
  const mapel = useCol('mapel')
  const rombel = useCol('rombel')
  const sekolah = useSekolah()
  const [q, setQ] = useCari('pegawai')
  const [jenis, setJenis] = useState('')
  const [aktif, setAktif] = useState('1')
  const [edit, setEdit] = useState<Pegawai | null>(null)
  const [unggah, setUnggah] = useState(false)
  const [kartu, setKartu] = useState<{ awal?: string } | null>(null)

  const list = pegawai
    .filter((p) => (!jenis || p.jenis === jenis) && (aktif === '' || p.aktif === (aktif === '1')))
    .filter((p) => { const x = q.toLowerCase(); return !x || p.nama.toLowerCase().includes(x) || (p.nip ?? '').includes(x) || (p.nuptk ?? '').includes(x) })
    .sort((a, b) => a.nama.localeCompare(b.nama))

  // Beban mengajar pada TA aktif dari data pembelajaran rombel
  const ajar = new Map<string, { kode: Set<string>; jp: number }>()
  for (const r of rombel.filter((x) => x.tahunAjaran === sekolah.tahunAjaranAktif)) for (const b of r.pembelajaran ?? []) {
    if (!b.guruId) continue
    const v = ajar.get(b.guruId) ?? { kode: new Set<string>(), jp: 0 }
    const m = mapel.find((x) => x.id === b.mapelId)
    if (m) v.kode.add(m.kode.replace(/^(SD|SMP|SMA|SMK)-/, ''))
    v.jp += b.jp || 0
    ajar.set(b.guruId, v)
  }

  const hidup = pegawai.filter((p) => p.aktif)

  const exportCsv = () => {
    const rows = [['Nama', 'NIP', 'NUPTK', 'JK', 'Jenis', 'Jabatan', 'Status Kepegawaian', 'Pendidikan', 'TMT', 'Telepon', 'Email']]
    for (const p of list) rows.push([namaPegawai(p), p.nip ?? '', p.nuptk ?? '', p.jk, p.jenis, p.jabatan ?? '', p.statusKepegawaian ?? '', p.pendidikanTerakhir ?? '', p.tmt ?? '', p.telepon ?? '', p.email ?? ''])
    download('guru-pegawai.csv', toCsv(rows), 'text/csv')
  }

  return (
    <div>
      <PageHead title="Guru & Pegawai" sub="Pendidik, tenaga kependidikan, dan pegawai yayasan">
        <Btn icon="upload" onClick={() => setUnggah(true)}>Template &amp; Unggah</Btn>
        <Btn icon="kartu" onClick={() => setKartu({})}>Kartu Identitas</Btn>
        <Btn icon="download" onClick={exportCsv}>Ekspor CSV</Btn>
        <Btn icon="plus" kind="primary" onClick={() => setEdit(pegawaiBaru((jenis || 'Guru') as JenisPegawai))}>Tambah</Btn>
      </PageHead>
      <Ringkas butir={[
        { l: 'Guru aktif', v: hidup.filter((p) => p.jenis === 'Guru').length, ket: `${hidup.length} orang aktif seluruhnya`, icon: 'guru' },
        { l: 'Tendik & yayasan', v: hidup.filter((p) => p.jenis !== 'Guru').length, ket: 'orang aktif', icon: 'umum' },
        { l: 'Laki-laki / perempuan', v: `${hidup.filter((p) => p.jk === 'L').length} / ${hidup.filter((p) => p.jk === 'P').length}`, ket: 'orang aktif', icon: 'siswa' },
        { l: 'Guru tanpa jam mengajar', v: hidup.filter((p) => p.jenis === 'Guru' && !ajar.has(p.id)).length, ket: `TA ${sekolah.tahunAjaranAktif}`, icon: 'absensi', nada: hidup.some((p) => p.jenis === 'Guru' && !ajar.has(p.id)) ? 'warn' : 'ok' },
      ]} />
      <Card title={`${list.length} orang`} actions={
        <div className="filters">
          <input aria-label="Cari pegawai" placeholder="Cari nama / NIP / NUPTK" value={q} onChange={(e) => setQ(e.target.value)} />
          <select aria-label="Saring jenis pegawai" value={jenis} onChange={(e) => setJenis(e.target.value)}><option value="">Semua jenis</option>{JENIS.map((j) => <option key={j}>{j}</option>)}</select>
          <select aria-label="Saring status aktif" value={aktif} onChange={(e) => setAktif(e.target.value)}><option value="1">Aktif</option><option value="0">Nonaktif</option><option value="">Semua</option></select>
        </div>
      }>
        {list.length === 0 ? <Empty>Belum ada data. Klik <b>Tambah</b> atau gunakan <b>Template &amp; Unggah</b> untuk memasukkan banyak data sekaligus dari Excel.</Empty> : (
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th></th><th>Nama</th><th>NIP</th><th>NUPTK</th><th className="c">L/P</th><th>Jenis</th><th>Jabatan</th><th>Status</th><th>Mapel diampu</th><th className="num">JP</th><th></th></tr></thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id} onDoubleClick={() => setEdit(p)}>
                    <td className="av"><Avatar nama={p.nama} foto={p.foto} size={24} /></td>
                    <td className="nowrap"><b>{namaPegawai(p)}</b></td>
                    <td className="mono nowrap">{p.nip || '-'}</td>
                    <td className="mono nowrap">{p.nuptk || '-'}</td>
                    <td className="c">{p.jk}</td><td className="nowrap">{p.jenis}</td><td className="nowrap">{p.jabatan}</td>
                    <td><span className="pill">{p.statusKepegawaian ?? '-'}</span></td>
                    <td className="small clip" title={[...(ajar.get(p.id)?.kode ?? [])].join(', ')}>{[...(ajar.get(p.id)?.kode ?? (p.mapelIds ?? []).map((id) => mapel.find((m) => m.id === id)?.kode).filter(Boolean))].join(', ') || <span className="muted">-</span>}</td>
                    <td className="num">{ajar.get(p.id)?.jp || <span className="muted">-</span>}</td>
                    <td className="row-actions">
                      <Btn icon="kartu" kind="ghost" title="Kartu identitas" onClick={() => setKartu({ awal: p.id })} />
                      <Btn icon="edit" kind="ghost" title="Ubah" onClick={() => setEdit(p)} />
                      <Btn icon="trash" kind="ghost" title="Hapus" onClick={async () => { if (await tanya(`Hapus ${p.nama}?`)) await remove('pegawai', p.id) }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {kartu && <KartuIdentitas jenis="pegawai" awal={kartu.awal} onClose={() => setKartu(null)} />}
      {unggah && <UnggahData jenis="pegawai" onClose={() => setUnggah(false)} />}
      {edit && <PegawaiForm key={edit.id} initial={edit} onClose={() => setEdit(null)} onLagi={(j) => setEdit(pegawaiBaru(j))} />}
    </div>
  )
}

function PegawaiForm({ initial, onClose, onLagi }: { initial: Pegawai; onClose: () => void; onLagi: (j: JenisPegawai) => void }) {
  const mapel = useCol('mapel')
  const rombel = useCol('rombel')
  const pegawai = useCol('pegawai')
  const sekolah = useSekolah()
  const [p, setP] = useState(initial)
  const [cariMapel, setCariMapel] = useState('')
  const set = (x: Partial<Pegawai>) => setP((o) => ({ ...o, ...x }))
  const baru = !pegawai.some((x) => x.id === p.id)
  const simpan = async (lagi = false) => {
    if (!p.nama.trim()) return toast('Nama wajib diisi')
    await put('pegawai', { ...p, nama: p.nama.trim() })
    toast('Data pegawai disimpan')
    if (lagi) onLagi(p.jenis); else onClose()
  }
  const { berubah, tutup } = useJaga(initial, p, onClose, simpan)
  const toggleMapel = (id: string) => set({ mapelIds: (p.mapelIds ?? []).includes(id) ? p.mapelIds!.filter((x) => x !== id) : [...(p.mapelIds ?? []), id] })

  const pemilik = (k: 'nik' | 'nip' | 'nuptk') => (p[k] ? pegawai.find((x) => x.id !== p.id && x[k] === p[k])?.nama : undefined)
  const asn = p.statusKepegawaian === 'PNS' || p.statusKepegawaian === 'PPPK'
  const nik = bacaNik(p.nik, 17)
  const nip = bacaNip(p.nip)
  const nikBeda = nik && (nik.tanggalLahir !== p.tanggalLahir || nik.jk !== p.jk)
  const nipBeda = nip && (nip.tanggalLahir !== p.tanggalLahir || nip.jk !== p.jk || (nip.tmt && !p.tmt))
  const kerja = lama(p.tmt)
  const pensiun = asn ? tahunPensiun(p.tanggalLahir, p.jenis === 'Guru') : undefined
  const ta = rombel.filter((r) => r.tahunAjaran === sekolah.tahunAjaranAktif)
  const tugas = ta.flatMap((r) => (r.pembelajaran ?? []).filter((x) => x.guruId === p.id).map((x) => ({ r, x })))
  const jp = tugas.reduce((a, t) => a + (t.x.jp || 0), 0)
  const wali = ta.filter((r) => r.waliKelasId === p.id).map((r) => r.nama).join(', ')
  const dipilih = (id: string) => (p.mapelIds ?? []).includes(id)
  const daftarMapel = [...mapel].sort((a, b) => Number(dipilih(b.id)) - Number(dipilih(a.id)) || a.urutan - b.urutan).filter((m) => m.nama.toLowerCase().includes(cariMapel.toLowerCase()))

  return (
    <Modal title={baru ? 'Guru / Pegawai Baru' : `Ubah: ${initial.nama}`} onClose={tutup} besar footer={<>
      <StatusForm berubah={berubah} />
      <Btn onClick={tutup}>Batal</Btn>{baru && <Btn onClick={() => simpan(true)}>Simpan &amp; tambah lagi</Btn>}<Btn kind="primary" onClick={() => simpan()}>Simpan</Btn>
    </>}>
      <FormBagian kartu={p.jenis === 'Guru' ? 'Pendidik' : p.jenis} foto={p.foto} onFoto={(foto) => set({ foto })} nama={p.nama && namaPegawai(p)} sub={p.jabatan || p.jenis}
        fakta={[['Usia', lama(p.tanggalLahir)?.replace(/ \d+ bulan$/, '') ?? '-'], ['Masa kerja', kerja ?? '-'], ...(p.jenis === 'Guru' ? [['Mengajar', `${jp} JP/minggu`] as [string, string]] : []), ...(wali ? [['Wali kelas', wali] as [string, string]] : []), ['Status', p.aktif ? 'Aktif' : 'Nonaktif']]}
        bagian={[
        { id: 'diri', judul: 'Data diri', ket: 'Sesuai KTP dan kartu keluarga', ikon: 'siswa',
          info: lama(p.tanggalLahir) && <span className="pill">{lama(p.tanggalLahir)}</span>,
          cek: [{ l: 'Nama lengkap *', v: p.nama }, { l: 'NIK', v: p.nik, salah: salahNomor(p.nik, 16, pemilik('nik')) }, { l: 'Tempat lahir', v: p.tempatLahir }, { l: 'Tanggal lahir', v: p.tanggalLahir }, { l: 'Agama', v: p.agama }, ...(p.noKk ? [{ l: 'No. Kartu Keluarga', v: p.noKk, salah: salahNomor(p.noKk, 16) }] : [])],
          isi: (
          <div className="form-grid">
            <Usul label="Gelar depan" obj={p} k="gelarDepan" set={set} saran={['Drs.', 'Dra.', 'Dr.', 'Ir.', 'H.', 'Hj.']} />
            <Field label="Nama lengkap *" span={2}><Inp obj={p} k="nama" set={set} autoFocus /></Field>
            <Usul label="Gelar belakang" obj={p} k="gelarBelakang" set={set} saran={['S.Pd.', 'S.Pd.I.', 'S.Pd.AUD', 'S.Si.', 'S.Kom.', 'S.E.', 'S.Ag.', 'M.Pd.', 'M.Si.', 'A.Md.']} />
            <Pilihan label="Jenis kelamin" obj={p} k="jk" set={set} opsi={[['L', 'Laki-laki'], ['P', 'Perempuan']]} span={2} wajib />
            <Nomor label="NIK" obj={p} k="nik" set={set} n={16} span={2} ganda={pemilik('nik')} />
            <Nomor label="No. Kartu Keluarga" obj={p} k="noKk" set={set} n={16} span={2} />
            <Field label="Tempat lahir"><Inp obj={p} k="tempatLahir" set={set} /></Field>
            <Field label="Tanggal lahir"><Inp obj={p} k="tanggalLahir" set={set} type="date" /></Field>
            {nikBeda && <Saran teks={<>NIK menunjukkan lahir <b>{fmtTanggal(nik.tanggalLahir)}</b>, <b>{nik.jk === 'L' ? 'laki-laki' : 'perempuan'}</b>.</>} aksi="Pakai" onClick={() => set(nik)} />}
            <Field label="Agama"><Sel obj={p} k="agama" set={set} options={AGAMA} empty="-" /></Field>
            <Pilihan label="Golongan darah" obj={p} k="golDarah" set={set} opsi={['A', 'B', 'AB', 'O']} span={2} />
            <Field label="Status perkawinan" span={2}><Sel obj={p} k="statusKawin" set={set} options={['Belum kawin', 'Kawin', 'Cerai hidup', 'Cerai mati']} empty="-" /></Field>
            <Hitungan label="Jumlah anak" obj={p} k="jumlahAnak" set={set} />
          </div>
        ) },
        { id: 'kerja', judul: 'Kepegawaian', ket: 'Jabatan, status, dan nomor induk', ikon: 'administrasi',
          info: <>{kerja && <span className="pill">Masa kerja {kerja}</span>}{pensiun && <span className="pill" title="Perkiraan dari batas usia pensiun: guru 60 tahun, tenaga kependidikan 58 tahun. Ikuti SK resmi.">Perkiraan pensiun {pensiun}</span>}</>,
          cek: [{ l: 'Jabatan', v: p.jabatan }, { l: 'Status kepegawaian', v: p.statusKepegawaian }, { l: 'TMT', v: p.tmt }, ...(asn || p.nip ? [{ l: 'NIP', v: p.nip, salah: salahNomor(p.nip, 18, pemilik('nip')) }] : []), ...(p.jenis === 'Guru' || p.nuptk ? [{ l: 'NUPTK', v: p.nuptk, salah: salahNomor(p.nuptk, 16, pemilik('nuptk')) }] : [])],
          isi: (
          <div className="form-grid">
            <Pilihan label="Jenis" obj={p} k="jenis" set={set} opsi={JENIS} span={3} wajib />
            <Usul label="Jabatan" obj={p} k="jabatan" set={set} saran={JABATAN[p.jenis] ?? []} span={2} placeholder="Guru Kelas, Kepala TU, …" />
            <Field label="Status"><select value={p.aktif ? '1' : '0'} onChange={(e) => set({ aktif: e.target.value === '1' })}><option value="1">Aktif</option><option value="0">Nonaktif</option></select></Field>
            <Field label="Status kepegawaian"><Sel obj={p} k="statusKepegawaian" set={set} options={STATUS} empty="-" /></Field>
            <Field label="TMT"><Inp obj={p} k="tmt" set={set} type="date" /></Field>
            <Nomor label="NIP" obj={p} k="nip" set={set} n={18} span={2} ganda={pemilik('nip')} />
            <Nomor label="NUPTK" obj={p} k="nuptk" set={set} n={16} span={2} ganda={pemilik('nuptk')} />
            <Field label="Nomor kartu (RFID/barcode)" span={2} galat={pemilikKartu(p) && `Sama dengan ${pemilikKartu(p)}`}><Inp obj={p} k="kartu" set={set} placeholder="Pindai kartu di sini" /></Field>
            {nipBeda && <Saran teks={<>NIP menunjukkan lahir <b>{fmtTanggal(nip.tanggalLahir)}</b>, <b>{nip.jk === 'L' ? 'laki-laki' : 'perempuan'}</b>{nip.tmt && <>, diangkat <b>{fmtTanggal(nip.tmt)}</b></>}.</>} aksi="Pakai" onClick={() => set({ tanggalLahir: nip.tanggalLahir, jk: nip.jk, ...(nip.tmt && !p.tmt ? { tmt: nip.tmt } : {}) })} />}
            <Usul label="Golongan" obj={p} k="golongan" set={set} saran={GOLONGAN} />
            <Field label="No. SK pengangkatan" span={2}><Inp obj={p} k="noSk" set={set} /></Field>
            <Usul label="Tugas tambahan" obj={p} k="tugasTambahan" set={set} saran={TUGAS_TAMBAHAN} span={3} placeholder="Wakasek, Kepala Perpustakaan, …" />
          </div>
        ) },
        ...(p.jenis === 'Guru' ? [{ id: 'ajar', judul: 'Tugas mengajar', ket: `Mata pelajaran dan beban kerja TA ${sekolah.tahunAjaranAktif}`, ikon: 'rombel' as const,
          info: <><span className="pill">{(p.mapelIds ?? []).length} mapel</span><span className={`pill ${jp > 0 && jp < 24 && !p.tugasTambahan ? 'warn' : ''}`}>{jp} JP/minggu{jp > 0 && jp < 24 && !p.tugasTambahan ? ', di bawah 24 JP' : ''}</span></>,
          isi: (
          <>
            {mapel.length > 8 && <input className="fb-saring" aria-label="Cari mata pelajaran" placeholder="Cari mata pelajaran" value={cariMapel} onChange={(e) => setCariMapel(e.target.value)} />}
            <div className="chips">
              {daftarMapel.map((m) => (
                <label key={m.id} className={`chip ${dipilih(m.id) ? 'on' : ''}`}>
                  <input type="checkbox" checked={dipilih(m.id)} onChange={() => toggleMapel(m.id)} />{m.nama} <span className="muted">({m.jenjang.join('/')})</span>
                </label>
              ))}
              {!daftarMapel.length && <span className="muted small">Mata pelajaran tidak ditemukan.</span>}
            </div>
            <p className="small muted fb-tugas">{tugas.length ? tugas.map((t) => `${mapel.find((m) => m.id === t.x.mapelId)?.nama ?? '?'} ${t.r.nama} (${t.x.jp} JP)`).join(', ') : 'Jam mengajar diatur di Kelas / Rombel → Pembelajaran.'}</p>
          </>
        ) }] : []),
        { id: 'didik', judul: 'Pendidikan & sertifikasi', ket: 'Ijazah terakhir dan sertifikat pendidik', ikon: 'mapel',
          info: p.noSertifikatPendidik && <span className="pill ok">Bersertifikat pendidik</span>,
          cek: [{ l: 'Pendidikan terakhir', v: p.pendidikanTerakhir }, { l: 'Jurusan', v: p.jurusan }],
          isi: (
          <div className="form-grid">
            <Usul label="Pendidikan terakhir" obj={p} k="pendidikanTerakhir" set={set} saran={PENDIDIKAN} />
            <Field label="Jurusan" span={2}><Inp obj={p} k="jurusan" set={set} /></Field>
            <Field label="Perguruan tinggi / sekolah" span={2}><Inp obj={p} k="perguruanTinggi" set={set} /></Field>
            <Field label="Tahun lulus"><Inp obj={p} k="tahunLulus" set={set} type="number" /></Field>
            <Field label="No. sertifikat pendidik" span={2}><Inp obj={p} k="noSertifikatPendidik" set={set} /></Field>
            <Field label="Tahun sertifikasi"><Inp obj={p} k="tahunSertifikasi" set={set} type="number" /></Field>
            <Field label="Bidang sertifikasi" span={3}><Inp obj={p} k="bidangSertifikasi" set={set} /></Field>
          </div>
        ) },
        { id: 'alamat', judul: 'Alamat & kontak', ket: 'Tempat tinggal, telepon, dan kontak darurat', ikon: 'school', info: <TombolWa telepon={p.telepon} />,
          cek: [{ l: 'Alamat (jalan, nomor, RT/RW)', v: p.alamat }, { l: 'Kelurahan / desa', v: p.kelurahan }, { l: 'Kecamatan', v: p.kecamatan }, { l: 'Telepon', v: p.telepon }, { l: 'Email', v: p.email, salah: emailSah(p.email) ? undefined : 'Format email belum benar' }],
          isi: (
          <>
            <IsianAlamat obj={p} set={set} dekat={sekolah.kabupaten} />
            <div className="form-grid">
              <Field label="Telepon" span={3}><Inp obj={p} k="telepon" set={set} inputMode="tel" /></Field>
              <Field label="Email" span={3} galat={emailSah(p.email) ? undefined : 'Format email belum benar'}><Inp obj={p} k="email" set={set} type="email" /></Field>
              <Field label="Nama kontak darurat" span={3}><Inp obj={p} k="daruratNama" set={set} /></Field>
              <Usul label="Hubungan" obj={p} k="daruratHubungan" set={set} saran={HUBUNGAN} />
              <Field label="Telepon darurat" span={2}><Inp obj={p} k="daruratTelepon" set={set} inputMode="tel" /></Field>
            </div>
          </>
        ) },
        { id: 'admin', judul: 'Pajak, BPJS & rekening', ket: 'Untuk keperluan penggajian dan jaminan sosial', ikon: 'uang', isi: (
          <div className="form-grid">
            <Field label="NPWP" span={2}><Inp obj={p} k="npwp" set={set} inputMode="numeric" /></Field>
            <Field label="BPJS Kesehatan" span={2}><Inp obj={p} k="bpjsKesehatan" set={set} inputMode="numeric" /></Field>
            <Field label="BPJS Ketenagakerjaan" span={2}><Inp obj={p} k="bpjsKetenagakerjaan" set={set} inputMode="numeric" /></Field>
            <Usul label="Bank" obj={p} k="bank" set={set} saran={['BRI', 'BNI', 'Mandiri', 'BTN', 'BSI', 'BCA', 'Bank daerah (BPD)']} span={2} />
            <Field label="No. rekening" span={4}><Inp obj={p} k="noRekening" set={set} inputMode="numeric" /></Field>
          </div>
        ) },
      ]} />
    </Modal>
  )
}
