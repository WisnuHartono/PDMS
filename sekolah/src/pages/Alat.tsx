// Menu Alat Bantu: alat kecil yang memakai data siswa, pegawai, dan kalender yang sudah ada. Tidak menyimpan data baru.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { acak, analisisButir, bagiKelompok, hariEfektif, isiPesan, pesertaUjian, selang, usiaPada, type PesertaUjian } from '../alat'
import { Atur, Centang, Kosong, batas, potong, salin, useKelas, usePilihKelas } from '../AlatDasar'
import { namaPaket, soalNaskah, susunPaket, titipan, useBankSoal } from '../bankSoal'
import { daftarAcara } from '../dasbor'
import { Icon } from '../icons'
import { KalenderPendidikan } from '../KalenderPendidikan'
import { useTab } from '../kelas'
import { LaporanBulanan, bolehBulanan } from '../LaporanBulanan'
import { LabelBuku } from '../LabelBuku'
import { Beban, Blanko, Konversi, LabelNama, Ljk, PapanSkor, QrCode, Rekap, Terbilang } from '../AlatLain'
import { linkWa, teleponOrtu } from '../keuangan'
import { Isian, KopSurat, TandaTangan, pejabat } from '../print'
import { boleh, bolehBidang } from '../security/sesi'
import { useCol, useSekolah } from '../store'
import type { Siswa } from '../types'
import { Btn, Card, Empty, Field, PageHead, printDoc } from '../ui'
import { HARI, download, fmtTanggal, fmtTanggalHari, namaPegawai, rentangSemester, toCsv, today } from '../util'

const jk = (s: Siswa) => s.jk
function Kelompok() {
  const { r, isi, pilih } = usePilihKelas()
  const [cara, setCara] = useState<'jumlah' | 'anggota'>('jumlah'), [n, setN] = useState(5), [imbang, setImbang] = useState(true), [ulang, setUlang] = useState(0)
  const [undi, setUndi] = useState<{ nama: string; jalan: boolean }>(), [sudah, setSudah] = useState<string[]>([]), jam = useRef(0)
  const k = useMemo(() => bagiKelompok(isi, cara === 'jumlah' ? n : Math.ceil(isi.length / n), imbang ? jk : undefined), [isi, cara, n, imbang, ulang]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setSudah([]); setUndi(undefined); clearInterval(jam.current); return () => clearInterval(jam.current) }, [r?.id])
  const sisa = isi.filter((s) => !sudah.includes(s.id))
  const mulai = () => {
    const [p] = acak(sisa); if (!p) return
    let i = 0; clearInterval(jam.current)
    jam.current = window.setInterval(() => {
      if (++i < 16) return setUndi({ nama: isi[i % isi.length].nama, jalan: true })
      clearInterval(jam.current); setUndi({ nama: p.nama, jalan: false }); setSudah((x) => [...x, p.id])
    }, 70)
  }
  const cetak = () => printDoc(
    <div className="doc"><KopSurat judul="PEMBAGIAN KELOMPOK BELAJAR" sub={`Kelas ${r?.nama}`} />
      <table className="al-kotak"><tbody>{potong(k, 2).map((b, i) => <tr key={i}>{b.map((g, j) => <td key={j}><b>Kelompok {i * 2 + j + 1}</b><ol>{g.map((s) => <li key={s.id}>{s.nama} ({s.jk})</li>)}</ol></td>)}{b.length < 2 && <td className="tanpa" />}</tr>)}</tbody></table>
    </div>)
  return <>
    <Atur aksi={<><Btn icon="ai" kind="primary" onClick={() => setUlang(ulang + 1)}>Acak ulang</Btn><Btn icon="print" onClick={cetak} disabled={!isi.length}>Cetak</Btn><Btn onClick={() => salin(k.map((g, i) => `Kelompok ${i + 1}\n${g.map((s, j) => `${j + 1}. ${s.nama}`).join('\n')}`).join('\n\n'), 'Daftar kelompok')} disabled={!isi.length}>Salin</Btn></>}>
      {pilih}
      <Field label="Cara membagi"><select value={cara} onChange={(e) => setCara(e.target.value as typeof cara)}><option value="jumlah">Jumlah kelompok</option><option value="anggota">Anggota per kelompok</option></select></Field>
      <Field label={cara === 'jumlah' ? 'Jumlah kelompok' : 'Anggota tiap kelompok'}><input type="number" min={1} max={40} value={n} onChange={(e) => setN(batas(e.target.value, 1, 40))} /></Field>
      <Centang v={imbang} set={setImbang}>Laki-laki dan perempuan disebar rata</Centang>
    </Atur>
    {!isi.length ? <Kosong /> : <>
      <div className="al-kel">{k.map((g, i) => <section key={i} style={{ '--h': (i * 47 + 150) % 360 } as CSSProperties}><h4>Kelompok {i + 1}<small>{g.length} siswa</small></h4><ol>{g.map((s) => <li key={s.id}>{s.nama}<i>{s.jk}</i></li>)}</ol></section>)}</div>
      <Card title="Undian nama">
        <div className="al-undi"><output className={undi?.jalan ? 'jalan' : ''}>{undi?.nama ?? 'Siapa berikutnya?'}</output>
          <div className="al-aksi"><Btn kind="primary" onClick={mulai} disabled={!sisa.length || undi?.jalan}>Undi nama</Btn><Btn onClick={() => { setSudah([]); setUndi(undefined) }} disabled={!sudah.length || undi?.jalan}>Ulangi dari awal</Btn></div>
          <small>{sudah.length} dari {isi.length} siswa sudah terpilih. Nama yang sudah keluar tidak diundi lagi.</small></div>
      </Card>
    </>}
  </>
}

