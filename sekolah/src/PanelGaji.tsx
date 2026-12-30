// Gaji dan honor: tarif tiap pegawai, hitungan bulanan, slip, daftar terima, dan pencatatan ke Buku Kas Umum.
import { Fragment, useMemo, useState } from 'react'
import { SUMBER_DANA, registerById } from './administrasi'
import { CetakItem } from './cetakAdministrasi'
import { REG_TARIF, TARIF, bacaTarif, bersihHonor, daftarGaji, idBkuGaji, idTarif, keHonor, type BarisGaji, type Tarif } from './gaji'
import { namaPeriode, rp } from './keuangan'
import { KopSurat, TandaTangan, pejabat } from './print'
import { put, useCol } from './store'
import type { Arsip } from './types'
import { Btn, Card, Empty, Field, Modal, Ringkas, printDoc, tanya, toast } from './ui'
import { namaPegawai, today } from './util'

const ID_ATUR = `${REG_TARIF}|umum`
function FormTarif({ b, semua, tutup }: { b: BarisGaji; semua: BarisGaji[]; tutup: () => void }) {
  const arsip = useCol('arsip'), lama = arsip.find((a) => a.id === idTarif(b.p.id))
  const [t, setT] = useState<Tarif>(bacaTarif(lama)), [juga, setJuga] = useState(false)
  const sama = semua.filter((x) => x.p.id !== b.p.id && !x.diatur && x.p.jenis === b.p.jenis)
  const simpan = async () => {
    for (const x of juga ? [b, ...sama] : [b]) { const id = idTarif(x.p.id); await put('arsip', { id, register: REG_TARIF, data: { ...t }, dibuat: arsip.find((a) => a.id === id)?.dibuat ?? new Date().toISOString() }) }
    toast(juga ? `Tarif disimpan untuk ${sama.length + 1} pegawai` : 'Tarif disimpan'); tutup()
  }
  return <Modal title={`Tarif ${namaPegawai(b.p)}`} onClose={tutup} wide footer={<><Btn onClick={tutup}>Batal</Btn><Btn kind="primary" onClick={simpan}>Simpan tarif</Btn></>}>
    <div className="form-grid four">{TARIF.map((f) => <Field key={f.k} label={f.l} hint={f.ket}><input type="number" min={0} step={500} placeholder="Rp" value={t[f.k] || ''} onChange={(e) => setT({ ...t, [f.k]: Math.max(0, Number(e.target.value) || 0) })} /></Field>)}
      <Field label="Jam mengajar" hint="dari menu Kelas / Rombel"><input readOnly value={`${b.jp} JP per minggu`} /></Field></div>
    {sama.length > 0 && <label className="gj-juga"><input type="checkbox" checked={juga} onChange={(e) => setJuga(e.target.checked)} /> Pakai tarif ini juga untuk {sama.length} {b.p.jenis.toLowerCase()} lain yang tarifnya belum diatur</label>}
  </Modal>
}

function DaftarTerima({ honor, nama, bln }: { honor: Arsip[]; nama: (a: Arsip) => [string, string]; bln: string }) {
  const j = (k: string) => honor.reduce((a, h) => a + (Number(h.data[k]) || 0), 0)
  return <div className="doc landscape"><KopSurat judul="DAFTAR PENERIMAAN GAJI / HONOR" sub={`Bulan ${namaPeriode(bln)}`} />
    <table className="nilai"><thead><tr><th style={{ width: 30 }}>No</th><th>Nama</th><th>Jabatan</th><th>Pokok</th><th>Tunjangan</th><th>Potongan</th><th>Diterima</th><th style={{ width: 150 }}>Tanda tangan</th></tr></thead>
      <tbody>{honor.map((h, i) => { const [n, jab] = nama(h); return <tr key={h.id} style={{ height: 34 }}><td className="c">{i + 1}</td><td>{n}</td><td>{jab}</td><td className="r">{rp(Number(h.data.pokok) || 0)}</td><td className="r">{rp(Number(h.data.tunjangan) || 0)}</td><td className="r">{rp(Number(h.data.potongan) || 0)}</td><td className="r"><b>{rp(bersihHonor(h))}</b></td><td style={{ textAlign: i % 2 ? 'center' : 'left' }}>{i + 1}.</td></tr> })}
        <tr><td colSpan={3}><b>Jumlah</b></td><td className="r"><b>{rp(j('pokok'))}</b></td><td className="r"><b>{rp(j('tunjangan'))}</b></td><td className="r"><b>{rp(j('potongan'))}</b></td><td className="r"><b>{rp(honor.reduce((a, h) => a + bersihHonor(h), 0))}</b></td><td /></tr></tbody></table>
    <TandaTangan kiri={pejabat('kepsek')} kanan={pejabat('bendahara')} tanggal={today()} /></div>
}

