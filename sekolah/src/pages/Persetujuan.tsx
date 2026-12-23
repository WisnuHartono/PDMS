// Persetujuan: ajuan RPP, cuti, surat, dan rapor untuk kepala sekolah; guru melihat ajuannya sendiri dan mengajukan cuti.
import { useMemo, useState } from 'react'
import { bidangEfektif, type RegisterDef } from '../administrasi'
import { bolehSahkan, daftarAjuan, LABEL_AJUAN, registerSurat, sidikRapor, type Ajuan, type JenisAjuan, type StatusAjuan } from '../aturanPersetujuan'
import { CetakItem } from '../cetakAdministrasi'
import { RppDoc } from '../cetakRpp'
import { useTab } from '../kelas'
import { Isian } from '../print'
import { RaporDoc } from '../rapor'
import { periksaRpp } from '../rpp'
import { logAudit } from '../security/akun'
import { useCakupan } from '../security/cakupan'
import { getSesi, useSesi } from '../security/sesi'
import { getState, put, remove, useCol, useSekolah } from '../store'
import type { Arsip, Rombel, Siswa } from '../types'
import { Btn, Card, Empty, Field, Modal, PageHead, printDoc, Ringkas, Tabs, tanya, toast } from '../ui'
import { fmtTanggal, namaPegawai, today, uid } from '../util'

export const semuaRegister = (arsip: Arsip[]): RegisterDef[] => bidangEfektif(arsip, true).flatMap((b) => b.items.flatMap((i) => (i.jenis === 'register' ? [i.reg] : [])))
export function useAjuan() {
  const sesi = useSesi(), sekolah = useSekolah(), rpp = useCol('rpp'), arsip = useCol('arsip'), rombel = useCol('rombel'), mapel = useCol('mapel'), pegawai = useCol('pegawai')
  return useMemo(() => daftarAjuan({ sesi, sekolah, rpp, arsip, rombel, mapel, pegawai, surat: semuaRegister(arsip).filter(registerSurat) }), [sesi, sekolah, rpp, arsip, rombel, mapel, pegawai])
}
const Status = ({ s }: { s: StatusAjuan }) => <span className={`pill ${LABEL_AJUAN[s][1]}`}>{LABEL_AJUAN[s][0]}</span>

const rombelAjuan = (a: Arsip) => getState().rombel.find((r) => r.id === a.data.rombel)
const semesterAjuan = (a: Arsip) => Number(a.data.semester) as 1 | 2
const raporBerubah = (x: Ajuan) => {
  const r = x.jenis === 'Rapor' && x.status === 'disetujui' && rombelAjuan(x.arsip!), st = getState()
  return !!r && x.arsip!.setuju?.sidik !== sidikRapor(r, semesterAjuan(x.arsip!), st.nilai, st.rapor)
}
const dokRapor = (r: Rombel, sem: 1 | 2) => <>{r.siswaIds.map((i) => getState().siswa.find((s) => s.id === i)).filter((s): s is Siswa => !!s).sort((a, b) => a.nama.localeCompare(b.nama)).map((s) => <RaporDoc key={s.id} siswa={s} rombel={r} semester={sem} />)}</>
function lihat(x: Ajuan) {
  if (x.rpp) return printDoc(<RppDoc r={x.rpp} />)
  const a = x.arsip!
  if (x.jenis === 'Rapor') { const r = rombelAjuan(a); return r ? printDoc(dokRapor(r, semesterAjuan(a))) : toast('Kelas ini sudah dihapus.') }
  const reg = semuaRegister(getState().arsip).find((r) => r.id === a.register)
  if (reg) printDoc(<CetakItem reg={reg} a={a} d={{ ...a.data, ...reg.hitung?.(a.data) }} />)
}

