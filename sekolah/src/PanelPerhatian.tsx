// Siswa yang perlu perhatian: alpa berulang, nilai turun atau di bawah KKTP, dan tunggakan, beserta catatan tindak lanjutnya.
import { useMemo, useState } from 'react'
import { TINDAKAN } from './administrasi'
import { siswaPerhatian, type Perhatian } from './dasbor'
import { petaKelas } from './kelas'
import { daftarTunggakan, rp } from './keuangan'
import { KopSurat, TandaTangan, pejabat } from './print'
import { useCakupan } from './security/cakupan'
import { boleh, getSesi } from './security/sesi'
import { put, useCol, useSekolah } from './store'
import type { Arsip } from './types'
import { Btn, Card, Empty, Field, Modal, Ringkas, printDoc, toast } from './ui'
import { fmtTanggal, today, uid } from './util'
import { SebabPerhatian } from './WidgetDasbor'

export const bolehPerhatian = () => boleh('absensiSiswa') || boleh('nilai') || boleh('keuangan')
export function usePerhatian(): Perhatian[] {
  const rombel = useCol('rombel'), absensi = useCol('absensi'), nilai = useCol('nilai'), mapel = useCol('mapel'), tagihan = useCol('tagihan'), bayar = useCol('pembayaran'), sekolah = useSekolah(), cak = useCakupan(), kini = today()
  return useMemo(() => siswaPerhatian({
    rombel: rombel.filter((r) => r.tahunAjaran === sekolah.tahunAjaranAktif && cak.rombel(r)), rombelLalu: rombel, absensi: boleh('absensiSiswa') ? absensi : [], nilai: boleh('nilai') || boleh('rapor') ? nilai : [], mapel,
    semester: sekolah.semesterAktif, tunggak: boleh('keuangan') ? daftarTunggakan(tagihan, bayar, kini) : [], hariIni: kini, bolehMapel: cak.mapel,
  }), [rombel, absensi, nilai, mapel, tagihan, bayar, sekolah, cak, kini])
}
export const teksSebab = (p: Perhatian) => [p.alpa && `Alpa ${p.alpa} kali dalam 30 hari`, p.turun && `Rata-rata turun dari ${p.turun.dari} ke ${p.turun.ke}`, p.kurang.length && `Di bawah KKTP: ${p.kurang.join(', ')}`, p.tunggak && `Tunggakan ${rp(p.tunggak)}`].filter(Boolean).join('; ')

const REG = 'tindak-lanjut'
function Catat({ p, nama, lama, tutup }: { p: Perhatian; nama: string; lama: Arsip[]; tutup: () => void }) {
  const [d, setD] = useState({ tanggal: today(), tindakan: TINDAKAN[0] as string, status: 'Dipantau', hasil: '' })
  const simpan = async () => {
    await put('arsip', { id: `${REG}|${uid()}`, register: REG, dibuat: new Date().toISOString(), data: { ...d, siswa: p.siswaId, sebab: teksSebab(p), petugas: getSesi()?.akun.nama ?? '' } })
    toast('Tindak lanjut dicatat'); tutup()
  }
  return <Modal title={`Tindak lanjut ${nama}`} onClose={tutup} wide footer={<><Btn onClick={tutup}>Batal</Btn><Btn kind="primary" disabled={!d.tanggal} onClick={simpan}>Simpan</Btn></>}>
    <p>{teksSebab(p)}</p>
    <div className="form-grid three">
      <Field label="Tanggal"><input type="date" value={d.tanggal} onChange={(e) => setD({ ...d, tanggal: e.target.value })} /></Field>
      <Field label="Tindakan"><select value={d.tindakan} onChange={(e) => setD({ ...d, tindakan: e.target.value })}>{TINDAKAN.map((t) => <option key={t}>{t}</option>)}</select></Field>
      <Field label="Status"><select value={d.status} onChange={(e) => setD({ ...d, status: e.target.value })}><option>Dipantau</option><option>Selesai</option></select></Field>
    </div>
    <Field label="Hasil dan rencana"><textarea rows={3} value={d.hasil} placeholder="Hasil pembicaraan dan langkah berikutnya" onChange={(e) => setD({ ...d, hasil: e.target.value })} /></Field>
    {lama.length > 0 && <><h4 className="sec">Catatan sebelumnya</h4><ul className="pt-riwayat">{lama.map((a) => <li key={a.id}><b>{fmtTanggal(String(a.data.tanggal))} · {String(a.data.tindakan)}</b> <span className={`pill ${a.data.status === 'Selesai' ? 'ok' : 'info'}`}>{String(a.data.status)}</span><div>{String(a.data.hasil || a.data.sebab)}</div></li>)}</ul></>}
  </Modal>
}