function Denah() {
  const { r, isi, pilih } = usePilihKelas()
  const [kolom, setKolom] = useState(6), [urut, setUrut] = useState<'selang' | 'acak' | 'abjad'>('selang'), [sabtu, setSabtu] = useState(false), [ulang, setUlang] = useState(0), [kursi, setKursi] = useState<Siswa[]>([]), [ambil, setAmbil] = useState(-1)
  useEffect(() => { setAmbil(-1); setKursi(urut === 'abjad' ? isi : urut === 'acak' ? acak(isi) : selang(acak(isi), jk)) }, [isi, urut, ulang])
  const piket = useMemo(() => bagiKelompok(isi, sabtu ? 6 : 5, jk), [isi, sabtu, ulang]) // eslint-disable-line react-hooks/exhaustive-deps
  const klik = (i: number) => {
    if (ambil < 0) return setAmbil(i)
    const x = [...kursi]; [x[ambil], x[i]] = [x[i], x[ambil]]; setKursi(x); setAmbil(-1)
  }
  const cetakDenah = () => printDoc(
    <div className="doc landscape"><KopSurat judul="DENAH TEMPAT DUDUK" sub={`Kelas ${r?.nama}`} />
      <div className="al-papan">PAPAN TULIS</div>
      <table className="al-kursi"><tbody>{potong(kursi, kolom).map((b, i) => <tr key={i}>{Array.from({ length: kolom }, (_, j) => b[j] ? <td key={j}><small>{i * kolom + j + 1}</small>{b[j].nama}</td> : <td key={j} className="tanpa" />)}</tr>)}</tbody></table>
      <TandaTangan kanan={{ jabatan: 'Wali Kelas' }} />
    </div>)
  const baris = Math.max(0, ...piket.map((p) => p.length))
  const cetakPiket = () => printDoc(
    <div className="doc landscape"><KopSurat judul="JADWAL PIKET KELAS" sub={`Kelas ${r?.nama}`} />
      <table className="nilai"><tbody><tr><th>No</th>{piket.map((_, i) => <th key={i}>{HARI[i + 1]}</th>)}</tr>{Array.from({ length: baris }, (_, b) => <tr key={b}><td className="c">{b + 1}</td>{piket.map((p, i) => <td key={i}>{p[b]?.nama}</td>)}</tr>)}</tbody></table>
      <TandaTangan kanan={{ jabatan: 'Wali Kelas' }} />
    </div>)
  return <>
    <Atur aksi={<><Btn icon="ai" kind="primary" onClick={() => setUlang(ulang + 1)}>Susun ulang</Btn><Btn icon="print" onClick={cetakDenah} disabled={!isi.length}>Cetak denah</Btn><Btn icon="print" onClick={cetakPiket} disabled={!isi.length}>Cetak piket</Btn></>}>
      {pilih}
      <Field label="Urutan duduk"><select value={urut} onChange={(e) => setUrut(e.target.value as typeof urut)}><option value="selang">Selang-seling L dan P</option><option value="acak">Acak</option><option value="abjad">Menurut abjad</option></select></Field>
      <Field label="Kursi tiap baris"><input type="number" min={2} max={10} value={kolom} onChange={(e) => setKolom(batas(e.target.value, 2, 10))} /></Field>
      <Centang v={sabtu} set={setSabtu}>Piket sampai hari Sabtu</Centang>
    </Atur>
    {!isi.length ? <Kosong /> : <>
      <Card title={`Denah tempat duduk ${r?.nama}`}>
        <p className="muted small">Untuk bertukar tempat, klik dua siswa bergantian.</p>
        <div className="al-gulir"><div className="al-papan">Papan tulis</div><div className="al-denah" style={{ '--k': kolom } as CSSProperties}>{kursi.map((s, i) => <button key={s.id} type="button" className={`${s.jk}${ambil === i ? ' ambil' : ''}`} aria-pressed={ambil === i} onClick={() => klik(i)}><small>{i + 1}</small>{s.nama}</button>)}</div></div>
      </Card>
      <Card title="Jadwal piket"><div className="al-kel">{piket.map((g, i) => <section key={i} style={{ '--h': (i * 47 + 150) % 360 } as CSSProperties}><h4>{HARI[i + 1]}<small>{g.length} siswa</small></h4><ol>{g.map((s) => <li key={s.id}>{s.nama}<i>{s.jk}</i></li>)}</ol></section>)}</div></Card>
    </>}
  </>
}

function Ujian() {
  const { kelas, anggota, peta } = useKelas(), sekolah = useSekolah()
  const [pilih, setPilih] = useState<string[]>([]), [nama, setNama] = useState('Penilaian Akhir Semester'), [tgl, setTgl] = useState(today()), [per, setPer] = useState(20), [campur, setCampur] = useState(true), [awalan, setAwalan] = useState(`${sekolah.tahunAjaranAktif.slice(2, 4)}-`)
  const p = useMemo(() => pesertaUjian(kelas.filter((k) => pilih.includes(k.id)).map((k) => ({ nama: k.nama, siswaIds: anggota(k).map((s) => s.id) })), { perRuang: per, campur, awalan }), [kelas, anggota, pilih, per, campur, awalan])
  const ruang = [...new Set(p.map((x) => x.ruang))], n = (x: PesertaUjian) => peta.get(x.siswaId)?.nama ?? ''
  const no2 = (x: number) => String(x).padStart(2, '0'), ta = `Tahun Ajaran ${sekolah.tahunAjaranAktif}`
  const hadir = () => printDoc(<div className="doc">{ruang.map((r, i) => (
    <div key={r} className={i ? 'hal-baru' : ''}><KopSurat judul="DAFTAR HADIR PESERTA" sub={`${nama} · ${ta}`} />
      <Isian baris={[['Ruang', <b>{no2(r)}</b>, 'Hadir', '............ orang'], ['Hari, tanggal', <b>{fmtTanggalHari(tgl)}</b>, 'Tidak hadir', '............ orang'], ['Mata pelajaran', '..............................']]} />
      <table className="nilai al-rapat al-padat"><tbody><tr><th>No</th><th>Nomor Peserta</th><th>Nama</th><th>Kelas</th><th style={{ width: '26%' }}>Tanda Tangan</th></tr>{p.filter((x) => x.ruang === r).map((x) => <tr key={x.nomor}><td className="c">{x.meja}</td><td>{x.nomor}</td><td>{n(x)}</td><td>{x.kelas}</td><td className={x.meja % 2 ? '' : 'c'}>{x.meja}.</td></tr>)}</tbody></table>
      <TandaTangan kiri={{ atas: '\u00a0', jabatan: 'Pengawas 1' }} kanan={{ jabatan: 'Pengawas 2' }} tanggal={tgl} />
    </div>))}</div>)
  const kartu = () => printDoc(<div className="doc"><table className="al-kotak al-kartu"><tbody>{potong(p, 2).map((b, i) => <tr key={i}>{b.map((x) => (
    <td key={x.nomor}><div className="al-kk"><b>KARTU PESERTA</b><span>{nama}</span><span>{sekolah.nama} · {sekolah.tahunAjaranAktif}</span></div>
      <dl><dt>Nomor</dt><dd><b>{x.nomor}</b></dd><dt>Nama</dt><dd>{n(x)}</dd><dt>Kelas</dt><dd>{x.kelas}</dd><dt>Ruang / Meja</dt><dd>{no2(x.ruang)} / {x.meja}</dd></dl></td>))}{b.length < 2 && <td className="tanpa" />}</tr>)}</tbody></table></div>)
  const label = () => printDoc(<div className="doc"><table className="al-kotak al-label"><tbody>{potong(p, 3).map((b, i) => <tr key={i}>{b.map((x) => <td key={x.nomor}><strong>{x.nomor}</strong><b>{n(x)}</b><span>{x.kelas} · Ruang {no2(x.ruang)} · Meja {x.meja}</span></td>)}{Array.from({ length: 3 - b.length }, (_, j) => <td key={j} className="tanpa" />)}</tr>)}</tbody></table></div>)
  const semua = pilih.length === kelas.length
  return <>
    <Atur aksi={<><Btn icon="print" kind="primary" onClick={hadir} disabled={!p.length}>Daftar hadir</Btn><Btn icon="print" onClick={kartu} disabled={!p.length}>Kartu peserta</Btn><Btn icon="print" onClick={label} disabled={!p.length}>Label meja</Btn><Btn onClick={() => download('peserta-ujian.csv', toCsv([['Nomor', 'Nama', 'Kelas', 'Ruang', 'Meja'], ...p.map((x) => [x.nomor, n(x), x.kelas, x.ruang, x.meja])]), 'text/csv')} disabled={!p.length}>Unduh Excel (CSV)</Btn></>}>
      <Field label="Nama kegiatan" span={2}><input value={nama} onChange={(e) => setNama(e.target.value)} /></Field>
      <Field label="Tanggal"><input type="date" value={tgl} onChange={(e) => setTgl(e.target.value || today())} /></Field>
      <Field label="Awalan nomor"><input value={awalan} maxLength={12} onChange={(e) => setAwalan(e.target.value)} /></Field>
      <Field label="Peserta tiap ruang"><input type="number" min={1} max={60} value={per} onChange={(e) => setPer(batas(e.target.value, 1, 60))} /></Field>
      <Centang v={campur} set={setCampur}>Duduk berselang antar kelas</Centang>
    </Atur>
    <Card title="Kelas peserta" actions={<button className="link" onClick={() => setPilih(semua ? [] : kelas.map((k) => k.id))}>{semua ? 'Kosongkan' : 'Pilih semua'}</button>}>
      <div className="al-chip">{kelas.map((k) => <label key={k.id} className={pilih.includes(k.id) ? 'on' : ''}><input type="checkbox" checked={pilih.includes(k.id)} onChange={(e) => setPilih(e.target.checked ? [...pilih, k.id] : pilih.filter((x) => x !== k.id))} />{k.nama}</label>)}</div>
    </Card>
    {!p.length ? <Empty>Pilih kelas peserta untuk menyusun nomor dan ruang.</Empty> : <Card title={`${p.length} peserta di ${ruang.length} ruang`}><div className="table-wrap"><table className="tbl"><thead><tr><th>Ruang</th><th>Meja</th><th>Nomor</th><th>Nama</th><th>Kelas</th></tr></thead><tbody>{p.map((x) => <tr key={x.nomor}><td>{no2(x.ruang)}</td><td>{x.meja}</td><td className="nowrap">{x.nomor}</td><td>{n(x)}</td><td>{x.kelas}</td></tr>)}</tbody></table></div></Card>}
  </>
}

