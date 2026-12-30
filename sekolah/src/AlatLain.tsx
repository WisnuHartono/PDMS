// Alat Bantu tambahan: papan skor, blanko, lembar jawaban, konversi nilai, rekap, beban mengajar, label, QR, dan terbilang.
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Atur, Centang, Kosong, batas, potong, salin, useKelas, usePilihKelas } from './AlatDasar'
import { nilaiSkor, tabelRekap, tanggalKata } from './alat'
import { useBankSoal, soalNaskah, titipan } from './bankSoal'
import { qrUrl } from './barcode'
import { terbilang } from './keuangan'
import { KopSurat, TandaTangan, pejabat } from './print'
import { useCol, useSekolah } from './store'
import { Btn, Card, Empty, Field, printDoc } from './ui'
import { download, fmtTanggal, namaPegawai, toCsv, today } from './util'

const kapital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function PapanSkor() {
  const [n, setN] = useState(4), [langkah, setLangkah] = useState(10), [regu, setRegu] = useState(() => Array.from({ length: 10 }, (_, i) => ({ nama: `Kelompok ${i + 1}`, skor: 0 })))
  const ubah = (i: number, p: Partial<{ nama: string; skor: number }>) => setRegu((r) => r.map((x, j) => (j === i ? { ...x, ...p } : x)))
  const main = regu.slice(0, n), puncak = Math.max(...main.map((r) => r.skor))
  return <>
    <Atur aksi={<Btn onClick={() => setRegu((r) => r.map((x) => ({ ...x, skor: 0 })))}>Mulai dari nol</Btn>}>
      <Field label="Jumlah kelompok"><input type="number" min={2} max={10} value={n} onChange={(e) => setN(batas(e.target.value, 2, 10))} /></Field>
      <Field label="Poin tiap klik"><input type="number" min={1} max={100} value={langkah} onChange={(e) => setLangkah(batas(e.target.value, 1, 100))} /></Field>
    </Atur>
    <div className="al-skor">{main.map((r, i) => <section key={i} className={puncak > 0 && r.skor === puncak ? 'unggul' : ''} style={{ '--h': (i * 47 + 150) % 360 } as CSSProperties}>
      <input aria-label={`Nama kelompok ${i + 1}`} value={r.nama} maxLength={24} onChange={(e) => ubah(i, { nama: e.target.value })} /><output>{r.skor}</output>
      <div><button type="button" aria-label={`Kurangi skor ${r.nama}`} onClick={() => ubah(i, { skor: r.skor - langkah })}>−{langkah}</button><button type="button" aria-label={`Tambah skor ${r.nama}`} onClick={() => ubah(i, { skor: r.skor + langkah })}>+{langkah}</button></div></section>)}</div>
    <p className="muted small">Skor tidak disimpan setelah alat ini ditutup.</p>
  </>
}

export function Blanko() {
  const { r, isi, pilih } = usePilihKelas()
  const [judul, setJudul] = useState('Daftar Nilai'), [kolom, setKolom] = useState('Tugas 1, Tugas 2, Tugas 3, Ulangan, Keterangan'), [nis, setNis] = useState(true), [mendatar, setMendatar] = useState(false)
  const k = kolom.split(',').map((x) => x.trim()).slice(0, 31)
  const cetak = () => printDoc(<div className={`doc${mendatar ? ' landscape' : ''}`}><KopSurat judul={judul.toUpperCase()} sub={`Kelas ${r?.nama}`} />
    <table className="nilai al-rapat"><tbody><tr><th>No</th>{nis && <th>NIPD</th>}<th>Nama</th><th>L/P</th>{k.map((x, i) => <th key={i}>{x}</th>)}</tr>{isi.map((s, i) => <tr key={s.id}><td className="c">{i + 1}</td>{nis && <td>{s.noInduk}</td>}<td>{s.nama}</td><td className="c">{s.jk}</td>{k.map((_, j) => <td key={j} style={{ minWidth: '7mm' }} />)}</tr>)}</tbody></table>
    <TandaTangan kanan={{ jabatan: 'Guru' }} /></div>)
  return <>
    <Atur aksi={<><Btn icon="print" kind="primary" disabled={!isi.length} onClick={cetak}>Cetak blanko</Btn><Btn onClick={() => setKolom(Array.from({ length: 31 }, (_, i) => i + 1).join(', '))}>Kolom tanggal 1 sampai 31</Btn></>}>
      {pilih}<Field label="Judul"><input value={judul} onChange={(e) => setJudul(e.target.value)} /></Field>
      <Field label="Nama kolom" span={2} hint="Pisahkan dengan koma"><input value={kolom} onChange={(e) => setKolom(e.target.value)} /></Field>
      <Centang v={nis} set={setNis}>Tampilkan NIPD</Centang><Centang v={mendatar} set={setMendatar}>Kertas mendatar</Centang>
    </Atur>
    {!isi.length ? <Kosong /> : <Card title={`${judul} ${r?.nama}`}><div className="table-wrap"><table className="tbl"><thead><tr><th>No</th>{nis && <th>NIPD</th>}<th>Nama</th>{k.map((x, i) => <th key={i}>{x}</th>)}</tr></thead><tbody>{isi.map((s, i) => <tr key={s.id}><td>{i + 1}</td>{nis && <td>{s.noInduk}</td>}<td className="nowrap">{s.nama}</td>{k.map((_, j) => <td key={j} />)}</tr>)}</tbody></table></div></Card>}
  </>
}

