// Surat Keterangan Lulus dan transkrip nilai untuk satu kelas sekaligus.
import { useMemo, useState } from 'react'
import { Atur, Centang, batas } from './AlatDasar'
import { MIME_XLSX, buatXlsx } from './ekspor'
import { REG_LULUS, nilaiLulus, rataLulus, semesterLulus, tempelNilai } from './kelulusan'
import { tingkatBerikut } from './kenaikan'
import { Isian, KopSurat, TandaTangan, pejabat } from './print'
import { useCakupan } from './security/cakupan'
import { getSesi } from './security/sesi'
import { put, useCol, useSekolah } from './store'
import type { Arsip, Siswa } from './types'
import { Btn, Card, Empty, Field, Ringkas, Tabs, printDoc, toast } from './ui'
import { download, fmtTanggal, today } from './util'

const id2 = (n?: number) => (n === undefined ? '-' : n.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
const ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

export function Kelulusan() {
  const sekolah = useSekolah(), rombel = useCol('rombel'), siswa = useCol('siswa'), nilai = useCol('nilai'), mapelSemua = useCol('mapel'), arsip = useCol('arsip'), cak = useCakupan()
  const [rid, setRid] = useState(''), [lihat, setLihat] = useState<'akhir' | 'r' | 'u'>('akhir'), [rinci, setRinci] = useState(true), [tabel, setTabel] = useState(true), [foto, setFoto] = useState(true), [ubah, setUbah] = useState<Arsip['data']>({})
  const kelas = useMemo(() => rombel.filter((r) => cak.rombel(r) && !tingkatBerikut(r, [r.jenjang])).sort((a, b) => b.tahunAjaran.localeCompare(a.tahunAjaran) || a.nama.localeCompare(b.nama, 'id', { numeric: true })), [rombel, cak])
  const r = kelas.find((x) => x.id === rid) ?? kelas.find((x) => x.tahunAjaran === sekolah.tahunAjaranAktif) ?? kelas[0]
  const isi = useMemo(() => siswa.filter((s) => r?.siswaIds.includes(s.id)).sort((a, b) => a.nama.localeCompare(b.nama)), [siswa, r])
  const aid = `${REG_LULUS}|${r?.id}`, simpanan = arsip.find((a) => a.id === aid), d = useMemo(() => ({ ...simpanan?.data, ...ubah }), [simpanan, ubah])
  const teks = (k: string, bawaan: string) => String(d[k] ?? bawaan), isiD = (k: string, v: string) => setUbah((o) => ({ ...o, [k]: v }))
  const bobot = batas(teks('_bobot', '60'), 0, 100), tgl = teks('_tgl', today()), pleno = teks('_pleno', tgl), pola = teks('_pola', '{no}/SKL/{bulan}/{tahun}'), mulai = batas(teks('_mulai', '1'), 1, 99999)
  const sem = useMemo(() => (r ? semesterLulus(r, isi, nilai, rombel) : []), [r, isi, nilai, rombel])
  const mapel = useMemo(() => {
    if (!r) return []
    const dipakai = new Set([...(r.pembelajaran ?? []).map((p) => p.mapelId), ...nilai.filter((n) => n.rombelId === r.id).map((n) => n.mapelId)])
    return mapelSemua.filter((m) => (dipakai.size ? dipakai.has(m.id) : m.jenjang.includes(r.jenjang))).sort((a, b) => a.urutan - b.urutan)
  }, [r, nilai, mapelSemua])
  const hasil = useMemo(() => { const peta = new Map(rombel.map((x) => [x.id, x])); return new Map(isi.map((s) => [s.id, nilaiLulus(s, sem, nilai, peta, mapel, d, bobot)])) }, [isi, sem, nilai, rombel, mapel, d, bobot])
  if (!r) return <Empty>Belum ada kelas tingkat akhir. Buat kelas tingkat akhir di menu Kelas / Rombel, misalnya kelas 6, 9, 12, atau TK B.</Empty>

  const dini = r.jenjang === 'PAUD' || r.jenjang === 'TK', lulus = isi.filter((s) => d[`l|${s.id}`] !== 'Tidak')
  // Nomor siswa dibekukan saat disimpan; siswa yang menyusul mendapat nomor sesudah yang terbesar.
  const beku = (s: Siswa) => Number(d[`n|${s.id}`]) || 0, akhirBeku = Math.max(0, ...isi.map(beku)), baru = lulus.filter((s) => !beku(s))
  const urut = (s: Siswa) => beku(s) || (akhirBeku ? akhirBeku + 1 : mulai) + baru.indexOf(s)
  const nomor = (s: Siswa) => { const [y, m] = tgl.split('-'); return pola.replace('{no}', String(urut(s)).padStart(3, '0')).replace('{bulan}', ROMAWI[Number(m) - 1]).replace('{tahun}', y) }
  const kurang = lulus.filter((s) => (hasil.get(s.id) ?? []).some((x) => x.akhir === undefined)).length
  const simpan = async () => {
    await put('arsip', { ...simpanan, id: aid, register: REG_LULUS, dibuat: simpanan?.dibuat ?? new Date().toISOString(), diubah: new Date().toISOString(), oleh: getSesi()?.akun.username, data: { _tgl: tgl, _pleno: pleno, _pola: pola, _mulai: String(mulai), _bobot: String(bobot), ...d, ...Object.fromEntries(lulus.map((s) => [`n|${s.id}`, urut(s)])) } })
    setUbah({}); toast(`Data kelulusan ${r.nama} disimpan.`)
  }
  const lulusan = { SD: 'Sekolah Dasar', SMP: 'Sekolah Menengah Pertama', SMA: 'Sekolah Menengah Atas', SMK: 'Sekolah Menengah Kejuruan', TK: 'Taman Kanak-kanak', PAUD: 'Pendidikan Anak Usia Dini' }[r.jenjang as string] ?? r.jenjang
  const data = (s: Siswa): [string, React.ReactNode][] => [['Nama', <b>{s.nama}</b>], ['Tempat, tanggal lahir', [s.tempatLahir, fmtTanggal(s.tanggalLahir)].filter(Boolean).join(', ') || '-'], ['NIPD / NISN', `${s.noInduk || '-'} / ${s.nisn || '-'}`], ['Nama orang tua/wali', s.ayah?.nama || s.ibu?.nama || s.wali?.nama || '-'], ['Kelas', r.nama], ...(s.kompetensiKeahlian ? [['Kompetensi keahlian', s.kompetensiKeahlian] as [string, string]] : [])]
  const skl = (s: Siswa) => {
    const k = pejabat('kepsek'), n = (hasil.get(s.id) ?? []).filter((x) => x.akhir !== undefined)
    return <div key={s.id} className={`doc skl${tabel && n.length > 7 ? ` rapat${n.length > 12 ? ' padat' : ''}` : ''}`}><KopSurat jenis="surat" judul={dini ? 'SURAT KETERANGAN TAMAT BELAJAR' : 'SURAT KETERANGAN LULUS'} sub={`Nomor: ${nomor(s)}`} />
      <p>Yang bertanda tangan di bawah ini Kepala {sekolah.nama}{sekolah.npsn ? ` (NPSN ${sekolah.npsn})` : ''} menerangkan bahwa:</p>
      <Isian lebar={170} baris={data(s)} />
      <p>{dini ? `telah menyelesaikan masa belajar pada jenjang ${lulusan} Tahun Ajaran ${r.tahunAjaran} dan dinyatakan` : `berdasarkan kriteria kelulusan satuan pendidikan dan rapat dewan guru tanggal ${fmtTanggal(pleno)}, pada jenjang ${lulusan} Tahun Ajaran ${r.tahunAjaran} dinyatakan`}</p>
      <div className="skl-lulus">{dini ? 'TAMAT BELAJAR' : 'LULUS'}</div>
      {!dini && tabel && n.length > 0 && <><p>dengan nilai sebagai berikut:</p><table className="nilai skl-nilai"><tbody><tr><th style={{ width: 34 }}>No</th><th>Mata Pelajaran</th><th style={{ width: 90 }}>Nilai</th></tr>{n.map((x, i) => <tr key={x.mapel.id}><td className="c">{i + 1}</td><td>{x.mapel.nama}</td><td className="c">{id2(x.akhir)}</td></tr>)}<tr className="kel"><td colSpan={2} className="r">Rata-rata</td><td className="c">{id2(rataLulus(n))}</td></tr></tbody></table></>}
      <p>Surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya{dini ? '.' : ' dan berlaku sementara sampai ijazah diterbitkan.'}</p>
      <div className="skl-kaki">{foto && <div className="pasfoto">{s.foto ? <img src={s.foto} alt="" /> : <>Pas foto<br />3 x 4</>}</div>}<TandaTangan kanan={k} tanggal={tgl} /></div>
    </div>
  }
  const transkrip = (s: Siswa) => {
    const n = hasil.get(s.id) ?? [], kol = rinci ? sem : [], ujian = n.some((x) => x.ujian !== undefined)
    return <div key={s.id} className="doc skl skl-tr"><KopSurat jenis="surat" judul="TRANSKRIP NILAI" sub={`Jenjang ${lulusan} · Tahun Ajaran ${r.tahunAjaran}`} />
      <Isian lebar={170} baris={data(s)} />
      <table className="nilai skl-nilai"><thead>
        <tr><th rowSpan={kol.length ? 2 : 1} style={{ width: 28 }}>No</th><th rowSpan={kol.length ? 2 : 1}>Mata Pelajaran</th>{kol.length > 0 && <th colSpan={kol.length}>Nilai Rapor (Kelas/Semester)</th>}<th rowSpan={kol.length ? 2 : 1} style={{ width: 56 }}>Rata-rata Rapor</th>{ujian && <th rowSpan={kol.length ? 2 : 1} style={{ width: 56 }}>Ujian Sekolah</th>}<th rowSpan={kol.length ? 2 : 1} style={{ width: 56 }}>Nilai Akhir</th></tr>
        {kol.length > 0 && <tr>{kol.map((x) => <th key={x.kunci}>{x.kelas}/{x.sem}</th>)}</tr>}</thead>
        <tbody>{n.map((x, i) => <tr key={x.mapel.id}><td className="c">{i + 1}</td><td>{x.mapel.nama}</td>{kol.map((k, j) => <td key={k.kunci} className="c">{x.sem[j] ?? '-'}</td>)}<td className="c">{id2(x.rapor)}</td>{ujian && <td className="c">{id2(x.ujian)}</td>}<td className="c"><b>{id2(x.akhir)}</b></td></tr>)}
          <tr className="kel"><td colSpan={3 + kol.length + (ujian ? 1 : 0)} className="r">Rata-rata nilai akhir</td><td className="c">{id2(rataLulus(n))}</td></tr></tbody></table>
      <p className="small">{ujian ? `Nilai akhir dihitung dari ${bobot}% rata-rata rapor dan ${100 - bobot}% nilai ujian sekolah. Mata pelajaran tanpa ujian memakai rata-rata rapor.` : 'Nilai akhir diambil dari rata-rata nilai rapor.'}{rinci && sem.length > 0 && ' Tanda - berarti nilai semester itu tidak tercatat.'}</p>
      <div className="skl-kaki"><TandaTangan kanan={pejabat('kepsek')} tanggal={tgl} /></div>
    </div>
  }
  const cetak = (f: (s: Siswa) => React.ReactNode) => async () => { if (Object.keys(ubah).length || !simpanan) await simpan(); printDoc(<>{lulus.map(f)}</>) }
  const excel = () => download(`nilai-kelulusan-${r.nama}.xlsx`.replace(/[\\/:*?"<>|]+/g, '-'), new Blob([buatXlsx([{ nama: `Kelulusan ${r.nama}`.slice(0, 31), kolom: ['No', 'NISN', 'Nama', ...mapel.map((m) => m.nama), 'Rata-rata', 'Keterangan'], baris: isi.map((s, i) => { const h = hasil.get(s.id) ?? []; return [i + 1, s.nisn ?? '', s.nama, ...mapel.map((m) => h.find((x) => x.mapel.id === m.id)?.akhir ?? ''), rataLulus(h) ?? '', d[`l|${s.id}`] === 'Tidak' ? 'Belum lulus' : 'Lulus'] }) }]) as BlobPart], { type: MIME_XLSX }))
  return <>
    <Atur aksi={<><Btn icon="print" kind="primary" onClick={cetak(skl)} disabled={!lulus.length}>{dini ? 'Cetak surat tamat belajar' : `Cetak SKL (${lulus.length})`}</Btn>{!dini && <Btn icon="print" onClick={cetak(transkrip)} disabled={!lulus.length}>Cetak transkrip ({lulus.length})</Btn>}{!dini && <Btn icon="download" onClick={excel} disabled={!isi.length}>Excel</Btn>}<Btn onClick={simpan} disabled={!Object.keys(ubah).length}>Simpan</Btn>
      <Centang v={foto} set={setFoto}>Tempat foto</Centang>{!dini && <><Centang v={tabel} set={setTabel}>Nilai pada SKL</Centang><Centang v={rinci} set={setRinci}>Transkrip per semester</Centang></>}</>}>
      <Field label="Kelas tingkat akhir"><select value={r.id} onChange={(e) => { setRid(e.target.value); setUbah({}) }}>{kelas.map((x) => <option key={x.id} value={x.id}>{x.nama} ({x.tahunAjaran})</option>)}</select></Field>
      <Field label="Tanggal surat"><input type="date" value={tgl} onChange={(e) => isiD('_tgl', e.target.value || today())} /></Field>
      {!dini && <Field label="Tanggal rapat kelulusan"><input type="date" value={pleno} onChange={(e) => isiD('_pleno', e.target.value || tgl)} /></Field>}
      <Field label="Nomor mulai"><input type="number" min={1} value={teks('_mulai', '1')} onChange={(e) => setUbah((o) => ({ ...o, ...Object.fromEntries(isi.map((s) => [`n|${s.id}`, ''])), _mulai: e.target.value }))} /></Field>
      <Field label="Pola nomor surat" span={2} hint="{no}, {bulan}, dan {tahun} diisi otomatis"><input value={pola} onChange={(e) => isiD('_pola', e.target.value)} /></Field>
      {!dini && <Field label="Bobot nilai rapor (%)" span={2} hint={`Nilai ujian sekolah ${100 - bobot}%. Sesuaikan dengan kriteria kelulusan sekolah.`}><input type="number" min={0} max={100} value={teks('_bobot', '60')} onChange={(e) => isiD('_bobot', e.target.value)} /></Field>}
    </Atur>
    {!isi.length ? <Empty>Kelas ini belum memiliki siswa.</Empty> : <>
      {!dini && <Ringkas butir={[{ l: 'Lulus', v: `${lulus.length}/${isi.length}`, ket: 'siswa', icon: 'siswa', nada: 'ok' }, { l: 'Semester tercatat', v: String(sem.length), ket: sem.map((x) => `${x.kelas}/${x.sem}`).join(', ') || 'belum ada nilai rapor', icon: 'nilai', nada: sem.length ? undefined : 'warn' }, { l: 'Nilai belum lengkap', v: String(kurang), ket: 'siswa', icon: 'edit', nada: kurang ? 'warn' : 'ok' }]} />}
      <Card title={dini ? 'Anak yang menyelesaikan belajar' : 'Nilai kelulusan'} actions={!dini && <Tabs tabs={[['akhir', 'Nilai akhir'], ['u', 'Isi nilai ujian'], ['r', 'Perbaiki nilai rapor']]} value={lihat} onChange={setLihat} />}>
        <div className="table-wrap"><table className="tbl skl-tabel"><thead><tr><th className="num">No</th><th>Nama</th>{!dini && mapel.map((m) => <th key={m.id} className="c" title={m.nama}>{m.nama}</th>)}{!dini && <th className="c">Rata-rata</th>}<th>Keputusan</th></tr></thead><tbody>
          {isi.map((s, si) => { const h = hasil.get(s.id) ?? []; return <tr key={s.id}><td className="num">{si + 1}</td><td><b>{s.nama}</b><br /><small className="muted">{lulus.includes(s) ? nomor(s) : 'Tidak dicetak'}</small></td>
            {!dini && mapel.map((m, mi) => { const x = h.find((y) => y.mapel.id === m.id); return <td key={m.id} className="c">{!x ? '' : lihat === 'akhir' ? id2(x.akhir) : <input className="skl-in" inputMode="decimal" aria-label={`${m.nama} ${s.nama}`} value={String(d[`${lihat}|${s.id}|${m.id}`] ?? '')} placeholder={lihat === 'r' ? id2(x.rapor) : ''} onChange={(e) => isiD(`${lihat}|${s.id}|${m.id}`, e.target.value.replace(/[^\d.,]/g, ''))}
              onPaste={(e) => { const v = e.clipboardData.getData('text'); if (/[\t\n]/.test(v.trim())) { e.preventDefault(); setUbah((o) => ({ ...o, ...tempelNilai(v, isi.map((y) => y.id), mapel.map((y) => y.id), si, mi, lihat) })) } }} />}</td> })}
            {!dini && <td className="c"><b>{id2(rataLulus(h))}</b></td>}<td><select aria-label={`Keputusan ${s.nama}`} value={teks(`l|${s.id}`, 'Lulus')} onChange={(e) => isiD(`l|${s.id}`, e.target.value)}><option value="Lulus">{dini ? 'Tamat' : 'Lulus'}</option><option value="Tidak">Belum lulus</option></select></td></tr> })}</tbody></table></div>
        <p className="muted small">{dini ? 'Data disimpan saat surat dicetak.' : lihat === 'akhir' ? 'Nilai rapor diambil otomatis dari menu Penilaian untuk semua semester pada jenjang ini. Data tersimpan saat dokumen dicetak.' : lihat === 'u' ? 'Nilai bisa ditempel dari Excel. Klik sel pertama lalu tempel beberapa baris dan kolom sekaligus.' : 'Isi hanya bila nilai semester sebelumnya tidak ada di aplikasi. Angka pudar adalah rata-rata dari rapor yang tersimpan.'}</p>
      </Card></>}
  </>
}