const CONTOH = 'ABCDABCDAB'
function Butir() {
  const { r, isi, pilih } = usePilihKelas()
  const [kunci, setKunci] = useState(''), [teks, setTeks] = useState(''), [judul, setJudul] = useState('Penilaian Harian')
  const bank = useBankSoal(), [naskah, setNaskah] = useState(''), adaPg = bank.naskah.filter((x) => soalNaskah(x, bank.soal).some((q) => q.bentuk === 'pg'))
  const ambil = (v: string) => {
    setNaskah(v); titipan.naskah = ''
    const [id, p] = v.split('|'), x = bank.naskah.find((q) => q.id === id); if (!x) return
    setKunci(susunPaket(soalNaskah(x, bank.soal), x.seed, Number(p)).filter((b) => b.soal.bentuk === 'pg').map((b) => b.kunci).join(''))
    setJudul(`${x.judul} ${bank.namaMapel(x.mapelId)}${x.paket > 1 ? ` Paket ${namaPaket(Number(p))}` : ''}`)
  }
  useEffect(() => { if (titipan.naskah) ambil(`${titipan.naskah}|0`) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const data = useMemo(() => teks.split('\n').filter((l) => l.trim()).map((l, i) => { const m = /^(.*)[;\t]([^;\t]*)$/.exec(l); return { nama: m?.[1].trim() || `Siswa ${i + 1}`, jawab: m ? m[2] : l } }).filter((x) => x.jawab.trim()), [teks])
  const h = useMemo(() => analisisButir(kunci, data.map((d) => d.jawab)), [kunci, data]), siap = h.butir.length > 0 && data.length > 1
  const contoh = () => { setKunci(CONTOH); setTeks(Array.from({ length: 12 }, (_, i) => `Siswa ${i + 1}; ${[...CONTOH].map((c, j) => ((i * 7 + j * 5) % 13 < 12 - i ? c : 'ABCDE'[(i + j) % 5])).join('')}`).join('\n')) }
  const andal = h.kr20 === undefined ? '-' : `${h.kr20.toFixed(2).replace('.', ',')} (${h.kr20 >= 0.7 ? 'andal' : h.kr20 >= 0.4 ? 'cukup' : 'rendah'})`
  const d2 = (n: number) => n.toFixed(2).replace('.', ',')
  const kepala = <tr><th>No</th><th>Kunci</th><th>Benar</th><th>Kesukaran</th><th>Daya beda</th><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th><th>Kosong</th><th>Saran</th></tr>
  const baris = h.butir.map((b) => <tr key={b.no}><td className="c">{b.no}</td><td className="c"><b>{b.kunci}</b></td><td className="c">{b.benar}</td><td>{d2(b.p)} {b.tingkat}</td><td className="c">{d2(b.d)}</td>{'ABCDE'.split('').map((o) => <td key={o} className="c">{o === b.kunci ? <b>{b.pilihan[o]}</b> : b.pilihan[o]}</td>)}<td className="c">{b.kosong}</td><td><span className={`pill ${b.saran === 'Dipakai' ? 'ok' : b.saran === 'Diganti' ? 'bad' : 'warn'}`}>{b.saran}</span></td></tr>)
  const cetak = () => printDoc(<div className="doc"><KopSurat judul="ANALISIS BUTIR SOAL" sub={`${judul}${r ? ` · Kelas ${r.nama}` : ''}`} />
    <Isian lebar={150} baris={[['Peserta', <b>{data.length} siswa</b>], ['Rata-rata nilai', <b>{Math.round(h.rata / h.butir.length * 100)}</b>], ['Reliabilitas KR-20', <b>{andal}</b>]]} />
    <table className="nilai al-rapat"><tbody>{kepala}{baris}</tbody></table>
    <table className="nilai al-rapat"><tbody><tr><th>No</th><th>Nama</th><th>Benar</th><th>Nilai</th></tr>{data.map((d, i) => <tr key={i}><td className="c">{i + 1}</td><td>{d.nama}</td><td className="c">{h.skor[i]}</td><td className="c">{h.nilai[i]}</td></tr>)}</tbody></table>
    <TandaTangan kiri={pejabat('kepsek')} kanan={{ jabatan: 'Guru Mata Pelajaran' }} /></div>)
  return <>
    <Atur aksi={<><Btn onClick={() => setTeks(isi.map((s) => `${s.nama}; `).join('\n'))} disabled={!isi.length}>Isi nama dari kelas</Btn><Btn onClick={contoh}>Coba contoh</Btn><Btn icon="print" kind="primary" onClick={cetak} disabled={!siap}>Cetak analisis</Btn></>}>
      {adaPg.length > 0 && <Field label="Ambil kunci dari naskah"><select value={naskah} onChange={(e) => ambil(e.target.value)}><option value="">Isi sendiri</option>{adaPg.flatMap((x) => Array.from({ length: x.paket }, (_, i) => <option key={`${x.id}${i}`} value={`${x.id}|${i}`}>{x.judul} {bank.namaMapel(x.mapelId)} kelas {x.tingkat}{x.paket > 1 ? ` paket ${namaPaket(i)}` : ''}</option>))}</select></Field>}
      {pilih}
      <Field label="Nama ujian"><input value={judul} onChange={(e) => setJudul(e.target.value)} /></Field>
      <Field label="Kunci jawaban" span={adaPg.length ? 4 : 2}><input className="al-mono" value={kunci} placeholder="ABCDABCDAB" onChange={(e) => setKunci(e.target.value.toUpperCase())} /></Field>
      <Field label="Jawaban siswa, satu baris satu siswa" span={4} hint="Tulis Nama; ABCDE. Tanda - berarti tidak dijawab. Bisa juga ditempel dari Excel dengan dua kolom."><textarea className="al-mono" rows={9} value={teks} placeholder={'Andi; ABCDABCDAB\nBudi; ABCAABCD-B'} onChange={(e) => setTeks(e.target.value)} /></Field>
    </Atur>
    {!siap ? <Empty>Isi kunci dan jawaban minimal dua siswa untuk melihat analisisnya.</Empty> : <>
      <div className="al-angka"><div><b>{data.length}</b>peserta</div><div><b>{Math.round(h.rata / h.butir.length * 100)}</b>rata-rata nilai</div><div><b>{h.butir.filter((b) => b.saran === 'Dipakai').length}</b>soal layak dipakai</div><div><b>{andal}</b>reliabilitas KR-20</div></div>
      <Card title="Hasil tiap soal"><div className="table-wrap"><table className="tbl"><thead>{kepala}</thead><tbody>{baris}</tbody></table></div><p className="muted small">Kesukaran di bawah 0,30 sukar dan di atas 0,70 mudah. Daya beda di bawah 0,20 sebaiknya diganti, di bawah 0,30 diperbaiki. Hasil lebih dapat dipercaya bila pesertanya 30 atau lebih.</p></Card>
      <Card title="Nilai siswa"><div className="table-wrap"><table className="tbl"><thead><tr><th>Nama</th><th>Benar</th><th>Nilai</th></tr></thead><tbody>{data.map((d, i) => <tr key={i}><td>{d.nama}</td><td>{h.skor[i]} dari {h.butir.length}</td><td><b>{h.nilai[i]}</b></td></tr>)}</tbody></table></div></Card>
    </>}
  </>
}

function Hadir() {
  const { r, isi, pilih } = usePilihKelas(), pegawai = useCol('pegawai')
  const [jenis, setJenis] = useState<'pegawai' | 'ortu' | 'siswa' | 'kosong'>('pegawai'), [judul, setJudul] = useState('Rapat Dewan Guru'), [tgl, setTgl] = useState(today()), [waktu, setWaktu] = useState('08.00 - selesai'), [tempat, setTempat] = useState('Ruang Guru'), [n, setN] = useState(25)
  const baris: [string, string][] = jenis === 'pegawai' ? pegawai.filter((p) => p.aktif).sort((a, b) => a.nama.localeCompare(b.nama)).map((p) => [namaPegawai(p), p.jabatan ?? p.jenis])
    : jenis === 'siswa' ? isi.map((s) => [s.nama, s.noInduk]) : jenis === 'ortu' ? isi.map((s) => [s.wali?.nama || s.ayah?.nama || s.ibu?.nama || '', s.nama]) : Array.from({ length: n }, () => ['', ''])
  const kol2 = { pegawai: 'Jabatan', siswa: 'No. Induk', ortu: 'Orang Tua/Wali dari', kosong: 'Instansi / Jabatan' }[jenis], kelas = jenis === 'siswa' || jenis === 'ortu'
  const cetak = () => printDoc(<div className="doc"><KopSurat judul="DAFTAR HADIR" sub={`${judul}${kelas ? ` · Kelas ${r?.nama}` : ''}`} />
    <Isian baris={[['Hari, tanggal', <b>{fmtTanggalHari(tgl)}</b>], ['Waktu', <b>{waktu || '-'}</b>], ['Tempat', <b>{tempat || '-'}</b>]]} />
    <table className="nilai al-hadir"><tbody><tr><th>No</th><th>Nama</th><th>{kol2}</th><th style={{ width: '28%' }}>Tanda Tangan</th></tr>{baris.map(([a, b], i) => <tr key={i}><td className="c">{i + 1}</td><td>{a}</td><td>{b}</td><td className={i % 2 ? 'c' : ''}>{i + 1}.</td></tr>)}</tbody></table>
    <TandaTangan kanan={pejabat('kepsek')} tanggal={tgl} /></div>)
  return <>
    <Atur aksi={<><Btn icon="print" kind="primary" onClick={cetak} disabled={!baris.length}>Cetak daftar hadir</Btn><span className="muted small">{baris.length} baris</span></>}>
      <Field label="Peserta"><select value={jenis} onChange={(e) => setJenis(e.target.value as typeof jenis)}><option value="pegawai">Guru dan karyawan</option><option value="ortu">Orang tua siswa</option><option value="siswa">Siswa satu kelas</option><option value="kosong">Baris kosong (tamu)</option></select></Field>
      {kelas && pilih}
      {jenis === 'kosong' && <Field label="Jumlah baris"><input type="number" min={5} max={200} value={n} onChange={(e) => setN(batas(e.target.value, 5, 200))} /></Field>}
      <Field label="Nama kegiatan" span={2}><input value={judul} onChange={(e) => setJudul(e.target.value)} /></Field>
      <Field label="Tanggal"><input type="date" value={tgl} onChange={(e) => setTgl(e.target.value || today())} /></Field>
      <Field label="Waktu"><input value={waktu} onChange={(e) => setWaktu(e.target.value)} /></Field>
      <Field label="Tempat"><input value={tempat} onChange={(e) => setTempat(e.target.value)} /></Field>
    </Atur>
    {baris.length > 0 && jenis !== 'kosong' ? <Card title="Peserta"><div className="table-wrap"><table className="tbl"><thead><tr><th>No</th><th>Nama</th><th>{kol2}</th></tr></thead><tbody>{baris.map(([a, b], i) => <tr key={i}><td>{i + 1}</td><td>{a || <span className="muted">Belum diisi di data siswa</span>}</td><td>{b}</td></tr>)}</tbody></table></div></Card> : jenis !== 'kosong' && <Empty>Belum ada peserta.</Empty>}
  </>
}

const WARNA: [string, string][] = [['Hijau', '150'], ['Biru', '215'], ['Marun', '350'], ['Ungu', '275'], ['Emas', '40']]
function Piagam() {
  const { isi, pilih } = usePilihKelas(), sekolah = useSekolah(), pegawai = useCol('pegawai')
  const [sumber, setSumber] = useState<'siswa' | 'pegawai' | 'tulis'>('siswa'), [pakai, setPakai] = useState<string[]>([]), [tulis, setTulis] = useState('')
  const [judul, setJudul] = useState('PIAGAM PENGHARGAAN'), [nomor, setNomor] = useState(''), [sebagai, setSebagai] = useState('Juara 1'), [uraian, setUraian] = useState('Lomba Cerdas Cermat Tingkat Sekolah'), [tgl, setTgl] = useState(today()), [warna, setWarna] = useState('150')
  const calon: [string, string][] = sumber === 'siswa' ? isi.map((s) => [s.id, s.nama]) : sumber === 'pegawai' ? pegawai.filter((p) => p.aktif).map((p) => [p.id, namaPegawai(p)]) : []
  const nama = sumber === 'tulis' ? tulis.split('\n').map((x) => x.trim()).filter(Boolean) : calon.filter(([id]) => pakai.includes(id)).map(([, n]) => n)
  const semua = calon.length > 0 && calon.every(([id]) => pakai.includes(id))
  const lembar = (n: string, i: number) => (
    <div key={i} className="doc landscape">
      <div className="al-pg" style={{ '--h': warna } as CSSProperties}><div className="al-pg-isi">
        {sekolah.logo && <img src={sekolah.logo} alt="" />}
        <div className="al-pg-sek">{sekolah.nama}</div><h1>{judul}</h1>{nomor && <div>Nomor: {nomor.replace('{no}', String(i + 1).padStart(3, '0'))}</div>}
        <span className="al-pg-ket">Diberikan kepada</span><div className="al-pg-nama">{n}</div>
        {sebagai && <><span className="al-pg-ket">sebagai</span><div className="al-pg-seb">{sebagai}</div></>}
        <div className="al-pg-ur">{uraian}</div>
        <TandaTangan kanan={pejabat('kepsek')} tanggal={tgl} />
      </div></div>
    </div>)
  return <>
    <Atur aksi={<><Btn icon="print" kind="primary" onClick={() => printDoc(<>{nama.map(lembar)}</>)} disabled={!nama.length}>Pratinjau {nama.length || ''} lembar</Btn><Btn icon="print" onClick={() => printDoc(lembar('................................', 0))}>Lembar kosong</Btn></>}>
      <Field label="Judul"><input list="al-judul" value={judul} onChange={(e) => setJudul(e.target.value)} /></Field>
      <datalist id="al-judul"><option value="PIAGAM PENGHARGAAN" /><option value="SERTIFIKAT" /><option value="PIAGAM KEJUARAAN" /></datalist>
      <Field label="Nomor (opsional)" hint="{no} diganti nomor urut"><input value={nomor} placeholder="{no}/PG/2026" onChange={(e) => setNomor(e.target.value)} /></Field>
      <Field label="Sebagai"><input value={sebagai} onChange={(e) => setSebagai(e.target.value)} /></Field>
      <Field label="Tanggal"><input type="date" value={tgl} onChange={(e) => setTgl(e.target.value || today())} /></Field>
      <Field label="Kegiatan atau alasan" span={3}><input value={uraian} onChange={(e) => setUraian(e.target.value)} /></Field>
      <Field label="Warna"><select value={warna} onChange={(e) => setWarna(e.target.value)}>{WARNA.map(([l, v]) => <option key={v} value={v}>{l}</option>)}</select></Field>
    </Atur>
    <Card title="Penerima" actions={calon.length > 0 && <button className="link" onClick={() => setPakai(semua ? [] : calon.map(([id]) => id))}>{semua ? 'Kosongkan' : 'Pilih semua'}</button>}>
      <div className="form-grid"><Field label="Diambil dari"><select value={sumber} onChange={(e) => { setSumber(e.target.value as typeof sumber); setPakai([]) }}><option value="siswa">Siswa</option><option value="pegawai">Guru dan karyawan</option><option value="tulis">Tulis sendiri</option></select></Field>{sumber === 'siswa' && pilih}</div>
      {sumber === 'tulis' ? <textarea rows={6} value={tulis} aria-label="Nama penerima" placeholder="Satu nama tiap baris" onChange={(e) => setTulis(e.target.value)} /> : <div className="al-chip">{calon.map(([id, n]) => <label key={id} className={pakai.includes(id) ? 'on' : ''}><input type="checkbox" checked={pakai.includes(id)} onChange={(e) => setPakai(e.target.checked ? [...pakai, id] : pakai.filter((x) => x !== id))} />{n}</label>)}</div>}
    </Card>
  </>
}

const PESAN: [string, string][] = [
  ['Undangan rapat orang tua', 'Yth. Bapak/Ibu {ortu}, orang tua/wali dari {nama} ({kelas}).\n\nKami mengundang Bapak/Ibu hadir dalam rapat orang tua siswa pada hari ........, tanggal ........, pukul ........, di sekolah.\n\nTerima kasih.\n{sekolah}'],
  ['Pemberitahuan libur', 'Yth. Bapak/Ibu {ortu}, orang tua/wali dari {nama} ({kelas}).\n\nKegiatan belajar diliburkan pada tanggal ........ sampai ........ dan masuk kembali pada tanggal ........\n\nTerima kasih.\n{sekolah}'],
  ['Panggilan orang tua', 'Yth. Bapak/Ibu {ortu}.\n\nKami mengharapkan kehadiran Bapak/Ibu di sekolah pada tanggal ........ pukul ........ untuk membicarakan perkembangan belajar {nama} ({kelas}).\n\nTerima kasih.\n{sekolah}'],
  ['Pembagian rapor', 'Yth. Bapak/Ibu {ortu}, orang tua/wali dari {nama} ({kelas}).\n\nPembagian rapor dilaksanakan pada tanggal ........ pukul ........ di ruang kelas. Rapor diambil oleh orang tua/wali.\n\nTerima kasih.\n{sekolah}'],
  ['Apresiasi siswa', 'Yth. Bapak/Ibu {ortu}.\n\nKami menyampaikan apresiasi kepada {nama} ({kelas}) atas ........ Semoga menjadi semangat untuk terus berprestasi.\n\nTerima kasih.\n{sekolah}'],
]
function Pesan() {
  const { r, isi, pilih } = usePilihKelas(), sekolah = useSekolah()
  const [t, setT] = useState(PESAN[0][1]), [buka, setBuka] = useState<string[]>([])
  const isiS = (s: Siswa) => isiPesan(t, { nama: s.nama, kelas: r?.nama ?? '', ortu: s.wali?.nama || s.ayah?.nama || s.ibu?.nama || '', sekolah: sekolah.nama }).replace(/Bapak\/Ibu +([,.])/g, 'Bapak/Ibu$1')
  return <>
    <Atur>
      {pilih}
      <Field label="Contoh pesan"><select onChange={(e) => setT(PESAN[Number(e.target.value)][1])}>{PESAN.map(([l], i) => <option key={l} value={i}>{l}</option>)}</select></Field>
      <Field label="Isi pesan" span={4} hint="{nama}, {kelas}, {ortu}, dan {sekolah} diganti otomatis untuk tiap siswa. Lengkapi bagian titik-titik."><textarea rows={9} value={t} onChange={(e) => setT(e.target.value)} /></Field>
    </Atur>
    {!isi.length ? <Kosong /> : <div className="al-dua">
      <Card title="Contoh hasil"><div className="al-wa">{isiS(isi[0])}</div></Card>
      <Card title={`Kirim ke orang tua kelas ${r?.nama}`}><div className="table-wrap"><table className="tbl"><tbody>{isi.map((s) => { const tel = teleponOrtu(s); return (
        <tr key={s.id}><td><b>{s.nama}</b><br /><small className="muted">{tel ?? 'Nomor telepon belum diisi'}</small></td><td className="r"><div className="al-kirim">
          <Btn onClick={() => salin(isiS(s), 'Pesan')}>Salin</Btn>{tel && <a className={`btn ${buka.includes(s.id) ? 'btn-default' : 'btn-primary'}`} href={linkWa(tel, isiS(s))} target="_blank" rel="noreferrer" onClick={() => setBuka([...buka, s.id])}>{buka.includes(s.id) ? 'Buka lagi' : 'WhatsApp'}</a>}</div></td></tr>) })}</tbody></table></div></Card>
    </div>}
  </>
}

function Efektif() {
  const sekolah = useSekolah(), arsip = useCol('arsip'), acara = useMemo(() => daftarAcara(arsip), [arsip])
  const [sem, setSem] = useState<1 | 2>(sekolah.semesterAktif), [sabtu, setSabtu] = useState(false), awal = rentangSemester(sekolah.tahunAjaranAktif, sem)
  const [dari, setDari] = useState(awal[0]), [sampai, setSampai] = useState(awal[1])
  const ganti = (s: 1 | 2) => { setSem(s); const x = rentangSemester(sekolah.tahunAjaranAktif, s); setDari(x[0]); setSampai(x[1]) }
  const h = useMemo(() => (dari && sampai && dari <= sampai ? hariEfektif(dari, sampai, sabtu, acara) : []), [dari, sampai, sabtu, acara])
  const j = (k: 'hari' | 'efektif' | 'libur' | 'pekan') => h.reduce((a, b) => a + b[k], 0)
  const kepala = <tr><th>Bulan</th><th>Hari kalender</th><th>Libur di hari sekolah</th><th>Hari efektif</th><th>Pekan efektif</th><th>Keterangan libur</th></tr>
  const baris = <>{h.map((b) => <tr key={b.bulan}><td>{b.bulan}</td><td className="c">{b.hari}</td><td className="c">{b.libur}</td><td className="c"><b>{b.efektif}</b></td><td className="c">{b.pekan}</td><td>{b.ket.join(', ') || '-'}</td></tr>)}<tr><td><b>Jumlah</b></td><td className="c"><b>{j('hari')}</b></td><td className="c"><b>{j('libur')}</b></td><td className="c"><b>{j('efektif')}</b></td><td className="c"><b>{j('pekan')}</b></td><td /></tr></>
  const cetak = () => printDoc(<div className="doc"><KopSurat judul="PERHITUNGAN HARI DAN PEKAN EFEKTIF" sub={`Semester ${sem} · Tahun Ajaran ${sekolah.tahunAjaranAktif}`} /><Isian baris={[['Rentang', <><b>{fmtTanggal(dari)}</b> sampai <b>{fmtTanggal(sampai)}</b></>], ['Hari sekolah', <b>{sabtu ? '6' : '5'} hari per pekan</b>]]} /><table className="nilai"><tbody>{kepala}{baris}</tbody></table><TandaTangan kanan={pejabat('kepsek')} /></div>)
  return <>
    <Atur aksi={<Btn icon="print" kind="primary" onClick={cetak} disabled={!h.length}>Cetak</Btn>}>
      <Field label="Semester"><select value={sem} onChange={(e) => ganti(Number(e.target.value) as 1 | 2)}><option value={1}>1 (Ganjil)</option><option value={2}>2 (Genap)</option></select></Field>
      <Field label="Dari"><input type="date" value={dari} onChange={(e) => setDari(e.target.value)} /></Field>
      <Field label="Sampai"><input type="date" value={sampai} onChange={(e) => setSampai(e.target.value)} /></Field>
      <Centang v={sabtu} set={setSabtu}>Sekolah masuk hari Sabtu</Centang>
    </Atur>
    {!acara.some((a) => a.libur) && <div className="notice warn">Belum ada hari libur di Kalender Pendidikan, sehingga hasil ini belum dikurangi libur. Isi di Administrasi, bagian Kalender Pendidikan.</div>}
    {!h.length ? <Empty>Periksa kembali tanggal awal dan akhir.</Empty> : <><div className="al-angka"><div><b>{j('efektif')}</b>hari efektif</div><div><b>{j('pekan')}</b>pekan efektif</div><div><b>{j('libur')}</b>hari libur di hari sekolah</div></div><Card title="Rincian per bulan"><div className="table-wrap"><table className="tbl"><thead>{kepala}</thead><tbody>{baris}</tbody></table></div><p className="muted small">Pekan efektif adalah pekan dengan sedikitnya tiga hari belajar.</p></Card></>}
  </>
}

function Usia() {
  const { r, isi, pilih } = usePilihKelas(), ta = useSekolah().tahunAjaranAktif
  const [pada, setPada] = useState(`${ta.slice(0, 4)}-07-01`), [min, setMin] = useState(0)
  const u = isi.map((s) => ({ s, u: s.tanggalLahir ? usiaPada(s.tanggalLahir, pada) : undefined })).sort((a, b) => (b.u?.total ?? -1) - (a.u?.total ?? -1)), ada = u.filter((x) => x.u), rata = ada.length ? Math.round(ada.reduce((a, x) => a + x.u!.total, 0) / ada.length) : 0
  const kurang = min ? ada.filter((x) => x.u!.tahun < min).length : 0, tb = (n: number) => `${Math.floor(n / 12)} th ${n % 12} bl`
  const kepala = <tr><th>No</th><th>Nama</th><th>L/P</th><th>Tanggal lahir</th><th>Usia</th></tr>
  const baris = u.map(({ s, u: x }, i) => <tr key={s.id}><td className="c">{i + 1}</td><td>{s.nama}</td><td className="c">{s.jk}</td><td>{s.tanggalLahir ? fmtTanggal(s.tanggalLahir) : 'Belum diisi'}</td><td className="nowrap">{x ? tb(x.total) : '-'}{!!min && x && x.tahun < min && <> <span className="pill warn">di bawah {min} th</span></>}</td></tr>)
  const cetak = () => printDoc(<div className="doc"><KopSurat judul="DAFTAR USIA PESERTA DIDIK" sub={`Kelas ${r?.nama} · dihitung per ${fmtTanggal(pada)}`} /><table className="nilai al-rapat"><tbody>{kepala}{baris}</tbody></table><TandaTangan kanan={pejabat('kepsek')} /></div>)
  return <>
    <Atur aksi={<Btn icon="print" kind="primary" onClick={cetak} disabled={!isi.length}>Cetak</Btn>}>
      {pilih}
      <Field label="Dihitung per tanggal"><input type="date" value={pada} onChange={(e) => setPada(e.target.value || today())} /></Field>
      <Field label="Tandai usia di bawah (tahun)" hint="Isi 0 untuk tidak menandai"><input type="number" min={0} max={25} value={min} onChange={(e) => setMin(batas(e.target.value, 0, 25))} /></Field>
    </Atur>
    {!isi.length ? <Kosong /> : <><div className="al-angka"><div><b>{ada.length ? tb(ada[ada.length - 1].u!.total) : '-'}</b>termuda</div><div><b>{ada.length ? tb(rata) : '-'}</b>rata-rata</div><div><b>{ada.length ? tb(ada[0].u!.total) : '-'}</b>tertua</div><div><b>{min ? kurang : isi.length - ada.length}</b>{min ? `di bawah ${min} tahun` : 'tanpa tanggal lahir'}</div></div><Card title={`Usia siswa ${r?.nama}`}><div className="table-wrap"><table className="tbl"><thead>{kepala}</thead><tbody>{baris}</tbody></table></div></Card></>}
  </>
}

function bunyi() {
  try { const c = new AudioContext(); [0, 0.5, 1].forEach((t) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = 0.2; o.connect(g).connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + 0.3) }); setTimeout(() => c.close(), 2000) } catch { /* perangkat tanpa suara */ }
}
function Timer() {
  const [judul, setJudul] = useState('Ujian Matematika'), [menit, setMenit] = useState(90), [sisa, setSisa] = useState(90 * 60), [akhir, setAkhir] = useState(0), [layar, setLayar] = useState(false), [, detak] = useState(0), kotak = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!akhir) { if (!layar) return; const i = setInterval(() => detak((x) => x + 1), 1000); return () => clearInterval(i) }
    const f = () => { const s = Math.max(0, Math.ceil((akhir - Date.now()) / 1000)); setSisa(s); if (!s) { setAkhir(0); bunyi() } }
    f(); const i = setInterval(f, 250); return () => clearInterval(i)
  }, [akhir, layar])
  useEffect(() => {
    if (!layar) return
    kotak.current?.focus(); kotak.current?.requestFullscreen?.().catch(() => {})
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setLayar(false) }, g = () => { if (!document.fullscreenElement) setLayar(false) }
    addEventListener('keydown', f); document.addEventListener('fullscreenchange', g)
    return () => { removeEventListener('keydown', f); document.removeEventListener('fullscreenchange', g); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }
  }, [layar])
  const total = menit * 60, dd = (n: number) => String(n).padStart(2, '0'), jamnya = `${dd(Math.floor(sisa / 3600))}:${dd(Math.floor(sisa / 60) % 60)}:${dd(sisa % 60)}`
  const jamDinding = (t: number) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  const tombol = <><Btn kind="primary" onClick={() => setAkhir(akhir ? 0 : Date.now() + sisa * 1000)} disabled={!sisa}>{akhir ? 'Jeda' : sisa < total && sisa ? 'Lanjutkan' : 'Mulai'}</Btn><Btn onClick={() => { setAkhir(0); setSisa(total) }}>Atur ulang</Btn><Btn onClick={() => akhir ? setAkhir(akhir + 300000) : setSisa(sisa + 300)}>Tambah 5 menit</Btn></>
  return <>
    <Atur aksi={<>{[45, 60, 90, 120].map((m) => <Btn key={m} disabled={!!akhir} onClick={() => { setMenit(m); setSisa(m * 60) }}>{m} menit</Btn>)}</>}>
      <Field label="Judul di layar" span={2}><input value={judul} onChange={(e) => setJudul(e.target.value)} /></Field>
      <Field label="Lama (menit)"><input type="number" min={1} max={600} value={menit} disabled={!!akhir} onChange={(e) => { const m = batas(e.target.value, 1, 600); setMenit(m); setSisa(m * 60) }} /></Field>
    </Atur>
    <div ref={kotak} tabIndex={-1} className={`al-timer${layar ? ' penuh' : ''}${!sisa ? ' habis' : sisa <= 300 ? ' akhir' : ''}`}>
      <h3>{judul}</h3><div className="al-jam" role="timer">{jamnya}</div>
      <div className="al-lari"><i style={{ width: `${Math.min(100, (sisa / total) * 100)}%` }} /></div>
      <p>{!sisa ? 'Waktu habis. Kumpulkan pekerjaan.' : akhir ? `Selesai pukul ${jamDinding(akhir)}` : 'Belum berjalan'}{layar && ` · Sekarang ${jamDinding(Date.now())}`}</p>
      <div className="al-aksi">{tombol}<Btn onClick={() => setLayar(!layar)}>{layar ? 'Keluar layar penuh' : 'Layar penuh'}</Btn></div>
    </div>
  </>
}