export async function putuskan(x: Ajuan, status: Exclude<StatusAjuan, 'diajukan'>, catatan: string) {
  const sesi = getSesi()
  if (!bolehSahkan(x.jenis, sesi, getState().sekolah[0] ?? {})) return false
  if (status !== 'disetujui' && !catatan.trim()) { toast('Tulis alasan atau catatan perbaikannya terlebih dahulu.'); return false }
  const putusan = { pemeriksa: sesi!.akun.nama, tanggal: today(), catatan: catatan.trim() || undefined }
  if (x.rpp) {
    const pokok = periksaRpp(x.rpp).pokok
    if (status === 'disetujui' && pokok.length) { toast(`Belum dapat disetujui. Lengkapi: ${pokok.join(', ')}.`); return false }
    await put('rpp', { ...x.rpp, status: status === 'disetujui' ? 'disetujui' : 'revisi', catatan: putusan.catatan, pemeriksa: putusan.pemeriksa, tanggalStatus: today(), diubah: new Date().toISOString() })
  } else {
    const a = x.arsip!, st = getState(), r = x.jenis === 'Rapor' ? rombelAjuan(a) : undefined
    await put('arsip', {
      ...a, diubah: new Date().toISOString(),
      ...(x.jenis === 'Cuti' ? { data: { ...a.data, status: status === 'disetujui' ? 'Disetujui' : 'Ditolak', catatan: putusan.catatan ?? a.data.catatan } } : {}),
      setuju: { ...a.setuju, ...putusan, status, ...(r ? { sidik: sidikRapor(r, semesterAjuan(a), st.nilai, st.rapor) } : {}) },
    })
  }
  await logAudit(sesi!.akun.username, LABEL_AJUAN[status][0], true, `${x.jenis}: ${x.judul}`)
  toast(`${x.judul}: ${LABEL_AJUAN[status][0].toLowerCase()}`)
  return true
}

