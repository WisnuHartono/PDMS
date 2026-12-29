import { useEffect, useMemo, useRef, useState } from 'react'
import { DASAR_KINERJA, DASAR_YAYASAN, EKSPEKTASI, hasilDari, hitungKinerja, idKinerja, INSTRUMEN_KINERJA, instrumenKinerja, KONVERSI, labelEkspektasi, pakaiAsn, parameterYayasan, PERILAKU_YAYASAN, perilakuDari, PERIODE_KINERJA, PREDIKAT_KINERJA, predikatKinerja, REKOMENDASI, rentangKinerja, saranInstrumen, TUGAS_YAYASAN, type Butir, type PredikatKinerja } from '../kinerja'
import { KopSurat, pejabat, TandaTangan } from '../print'
import { boleh } from '../security/sesi'
import { getState, put, remove, useCol, useSekolah } from '../store'
import type { Kinerja, NilaiEkspektasi, Pegawai } from '../types'
import { Avatar, Btn, Card, Empty, Field, Inp, Modal, PageHead, printDoc, Ringkas, Sel, tanya, toast } from '../ui'
import { namaPegawai, rekapAbsensi, today, uid } from '../util'

const NADA: Record<PredikatKinerja, string> = { 'Sangat Baik': 'ok', Baik: 'ok', 'Butuh Perbaikan': 'warn', Kurang: 'bad', 'Sangat Kurang': 'bad' }
const judulPeriode = (tahun: number, periode: string) => (periode === 'Tahunan' ? `Tahun ${tahun}` : `${periode} Tahun ${tahun}`)

function lembarBaru(p: Pegawai, tahun: number, periode: string): Kinerja {
  const s = getState().sekolah[0], instrumen = saranInstrumen(p, s?.kepalaSekolahId)
  // Kepala sekolah dinilai atasannya (dinas atau yayasan), jadi nama penilainya diisi sendiri.
  const k = instrumen === 'kepsek' ? undefined : pejabat('kepsek')
  return { id: idKinerja(p.id, tahun, periode), pegawaiId: p.id, tahun, periode, instrumen, tanggal: today(), penilai: k?.nama ?? '', penilaiNip: k?.nip ?? '', penilaiJabatan: k ? 'Kepala Sekolah' : '', ...(pakaiAsn(p, s) ? {} : parameterYayasan(s)), skor: {} }
}

/** Data yang sudah ada di aplikasi untuk membantu penilai. */
function dataPendukung(p: Pegawai, tahun: number, periode: string) {
  const st = getState(), [dari, sampai] = rentangKinerja(tahun, periode)
  const r = rekapAbsensi(st.absensi, dari, sampai, (a) => a.jenis === 'pegawai')[p.id]
  const total = r ? Object.values(r).reduce((a, b) => a + b, 0) : 0
  const arsip = (reg: string, kolom: string) => st.arsip.filter((a) => a.register === reg && a.data[kolom] === p.id && String(a.data.tanggal ?? '') >= dari && String(a.data.tanggal ?? '') <= sampai)
  const sup = arsip('supervisi', 'guru').map((a) => ['perencanaan', 'pelaksanaan', 'penilaian'].map((k) => Number(a.data[k]) || 0).filter(Boolean)).filter((x) => x.length).map((x) => x.reduce((a, b) => a + b, 0) / x.length)
  const diklat = arsip('diklat', 'pegawai')
  return [
    ['Kehadiran', total ? `${Math.round(((r.H + r.T + r.DL) / total) * 100)}% dari ${total} hari tercatat (terlambat ${r.T}, sakit ${r.S}, izin ${r.I}, cuti ${r.C}, dinas luar ${r.DL}, alpa ${r.A})` : 'Belum ada catatan absensi pada periode ini'],
    ...(p.jenis === 'Guru' ? [['Supervisi akademik', sup.length ? `${sup.length} kali, rata-rata ${(sup.reduce((a, b) => a + b, 0) / sup.length).toFixed(1).replace('.', ',')}` : 'Belum ada hasil supervisi pada periode ini']] : []),
    ['Pengembangan diri', diklat.length ? `${diklat.length} kegiatan, ${diklat.reduce((n, a) => n + (Number(a.data.jp) || 0), 0)} JP` : 'Belum ada catatan diklat pada periode ini'],
  ]
}