const ALAT: { id: string; nama: string; ket: string; ikon: string; h: number; grup: string; hak?: () => boolean; isi: () => ReactNode }[] = [
  { id: 'kelompok', nama: 'Kelompok dan Undian', ket: 'Bagi kelompok seimbang dan undi nama siswa', ikon: 'alKelompok', h: 152, grup: 'Di kelas', isi: () => <Kelompok /> },
  { id: 'denah', nama: 'Denah Duduk dan Piket', ket: 'Susun tempat duduk dan jadwal piket kelas', ikon: 'alDenah', h: 195, grup: 'Di kelas', isi: () => <Denah /> },
  { id: 'timer', nama: 'Timer Ujian', ket: 'Hitung mundur besar untuk layar proyektor', ikon: 'alTimer', h: 12, grup: 'Di kelas', isi: () => <Timer /> },
  { id: 'skor', nama: 'Papan Skor', ket: 'Skor kelompok untuk kuis dan permainan', ikon: 'alSkor', h: 48, grup: 'Di kelas', isi: () => <PapanSkor /> },
  { id: 'blanko', nama: 'Blanko Daftar Kelas', ket: 'Daftar nama dengan kolom kosong siap isi', ikon: 'alBlanko', h: 225, grup: 'Di kelas', isi: () => <Blanko /> },
  { id: 'ujian', nama: 'Peserta Ujian', ket: 'Nomor, ruang, daftar hadir, kartu, label meja', ikon: 'alUjian', h: 262, grup: 'Ujian dan penilaian', isi: () => <Ujian /> },
  { id: 'ljk', nama: 'Lembar Jawaban', ket: 'Lembar pilihan ganda dengan nama siswa', ikon: 'alLjk', h: 340, grup: 'Ujian dan penilaian', isi: () => <Ljk /> },
  { id: 'konversi', nama: 'Konversi Skor ke Nilai', ket: 'Tabel jumlah benar menjadi nilai 0 sampai 100', ikon: 'alKonversi', h: 20, grup: 'Ujian dan penilaian', isi: () => <Konversi /> },
  { id: 'butir', nama: 'Analisis Butir Soal', ket: 'Kesukaran, daya beda, pengecoh, reliabilitas', ikon: 'alButir', h: 215, grup: 'Ujian dan penilaian', isi: () => <Butir /> },
  { id: 'kaldik', nama: 'Kalender Pendidikan', ket: 'Hari libur nasional dan agenda sekolah setahun', ikon: 'alKaldik', h: 0, grup: 'Kalender', isi: () => <KalenderPendidikan /> },
  { id: 'efektif', nama: 'Hari dan Pekan Efektif', ket: 'Dihitung dari Kalender Pendidikan', ikon: 'alEfektif', h: 92, grup: 'Kalender', isi: () => <Efektif /> },
  { id: 'bulanan', nama: 'Laporan Bulanan Sekolah', ket: 'Kehadiran, keuangan, dan akademik sebulan', ikon: 'rapor', h: 152, grup: 'Tata usaha', hak: bolehBulanan, isi: () => <LaporanBulanan /> },
  { id: 'hadir', nama: 'Daftar Hadir Kegiatan', ket: 'Rapat, orang tua, siswa, atau tamu', ikon: 'alHadir', h: 178, grup: 'Tata usaha', isi: () => <Hadir /> },
  { id: 'piagam', nama: 'Piagam dan Sertifikat', ket: 'Buat banyak lembar sekaligus', ikon: 'alPiagam', h: 40, grup: 'Tata usaha', isi: () => <Piagam /> },
  { id: 'pesan', nama: 'Pesan Orang Tua', ket: 'Pesan WhatsApp dengan nama tiap siswa', ikon: 'alPesan', h: 140, grup: 'Tata usaha', hak: () => boleh('siswa'), isi: () => <Pesan /> },
  { id: 'usia', nama: 'Hitung Usia Siswa', ket: 'Usia per tanggal tertentu, misalnya 1 Juli', ikon: 'alUsia', h: 325, grup: 'Tata usaha', hak: () => boleh('siswa'), isi: () => <Usia /> },
  { id: 'rekap', nama: 'Rekap Siswa', ket: 'Jumlah per kelas, jenis kelamin, agama, usia', ikon: 'alRekap', h: 165, grup: 'Tata usaha', hak: () => boleh('siswa'), isi: () => <Rekap /> },
  { id: 'beban', nama: 'Beban Mengajar Guru', ket: 'Jam pelajaran tiap guru dan batas 24 JP', ikon: 'alBeban', h: 205, grup: 'Tata usaha', hak: () => boleh('pegawai') || boleh('rombel'), isi: () => <Beban /> },
  { id: 'nama', nama: 'Label Nama dan Undangan', ket: 'Label siswa atau undangan orang tua', ikon: 'alNama', h: 300, grup: 'Tata usaha', isi: () => <LabelNama /> },
  { id: 'buku', nama: 'Label Buku', ket: 'Label inventaris dan punggung buku', ikon: 'alLabel', h: 28, grup: 'Tata usaha', hak: () => boleh('perpus') || bolehBidang('sarpras'), isi: () => <LabelBuku /> },
  { id: 'qr', nama: 'Pembuat Kode QR', ket: 'Untuk tautan, teks, atau Wi-Fi sekolah', ikon: 'alQr', h: 240, grup: 'Tata usaha', isi: () => <QrCode /> },
  { id: 'bilang', nama: 'Terbilang', ket: 'Angka dan tanggal menjadi kata', ikon: 'alBilang', h: 110, grup: 'Tata usaha', isi: () => <Terbilang /> },
]
export default function Alat() {
  const [id, setId] = useTab<string>('alat', ''), daftar = ALAT.filter((a) => !a.hak || a.hak()), a = daftar.find((x) => x.id === id)
  if (a) return <div className="al">
    <PageHead title={a.nama} sub={a.ket}>
      <select aria-label="Pindah ke alat lain" value={id} onChange={(e) => setId(e.target.value)}>{daftar.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select>
      <Btn onClick={() => setId('')}>Semua alat</Btn>
    </PageHead>
    {a.isi()}
  </div>
  return <div className="al">
    <PageHead title="Alat Bantu" sub={`${daftar.length} alat siap pakai untuk kelas, ujian, dan tata usaha`} />
    {[...new Set(daftar.map((x) => x.grup))].map((g) => <section key={g}><h3 className="al-grup">{g}</h3><div className="al-menu">{daftar.filter((x) => x.grup === g).map((x) => (
      <button key={x.id} type="button" style={{ '--h': x.h } as CSSProperties} onClick={() => setId(x.id)}><span><Icon name={x.ikon} size={24} /></span><b>{x.nama}</b><small>{x.ket}</small></button>))}</div></section>)}
  </div>
}