export default function Persetujuan() {
  const sesi = useSesi(), sekolah = useSekolah(), semua = useAjuan()
  useCol('nilai'); useCol('rapor') // tanda "berubah setelah disetujui" ikut diperbarui
  const [tab, setTab] = useTab<'tunggu' | 'riwayat'>('persetujuan', 'tunggu'), [jenis, setJenis] = useState(''), [q, setQ] = useState(''), [buka, setBuka] = useState<Ajuan | null>(null), [cuti, setCuti] = useState(false)
  const pengesah = (['RPP', 'Cuti', 'Surat', 'Rapor'] as JenisAjuan[]).filter((j) => bolehSahkan(j, sesi, sekolah)), cari = q.trim().toLowerCase()
  const hitung = (s: StatusAjuan) => semua.filter((x) => x.status === s).length
  const tampil = semua.filter((x) => (tab === 'tunggu') === (x.status === 'diajukan') && (!jenis || x.jenis === jenis) && (!cari || `${x.judul} ${x.ket} ${x.pengaju}`.toLowerCase().includes(cari)))
  const batal = async (x: Ajuan) => { if (await tanya(`Batalkan pengajuan ${x.judul}?`, 'Batalkan')) { await remove('arsip', x.arsip!.id); toast('Pengajuan dibatalkan') } }
  return (
    <div>
      <PageHead title="Persetujuan" sub={pengesah.length ? `Periksa lalu putuskan ajuan ${pengesah.join(', ').toLowerCase().replace('rpp', 'RPP')}` : 'Ajuan Anda dan keputusan kepala sekolah'}>
        <Btn icon="plus" kind="primary" onClick={() => setCuti(true)}>Ajukan cuti atau izin</Btn>
      </PageHead>
      <Ringkas butir={[
        { l: 'Menunggu', v: hitung('diajukan'), ket: pengesah.length ? 'perlu keputusan' : 'sedang diperiksa', icon: 'setuju', nada: hitung('diajukan') ? 'warn' : 'ok' },
        { l: 'Perlu revisi', v: hitung('revisi'), ket: 'dikembalikan ke pengaju', icon: 'edit', nada: hitung('revisi') ? 'bad' : 'ok' },
        { l: 'Disetujui', v: hitung('disetujui'), ket: 'semua jenis', icon: 'validasi', nada: 'ok' },
        { l: 'Ditolak', v: hitung('ditolak'), ket: 'cuti dan izin', icon: 'close' },
      ]} />
      <Tabs tabs={[['tunggu', `Menunggu (${hitung('diajukan')})`], ['riwayat', `Riwayat (${semua.length - hitung('diajukan')})`]]} value={tab} onChange={setTab} />
      <Card title={tab === 'tunggu' ? 'Menunggu keputusan' : 'Sudah diputuskan'} actions={<div className="filters">
        <input type="search" placeholder="Cari judul atau pengaju…" aria-label="Cari ajuan" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Jenis ajuan" value={jenis} onChange={(e) => setJenis(e.target.value)}><option value="">Semua jenis</option>{['RPP', 'Cuti', 'Surat', 'Rapor'].map((j) => <option key={j}>{j}</option>)}</select>
      </div>}>
        {!tampil.length ? <Empty icon="setuju">{tab === 'tunggu' ? <>Tidak ada ajuan yang menunggu. RPP diajukan dari menu RPP, rapor dari menu Cetak Rapor, dan surat dari buku suratnya di Administrasi Sekolah.</> : 'Belum ada keputusan.'}</Empty> : (
          <div className="table-wrap"><table className="tbl tumpuk">
            <thead><tr><th className="num">No</th><th>Ajuan</th><th>Jenis</th><th>Pengaju</th><th>Diajukan</th><th className="c">Status</th><th></th></tr></thead>
            <tbody>{tampil.map((x, i) => (
              <tr key={x.kunci}>
                <td className="num">{i + 1}</td>
                <td><b>{x.judul}</b><div className="muted small">{x.ket}</div>{x.catatan && x.status !== 'diajukan' && <div className="small">Catatan: {x.catatan}</div>}</td>
                <td>{x.jenis}</td><td>{x.pengaju}</td><td className="nowrap">{x.tanggal ? fmtTanggal(x.tanggal) : '-'}</td>
                <td className="c"><Status s={x.status} />{x.status !== 'diajukan' && x.pemeriksa && <div className="muted small">{x.pemeriksa}{x.tglPutusan ? `, ${fmtTanggal(x.tglPutusan)}` : ''}</div>}{raporBerubah(x) && <div><span className="pill warn">Berubah setelah disetujui</span></div>}</td>
                <td className="row-actions nowrap">
                  {x.jenis === 'Cuti' && x.milik && x.status === 'diajukan' && <Btn kind="ghost" onClick={() => batal(x)}>Batalkan</Btn>}
                  {pengesah.includes(x.jenis) ? <Btn kind={x.status === 'diajukan' ? 'primary' : 'ghost'} onClick={() => setBuka(x)}>{x.status === 'diajukan' ? 'Periksa' : 'Buka'}</Btn> : <Btn kind="ghost" icon="print" onClick={() => lihat(x)}>Lihat</Btn>}
                </td>
              </tr>))}</tbody>
          </table></div>
        )}
      </Card>
      {buka && <Periksa x={buka} onClose={() => setBuka(null)} />}
      {cuti && <FormCuti onClose={() => setCuti(false)} />}
    </div>
  )
}

export function Periksa({ x, onClose }: { x: Ajuan; onClose: () => void }) {
  const [catatan, setCatatan] = useState(x.status === 'diajukan' ? '' : x.catatan ?? '')
  const kerja = async (s: Exclude<StatusAjuan, 'diajukan'>) => { if (await putuskan(x, s, catatan)) onClose() }
  return (
    <Modal title={`Periksa ${x.jenis === 'RPP' ? 'RPP' : x.jenis.toLowerCase()}`} onClose={onClose} footer={<>
      <Btn icon="print" onClick={() => lihat(x)}>Lihat dokumen</Btn>
      {x.status !== 'ditolak' && x.status !== 'revisi' && <Btn onClick={() => kerja(x.jenis === 'Cuti' ? 'ditolak' : 'revisi')}>{x.jenis === 'Cuti' ? 'Tolak' : 'Minta revisi'}</Btn>}
      {(x.status !== 'disetujui' || raporBerubah(x)) && <Btn kind="primary" icon="validasi" onClick={() => kerja('disetujui')}>Setujui</Btn>}
    </>}>
      <div className="pj-isi"><Isian lebar={110} baris={[['Ajuan', <b key="j">{x.judul}</b>], ['Keterangan', x.ket || '-'], ['Pengaju', x.pengaju], ['Diajukan', x.tanggal ? fmtTanggal(x.tanggal) : '-'], ['Status', <Status key="s" s={x.status} />]]} /></div>
      <Field label="Catatan untuk pengaju" hint={x.jenis === 'Cuti' ? 'Wajib diisi bila ditolak' : 'Wajib diisi bila perlu revisi'}><textarea rows={3} value={catatan} onChange={(e) => setCatatan(e.target.value)} /></Field>
    </Modal>
  )
}