export function PanelPerhatian() {
  const semua = usePerhatian(), siswa = useCol('siswa'), rombel = useCol('rombel'), arsip = useCol('arsip'), ta = useSekolah().tahunAjaranAktif
  const [kelas, setKelas] = useState(''), [sebab, setSebab] = useState(''), [status, setStatus] = useState(''), [pilih, setPilih] = useState<string>()
  const peta = useMemo(() => petaKelas(rombel, ta), [rombel, ta])
  const catatan = useMemo(() => { const m = new Map<string, Arsip[]>(); for (const a of arsip) if (a.register === REG) { const k = String(a.data.siswa); m.set(k, [...(m.get(k) ?? []), a]) } for (const l of m.values()) l.sort((a, b) => String(b.data.tanggal).localeCompare(String(a.data.tanggal)) || b.dibuat.localeCompare(a.dibuat)); return m }, [arsip])
  const nama = (id: string) => siswa.find((s) => s.id === id)?.nama ?? '-', st = (id: string) => String(catatan.get(id)?.[0].data.status ?? 'Belum ditindak')
  const list = semua.filter((p) => (!kelas || peta.get(p.siswaId) === kelas) && (!sebab || (sebab === 'alpa' ? p.alpa : sebab === 'turun' ? p.turun : sebab === 'kurang' ? p.kurang.length : p.tunggak)) && (!status || st(p.siswaId) === status))
  const hitung = (f: (p: Perhatian) => unknown) => semua.filter(f).length, p = semua.find((x) => x.siswaId === pilih)
  const cetak = () => printDoc(<div className="doc landscape"><KopSurat judul="DAFTAR SISWA YANG PERLU PERHATIAN" sub={[kelas && `Kelas ${kelas}`, `per ${fmtTanggal(today())}`].filter(Boolean).join(' · ')} />
    <table className="nilai"><thead><tr><th style={{ width: 28 }}>No</th><th>Nama</th><th>Kelas</th><th>Sebab</th><th>Tindak lanjut terakhir</th><th>Status</th></tr></thead><tbody>{list.map((x, i) => { const c = catatan.get(x.siswaId)?.[0]; return <tr key={x.siswaId}><td className="c">{i + 1}</td><td>{nama(x.siswaId)}</td><td>{peta.get(x.siswaId) ?? '-'}</td><td>{teksSebab(x)}</td><td>{c ? `${fmtTanggal(String(c.data.tanggal))}: ${c.data.tindakan}${c.data.hasil ? `. ${c.data.hasil}` : ''}` : '-'}</td><td>{st(x.siswaId)}</td></tr> })}</tbody></table>
    <TandaTangan kanan={pejabat('kepsek')} tanggal={today()} /></div>)
  return <Card title={`Siswa perlu perhatian (${list.length})`} actions={<div className="filters">
    <select aria-label="Kelas" value={kelas} onChange={(e) => setKelas(e.target.value)}><option value="">Semua kelas</option>{[...new Set(semua.flatMap((x) => peta.get(x.siswaId) ?? []))].sort((a, b) => a.localeCompare(b, 'id', { numeric: true })).map((k) => <option key={k}>{k}</option>)}</select>
    <select aria-label="Sebab" value={sebab} onChange={(e) => setSebab(e.target.value)}><option value="">Semua sebab</option><option value="alpa">Sering alpa</option><option value="turun">Nilai turun</option><option value="kurang">Di bawah KKTP</option>{boleh('keuangan') && <option value="tunggak">Tunggakan</option>}</select>
    <select aria-label="Status tindak lanjut" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Semua status</option><option>Belum ditindak</option><option>Dipantau</option><option>Selesai</option></select>
    <Btn icon="print" kind="primary" disabled={!list.length} onClick={cetak}>Cetak</Btn></div>}>
    <Ringkas butir={[
      { l: 'Sering alpa', v: hitung((x) => x.alpa), ket: '3 kali atau lebih, 30 hari', icon: 'absensi', nada: 'bad' }, { l: 'Nilai turun', v: hitung((x) => x.turun), ket: '10 poin dari semester lalu', icon: 'nilai', nada: 'bad' },
      { l: 'Di bawah KKTP', v: hitung((x) => x.kurang.length), ket: 'minimal satu mapel', icon: 'nilai', nada: 'warn' }, { l: 'Belum ditindak', v: hitung((x) => st(x.siswaId) === 'Belum ditindak'), ket: `dari ${semua.length} siswa`, icon: 'anak', nada: 'warn' },
    ]} />
    {!list.length ? <Empty icon="cek">{semua.length ? 'Tidak ada siswa pada pilihan ini.' : 'Tidak ada siswa yang perlu perhatian saat ini.'}</Empty> : <div className="table-wrap"><table className="tbl">
      <thead><tr><th>Nama</th><th>Kelas</th><th>Sebab</th><th>Tindak lanjut terakhir</th><th>Status</th><th /></tr></thead>
      <tbody>{list.map((x) => { const c = catatan.get(x.siswaId)?.[0], s = st(x.siswaId); return <tr key={x.siswaId}><td><b>{nama(x.siswaId)}</b></td><td className="nowrap">{peta.get(x.siswaId) ?? '-'}</td><td className="wide"><SebabPerhatian p={x} /></td><td className="wide">{c ? <>{String(c.data.tindakan)}<div className="muted small">{fmtTanggal(String(c.data.tanggal))}{c.data.petugas ? ` · ${c.data.petugas}` : ''}</div></> : '-'}</td><td><span className={`pill ${s === 'Selesai' ? 'ok' : s === 'Dipantau' ? 'info' : 'warn'}`}>{s}</span></td><td className="row-actions"><Btn icon="edit" onClick={() => setPilih(x.siswaId)}>Catat</Btn></td></tr> })}</tbody></table></div>}
    {p && <Catat p={p} nama={nama(p.siswaId)} lama={catatan.get(p.siswaId) ?? []} tutup={() => setPilih(undefined)} />}
  </Card>
}