export default function KinerjaPage() {
  const sekolah = useSekolah(), pegawai = useCol('pegawai'), semua = useCol('kinerja')
  const kini = new Date().getFullYear()
  const [tahun, setTahun] = useState(kini)
  const [periode, setPeriode] = useState('Tahunan')
  const [jenis, setJenis] = useState('')
  const [cari, setCari] = useState('')
  const [buka, setBuka] = useState<string>()
  const [dasar, setDasar] = useState(false)
  const [atur, setAtur] = useState(false)
  const negeri = sekolah.statusSekolah === 'Negeri'
  const baris = useMemo(() => pegawai.filter((p) => p.aktif || semua.some((k) => k.id === idKinerja(p.id, tahun, periode))).sort((a, b) => a.nama.localeCompare(b.nama)).map((p) => {
    const k = semua.find((x) => x.id === idKinerja(p.id, tahun, periode)) // ada bila sudah mulai dinilai
    return { p, k, h: k && hitungKinerja(k), instrumen: k?.instrumen ?? saranInstrumen(p, sekolah.kepalaSekolahId) }
  }), [pegawai, semua, tahun, periode, sekolah.kepalaSekolahId])
  const tampil = baris.filter(({ p }) => (!jenis || (jenis === 'Guru') === (p.jenis === 'Guru')) && namaPegawai(p).toLowerCase().includes(cari.trim().toLowerCase()))
  const orang = tampil.find((x) => x.p.id === buka) ?? baris.find((x) => x.p.id === buka)
  if (orang) {
    const i = tampil.indexOf(orang)
    return <Lembar key={idKinerja(orang.p.id, tahun, periode)} p={orang.p} awal={orang.k ?? lembarBaru(orang.p, tahun, periode)} onTutup={() => setBuka(undefined)}
      onLalu={i > 0 ? () => setBuka(tampil[i - 1].p.id) : undefined} onLanjut={i >= 0 && i < tampil.length - 1 ? () => setBuka(tampil[i + 1].p.id) : undefined} />
  }
  const jadi = tampil.filter((x) => x.h?.predikat)
  const cetakRekap = () => printDoc(
    <div className="doc landscape">
      <KopSurat judul="REKAPITULASI PENILAIAN KINERJA PEGAWAI" sub={judulPeriode(tahun, periode)} />
      <table className="nilai">
        <thead><tr><th>No</th><th>Nama</th><th>NIP / NUPTK</th><th>Jabatan</th><th>Rating hasil kerja</th><th>Rating perilaku kerja</th><th>Predikat</th><th>Rekomendasi / tindak lanjut</th></tr></thead>
        <tbody>{jadi.map(({ p, k, h }, i) => <tr key={p.id}><td className="c">{i + 1}</td><td>{namaPegawai(p)}</td><td>{p.nip || p.nuptk || '-'}</td><td>{p.jabatan ?? p.jenis}</td><td>{labelEkspektasi(h!.hasil)}</td><td>{labelEkspektasi(h!.perilaku)}</td><td><b>{h!.predikat}</b></td><td>{[k!.rekomendasi, k!.tindakLanjut].filter(Boolean).join('. ') || '-'}</td></tr>)}</tbody>
      </table>
      <table className="nilai kin-jml"><tbody><tr>{PREDIKAT_KINERJA.map((x) => <td key={x} className="c">{x}: <b>{jadi.filter((y) => y.h!.predikat === x).length}</b></td>)}</tr></tbody></table>
      <TandaTangan kanan={pejabat('kepsek')} />
    </div>)
  return (
    <div>
      <PageHead title="Kinerja Guru & Staf" sub="Penilaian hasil kerja dan perilaku kerja guru, karyawan, dan staf">
        <Btn icon="help" onClick={() => setDasar(true)}>Dasar & cara menilai</Btn>
        {!negeri && boleh('pengaturan') && <Btn icon="pengaturan" onClick={() => setAtur(true)}>Atur parameter</Btn>}
        <Btn icon="print" disabled={!jadi.length} onClick={cetakRekap}>Cetak rekap</Btn>
      </PageHead>
      <Ringkas butir={[
        { l: 'Pegawai', v: tampil.length, ket: judulPeriode(tahun, periode), icon: 'guru' },
        { l: 'Selesai dikunci', v: `${tampil.filter((x) => x.k?.final).length}/${tampil.length}`, icon: 'kunci' },
        { l: 'Sangat Baik dan Baik', v: jadi.filter((x) => NADA[x.h!.predikat!] === 'ok').length, icon: 'setuju', nada: 'ok' },
        { l: 'Perlu pembinaan', v: jadi.filter((x) => NADA[x.h!.predikat!] !== 'ok').length, icon: 'validasi', nada: 'warn' },
      ]} />
      <div className="filters bar">
        <select aria-label="Tahun" value={tahun} onChange={(e) => setTahun(Number(e.target.value))}>{[...new Set([kini + 1, kini, kini - 1, kini - 2, ...semua.map((k) => k.tahun)])].sort((a, b) => b - a).map((t) => <option key={t}>{t}</option>)}</select>
        <select aria-label="Periode" value={periode} onChange={(e) => setPeriode(e.target.value)}>{PERIODE_KINERJA.map((t) => <option key={t}>{t}</option>)}</select>
        <select aria-label="Kelompok pegawai" value={jenis} onChange={(e) => setJenis(e.target.value)}><option value="">Semua pegawai</option><option>Guru</option><option value="staf">Karyawan & staf</option></select>
        <input type="search" aria-label="Cari nama" placeholder="Cari nama" value={cari} onChange={(e) => setCari(e.target.value)} />
      </div>
      <Card title={`Daftar penilaian ${judulPeriode(tahun, periode).toLowerCase()}`}>
        {!tampil.length ? <Empty icon="guru">Belum ada guru atau pegawai yang cocok.</Empty> : (
          <ul className="kin-daftar">
            {tampil.map(({ p, k, h, instrumen }) => (
              <li key={p.id}><button type="button" onClick={() => setBuka(p.id)}>
                <Avatar nama={p.nama} foto={p.foto} size={38} />
                <span className="kin-nama"><b>{namaPegawai(p)}</b><small>{p.jabatan ?? p.jenis} · instrumen {instrumenKinerja(instrumen).nama.toLowerCase()}</small></span>
                <span className="kin-rating"><small>Hasil kerja</small>{labelEkspektasi(h?.hasil)}</span>
                <span className="kin-rating"><small>Perilaku</small>{labelEkspektasi(h?.perilaku)}</span>
                <span className="kin-status">{h?.predikat ? <span className={`pill ${NADA[h.predikat]}`}>{h.predikat}</span> : <span className="pill">{h ? `${h.terisi}/${h.total} terisi` : 'Belum dinilai'}</span>}{k?.final && <small>Terkunci</small>}</span>
              </button></li>
            ))}
          </ul>
        )}
      </Card>
      {atur && <AturParameter onClose={() => setAtur(false)} />}
      {dasar && <Dasar yayasan={!negeri} onClose={() => setDasar(false)} />}
    </div>
  )
}