const JENIS_CUTI = ['Cuti tahunan', 'Cuti sakit', 'Cuti melahirkan', 'Cuti alasan penting', 'Izin', 'Dinas luar']
function FormCuti({ onClose }: { onClose: () => void }) {
  const sesi = useSesi(), cak = useCakupan(), pegawai = useCol('pegawai').filter((p) => p.aktif).sort((a, b) => a.nama.localeCompare(b.nama)), pid = sesi?.akun.pegawaiId
  // Hanya petugas dengan akses data pegawai yang boleh mengajukan atas nama orang lain.
  const wakil = !cak.terbatas && (sesi?.akun.peranId === 'admin' || !!sesi?.peran.halaman.includes('pegawai'))
  const [d, setD] = useState<Record<string, string>>({ pegawai: pid ?? '', jenis: 'Izin', mulai: today(), selesai: today(), alasan: '', telpCuti: '', alamatCuti: '' })
  const set = (k: string) => (e: { target: { value: string } }) => setD((o) => ({ ...o, [k]: e.target.value }))
  const kirim = async () => {
    if (!d.pegawai) return toast('Pilih pegawai terlebih dahulu.')
    if (!d.mulai || !d.selesai || d.selesai < d.mulai) return toast('Tanggal selesai tidak boleh sebelum tanggal mulai.')
    if (!d.alasan.trim()) return toast('Tulis alasannya terlebih dahulu.')
    await put('arsip', { id: uid(), register: 'cuti', data: { ...d, status: 'Diajukan' }, dibuat: new Date().toISOString(), oleh: sesi?.akun.username, setuju: { status: 'diajukan', diajukan: today(), pengaju: sesi?.akun.username, namaPengaju: sesi?.akun.nama } })
    toast('Pengajuan dikirim ke kepala sekolah'); onClose()
  }
  if (!pid && !wakil) return <Modal title="Ajukan cuti atau izin" onClose={onClose} footer={<Btn onClick={onClose}>Tutup</Btn>}><p>Akun Anda belum dihubungkan ke data pegawai. Minta Administrator menghubungkannya di menu Akun &amp; Keamanan.</p></Modal>
  return (
    <Modal wide title="Ajukan cuti atau izin" onClose={onClose} footer={<><Btn onClick={onClose}>Batal</Btn><Btn kind="primary" onClick={kirim}>Kirim ajuan</Btn></>}>
      <div className="form-grid four">
        <Field label="Pegawai *" span={2}><select value={d.pegawai} disabled={!wakil} onChange={set('pegawai')}><option value="">Pilih pegawai</option>{pegawai.map((p) => <option key={p.id} value={p.id}>{namaPegawai(p)}</option>)}</select></Field>
        <Field label="Jenis" span={2}><select value={d.jenis} onChange={set('jenis')}>{JENIS_CUTI.map((j) => <option key={j}>{j}</option>)}</select></Field>
        <Field label="Mulai *" span={2}><input type="date" value={d.mulai} onChange={set('mulai')} /></Field>
        <Field label="Selesai *" span={2}><input type="date" value={d.selesai} min={d.mulai} onChange={set('selesai')} /></Field>
        <Field label="Alasan *" span={4}><textarea rows={2} value={d.alasan} onChange={set('alasan')} /></Field>
        <Field label="Alamat selama cuti" span={2}><input value={d.alamatCuti} onChange={set('alamatCuti')} /></Field>
        <Field label="Telepon selama cuti" span={2}><input value={d.telpCuti} onChange={set('telpCuti')} /></Field>
      </div>
    </Modal>
  )
}
