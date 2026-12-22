import { useMemo, useState } from 'react'
import { hariEfektif } from './alat'
import { acaraPada, daftarAcara, type Acara } from './dasbor'
import { AWAL_ID, idKaldik, isiKaldik, PROVINSI, provinsiUntuk, saringKaldik, SKB, UMUM } from './liburIndonesia'
import { KopSurat, TandaTangan, pejabat } from './print'
import { bolehBidang } from './security/sesi'
import { putMany, remove, useCol, useSekolah } from './store'
import type { Arsip, NilaiArsip } from './types'
import { Btn, Card, Field, Modal, printDoc, toast } from './ui'
import { BULAN, fmtTanggal, isoDate, parseIso, today } from './util'

/** Urut kepentingan: jenis pertama yang cocok menentukan warna tanggal. */
const WARNA: [string, string, string][] = [['Libur nasional', 'nas', 'Libur nasional'], ['Libur cuti bersama', 'cuti', 'Cuti bersama'], ['Libur', 'lib', 'Libur sekolah dan semester'], ['Pembagian rapor', 'rap', 'Pembagian rapor'], ['Asesmen', 'ase', 'Asesmen'], ['MPLS', 'mpl', 'MPLS'], ['Kegiatan', 'keg', 'Kegiatan sekolah'], ['Hari besar', 'bes', 'Hari besar']]
const kelas = (a: Acara[]) => WARNA.find(([j]) => a.some((x) => x.jenis.startsWith(j)))?.[1] ?? ''
const rentang = (a: Acara) => (a.mulai === a.selesai ? fmtTanggal(a.mulai) : `${fmtTanggal(a.mulai)} s.d. ${fmtTanggal(a.selesai)}`)
const sekolahEnamHari = (w?: string) => /6 hari/i.test(w ?? '')
export const useEnamHari = () => sekolahEnamHari(useSekolah().waktuPenyelenggaraan)