function AturParameter({ onClose }: { onClose: () => void }) {
  const sekolah = useSekolah()
  const [d, setD] = useState(() => parameterYayasan(sekolah))
  const simpan = async () => {
    const rapi = (x: Butir[]) => x.map((b) => ({ ...b, teks: b.teks.trim(), ket: b.ket?.trim() || undefined })).filter((b) => b.teks)
    const perilaku = rapi(d.perilaku), tugas = rapi(d.tugas)
    if (!perilaku.length) return toast('Isi minimal satu parameter perilaku kerja.')
    const beda = (a: Butir[], b: Butir[]) => (JSON.stringify(rapi(a)) === JSON.stringify(rapi(b)) ? undefined : a)
    await put('sekolah', { ...sekolah, perilakuKinerja: beda(perilaku, PERILAKU_YAYASAN), tugasKinerja: beda(tugas, TUGAS_YAYASAN) })
    toast('Parameter disimpan'); onClose()
  }
  const daftar = (k: 'perilaku' | 'tugas', awalan: string, judul: string) => (
    <>
      <h4 className="sec">{judul}</h4>
      <div className={`kin-atur ${k}`}>{d[k].map((b, i) => {
        const ubah = (q: Partial<Butir>) => setD({ ...d, [k]: d[k].map((x, j) => (j === i ? { ...x, ...q } : x)) })
        return <div key={b.id}><input aria-label={`${judul} ${i + 1}`} placeholder="Nama parameter" value={b.teks} onChange={(e) => ubah({ teks: e.target.value })} />
          <input aria-label={`Penjelasan ${judul.toLowerCase()} ${i + 1}`} placeholder="Penjelasan (opsional)" value={b.ket ?? ''} onChange={(e) => ubah({ ket: e.target.value })} />
          <Btn kind="ghost" icon="trash" title="Hapus parameter" aria-label={`Hapus ${b.teks || 'parameter'}`} onClick={() => setD({ ...d, [k]: d[k].filter((_, j) => j !== i) })} /></div>
      })}</div>
      <Btn icon="plus" onClick={() => setD({ ...d, [k]: [...d[k], { id: `${awalan}-${uid()}`, teks: '' }] })}>Tambah parameter</Btn>
    </>
  )
  return (
    <Modal wide title="Atur parameter yayasan" onClose={onClose} footer={<><Btn onClick={() => setD({ perilaku: PERILAKU_YAYASAN, tugas: TUGAS_YAYASAN })}>Kembali ke bawaan</Btn><Btn onClick={onClose}>Batal</Btn><Btn kind="primary" onClick={simpan}>Simpan</Btn></>}>
      <p className="muted small">Sesuaikan dengan peraturan yayasan. Perubahan berlaku untuk lembar yang belum mulai dinilai; lembar yang sudah berjalan tetap memakai daftar lamanya.</p>
      {daftar('perilaku', 'y', 'Perilaku kerja semua pegawai')}
      {daftar('tugas', 't', 'Tugas sekolah untuk guru')}
    </Modal>
  )
}

