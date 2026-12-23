// Piagam dan sertifikat: juara lomba, penghargaan, dan kelulusan. Penerima diambil dari kelas, Buku Prestasi, pegawai, atau ditulis sendiri.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Atur, Centang, usePilihKelas } from './AlatDasar'
import { DESAIN_PIAGAM, WARNA_PIAGAM, gambarLambang, latarPiagam, peringkat, type Lambang } from './latarPiagam'
import { MOTIF } from './motifNusantara'
import { TandaTangan, alamatLengkap, pejabat } from './print'
import { useCol, useSekolah } from './store'
import { Btn, Card, Empty, Field, printDoc } from './ui'
import { fmtTanggal, namaPegawai, today } from './util'

type Dua = [string, string] // Indonesia, Inggris
interface JenisPiagam { nama: string; judul: Dua; antar: Dua; sebagai: Dua; uraian: Dua; lambang: Lambang; desain?: string }
export const JENIS_PIAGAM: Record<string, JenisPiagam> = {
  juara: { nama: 'Juara lomba', judul: ['PIAGAM PENGHARGAAN', 'CERTIFICATE OF ACHIEVEMENT'], antar: ['sebagai', 'as'], sebagai: ['Juara 1', '1st Place Winner'], uraian: ['pada {lomba} tingkat {tingkat} yang diselenggarakan oleh {penyelenggara}.', 'in the {lomba} organized by {penyelenggara}.'], lambang: 'medali' },
  peserta: { nama: 'Peserta lomba atau kegiatan', judul: ['SERTIFIKAT', 'CERTIFICATE OF PARTICIPATION'], antar: ['sebagai', 'as'], sebagai: ['Peserta', 'Participant'], uraian: ['pada {lomba} yang diselenggarakan oleh {penyelenggara}.', 'in the {lomba} organized by {penyelenggara}.'], lambang: 'bintang', desain: 'gelombang' },
  prestasi: { nama: 'Peringkat kelas', judul: ['PIAGAM PENGHARGAAN', 'CERTIFICATE OF EXCELLENCE'], antar: ['sebagai', 'as'], sebagai: ['Peringkat 1', '1st Rank'], uraian: ['Kelas {kelas} Tahun Ajaran {tahun}, atas hasil belajar yang dicapai dengan tekun.', 'of Class {kelas}, Academic Year {tahun}, for outstanding learning results.'], lambang: 'medali' },
  hadir: { nama: 'Kehadiran penuh', judul: ['PIAGAM PENGHARGAAN', 'CERTIFICATE OF PERFECT ATTENDANCE'], antar: ['sebagai', 'as'], sebagai: ['Siswa dengan Kehadiran Penuh', 'Perfect Attendance Student'], uraian: ['Kelas {kelas} selama Tahun Ajaran {tahun}. Terima kasih atas kedisiplinannya.', 'of Class {kelas} throughout Academic Year {tahun}.'], lambang: 'bintang', desain: 'deko' },
  teladan: { nama: 'Siswa teladan', judul: ['PIAGAM PENGHARGAAN', 'CERTIFICATE OF APPRECIATION'], antar: ['sebagai', 'as'], sebagai: ['Siswa Teladan', 'Student of Good Character'], uraian: ['Kelas {kelas} Tahun Ajaran {tahun}, atas sikap santun, jujur, dan suka menolong di sekolah.', 'of Class {kelas}, Academic Year {tahun}, for kindness, honesty, and helpfulness.'], lambang: 'bintang' },
  lulus: { nama: 'Kelulusan sekolah', judul: ['PIAGAM KELULUSAN', 'CERTIFICATE OF GRADUATION'], antar: ['dinyatakan', 'has been declared'], sebagai: ['LULUS', 'GRADUATED'], uraian: ['setelah menyelesaikan seluruh program pembelajaran di {sekolah} pada Tahun Ajaran {tahun}. Semoga ilmunya bermanfaat pada jenjang berikutnya.', 'having completed the full course of study at {sekolah} in Academic Year {tahun}.'], lambang: 'toga', desain: 'panel' },
  lulusTk: { nama: 'Kelulusan TK dan PAUD', judul: ['PIAGAM TAMAT BELAJAR', 'KINDERGARTEN GRADUATION CERTIFICATE'], antar: ['yang telah', 'who has'], sebagai: ['Menyelesaikan Masa Bermain dan Belajar', 'Completed Kindergarten'], uraian: ['di {sekolah} pada Tahun Ajaran {tahun}. Selamat melangkah ke sekolah dasar, tetap riang dan berani mencoba.', 'at {sekolah} in Academic Year {tahun}. Keep smiling, keep learning.'], lambang: 'toga', desain: 'ceria' },
  terbaik: { nama: 'Lulusan terbaik', judul: ['PIAGAM PENGHARGAAN', 'CERTIFICATE OF EXCELLENCE'], antar: ['sebagai', 'as'], sebagai: ['Lulusan Terbaik 1', '1st Best Graduate'], uraian: ['{sekolah} Tahun Ajaran {tahun}.', 'of {sekolah}, Academic Year {tahun}.'], lambang: 'medali' },
  jasa: { nama: 'Panitia, juri, atau narasumber', judul: ['SERTIFIKAT', 'CERTIFICATE OF APPRECIATION'], antar: ['sebagai', 'as'], sebagai: ['Panitia', 'Committee Member'], uraian: ['pada {lomba} yang diselenggarakan oleh {penyelenggara}. Terima kasih atas peran sertanya.', 'in the {lomba} organized by {penyelenggara}.'], lambang: 'bintang', desain: 'gelombang' },
}
const HURUF_NAMA: Record<string, [string, string]> = {
  klasik: ['Klasik tegak', "Georgia, Cambria, 'Times New Roman', serif"],
  kaligrafi: ['Kaligrafi', "'Monotype Corsiva', 'Lucida Calligraphy', 'Apple Chancery', 'URW Chancery L', cursive"],
  modern: ['Modern', "'Segoe UI', Arial, sans-serif"],
}
const BULAN_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const tglEn = (t: string) => `${BULAN_EN[Number(t.slice(5, 7)) - 1]} ${Number(t.slice(8, 10))}, ${t.slice(0, 4)}`
interface Penerima { id: string; nama: string; ident?: string; foto?: string; sebagai?: string; isian?: Record<string, string>; ket?: string }
export const isiPiagam = (t: string, v: Record<string, string | undefined>, kosong = '........') => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] || kosong)
/** Penerima lembar kosong: ruang tulis tangan tanpa titik-titik. */
const KOSONG: Penerima = { id: 'kosong', nama: '\u00a0', sebagai: '\u00a0' }