export function PanelGaji() {
  const pegawai = useCol('pegawai'), absensi = useCol('absensi'), rombel = useCol('rombel'), arsip = useCol('arsip')
  const [bln, setBln] = useState(today().slice(0, 7)), [atur, setAtur] = useState<string>(), [rinci, setRinci] = useState<string>()
  const umum = arsip.find((a) => a.id === ID_ATUR)?.data, kali = Number(umum?.kaliJp) || 1, sumber = String(umum?.sumber ?? 'BOSP Reguler')
  const setUmum = (p: Arsip['data']) => put('arsip', { id: ID_ATUR, register: REG_TARIF, data: { kaliJp: kali, sumber, ...p }, dibuat: new Date().toISOString() })
  const baris = useMemo(() => daftarGaji({ pegawai, absensi, rombel, arsip }, bln, kali), [pegawai, absensi, rombel, arsip, bln, kali])
  const siap = baris.filter((b) => b.diatur), simpanan = baris.flatMap((b) => (b.tersimpan ? [b.tersimpan] : [])), total = simpanan.reduce((a, h) => a + bersihHonor(h), 0)
  const belum = siap.filter((b) => !b.tersimpan), beda = siap.filter((b) => b.beda), bku = arsip.find((a) => a.id === idBkuGaji(bln)), cocok = Number(bku?.data.keluar) === total
  const b = baris.find((x) => x.p.id === atur), reg = registerById('honor')!, tanpaHadir = siap.some((x) => (bacaTarif(arsip.find((a) => a.id === idTarif(x.p.id))).perHadir ?? 0) > 0 && !x.rek.H && !x.rek.T)
  const simpan = async () => {
    if (beda.length && !(await tanya(`${beda.length} catatan bulan ini berbeda dari hitungan sekarang dan akan diganti. Lanjutkan?`, 'Ganti dan simpan'))) return
    for (const x of [...belum, ...beda]) await put('arsip', keHonor(x, bln))
    toast(`Gaji ${namaPeriode(bln)} disimpan`)
  }
  const catat = async () => {
    await put('arsip', { id: idBkuGaji(bln), register: 'bku', dibuat: bku?.dibuat ?? new Date().toISOString(), data: { tanggal: today(), bukti: `GJ/${bln.replace('-', '/')}`, sumber, ...bku?.data, uraian: `Gaji dan honor ${namaPeriode(bln)} (${simpanan.length} orang)`, keluar: total } })
    toast('Tercatat sebagai pengeluaran di Buku Kas Umum')
  }
  const slip = (l: Arsip[]) => printDoc(<>{l.map((a) => <CetakItem key={a.id} reg={reg} a={a} d={a.data} />)}</>)
  return <>
    <Card title={`Gaji dan honor ${namaPeriode(bln)}`} actions={<div className="filters">
      <input type="month" aria-label="Bulan gaji" value={bln} onChange={(e) => e.target.value && setBln(e.target.value)} />
      <Btn kind="primary" disabled={!belum.length && !beda.length} onClick={simpan}>{beda.length ? `Perbarui ${belum.length + beda.length} catatan` : `Simpan gaji (${belum.length})`}</Btn>
    </div>}>
      <Ringkas butir={[
        { l: 'Total tersimpan', v: rp(total), ket: `${simpanan.length} orang`, icon: 'uang' },
        { l: 'Hitungan sekarang', v: rp(siap.reduce((a, x) => a + x.g.bersih, 0)), ket: `${siap.length} pegawai bertarif`, icon: 'nilai' },
        { l: 'Tarif belum diatur', v: baris.length - siap.length, ket: 'pegawai', icon: 'guru', nada: baris.length - siap.length ? 'warn' : 'ok' },
        { l: 'Buku Kas Umum', v: !bku ? 'Belum dicatat' : cocok ? 'Tercatat' : 'Perlu diperbarui', ket: bku ? rp(Number(bku.data.keluar) || 0) : 'pengeluaran gaji', icon: 'administrasi', nada: bku && cocok ? 'ok' : 'warn' },
      ]} />
      <div className="gj-atur">
        <Field label="Honor per JP dibayar menurut"><select value={kali} onChange={(e) => setUmum({ kaliJp: Number(e.target.value) })}><option value={1}>JP per minggu (tarif sebulan)</option><option value={4}>JP tatap muka, 4 minggu</option></select></Field>
        <Field label="Sumber dana"><select value={sumber} onChange={(e) => setUmum({ sumber: e.target.value })}>{SUMBER_DANA.map((x) => <option key={x}>{x}</option>)}</select></Field>
        <div className="gj-aksi"><Btn icon="print" disabled={!simpanan.length} onClick={() => printDoc(<DaftarTerima honor={simpanan} bln={bln} nama={(a) => { const p = pegawai.find((x) => x.id === a.data.pegawai); return [namaPegawai(p), p?.jabatan ?? p?.jenis ?? ''] }} />)}>Daftar terima</Btn>
          <Btn icon="print" disabled={!simpanan.length} onClick={() => slip(simpanan)}>Semua slip</Btn>
          <Btn icon="uang" disabled={!simpanan.length || cocok} onClick={catat}>{bku ? 'Perbarui di BKU' : 'Catat ke BKU'}</Btn></div>
      </div>
      {tanpaHadir && <div className="notice warn">Sebagian pegawai memakai uang hadir tetapi absensinya bulan ini belum terisi. Lengkapi Absensi Guru & Pegawai sebelum menyimpan.</div>}
      {!baris.length ? <Empty icon="guru">Belum ada data guru dan pegawai.</Empty> : <div className="table-wrap"><table className="tbl">
        <thead><tr><th>Nama</th><th className="r">Hadir</th><th className="r">JP/minggu</th><th className="r">Pokok</th><th className="r">Tunjangan</th><th className="r">Potongan</th><th className="r">Diterima</th><th>Status</th><th /></tr></thead>
        <tbody>{baris.map((x) => <Fragment key={x.p.id}><tr>
          <td><b>{namaPegawai(x.p)}</b><div className="muted small">{x.p.jabatan ?? x.p.jenis}</div></td><td className="r">{x.rek.H + x.rek.T}</td><td className="r">{x.jp || '-'}</td>
          {x.diatur ? <><td className="r nowrap">{rp(x.g.pokok)}</td><td className="r nowrap">{rp(x.g.tunjangan)}</td><td className="r nowrap">{rp(x.g.potongan)}</td><td className="r nowrap"><button type="button" className="link" aria-expanded={rinci === x.p.id} onClick={() => setRinci(rinci === x.p.id ? undefined : x.p.id)}><b>{rp(x.g.bersih)}</b></button></td></> : <td colSpan={4} className="muted r">Tarif belum diatur</td>}
          <td>{x.beda ? <span className="pill warn" title={`Tersimpan ${rp(bersihHonor(x.tersimpan!))}`}>Berubah</span> : x.tersimpan ? <span className="pill ok">Tersimpan</span> : x.diatur ? <span className="pill">Belum disimpan</span> : <span className="pill">-</span>}</td>
          <td className="row-actions nowrap"><Btn kind={x.diatur ? 'ghost' : 'default'} icon="edit" onClick={() => setAtur(x.p.id)}>Tarif</Btn>{x.tersimpan && <Btn kind="ghost" icon="print" title="Cetak slip" onClick={() => slip([x.tersimpan!])} />}</td>
        </tr>{rinci === x.p.id && <tr className="gj-rinci"><td colSpan={9}>{x.g.rinci.map((r) => <span key={r.l} className={`pill ${r.jenis === 'potong' ? 'bad' : r.jenis === 'tambah' ? 'ok' : ''}`}>{r.l}: {r.jenis === 'potong' ? '-' : ''}{rp(r.v)}</span>)}</td></tr>}</Fragment>)}</tbody></table></div>}
      <p className="muted small">Uang hadir menghitung status Hadir dan Terlambat. Pajak penghasilan dan iuran BPJS tidak dihitung otomatis; masukkan nilainya sebagai potongan tetap.</p>
    </Card>
    {b && <FormTarif key={b.p.id} b={b} semua={baris} tutup={() => setAtur(undefined)} />}
  </>
}