function Dasar({ yayasan, onClose }: { yayasan: boolean; onClose: () => void }) {
  const N: NilaiEkspektasi[] = ['atas', 'sesuai', 'bawah']
  return (
    <Modal wide title="Dasar dan cara menilai" onClose={onClose} footer={<Btn onClick={onClose}>Tutup</Btn>}>
      <h4 className="sec">Dasar peraturan</h4>
      <ul className="panduan small">{(yayasan ? DASAR_YAYASAN : DASAR_KINERJA).map((d) => <li key={d.l}><b>{d.l}.</b> {d.k}</li>)}</ul>
      <p className="small">{yayasan ? 'Aturan pengelolaan kinerja nasional ditujukan bagi ASN, jadi yayasan menetapkan parameternya sendiri. Tiga tingkat rating dan lima predikat di lembar ini mengikuti pola PermenPANRB 6/2022 supaya mudah dibandingkan. Guru PNS atau PPPK yang bertugas di sekolah ini tetap dinilai dengan acuan ASN.' : 'Peraturan tersebut mengikat pegawai ASN. Untuk pegawai honorer, lembar ini dipakai sebagai acuan internal sekolah.'}</p>
      <h4 className="sec">Urutan menilai</h4>
      <ol className="panduan small">
        <li>Bicarakan sasaran dan ekspektasi dengan pegawai pada awal tahun.</li>
        <li>Pilih satu dari tiga tingkat untuk setiap butir, lalu tulis buktinya bila perlu.</li>
        <li>Setelah semua butir terisi, aplikasi menyarankan rating. Penilai boleh menetapkan rating lain dengan alasan.</li>
        <li>Predikat keluar dari pertemuan kedua rating pada tabel di bawah. Tulis umpan balik dan tindak lanjut, lalu kunci dan cetak.</li>
      </ol>
      <p className="small">Ambang saran rating dibuat oleh aplikasi: rata-rata 1,5 ke atas menjadi di atas ekspektasi dan rata-rata di bawah 0,75 menjadi di bawah ekspektasi (di atas = 2, sesuai = 1, di bawah = 0).</p>
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Hasil kerja</th>{N.map((p) => <th key={p}>Perilaku {labelEkspektasi(p).toLowerCase()}</th>)}</tr></thead>
        <tbody>{N.map((h) => <tr key={h}><td><b>{labelEkspektasi(h)}</b></td>{N.map((p) => { const x = predikatKinerja(h, p)!; return <td key={p}><span className={`pill ${NADA[x]}`}>{x}</span></td> })}</tr>)}</tbody></table></div>
    </Modal>
  )
}