/** Lembar pertama dalam ukuran yang mengikuti lebar kartu. */
function Lihat({ children }: { children: ReactNode }) {
  const r = useRef<HTMLDivElement>(null), [z, setZ] = useState(0.5)
  useEffect(() => { const o = new ResizeObserver(([e]) => setZ(Math.min(1, e.contentRect.width / 1085))); if (r.current) o.observe(r.current); return () => o.disconnect() }, [])
  return <div ref={r} className="pg-lihat" style={{ height: 752 * z }}><div style={{ transform: `scale(${z})` }}>{children}</div></div>
}

export function Piagam() {
  const { r, isi, pilih } = usePilihKelas(), sekolah = useSekolah(), pegawai = useCol('pegawai'), siswa = useCol('siswa'), rombel = useCol('rombel'), arsip = useCol('arsip')
  const [jenis, setJenis] = useState('juara'), [bhs, setBhs] = useState<0 | 1>(0), [desain, setDesain] = useState('klasik'), [warna, setWarna] = useState('navy'), [motif, setMotif] = useState('megamendung'), [huruf, setHuruf] = useState('klasik')
  const [t, setT] = useState({ judul: JENIS_PIAGAM.juara.judul[0], antar: 'sebagai', sebagai: 'Juara 1', uraian: JENIS_PIAGAM.juara.uraian[0], nomor: '', lomba: 'Lomba Cerdas Cermat', tingkat: 'Sekolah', penyelenggara: '', tgl: today() })
  const [foto, setFoto] = useState(false), [alamat, setAlamat] = useState(true), [kiri, setKiri] = useState<'' | 'wali' | 'lain'>(''), [jab, setJab] = useState('Ketua Panitia'), [namaKiri, setNamaKiri] = useState('')
  const [sumber, setSumber] = useState<'siswa' | 'prestasi' | 'pegawai' | 'tulis'>('siswa'), [pakai, setPakai] = useState<string[]>([]), [tulis, setTulis] = useState(''), [khusus, setKhusus] = useState<Record<string, string>>({})
  const set = (k: keyof typeof t) => (e: { target: { value: string } }) => setT({ ...t, [k]: e.target.value })
  const ganti = (j: string, b: 0 | 1) => {
    const x = JENIS_PIAGAM[j]
    if (j !== jenis && x.desain) setDesain(x.desain)
    setJenis(j); setBhs(b); setKhusus({}); setT({ ...t, judul: x.judul[b], antar: x.antar[b], sebagai: x.sebagai[b], uraian: x.uraian[b] })
  }
  const kelasDari = (id: string) => rombel.filter((k) => k.siswaIds.includes(id)).sort((a, b) => b.tahunAjaran.localeCompare(a.tahunAjaran))[0]?.nama
  const calon: Penerima[] = sumber === 'siswa' ? isi.map((s) => ({ id: s.id, nama: s.nama, foto: s.foto, ident: [s.nisn && `NISN ${s.nisn}`, r && `Kelas ${r.nama}`].filter(Boolean).join('  ·  '), isian: { kelas: r?.nama ?? '' } }))
    : sumber === 'pegawai' ? pegawai.filter((p) => p.aktif).map((p) => ({ id: p.id, nama: namaPegawai(p), foto: p.foto, ident: p.nip ? `NIP ${p.nip}` : p.jabatan }))
      : sumber === 'prestasi' ? arsip.filter((a) => a.register === 'prestasi').sort((a, b) => String(b.data.tanggal ?? '').localeCompare(String(a.data.tanggal ?? ''))).flatMap((a) => {
        const s = siswa.find((x) => x.id === a.data.siswa), d = (k: string) => String(a.data[k] ?? '')
        return s ? [{ id: a.id, nama: s.nama, foto: s.foto, ident: [s.nisn && `NISN ${s.nisn}`, kelasDari(s.id) && `Kelas ${kelasDari(s.id)}`].filter(Boolean).join('  ·  '), sebagai: d('juara'), ket: `${d('juara')} ${d('lomba')}`, isian: { kelas: kelasDari(s.id) ?? '', lomba: d('lomba'), tingkat: d('tingkat'), penyelenggara: d('penyelenggara') } }] : []
      }) : tulis.split('\n').map((x) => x.trim()).filter(Boolean).map((x, i) => { const [nama, seb] = x.split(';').map((y) => y.trim()); return { id: String(i), nama, sebagai: seb } })
  const terpilih = sumber === 'tulis' ? calon : calon.filter((c) => pakai.includes(c.id))
  const semua = calon.length > 0 && calon.every((c) => pakai.includes(c.id))
  const w = WARNA_PIAGAM[warna], J = JENIS_PIAGAM[jenis], latar = useMemo(() => latarPiagam(desain, w, motif), [desain, w, motif])
  const contohLatar = useMemo(() => Object.entries(DESAIN_PIAGAM).map(([k, n]) => [k, n, latarPiagam(k, w, motif)]), [w, motif]), samping = desain === 'panel' || desain === 'pita'
  const wali = pegawai.find((p) => p.id === r?.waliKelasId)

  const lembar = (p: Penerima, i: number) => {
    const seb = khusus[p.id] ?? (p.sebagai || t.sebagai), v = { nama: p.nama, sekolah: sekolah.nama, tahun: r?.tahunAjaran ?? sekolah.tahunAjaranAktif, kelas: r?.nama, lomba: t.lomba, tingkat: t.tingkat, penyelenggara: t.penyelenggara || sekolah.nama, ...p.isian }
    const kepsek = pejabat('kepsek', bhs ? 'Principal' : undefined)
    const tambahan = kiri === 'wali' ? { jabatan: bhs ? 'Homeroom Teacher' : 'Wali Kelas', nama: wali ? namaPegawai(wali) : '\u00a0', atas: '' } : kiri === 'lain' ? { jabatan: jab, nama: namaKiri || '\u00a0', atas: '' } : undefined
    const lambang = gambarLambang(J.lambang, w, peringkat(seb))
    return (
      <div key={p.id + i} className="doc landscape pg-doc" data-ukuran="297x210" data-tepi="5">
        <div className={`pg pg-${desain}`} style={{ '--t': w.tua, '--m': w.muda, '--a': w.aksen, '--hn': HURUF_NAMA[huruf][1] } as CSSProperties}>
          <img className="pg-latar" src={latar} alt="" />
          {samping && <div className="pg-samping">{desain === 'panel' && sekolah.logo && <img src={sekolah.logo} alt="" />}<img className="pg-lambang" src={lambang} alt="" /><span>{v.tahun}</span></div>}
          <div className="pg-isi">
            <header>{desain !== 'panel' && sekolah.logo && <img src={sekolah.logo} alt="" />}<div className="pg-sek">{sekolah.nama}</div>{alamat && <small>{alamatLengkap(sekolah)}</small>}</header>
            <h1>{t.judul}</h1>
            {t.nomor && <div className="pg-no">{bhs ? 'No.' : 'Nomor:'} {t.nomor.replace('{no}', String(i + 1).padStart(3, '0'))}</div>}
            <span className="pg-ket">{bhs ? 'This certificate is proudly presented to' : 'Diberikan kepada'}</span>
            <div className="pg-nama" style={{ fontSize: `${p.nama.length > 38 ? 21 : p.nama.length > 28 ? 26 : 34}pt` }}>{p.nama}</div>
            {p.ident && <div className="pg-id">{bhs ? p.ident.replace('Kelas', 'Class') : p.ident}</div>}
            {seb && <><span className="pg-ket">{t.antar}</span><div className="pg-seb">{seb}</div></>}
            <p className="pg-ur">{isiPiagam(t.uraian, v, p === KOSONG ? '\u00a0'.repeat(24) : undefined)}</p>
            <div className={`pg-kaki ${tambahan ? '' : 'satu'}`}>
              <TandaTangan kiri={tambahan} kanan={kepsek} tanggal={t.tgl} waktu={bhs ? tglEn(t.tgl) : fmtTanggal(t.tgl)} />
              {foto && p.foto ? <img className="pg-foto" src={p.foto} alt="" /> : !samping && <img className="pg-lambang" src={lambang} alt="" />}
            </div>
          </div>
        </div>
      </div>)
  }
  const contoh: Penerima = terpilih[0] ?? { id: 'contoh', nama: 'Nama Penerima', ident: 'NISN 0123456789  ·  Kelas', isian: {} }
  return <>
    <div className="pg-dua">
      <div>
        <Atur>
          <Field label="Jenis piagam" span={2}><select value={jenis} onChange={(e) => ganti(e.target.value, bhs)}>{Object.entries(JENIS_PIAGAM).map(([k, x]) => <option key={k} value={k}>{x.nama}</option>)}</select></Field>
          <Field label="Bahasa"><select value={bhs} onChange={(e) => ganti(jenis, Number(e.target.value) as 0 | 1)}><option value={0}>Indonesia</option><option value={1}>Inggris</option></select></Field>
          <Field label="Tanggal"><input type="date" value={t.tgl} onChange={(e) => setT({ ...t, tgl: e.target.value || today() })} /></Field>
          <Field label="Judul" span={2}><input value={t.judul} onChange={set('judul')} /></Field>
          <Field label="Nomor (opsional)" span={2} hint="{no} diganti nomor urut"><input value={t.nomor} placeholder={`{no}/PG/${t.tgl.slice(0, 4)}`} onChange={set('nomor')} /></Field>
          <Field label="Kata pengantar"><input value={t.antar} onChange={set('antar')} /></Field>
          <Field label="Sebagai" span={3}><input value={t.sebagai} onChange={set('sebagai')} /></Field>
          {/\{(lomba|tingkat|penyelenggara)\}/.test(t.uraian) && <>
            <Field label="Nama lomba atau kegiatan" span={2}><input value={t.lomba} onChange={set('lomba')} /></Field>
            {t.uraian.includes('{tingkat}') && <Field label="Tingkat"><input list="pg-tingkat" value={t.tingkat} onChange={set('tingkat')} /></Field>}
            <Field label="Penyelenggara" span={t.uraian.includes('{tingkat}') ? 1 : 2}><input value={t.penyelenggara} placeholder={sekolah.nama} onChange={set('penyelenggara')} /></Field>
            <datalist id="pg-tingkat">{['Sekolah', 'Kecamatan', 'Kabupaten/Kota', 'Provinsi', 'Nasional', 'Internasional'].map((x) => <option key={x} value={x} />)}</datalist></>}
          <Field label="Uraian" span={4} hint="{lomba}, {tingkat}, {penyelenggara}, {kelas}, {tahun}, dan {sekolah} diganti otomatis."><textarea rows={2} value={t.uraian} onChange={set('uraian')} /></Field>
          <Field label="Penanda tangan kedua" span={kiri === 'lain' ? 2 : 4}><select value={kiri} onChange={(e) => setKiri(e.target.value as typeof kiri)}><option value="">Tidak ada, hanya kepala sekolah</option><option value="wali">Wali kelas</option><option value="lain">Tulis sendiri</option></select></Field>
          {kiri === 'lain' && <><Field label="Jabatan"><input value={jab} onChange={(e) => setJab(e.target.value)} /></Field><Field label="Nama"><input value={namaKiri} onChange={(e) => setNamaKiri(e.target.value)} /></Field></>}
        </Atur>
    <Card title="Penerima" actions={calon.length > 0 && sumber !== 'tulis' && <button className="link" onClick={() => setPakai(semua ? [] : calon.map((c) => c.id))}>{semua ? 'Kosongkan' : 'Pilih semua'}</button>}>
      <div className="form-grid pg-asal"><Field label="Diambil dari"><select value={sumber} onChange={(e) => { setSumber(e.target.value as typeof sumber); setPakai([]); setKhusus({}) }}><option value="siswa">Siswa per kelas</option><option value="prestasi">Buku Prestasi</option><option value="pegawai">Guru dan karyawan</option><option value="tulis">Tulis sendiri</option></select></Field>{sumber === 'siswa' && pilih}</div>
      {sumber === 'tulis' ? <textarea rows={6} value={tulis} aria-label="Nama penerima" placeholder={'Satu nama tiap baris. Peringkat boleh ditambahkan setelah titik koma:\nNama Siswa; Juara 2'} onChange={(e) => setTulis(e.target.value)} />
        : !calon.length ? <Empty>{sumber === 'prestasi' ? 'Buku Prestasi masih kosong. Isi di Administrasi, bidang Kesiswaan.' : 'Belum ada nama yang bisa dipilih.'}</Empty>
          : <div className="al-chip">{calon.map((c) => <label key={c.id} className={pakai.includes(c.id) ? 'on' : ''}><input type="checkbox" checked={pakai.includes(c.id)} onChange={(e) => setPakai(e.target.checked ? [...pakai, c.id] : pakai.filter((x) => x !== c.id))} />{c.nama}{c.ket && <small className="muted">{c.ket}</small>}</label>)}</div>}
      {sumber !== 'tulis' && terpilih.length > 0 && <>
        <h4 className="sec">Sebutan tiap penerima</h4>
        <div className="pg-daftar">{terpilih.map((p) => <label key={p.id}><span>{p.nama}</span><input value={khusus[p.id] ?? (p.sebagai || t.sebagai)} onChange={(e) => setKhusus({ ...khusus, [p.id]: e.target.value })} /></label>)}</div></>}
    </Card>
      </div>
      <div>
        <Card title="Desain" actions={<><Btn icon="print" title="Cetak lembar tanpa nama untuk ditulis tangan" onClick={() => printDoc(lembar(KOSONG, 0))}>Lembar kosong</Btn><Btn icon="print" kind="primary" onClick={() => printDoc(<>{terpilih.map(lembar)}</>)} disabled={!terpilih.length}>{terpilih.length ? `Pratinjau ${terpilih.length} lembar` : 'Pilih penerima dulu'}</Btn></>}>
          <Lihat>{lembar(contoh, 0)}</Lihat>
          <div className="pg-pilih" role="group" aria-label="Desain piagam">{contohLatar.map(([k, n, gambar]) => <button key={k} type="button" className={desain === k ? 'on' : ''} aria-pressed={desain === k} onClick={() => setDesain(k)}><img src={gambar} alt="" /><span>{n}</span></button>)}</div>
          <div className="pg-atur">
            <Field label="Warna"><select value={warna} onChange={(e) => setWarna(e.target.value)}>{Object.entries(WARNA_PIAGAM).map(([k, x]) => <option key={k} value={k}>{x.nama}</option>)}</select></Field>
            {desain === 'batik' && <Field label="Motif batik"><select value={motif} onChange={(e) => setMotif(e.target.value)}>{Object.entries(MOTIF).filter(([, m]) => !m.awal).map(([k, m]) => <option key={k} value={k}>{m.nama} ({m.asal})</option>)}</select></Field>}
            <Field label="Huruf nama"><select value={huruf} onChange={(e) => setHuruf(e.target.value)}>{Object.entries(HURUF_NAMA).map(([k, [n]]) => <option key={k} value={k}>{n}</option>)}</select></Field>
            <div className="pg-centang"><Centang v={alamat} set={setAlamat}>Alamat sekolah</Centang><Centang v={foto} set={setFoto}>Foto penerima</Centang></div>
          </div>
          {J.lambang === 'toga' && <p className="muted small">Piagam ini kenang-kenangan dari sekolah dan tidak menggantikan ijazah.</p>}
        </Card>
      </div>
    </div>
  </>
}