export function Ljk() {
  const { r, isi, pilih } = usePilihKelas(), sekolah = useSekolah()
  const [nama, setNama] = useState('Sumatif Akhir Semester'), [mapel, setMapel] = useState(''), [n, setN] = useState(40), [opsi, setOpsi] = useState(4), [esai, setEsai] = useState(0), [pakai, setPakai] = useState(true)
  const bank = useBankSoal(), [naskah, setNaskah] = useState(titipan.naskah), dari = bank.naskah.find((x) => x.id === naskah)
  const ambil = (id: string) => {
    setNaskah(id); titipan.naskah = ''
    const x = bank.naskah.find((q) => q.id === id); if (!x) return
    const q = soalNaskah(x, bank.soal), pg = q.filter((y) => y.bentuk === 'pg')
    setNama(x.judul); setMapel(bank.namaMapel(x.mapelId)); setN(pg.length); setOpsi(Math.max(3, ...pg.map((y) => y.opsi.length))); setEsai(q.length - pg.length)
  }
  useEffect(() => { if (titipan.naskah) ambil(titipan.naskah) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const kolom = n > 30 ? 4 : n > 15 ? 3 : 2, per = Math.ceil(n / kolom)
  const lembar = (s?: { nama: string; noInduk?: string }) => <>
    <KopSurat judul="LEMBAR JAWABAN" sub={`${nama} · Tahun Ajaran ${sekolah.tahunAjaranAktif}`} />
    <table className="al-ident"><tbody><tr><td>Nama</td><td>: {s?.nama ?? '.'.repeat(44)}</td><td>Mata pelajaran</td><td>: {mapel || '.'.repeat(30)}</td></tr><tr><td>Kelas / NIPD</td><td>: {s ? `${r?.nama} / ${s.noInduk ?? '-'}` : '.'.repeat(44)}</td><td>{dari && dari.paket > 1 ? 'Paket soal' : 'Tanggal'}</td><td>: {'.'.repeat(30)}</td></tr></tbody></table>
    {n > 0 && <p className="small">Hitamkan satu bulatan untuk tiap nomor. Bila salah, hapus sampai bersih lalu hitamkan jawaban yang benar.</p>}
    {n > 0 && <div className="al-ljk">{Array.from({ length: kolom }, (_, k) => <div key={k}>{Array.from({ length: Math.max(0, Math.min(per, n - k * per)) }, (_, i) => <p key={i}><b>{k * per + i + 1}</b>{'ABCDE'.slice(0, opsi).split('').map((h) => <i key={h}>{h}</i>)}</p>)}</div>)}</div>}
    {esai > 0 && <><h4>{dari ? 'Jawaban tertulis' : 'Uraian'}</h4>{Array.from({ length: esai }, (_, i) => <div key={i} className="al-esai">{(dari ? n : 0) + i + 1}.<span /><span /><span /></div>)}</>}
    <table className="al-ident al-hasil"><tbody><tr><td>Benar</td><td>Salah</td><td>Nilai</td><td>Paraf guru</td></tr></tbody></table>
  </>
  const cetak = () => printDoc(<div className="doc">{pakai && isi.length ? isi.map((s, i) => <div key={s.id} className={i ? 'hal-baru' : ''}>{lembar(s)}</div>) : lembar()}</div>)
  return <>
    <Atur aksi={<Btn icon="print" kind="primary" onClick={cetak}>{pakai && isi.length ? `Cetak ${isi.length} lembar` : 'Cetak lembar kosong'}</Btn>}>
      {bank.naskah.length > 0 && <Field label="Ambil dari naskah ujian"><select value={dari?.id ?? ''} onChange={(e) => ambil(e.target.value)}><option value="">Isi sendiri</option>{bank.naskah.map((x) => <option key={x.id} value={x.id}>{x.judul} {bank.namaMapel(x.mapelId)} kelas {x.tingkat}</option>)}</select></Field>}
      {pilih}<Field label="Nama kegiatan"><input value={nama} onChange={(e) => setNama(e.target.value)} /></Field><Field label="Mata pelajaran"><input value={mapel} placeholder="Boleh dikosongkan" onChange={(e) => setMapel(e.target.value)} /></Field>
      <Field label="Jumlah soal pilihan ganda"><input type="number" min={0} max={60} value={n} onChange={(e) => setN(batas(e.target.value, 0, 60))} /></Field>
      <Field label="Pilihan jawaban"><select value={opsi} onChange={(e) => setOpsi(Number(e.target.value))}><option value={3}>A sampai C</option><option value={4}>A sampai D</option><option value={5}>A sampai E</option></select></Field>
      <Field label={dari ? 'Soal yang dijawab tertulis' : 'Soal uraian'}><input type="number" min={0} max={20} value={esai} onChange={(e) => setEsai(batas(e.target.value, 0, 20))} /></Field>
      <Centang v={pakai} set={setPakai}>Isi nama siswa otomatis</Centang>
    </Atur>
    <Card title="Contoh isian"><div className="al-ljk al-ljk-layar">{Array.from({ length: Math.min(n, 12) }, (_, i) => <p key={i}><b>{i + 1}</b>{'ABCDE'.slice(0, opsi).split('').map((h) => <i key={h}>{h}</i>)}</p>)}</div><p className="muted small">Lembar ini diperiksa dengan tangan. Hasilnya bisa dianalisis di alat Analisis Butir Soal.</p></Card>
  </>
}

export function Konversi() {
  const [n, setN] = useState(40), [salah, setSalah] = useState(0), [kktp, setKktp] = useState(75)
  const baris = Array.from({ length: n + 1 }, (_, i) => ({ benar: n - i, nilai: nilaiSkor(n - i, n, salah) })), kolom = 4, per = Math.ceil(baris.length / kolom)
  const lulus = baris.filter((b) => b.nilai >= kktp).pop()
  const tabel = (kelas: string) => <div className="al-konversi">{potong(baris, per).map((g, i) => <table key={i} className={kelas}><thead><tr><th>Benar</th><th>Nilai</th></tr></thead><tbody>{g.map((b) => <tr key={b.benar} className={b.nilai >= kktp ? 'lulus' : ''}><td className="c">{b.benar}</td><td className="c">{b.nilai.toLocaleString('id-ID')}</td></tr>)}</tbody></table>)}</div>
  return <>
    <Atur aksi={<Btn icon="print" kind="primary" onClick={() => printDoc(<div className="doc"><KopSurat judul="TABEL KONVERSI NILAI" sub={`${n} soal${salah ? ` · jawaban salah dikurangi ${salah.toLocaleString('id-ID')}` : ''} · batas tuntas ${kktp}`} />{tabel('nilai al-rapat')}</div>)}>Cetak tabel</Btn>}>
      <Field label="Jumlah soal"><input type="number" min={1} max={120} value={n} onChange={(e) => setN(batas(e.target.value, 1, 120))} /></Field>
      <Field label="Pengurangan jawaban salah"><select value={salah} onChange={(e) => setSalah(Number(e.target.value))}><option value={0}>Tidak ada</option><option value={0.25}>0,25 tiap soal</option><option value={0.5}>0,5 tiap soal</option></select></Field>
      <Field label="Batas tuntas"><input type="number" min={0} max={100} value={kktp} onChange={(e) => setKktp(batas(e.target.value, 0, 100))} /></Field>
    </Atur>
    <Card title={lulus ? `Tuntas mulai ${lulus.benar} jawaban benar` : 'Tabel nilai'}>{tabel('tbl')}{salah > 0 && <p className="muted small">Dihitung dengan anggapan semua soal dijawab.</p>}</Card>
  </>
}

export function Rekap() {
  const { kelas, anggota } = useKelas(), [per, setPer] = useState<'agama' | 'usia'>('agama')
  const t = useMemo(() => tabelRekap(kelas.map((r) => ({ nama: r.nama, siswa: anggota(r) })), per, today()), [kelas, anggota, per])
  const kepala = ['Kelas', 'L', 'P', 'Jumlah', ...t.kolom], isi = [...t.baris, t.total].map((b) => [b.nama, b.l, b.p, b.l + b.p, ...t.kolom.map((k) => b.isi[k] ?? 0)])
  const tabel = (c: string) => <table className={c}><thead><tr>{kepala.map((k) => <th key={k} className={k === 'Kelas' ? '' : 'c'}>{k}</th>)}</tr></thead><tbody>{isi.map((b, i) => <tr key={i}>{b.map((v, j) => <td key={j} className={j ? 'c' : ''}>{i === isi.length - 1 ? <b>{v}</b> : v}</td>)}</tr>)}</tbody></table>
  if (!kelas.length) return <Empty>Belum ada kelas di tahun ajaran ini.</Empty>
  return <>
    <Atur aksi={<><Btn icon="print" kind="primary" onClick={() => printDoc(<div className="doc landscape"><KopSurat judul="REKAPITULASI PESERTA DIDIK" sub={`Per ${fmtTanggal(today())}`} />{tabel('nilai al-rapat')}<TandaTangan kanan={pejabat('kepsek')} /></div>)}>Cetak</Btn><Btn icon="download" onClick={() => download('rekap-siswa.csv', toCsv([kepala, ...isi]), 'text/csv')}>Unduh CSV</Btn></>}>
      <Field label="Rincian menurut"><select value={per} onChange={(e) => setPer(e.target.value as typeof per)}><option value="agama">Agama</option><option value="usia">Usia hari ini</option></select></Field></Atur>
    <div className="al-angka"><div><b>{t.total.l + t.total.p}</b>siswa</div><div><b>{t.total.l}</b>laki-laki</div><div><b>{t.total.p}</b>perempuan</div><div><b>{kelas.length}</b>kelas</div></div>
    <Card title="Rekap per kelas"><div className="table-wrap">{tabel('tbl')}</div></Card>
  </>
}

export function Beban() {
  const { kelas } = useKelas(), pegawai = useCol('pegawai'), mapel = useCol('mapel')
  const guru = useMemo(() => {
    const m = new Map<string, { jp: number; ajar: string[]; wali: string }>()
    const ambil = (id: string) => { const g = m.get(id) ?? { jp: 0, ajar: [], wali: '' }; m.set(id, g); return g }
    for (const r of kelas) {
      if (r.waliKelasId) ambil(r.waliKelasId).wali += `${ambil(r.waliKelasId).wali && ', '}${r.nama}`
      for (const p of r.pembelajaran ?? []) if (p.guruId) { const g = ambil(p.guruId); g.jp += Number(p.jp) || 0; g.ajar.push(`${mapel.find((x) => x.id === p.mapelId)?.nama ?? 'Mapel'} ${r.nama} (${p.jp})`) }
    }
    return [...m].flatMap(([id, g]) => { const p = pegawai.find((x) => x.id === id); return p ? [{ id, nama: namaPegawai(p), ...g }] : [] }).sort((a, b) => a.nama.localeCompare(b.nama, 'id'))
  }, [kelas, pegawai, mapel])
  const kurang = guru.filter((g) => g.jp < 24).length, tanpa = kelas.reduce((a, r) => a + (r.pembelajaran ?? []).filter((p) => !p.guruId).length, 0)
  if (!guru.length) return <Empty>Belum ada pembagian mengajar. Isi guru dan jam pelajaran di menu Rombongan Belajar.</Empty>
  return <>
    <div className="al-angka"><div><b>{guru.length}</b>guru mengajar</div><div><b>{guru.reduce((a, g) => a + g.jp, 0)} JP</b>total tiap pekan</div><div><b>{kurang}</b>guru di bawah 24 JP</div><div><b>{tanpa}</b>pelajaran belum ada gurunya</div></div>
    <Card title="Jam mengajar tiap guru" actions={<Btn icon="print" kind="primary" onClick={() => printDoc(<div className="doc landscape"><KopSurat judul="PEMBAGIAN BEBAN MENGAJAR GURU" sub="Jam pelajaran tatap muka tiap pekan" /><table className="nilai al-rapat"><tbody><tr><th>No</th><th>Nama guru</th><th>Wali kelas</th><th>Mengajar (JP)</th><th>Jumlah JP</th></tr>{guru.map((g, i) => <tr key={g.id}><td className="c">{i + 1}</td><td>{g.nama}</td><td>{g.wali}</td><td>{g.ajar.join(', ')}</td><td className="c"><b>{g.jp}</b></td></tr>)}</tbody></table><TandaTangan kanan={pejabat('kepsek')} /></div>)}>Cetak</Btn>}>
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Guru</th><th>Wali kelas</th><th>Mengajar</th><th className="r">JP</th></tr></thead><tbody>{guru.map((g) => <tr key={g.id}><td><b>{g.nama}</b></td><td>{g.wali}</td><td>{g.ajar.join(', ')}</td><td className="r"><span className={`pill ${g.jp < 24 ? 'warn' : 'ok'}`}>{g.jp}</span></td></tr>)}</tbody></table></div>
      <p className="muted small">Yang dihitung hanya jam tatap muka. Tugas tambahan seperti wali kelas atau wakil kepala sekolah belum disetarakan menjadi JP.</p></Card>
  </>
}

export function LabelNama() {
  const { r, isi, pilih } = usePilihKelas()
  const [jenis, setJenis] = useState<'siswa' | 'ortu'>('ortu'), [kolom, setKolom] = useState(2)
  const [awal, setAwal] = useState('Kepada Yth. Bapak/Ibu orang tua/wali dari')
  const kotak = (s: { id: string; nama: string; noInduk?: string }) => jenis === 'ortu' ? <><span>{awal}</span><strong>{s.nama}</strong><span>Kelas {r?.nama}</span><span>di tempat</span></> : <><strong>{s.nama}</strong><span>Kelas {r?.nama}{s.noInduk && ` · NIPD ${s.noInduk}`}</span></>
  const cetak = () => printDoc(<div className="doc"><table className="al-kotak al-label al-nama"><tbody>{potong(isi, kolom).map((b, i) => <tr key={i}>{b.map((s) => <td key={s.id} style={{ width: `${100 / kolom}%` }}>{kotak(s)}</td>)}{Array.from({ length: kolom - b.length }, (_, j) => <td key={j} className="tanpa" />)}</tr>)}</tbody></table></div>)
  return <>
    <Atur aksi={<Btn icon="print" kind="primary" disabled={!isi.length} onClick={cetak}>Cetak {isi.length} label</Btn>}>
      {pilih}<Field label="Jenis label"><select value={jenis} onChange={(e) => setJenis(e.target.value as typeof jenis)}><option value="ortu">Undangan orang tua</option><option value="siswa">Nama siswa</option></select></Field>
      <Field label="Label tiap baris"><select value={kolom} onChange={(e) => setKolom(Number(e.target.value))}><option value={2}>2</option><option value={3}>3</option></select></Field>
      {jenis === 'ortu' && <Field label="Kalimat sapaan" span={2}><input value={awal} onChange={(e) => setAwal(e.target.value)} /></Field>}
    </Atur>
    {!isi.length ? <Kosong /> : <Card title="Contoh"><div className="al-contoh">{isi.slice(0, 4).map((s) => <div key={s.id}>{kotak(s)}</div>)}</div></Card>}
  </>
}

export function QrCode() {
  const sekolah = useSekolah()
  const [jenis, setJenis] = useState<'teks' | 'wifi'>('teks'), [teks, setTeks] = useState(''), [wifi, setWifi] = useState({ nama: '', sandi: '' }), [judul, setJudul] = useState(''), [url, setUrl] = useState('')
  const aman = (s: string) => s.replace(/([\\;,:"])/g, '\\$1')
  const isi = jenis === 'teks' ? teks.trim() : wifi.nama && `WIFI:T:${wifi.sandi ? 'WPA' : 'nopass'};S:${aman(wifi.nama)};${wifi.sandi ? `P:${aman(wifi.sandi)};` : ''};`
  useEffect(() => { let batal = false; if (!isi) setUrl(''); else qrUrl(isi, 900).then((u) => { if (!batal) setUrl(u) }, () => { if (!batal) setUrl('') }); return () => { batal = true } }, [isi])
  const unduh = () => { const b = atob(url.split(',')[1]); download('kode-qr.png', new Blob([Uint8Array.from(b, (c) => c.charCodeAt(0))], { type: 'image/png' })) }
  return <div className="al-dua">
    <Atur><Field label="Isi kode" span={2}><select value={jenis} onChange={(e) => setJenis(e.target.value as typeof jenis)}><option value="teks">Tautan atau teks</option><option value="wifi">Wi-Fi sekolah</option></select></Field>
      {jenis === 'teks' ? <Field label="Tautan atau teks" span={4}><textarea rows={4} maxLength={1200} value={teks} placeholder="https://" onChange={(e) => setTeks(e.target.value)} /></Field> : <><Field label="Nama Wi-Fi" span={2}><input value={wifi.nama} onChange={(e) => setWifi({ ...wifi, nama: e.target.value })} /></Field><Field label="Kata sandi Wi-Fi" span={2}><input value={wifi.sandi} autoComplete="off" onChange={(e) => setWifi({ ...wifi, sandi: e.target.value })} /></Field></>}
      <Field label="Judul pada cetakan" span={4}><input value={judul} placeholder="mis. Pindai untuk mengisi daftar hadir" onChange={(e) => setJudul(e.target.value)} /></Field></Atur>
    <Card title="Kode QR">{url ? <div className="al-qr"><img src={url} alt="Kode QR" /><div className="al-aksi"><Btn icon="print" kind="primary" onClick={() => printDoc(<div className="doc al-poster">{sekolah.logo && <img className="al-poster-logo" src={sekolah.logo} alt="" />}<h2>{sekolah.nama}</h2><img src={url} alt="Kode QR" /><h1>{judul || 'Pindai kode ini'}</h1></div>)}>Cetak poster</Btn><Btn icon="download" onClick={unduh}>Unduh gambar</Btn></div></div> : <Empty>{isi ? 'Teks terlalu panjang untuk satu kode QR.' : 'Isi tautan, teks, atau Wi-Fi untuk membuat kode.'}</Empty>}</Card>
  </div>
}

export function Terbilang() {
  const [n, setN] = useState('1250000'), [tgl, setTgl] = useState(today())
  const angka = Number(n.replace(/\D/g, '')), kata = n && angka <= 999_999_999_999 ? kapital(terbilang(angka)) || 'Nol' : '', tk = tanggalKata(tgl)
  const hasil = (l: string, v: string) => v && <div className="al-kata"><small>{l}</small><p>{v}</p><Btn onClick={() => salin(v)}>Salin</Btn></div>
  return <div className="al-dua al-bagi">
    <Card title="Angka menjadi kata"><Field label="Angka"><input inputMode="numeric" value={n && angka.toLocaleString('id-ID')} onChange={(e) => setN(e.target.value.replace(/\D/g, '').slice(0, 12))} /></Field>{hasil('Bilangan', kata)}{hasil('Rupiah', kata && `${kata} rupiah`)}</Card>
    <Card title="Tanggal menjadi kata"><Field label="Tanggal"><input type="date" value={tgl} onChange={(e) => setTgl(e.target.value || today())} /></Field>{hasil('Untuk berita acara', tk)}{hasil('Penulisan biasa', fmtTanggal(tgl))}</Card>
  </div>
}