function Pilihan({ nama, nilai, onPilih, kunci }: { nama: string; nilai?: NilaiEkspektasi; onPilih: (v: NilaiEkspektasi) => void; kunci?: boolean }) {
  return (
    <div className="kin-pil" role="radiogroup" aria-label={nama}>
      {EKSPEKTASI.map((e) => <button key={e.id} type="button" role="radio" aria-checked={nilai === e.id} disabled={kunci} title={e.ket} className={`${e.id} ${nilai === e.id ? 'on' : ''}`} onClick={() => onPilih(e.id)}>{e.label.replace(' ekspektasi', '')}</button>)}
    </div>
  )
}

function Lembar({ p, awal, onTutup, onLalu, onLanjut }: { p: Pegawai; awal: Kinerja; onTutup: () => void; onLalu?: () => void; onLanjut?: () => void }) {
  const [d, setD] = useState(awal)
  const [status, setStatus] = useState('')
  const tunda = useRef<Kinerja>()
  const jam = useRef<number>()
  // Isian disimpan sendiri; yang belum sempat tersimpan ditulis saat lembar ditinggalkan.
  const tulis = async () => {
    clearTimeout(jam.current)
    const x = tunda.current; if (!x) return
    tunda.current = undefined
    try { await put('kinerja', x); setStatus('Tersimpan') } catch { tunda.current ??= x; setStatus('Gagal menyimpan'); toast('Penilaian gagal disimpan. Coba lagi.') }
  }
  useEffect(() => () => { void tulis() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const simpan = (x: Kinerja) => { setD(x); tunda.current = x; setStatus('Menyimpan…'); clearTimeout(jam.current); jam.current = window.setTimeout(() => void tulis(), 500) }
  const set = (q: Partial<Kinerja>) => simpan({ ...d, ...q })
  const h = hitungKinerja(d), kunci = !!d.final, perilaku = perilakuDari(d), yayasan = !!d.perilaku
  const sasaran = d.sasaran ?? []
  const setSasaran = (i: number, q: Partial<(typeof sasaran)[number]>) => set({ sasaran: sasaran.map((s, j) => (j === i ? { ...s, ...q } : s)) })
  const pendukung = useMemo(() => dataPendukung(p, d.tahun, d.periode), [p, d.tahun, d.periode])
  const skor = (b: Butir, v: NilaiEkspektasi) => set({ skor: { ...d.skor, [b.id]: v } })
  const gantiInstrumen = async (id: string) => {
    const pakai = new Set(perilaku.map((b) => b.id))
    if (Object.keys(d.skor).some((k) => !pakai.has(k)) && !(await tanya('Ganti instrumen? Nilai kompetensi yang sudah diisi akan dikosongkan.', 'Ganti'))) return
    const saring = <T,>(o: Record<string, T> = {}) => Object.fromEntries(Object.entries(o).filter(([k]) => pakai.has(k)))
    set({ instrumen: id, skor: saring(d.skor), bukti: saring(d.bukti), ratingHasil: undefined })
  }
  const gantiAcuan = async (y: boolean) => {
    const lepas = new Set([...perilaku, ...(d.tugas ?? [])].map((b) => b.id))
    if (Object.keys(d.skor).some((k) => lepas.has(k)) && !(await tanya('Ganti acuan? Nilai perilaku kerja dan tugas sekolah yang sudah diisi akan dikosongkan.', 'Ganti'))) return
    const saring = <T,>(o: Record<string, T> = {}) => Object.fromEntries(Object.entries(o).filter(([k]) => !lepas.has(k)))
    set({ ...(y ? parameterYayasan(getState().sekolah[0]) : { perilaku: undefined, tugas: undefined, rekomendasi: undefined }), skor: saring(d.skor), bukti: saring(d.bukti), ratingHasil: undefined, ratingPerilaku: undefined })
  }
  const kunciLembar = () => {
    if (!h.predikat) return toast(`Lengkapi semua butir dulu (${h.terisi}/${h.total}).`)
    if (!d.penilai.trim()) return toast('Isi nama pejabat penilai.')
    if (h.beda && !d.alasan?.trim()) return toast('Tulis alasan rating yang berbeda dari saran.')
    set({ final: true }); toast('Penilaian dikunci')
  }
  const hapus = async () => {
    if (!(await tanya(`Hapus penilaian ${namaPegawai(p)} untuk ${judulPeriode(d.tahun, d.periode).toLowerCase()}?`, 'Hapus'))) return
    clearTimeout(jam.current); tunda.current = undefined
    await remove('kinerja', d.id); toast('Penilaian dihapus'); onTutup()
  }
  const barisButir = (b: Butir) => (
    <div key={b.id} className="kin-butir">
      <div className="kin-teks"><b>{b.teks}</b>{b.ket && <small>{b.ket}</small>}</div>
      <Pilihan nama={b.teks} nilai={d.skor[b.id]} onPilih={(v) => skor(b, v)} kunci={kunci} />
      <input aria-label={`Bukti: ${b.teks}`} placeholder="Bukti atau catatan" disabled={kunci} value={d.bukti?.[b.id] ?? ''} onChange={(e) => set({ bukti: { ...d.bukti, [b.id]: e.target.value } })} />
    </div>
  )
  const rating = (label: string, k: 'ratingHasil' | 'ratingPerilaku', saran?: NilaiEkspektasi) => (
    <Field label={label} hint={saran ? `Saran aplikasi: ${labelEkspektasi(saran).toLowerCase()}` : 'Muncul setelah semua butir terisi'}>
      <select disabled={kunci || !saran} value={saran ? d[k] ?? saran : ''} onChange={(e) => set({ [k]: e.target.value === saran ? undefined : e.target.value })}>
        {!saran && <option value="">-</option>}{EKSPEKTASI.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
      </select>
    </Field>
  )
  return (
    <div className="kin-lembar">
      <PageHead title={namaPegawai(p)} sub={`${p.jabatan ?? p.jenis} · ${judulPeriode(d.tahun, d.periode)}`}>
        <Btn onClick={onTutup}>Kembali</Btn>
        <Btn icon="print" onClick={() => cetakLembar(p, d, pendukung)}>Cetak</Btn>
        {kunci ? <Btn icon="kunci" onClick={async () => { if (await tanya('Buka kunci penilaian ini agar dapat diubah?', 'Buka kunci')) set({ final: false }) }}>Buka kunci</Btn>
          : <Btn kind="primary" icon="kunci" onClick={kunciLembar}>Kunci</Btn>}
      </PageHead>
      <div className="kin-hasil" aria-live="polite">
        <div><small>Terisi</small><b>{h.terisi}/{h.total}</b></div>
        <div><small>Hasil kerja</small><b>{labelEkspektasi(h.hasil)}</b></div>
        <div><small>Perilaku kerja</small><b>{labelEkspektasi(h.perilaku)}</b></div>
        <div><small>Predikat</small>{h.predikat ? <span className={`pill ${NADA[h.predikat]}`}>{h.predikat}</span> : <b>-</b>}</div>
        <em className="muted small">{kunci ? 'Terkunci' : status}</em>
      </div>
      <Card title="Identitas penilaian">
        <div className="form-grid g4">
          <Field label="Instrumen"><select disabled={kunci} value={d.instrumen} onChange={(e) => void gantiInstrumen(e.target.value)}>{INSTRUMEN_KINERJA.map((i) => <option key={i.id} value={i.id}>{i.nama}</option>)}</select></Field>
          <Field label="Acuan"><select disabled={kunci} value={yayasan ? 'yayasan' : 'asn'} onChange={(e) => void gantiAcuan(e.target.value === 'yayasan')}><option value="yayasan">Pegawai yayasan</option><option value="asn">ASN (PNS/PPPK)</option></select></Field>
          <Field label="Tanggal penilaian"><Inp obj={d} k="tanggal" set={set} type="date" disabled={kunci} /></Field>
          <Field label="Pejabat penilai"><Inp obj={d} k="penilai" set={set} disabled={kunci} placeholder={d.instrumen === 'kepsek' ? yayasan ? 'Ketua atau pengurus yayasan' : 'Atasan dari dinas' : 'Nama dan gelar'} /></Field>
          <Field label="NIP penilai"><Inp obj={d} k="penilaiNip" set={set} disabled={kunci} /></Field>
          <Field label="Jabatan penilai"><Inp obj={d} k="penilaiJabatan" set={set} disabled={kunci} /></Field>
        </div>
        <dl className="kin-dukung">{pendukung.map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>
      </Card>
      <Card title="Hasil kerja: sasaran kinerja" actions={!kunci && <Btn icon="plus" onClick={() => set({ sasaran: [...sasaran, { uraian: '' }] })}>Tambah sasaran</Btn>}>
        {!sasaran.length && <p className="muted small">Isi bila sekolah menetapkan sasaran tahunan untuk pegawai ini. Tanpa sasaran, hasil kerja dinilai dari parameter di bawah.</p>}
        {sasaran.map((s, i) => (
          <div key={i} className="kin-sasaran">
            <Field label={`Sasaran ${i + 1}`}><textarea rows={2} disabled={kunci} value={s.uraian} onChange={(e) => setSasaran(i, { uraian: e.target.value })} placeholder="Rencana hasil kerja" /></Field>
            <Field label="Ukuran dan target"><textarea rows={2} disabled={kunci} value={s.ukuran ?? ''} onChange={(e) => setSasaran(i, { ukuran: e.target.value })} /></Field>
            <Field label="Realisasi"><textarea rows={2} disabled={kunci} value={s.realisasi ?? ''} onChange={(e) => setSasaran(i, { realisasi: e.target.value })} /></Field>
            <div className="kin-aksi"><Pilihan nama={`Sasaran ${i + 1}`} nilai={s.nilai} onPilih={(nilai) => setSasaran(i, { nilai })} kunci={kunci} />
              {!kunci && <Btn kind="ghost" icon="trash" title="Hapus sasaran" aria-label={`Hapus sasaran ${i + 1}`} onClick={() => set({ sasaran: sasaran.filter((_, j) => j !== i) })} />}</div>
          </div>
        ))}
      </Card>
      {hasilDari(d).map((g) => <Card key={g.nama} title={`Hasil kerja: ${g.nama.toLowerCase()}`}>{g.butir.map(barisButir)}</Card>)}
      <Card title={yayasan ? 'Perilaku kerja' : 'Perilaku kerja: BerAKHLAK'}>{perilaku.map(barisButir)}</Card>
      <Card title="Hasil penilaian dan tindak lanjut">
        <div className="form-grid g4">
          {rating('Rating hasil kerja', 'ratingHasil', h.sHasil)}
          {rating('Rating perilaku kerja', 'ratingPerilaku', h.sPerilaku)}
          {yayasan && <Field label="Rekomendasi"><Sel obj={d} k="rekomendasi" set={set} options={REKOMENDASI} empty="Belum ditentukan" disabled={kunci} /></Field>}
          {h.beda && <Field label="Alasan rating berbeda dari saran" span={2}><Inp obj={d} k="alasan" set={set} disabled={kunci} /></Field>}
        </div>
        <div className="form-grid kin-catatan">
          {([['umpanBalik', 'Umpan balik penilai'], ['tindakLanjut', 'Tindak lanjut atau pengembangan kompetensi'], ['refleksi', 'Refleksi atau tanggapan pegawai']] as const).map(([k, l]) => <Field key={k} label={l}><textarea rows={3} disabled={kunci} value={d[k] ?? ''} onChange={(e) => set({ [k]: e.target.value })} /></Field>)}
        </div>
        {h.predikat && !yayasan && d.periode === 'Tahunan' && p.statusKepegawaian === 'PNS' && ['guru', 'kepsek'].includes(d.instrumen) && <p className="small">Konversi angka kredit guru PNS: {KONVERSI[h.predikat]}% dari koefisien tahunan sesuai jenjang (Permendikdasmen 28/2026 Pasal 44).</p>}
      </Card>
      <div className="kin-kaki">
        {onLalu && <Btn onClick={onLalu}>Sebelumnya</Btn>}
        {!kunci && <Btn kind="danger" icon="trash" onClick={hapus}>Hapus penilaian</Btn>}
        {onLanjut && <Btn kind="primary" onClick={onLanjut}>Pegawai berikutnya</Btn>}
      </div>
    </div>
  )
}

function cetakLembar(p: Pegawai, d: Kinerja, pendukung: string[][]) {
  const h = hitungKinerja(d), inst = instrumenKinerja(d.instrumen), yayasan = !!d.perilaku, nip = (x?: string) => (yayasan && !x ? undefined : x ?? ''), sasaran = (d.sasaran ?? []).filter((s) => s.uraian.trim())
  const id: [string, string][] = [['Nama', namaPegawai(p)], yayasan ? ['NUPTK', p.nuptk || '-'] : ['NIP / NUPTK', p.nip || p.nuptk || '-'], ['Jabatan', p.jabatan ?? p.jenis], ['Status kepegawaian', p.statusKepegawaian ?? '-'], ['Periode penilaian', judulPeriode(d.tahun, d.periode)], ['Pejabat penilai', [d.penilai || '-', d.penilaiJabatan].filter(Boolean).join(', ')]]
  const tabel = (g: { nama: string; butir: Butir[] }) => [
    <tr key={g.nama} className="kel"><td colSpan={4}>{g.nama}</td></tr>,
    ...g.butir.map((b, i) => <tr key={b.id}><td className="c">{i + 1}</td><td>{b.teks}</td><td className="c">{labelEkspektasi(d.skor[b.id])}</td><td>{d.bukti?.[b.id] || ''}</td></tr>),
  ]
  const kepala = <thead><tr><th style={{ width: '6%' }}>No</th><th>Parameter</th><th style={{ width: '21%' }}>Penilaian</th><th style={{ width: '25%' }}>Bukti / catatan</th></tr></thead>
  printDoc(
    <div className="doc kin-cetak">
      <KopSurat judul="PENILAIAN KINERJA PEGAWAI" sub={judulPeriode(d.tahun, d.periode)} />
      <table className="ident"><tbody>{id.map(([l, v]) => <tr key={l}><td style={{ width: 170 }}>{l}</td><td><span className="kl">:&nbsp;</span>{v}</td></tr>)}</tbody></table>
      {sasaran.length > 0 && <><h4>A. Sasaran kinerja</h4><table className="nilai"><thead><tr><th style={{ width: '6%' }}>No</th><th>Rencana hasil kerja</th><th>Ukuran dan target</th><th>Realisasi</th><th style={{ width: '21%' }}>Penilaian</th></tr></thead>
        <tbody>{sasaran.map((s, i) => <tr key={i}><td className="c">{i + 1}</td><td>{s.uraian}</td><td>{s.ukuran}</td><td>{s.realisasi}</td><td className="c">{labelEkspektasi(s.nilai)}</td></tr>)}</tbody></table></>}
      <h4>{sasaran.length ? 'B' : 'A'}. Hasil kerja: {inst.nama.toLowerCase()}</h4>
      <table className="nilai">{kepala}<tbody>{hasilDari(d).flatMap(tabel)}</tbody></table>
      <h4>{sasaran.length ? 'C' : 'B'}. Perilaku kerja</h4>
      <table className="nilai">{kepala}<tbody>{tabel({ nama: yayasan ? 'Perilaku kerja pegawai yayasan' : 'Nilai dasar BerAKHLAK', butir: perilakuDari(d) })}</tbody></table>
      <h4>{sasaran.length ? 'D' : 'C'}. Hasil penilaian</h4>
      <table className="nilai kin-akhir"><tbody>
        {([...pendukung, ['Rating hasil kerja', labelEkspektasi(h.hasil)], ['Rating perilaku kerja', labelEkspektasi(h.perilaku)], ...(h.beda && d.alasan ? [['Alasan penetapan rating', d.alasan]] : []), ['Predikat kinerja', h.predikat ?? 'Belum lengkap'], ['Umpan balik', d.umpanBalik || '-'], ...(yayasan ? [['Rekomendasi', d.rekomendasi || '-']] : []), ['Tindak lanjut', d.tindakLanjut || '-'], ['Tanggapan pegawai', d.refleksi || '-']]).map(([l, v]) => <tr key={l}><td style={{ width: '32%' }}>{l}</td><td>{l === 'Predikat kinerja' ? <b>{v}</b> : v}</td></tr>)}
      </tbody></table>
      <p className="kin-dasar">Acuan: {yayasan ? 'UU 14/2005, Permendikdasmen 6/2026 dan 23/2026, serta peraturan yayasan.' : 'PermenPANRB 6/2022, Permendikdasmen 23/2026 dan 28/2026.'}</p>
      <TandaTangan kiri={{ atas: 'Pegawai yang dinilai,', jabatan: p.jabatan ?? p.jenis, nama: namaPegawai(p), nip: nip(p.nip) }} kanan={{ jabatan: d.penilaiJabatan || 'Pejabat Penilai', nama: d.penilai || undefined, nip: nip(d.penilaiNip) }} tanggal={d.tanggal} />
    </div>)
}