function Bulan({ t, acara, pilih, onPilih }: { t: Date; acara: Acara[]; pilih?: string; onPilih?: (t: string) => void }) {
  const y = t.getFullYear(), m = t.getMonth(), n = new Date(y, m + 1, 0).getDate(), geser = (t.getDay() + 6) % 7
  const sel = [...Array.from({ length: geser }, () => 0), ...Array.from({ length: n }, (_, i) => i + 1)], kini = today()
  while (sel.length % 7) sel.push(0)
  return (
    <table className="kd-bulan"><caption>{BULAN[m]} {y}</caption><thead><tr>{['Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb', 'Mg'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{Array.from({ length: sel.length / 7 }, (_, b) => <tr key={b}>{sel.slice(b * 7, b * 7 + 7).map((i, j) => {
        if (!i) return <td key={j} />
        const tgl = isoDate(new Date(y, m, i)), a = acaraPada(acara, tgl), k = `${kelas(a)}${j === 6 ? ' mg' : ''}`
        return <td key={j} className={k}>{onPilih ? <button type="button" className={tgl === kini ? 'ini' : ''} aria-pressed={tgl === pilih} aria-label={`${fmtTanggal(tgl)}${a.length ? `: ${a.map((x) => x.nama).join(', ')}` : ''}`} title={a.map((x) => x.nama).join(', ') || undefined} onClick={() => onPilih(tgl)}>{i}</button> : i}</td>
      })}</tr>)}</tbody></table>
  )
}
const Legenda = () => <ul className="kd-legenda">{WARNA.map(([, k, l]) => <li key={k}><i className={k} />{l}</li>)}</ul>

/** Kalender satu tahun ajaran. Tanpa hak ke bidang Guru, kalender hanya bisa dilihat dan dicetak. */
export function KalenderPendidikan({ onUbah, onTambah }: { onUbah?: (a: Arsip) => void; onTambah?: (d: Record<string, NilaiArsip>) => void }) {
  const arsip = useCol('arsip'), sekolah = useSekolah(), enam = useEnamHari(), y0 = Number(sekolah.tahunAjaranAktif.slice(0, 4))
  const [y, setY] = useState(y0), [pilih, setPilih] = useState<string>(), [isi, setIsi] = useState(false)
  const ta = `${y}/${y + 1}`, dari = `${y}-07-01`, sampai = `${y + 1}-06-30`
  const acara = useMemo(() => daftarAcara(arsip.filter((a) => a.register === 'kaldik')).filter((a) => a.selesai >= dari && a.mulai <= sampai), [arsip, dari, sampai])
  const bulan = Array.from({ length: 12 }, (_, i) => new Date(y, 6 + i, 1)), efektif = useMemo(() => hariEfektif(dari, sampai, enam, acara), [dari, sampai, enam, acara])
  const besar = acara.filter((a) => a.jenis === 'Hari besar'), utama = acara.filter((a) => a.jenis !== 'Hari besar')
  const libur = acara.filter((a) => a.libur), ubah = bolehBidang('guru')
  const jumlah = (i: number, k: 'efektif' | 'pekan') => efektif.slice(i, i + 6).reduce((a, b) => a + b[k], 0)
  const buka = (a: Acara) => { const x = arsip.find((r) => r.id === a.id); if (x && onUbah) onUbah(x) }
  const cetakKalender = () => printDoc(
    <div className="doc landscape kd-cetak"><KopSurat judul="KALENDER PENDIDIKAN" sub={`Tahun Ajaran ${ta}`} />
      <table className="kd-tahun"><tbody>{[0, 1, 2].map((b) => <tr key={b}>{bulan.slice(b * 4, b * 4 + 4).map((t) => <td key={t.getMonth()}><Bulan t={t} acara={acara} /></td>)}</tr>)}</tbody></table>
      <Legenda />
      <div className="hal-baru"><h4>Rincian kegiatan dan hari libur</h4>
        <div className="kd-dua">{[0, 1].map((b) => { const n = Math.ceil(utama.length / 2); return <table key={b} className="nilai al-rapat"><tbody><tr><th>Tanggal</th><th>Kegiatan</th><th>Jenis</th></tr>{utama.slice(b * n, b * n + n).map((a) => <tr key={a.id}><td>{rentang(a)}</td><td>{a.nama}</td><td>{a.jenis}</td></tr>)}</tbody></table> })}</div>
        {besar.length > 0 && <p className="kd-besar"><b>Hari besar tanpa libur:</b> {besar.map((a) => `${a.nama} (${rentang(a).replace(/ \d{4}$/, '')})`).join(', ')}.</p>}
        <div className="kd-akhir"><div><h4>Hari dan pekan efektif ({enam ? 6 : 5} hari sekolah)</h4>
        <table className="nilai al-rapat"><tbody><tr><th>Bulan</th>{efektif.map((b) => <th key={b.bulan}>{b.bulan.slice(0, 3)}</th>)}<th>Jumlah</th></tr>{(['efektif', 'pekan'] as const).map((k) => <tr key={k}><td>{k === 'efektif' ? 'Hari efektif' : 'Pekan efektif'}</td>{efektif.map((b) => <td key={b.bulan} className="c">{b[k]}</td>)}<td className="c"><b>{jumlah(0, k) + jumlah(6, k)}</b></td></tr>)}</tbody></table>
        </div><TandaTangan kanan={pejabat('kepsek')} /></div>
      </div></div>)
  const cetakLibur = () => printDoc(
    <div className="doc"><KopSurat judul="DAFTAR HARI LIBUR" sub={`Tahun Ajaran ${ta}`} />
      <table className="nilai al-rapat"><tbody><tr><th>No</th><th>Tanggal</th><th>Keterangan</th><th>Jenis</th></tr>{libur.map((a, i) => <tr key={a.id}><td className="c">{i + 1}</td><td>{rentang(a)}</td><td>{a.nama}</td><td>{a.jenis}</td></tr>)}</tbody></table>
      <p className="small">Dasar libur nasional dan cuti bersama: {[y, y + 1].map((t) => SKB[t]?.nomor ?? `SKB tahun ${t} belum tersedia di aplikasi`).join('; ')}.</p>
      <TandaTangan kanan={pejabat('kepsek')} /></div>)
  const hari = pilih ? acaraPada(acara, pilih) : []
  return (
    <div className="kd">
      {isi && <IsiKalender ta={ta} onTutup={() => setIsi(false)} />}
      <Card title={`Kalender Pendidikan ${ta}`} actions={<div className="filters">
        <select aria-label="Tahun ajaran" value={y} onChange={(e) => { setY(Number(e.target.value)); setPilih(undefined) }}>{[y0 - 1, y0, y0 + 1].map((x) => <option key={x} value={x}>{x}/{x + 1}</option>)}</select>
        {ubah && <Btn icon="ai" kind={acara.length ? 'default' : 'primary'} onClick={() => setIsi(true)}>Isi kalender Indonesia</Btn>}
        <Btn icon="print" disabled={!acara.length} onClick={cetakKalender}>Cetak kalender</Btn><Btn icon="print" disabled={!libur.length} onClick={cetakLibur}>Cetak daftar libur</Btn></div>}>
        {!libur.some((a) => a.jenis === 'Libur nasional') && <div className="notice warn">Libur nasional {ta} belum diisi. {ubah ? <>Klik <b>Isi kalender Indonesia</b> untuk mengisinya sekaligus.</> : 'Minta admin mengisinya.'}</div>}
        <div className="al-angka kd-angka"><div><b>{jumlah(0, 'efektif')} hari</b>efektif semester 1 ({jumlah(0, 'pekan')} pekan)</div><div><b>{jumlah(6, 'efektif')} hari</b>efektif semester 2 ({jumlah(6, 'pekan')} pekan)</div><div><b>{libur.filter((a) => a.jenis === 'Libur nasional').length}</b>hari libur nasional</div><div><b>{libur.filter((a) => a.jenis === 'Libur cuti bersama').length}</b>hari cuti bersama</div></div>
        <Legenda />
        {pilih && <div className="kd-pilih" role="status"><b>{fmtTanggal(pilih)}</b>{hari.map((a) => <button key={a.id} type="button" className="link" disabled={!onUbah} onClick={() => buka(a)}>{a.nama}</button>)}{!hari.length && <span className="muted">Tidak ada catatan.</span>}{onTambah && <Btn icon="plus" onClick={() => onTambah({ mulai: pilih, selesai: pilih })}>Tambah di tanggal ini</Btn>}</div>}
        <div className="kd-kisi">{bulan.map((t) => { const b = isoDate(t).slice(0, 7), ada = acara.filter((a) => a.mulai.slice(0, 7) === b); return (
          <section key={b}><Bulan t={t} acara={acara} pilih={pilih} onPilih={(x) => setPilih(x === pilih ? undefined : x)} />
            <ul>{ada.map((a) => { const s = parseIso(a.selesai); return <li key={a.id} className={kelas([a])}><b>{Number(a.mulai.slice(8))}{a.selesai !== a.mulai && `–${s.getDate()}${a.selesai.slice(0, 7) !== b ? ` ${BULAN[s.getMonth()].slice(0, 3)}` : ''}`}</b><span>{a.nama}</span></li> })}{!ada.length && <li className="muted">Tidak ada catatan</li>}</ul></section>) })}</div>
      </Card>
    </div>
  )
}

function IsiKalender({ ta, onTutup }: { ta: string; onTutup: () => void }) {
  const sekolah = useSekolah(), arsip = useCol('arsip'), ada26 = ta.startsWith('2026'), y = Number(ta.slice(0, 4))
  const [o, setO] = useState({ provinsi: provinsiUntuk(ta, sekolah.provinsi)?.nama ?? UMUM, enam: sekolahEnamHari(sekolah.waktuPenyelenggaraan), cuti: true, sekolah: true, besar: true }), [proses, setProses] = useState(false)
  const p = provinsiUntuk(ta, o.provinsi === UMUM ? undefined : o.provinsi)
  // Isian otomatis yang belum pernah diubah sekolah diganti; catatan sekolah sendiri dibiarkan.
  const { lama, baru, lewat } = useMemo(() => {
    const milik = arsip.filter((a) => a.register === 'kaldik'), lama = milik.filter((a) => a.id.startsWith(AWAL_ID) && !a.diubah && String(a.data.mulai) >= `${y}-07-01` && String(a.data.mulai) <= `${y + 1}-06-30`)
    const semua = isiKaldik(ta, { ...o, provinsi: p?.nama }), tetap = milik.filter((a) => !lama.includes(a)).map((a) => ({ id: a.id, mulai: String(a.data.mulai ?? ''), selesai: String(a.data.selesai || a.data.mulai || ''), kegiatan: String(a.data.kegiatan ?? ''), jenis: String(a.data.jenis ?? '') }))
    const baru = saringKaldik(semua, tetap); return { lama, baru, lewat: semua.length - baru.length }
  }, [arsip, ta, o, p, y])
  const simpan = async () => {
    setProses(true)
    try {
      const id = new Set(baru.map(idKaldik)), t = new Date().toISOString()
      await putMany('arsip', baru.map((e) => ({ id: idKaldik(e), register: 'kaldik', data: { ...e }, dibuat: t })))
      for (const a of lama) if (!id.has(a.id)) await remove('arsip', a.id)
      toast(`${baru.length} catatan kalender ${ta} disimpan`); onTutup()
    } finally { setProses(false) }
  }
  const cek = (k: 'cuti' | 'sekolah' | 'besar', l: string) => <label className="al-centang"><input type="checkbox" checked={o[k]} onChange={(e) => setO({ ...o, [k]: e.target.checked })} />{l}</label>
  const tanpa = [y, y + 1].filter((t) => !SKB[t])
  return (
    <Modal title={`Isi kalender Indonesia ${ta}`} onClose={onTutup} wide footer={<><Btn onClick={onTutup}>Batal</Btn><Btn kind="primary" icon="cek" disabled={!baru.length || proses} onClick={simpan}>Simpan {baru.length} catatan</Btn></>}>
      <div className="form-grid">
        <Field label="Kalender sekolah menurut" span={2}><select value={p?.nama ?? UMUM} disabled={!o.sekolah} onChange={(e) => setO({ ...o, provinsi: e.target.value })}>{ada26 && PROVINSI.map((x) => <option key={x.nama}>{x.nama}</option>)}<option value={UMUM}>Provinsi lain (pola umum)</option></select></Field>
        <Field label="Hari sekolah"><select value={o.enam ? 6 : 5} onChange={(e) => setO({ ...o, enam: e.target.value === '6' })}><option value={5}>5 hari</option><option value={6}>6 hari</option></select></Field>
      </div>
      <div className="kd-cek"><label className="al-centang"><input type="checkbox" checked disabled />Libur nasional</label>{cek('cuti', 'Cuti bersama')}{cek('sekolah', 'Masuk, asesmen, rapor, dan libur sekolah')}{cek('besar', 'Hari besar tanpa libur')}</div>
      <p className="muted small">Dasar libur: {[y, y + 1].filter((t) => SKB[t]).map((t) => SKB[t].nomor).join('; ') || 'belum ada SKB'}.{o.sekolah && p && ` Dasar kalender sekolah: ${p.dasar}. ${p.catatan ?? ''}`}</p>
      {tanpa.length > 0 && <div className="notice warn">SKB libur {tanpa.join(' dan ')} belum tersedia di aplikasi. Yang diisi hanya libur bertanggal tetap, seperti 17 Agustus. Lengkapi libur keagamaan setelah SKB terbit.</div>}
      {o.sekolah && <div className="notice">{p ? 'Cocokkan dengan kalender dari dinas kabupaten/kota, karena tanggalnya bisa berbeda.' : 'Tanggal masuk, asesmen, rapor, dan libur semester di bawah ini hanya contoh pola umum. Sesuaikan dengan kalender resmi dinas pendidikan setempat.'}</div>}
      {lewat > 0 && <p className="small">{lewat} catatan dilewati karena sudah diisi sekolah.</p>}
      <div className="table-wrap kd-pratinjau"><table className="tbl"><thead><tr><th>Tanggal</th><th>Kegiatan</th><th>Jenis</th></tr></thead><tbody>{baru.map((e) => <tr key={idKaldik(e)}><td>{fmtTanggal(e.mulai)}{e.selesai !== e.mulai && ` s.d. ${fmtTanggal(e.selesai)}`}</td><td>{e.kegiatan}</td><td>{e.jenis}</td></tr>)}</tbody></table></div>
    </Modal>
  )
}

/** Pengingat di halaman absensi bila tanggal yang dibuka adalah hari libur. */
export function InfoLibur({ tanggal }: { tanggal: string }) {
  const arsip = useCol('arsip'), l = useMemo(() => acaraPada(daftarAcara(arsip), tanggal).filter((a) => a.libur), [arsip, tanggal])
  return l.length ? <div className="notice warn">Menurut Kalender Pendidikan, {fmtTanggal(tanggal)} adalah hari libur: <b>{l.map((a) => a.nama).join(', ')}</b>.</div> : null
}
