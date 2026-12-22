import { useMemo, useState } from 'react'
import { SUMBER_DANA } from '../administrasi'
import { SUMBER_BAYAR, belumDiBku, catatBku, hapusPembayaran } from '../bku'
import { KopSurat, TandaTangan, pejabat } from '../print'
import { BULAN, buatTagihan, daftarTunggakan, namaPeriode, nomorKuitansi, rp, sisa, status, tagihanBersih, teleponOrtu, terbayar, terbilang, type StatusTagihan } from '../keuangan'
import { useTab } from '../kelas'
import { kirimPengingat } from '../Notifikasi'
import LaporanKeuangan from './LaporanKeuangan'
import { put, remove, useCol, useSekolah } from '../store'
import { JENJANG, METODE_BAYAR, type JenisBayar, type Pembayaran, type Siswa, type Tagihan } from '../types'
import { Btn, Card, Empty, Field, Inp, Modal, PageHead, Sel, Tabs, printDoc, tanya, toast } from '../ui'
import { fmtTanggal, isoDate, today, uid } from '../util'

type Tab = 'ringkas' | 'tagihan' | 'tunggak' | 'bayar' | 'laporan' | 'jenis'
const PILL: Record<StatusTagihan, string> = { Lunas: 'ok', Sebagian: 'warn', 'Belum bayar': '', Menunggak: 'bad' }
const bulanIni = () => today().slice(0, 7)

function Kuitansi({ b, siswa, kelas, t }: { b: Pembayaran; siswa?: Siswa; kelas?: string; t?: Tagihan }) {
  return (
    <div className="doc doc-kuitansi">
      <KopSurat judul="KUITANSI PEMBAYARAN" sub={`No. ${b.noKuitansi}`} />
      <table className="ident" style={{ width: '100%', margin: '14px 0' }}>
        <tbody>
          <tr><td style={{ width: 170 }}>Telah terima dari</td><td><span className="kl">:&nbsp;</span>{siswa?.nama ?? '-'}{kelas ? ` (Kelas ${kelas})` : ''}</td></tr>
          <tr><td>Uang sejumlah</td><td><span className="kl">:&nbsp;</span><b>{rp(b.jumlah)}</b></td></tr>
          <tr><td>Terbilang</td><td><span className="kl">:&nbsp;</span><i>{terbilang(b.jumlah).replace(/^./, (c) => c.toUpperCase())} rupiah</i></td></tr>
          <tr><td>Untuk pembayaran</td><td><span className="kl">:&nbsp;</span>{t ? [t.nama, namaPeriode(t.periode)].filter(Boolean).join(' ') : '-'}</td></tr>
          <tr><td>Metode</td><td><span className="kl">:&nbsp;</span>{b.metode}{b.catatan ? ` — ${b.catatan}` : ''}</td></tr>
          {t && <tr><td>Sisa tagihan</td><td><span className="kl">:&nbsp;</span>{rp(Math.max(0, tagihanBersih(t) - terbayarDari(t, b)))}</td></tr>}
        </tbody>
      </table>
      <TandaTangan kanan={pejabat('bendahara')} tanggal={b.tanggal} />
    </div>
  )
}
// Sisa setelah pembayaran ini: hanya menghitung pembayaran sampai dan termasuk yang sedang dicetak.
let semuaBayar: Pembayaran[] = []
const terbayarDari = (t: Tagihan, b: Pembayaran) => semuaBayar.filter((x) => x.tagihanId === t.id && (x.tanggal < b.tanggal || x.id === b.id || (x.tanggal === b.tanggal && x.noKuitansi <= b.noKuitansi))).reduce((a, x) => a + x.jumlah, 0)

export default function Keuangan() {
  const sekolah = useSekolah()
  const siswa = useCol('siswa'), rombel = useCol('rombel')
  const jenis = useCol('jenisBayar'), tagihan = useCol('tagihan'), bayar = useCol('pembayaran')
  semuaBayar = bayar
  const belum = belumDiBku(bayar, useCol('arsip'))
  const [tab, setTab] = useTab<Tab>('keuangan', 'ringkas')
  const [lewat7, setLewat7] = useState(false)
  const [fRombel, setFRombel] = useState(''), [fStatus, setFStatus] = useState(''), [cari, setCari] = useState('')
  const [buat, setBuat] = useState(false), [bayarT, setBayarT] = useState<Tagihan | null>(null)
  const hariIni = today()

  const rombelAktif = useMemo(() => rombel.filter((r) => r.tahunAjaran === sekolah.tahunAjaranAktif), [rombel, sekolah.tahunAjaranAktif])
  const kelasDari = useMemo(() => { const m = new Map<string, string>(); for (const r of rombelAktif) for (const id of r.siswaIds) if (!m.has(id)) m.set(id, r.nama); return m }, [rombelAktif])
  const sw = useMemo(() => new Map(siswa.map((s) => [s.id, s])), [siswa])
  const tagihanById = useMemo(() => new Map(tagihan.map((t) => [t.id, t])), [tagihan])
  const nama = (id: string) => sw.get(id)?.nama ?? '(siswa dihapus)'

  const baris = tagihan
    .map((t) => ({ t, st: status(t, bayar, hariIni), kelas: kelasDari.get(t.siswaId) ?? '' }))
    .filter((x) => (!fRombel || x.kelas === fRombel) && (!fStatus || x.st === fStatus) && (!cari || nama(x.t.siswaId).toLowerCase().includes(cari.toLowerCase())))
    .sort((a, b) => b.t.jatuhTempo.localeCompare(a.t.jatuhTempo) || nama(a.t.siswaId).localeCompare(nama(b.t.siswaId)))
  const tunggak = daftarTunggakan(tagihan, bayar, hariIni)
  const terakhir = (x: (typeof tunggak)[number]) => x.item.map((i) => i.diingatkan ?? '').sort().pop() || ''
  const batas7 = isoDate(new Date(Date.now() - 7 * 864e5))
  const tunggakTampil = lewat7 ? tunggak.filter((x) => terakhir(x) <= batas7) : tunggak
  const totTagihan = tagihan.reduce((a, t) => a + tagihanBersih(t), 0)
  const totBayar = tagihan.reduce((a, t) => a + terbayar(t, bayar), 0)
  const totTunggak = tunggak.reduce((a, x) => a + x.total, 0)
  const bayarBulanIni = bayar.filter((b) => b.tanggal.startsWith(bulanIni())).reduce((a, b) => a + b.jumlah, 0)

  const cetakKuitansi = (b: Pembayaran) => printDoc(<Kuitansi b={b} siswa={sw.get(b.siswaId)} kelas={kelasDari.get(b.siswaId)} t={tagihanById.get(b.tagihanId)} />)
  const cetakSurat = (siswaId: string) => {
    const t = tunggak.find((x) => x.siswaId === siswaId)!
    printDoc(
      <div className="doc">
        <KopSurat judul="SURAT PEMBERITAHUAN TUNGGAKAN" sub={fmtTanggal(hariIni)} />
        <p style={{ marginTop: 16 }}>Yth. Orang Tua/Wali dari <b>{nama(siswaId)}</b>{kelasDari.get(siswaId) ? ` (Kelas ${kelasDari.get(siswaId)})` : ''},</p>
        <p>Berdasarkan catatan kami, pembayaran berikut belum diterima:</p>
        <table className="nilai" style={{ width: '100%' }}>
          <thead><tr><th>No</th><th>Pembayaran</th><th>Jatuh tempo</th><th>Sisa</th></tr></thead>
          <tbody>{t.item.map((i, n) => <tr key={i.id}><td className="c">{n + 1}</td><td>{[i.nama, namaPeriode(i.periode)].filter(Boolean).join(' ')}</td><td>{fmtTanggal(i.jatuhTempo)}</td><td className="r">{rp(sisa(i, bayar))}</td></tr>)}
            <tr><td colSpan={3}><b>Total</b></td><td className="r"><b>{rp(t.total)}</b></td></tr></tbody>
        </table>
        <p>Mohon pembayaran dapat segera diselesaikan. Terima kasih atas perhatian dan kerja samanya.</p>
        <TandaTangan kanan={pejabat('bendahara')} />
      </div>,
    )
  }
  const cetakDaftarTunggak = () => printDoc(
    <div className="doc">
      <KopSurat judul="DAFTAR TUNGGAKAN PEMBAYARAN SISWA" sub={`Per ${fmtTanggal(hariIni)}`} />
      <table className="nilai" style={{ width: '100%', marginTop: 12 }}>
        <thead><tr><th>No</th><th>Nama</th><th>Kelas</th><th>Rincian</th><th>Terlambat</th><th>Total</th></tr></thead>
        <tbody>{tunggak.map((x, n) => <tr key={x.siswaId}><td className="c">{n + 1}</td><td>{nama(x.siswaId)}</td><td>{kelasDari.get(x.siswaId) ?? '-'}</td><td>{x.item.map((i) => [i.nama, namaPeriode(i.periode)].filter(Boolean).join(' ')).join(', ')}</td><td>{x.hariTerlambat} hari</td><td className="r">{rp(x.total)}</td></tr>)}
          <tr><td colSpan={5}><b>Total tunggakan</b></td><td className="r"><b>{rp(totTunggak)}</b></td></tr></tbody>
      </table>
      <TandaTangan kiri={pejabat('kepsek')} kanan={pejabat('bendahara')} />
    </div>,
  )
  const catatSemua = async () => {
    if (!(await tanya(`${belum.length} pembayaran (${rp(belum.reduce((a, b) => a + b.jumlah, 0))}) belum ada di Buku Kas Umum. Catat sebagai penerimaan? Bila sebagian sudah Anda tulis di BKU dengan nomor bukti lain, periksa dahulu agar tidak tercatat dua kali.`, 'Catat'))) return
    for (const b of belum) await catatBku(b)
    toast(`${belum.length} pembayaran dicatat di Buku Kas Umum`)
  }
  const hapusTagihan = async (t: Tagihan) => {
    const n = bayar.filter((b) => b.tagihanId === t.id).length
    if (!(await tanya(n ? `Hapus tagihan ini beserta ${n} pembayarannya?` : 'Hapus tagihan ini?', 'Hapus'))) return
    for (const b of bayar.filter((x) => x.tagihanId === t.id)) await hapusPembayaran(b.id)
    await remove('tagihan', t.id)
  }

  return (
    <div>
      <PageHead title="Keuangan & SPP" sub={`Tagihan, pembayaran, tunggakan, kuitansi, dan pengingat · TA ${sekolah.tahunAjaranAktif}`}>
        <Btn kind="primary" icon="plus" onClick={() => { if (!jenis.some((j) => j.aktif)) { setTab('jenis'); return toast('Tambahkan jenis pembayaran (mis. SPP) lebih dulu.') } setBuat(true) }}>Buat tagihan</Btn>
      </PageHead>
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[['ringkas', 'Ringkasan'], ['tagihan', `Tagihan (${tagihan.length})`], ['tunggak', `Tunggakan (${tunggak.length})`], ['bayar', `Pembayaran (${bayar.length})`], ['laporan', 'Laporan'], ['jenis', 'Jenis pembayaran']]} />

      {tab === 'ringkas' && (
        <>
          <div className="grid-3">
            <Card title="Total tagihan"><b style={{ fontSize: 22 }}>{rp(totTagihan)}</b></Card>
            <Card title="Sudah dibayar"><b style={{ fontSize: 22 }}>{rp(totBayar)}</b><div className="muted small">Diterima bulan ini: {rp(bayarBulanIni)}</div></Card>
            <Card title="Tunggakan"><b style={{ fontSize: 22 }} className={totTunggak ? 'bad-t' : ''}>{rp(totTunggak)}</b><div className="muted small">{tunggak.length} siswa menunggak</div></Card>
          </div>
          {!tagihan.length && (
            <Card title="Mulai mengelola pembayaran" className="mb">
              <ol className="langkah">
                <li className={jenis.length ? 'ok' : ''}><b>Tentukan jenis pembayaran</b><span>Nama, nominal, dan tanggal jatuh tempo, misalnya SPP bulanan.</span><Btn onClick={() => setTab('jenis')}>{jenis.length ? 'Lihat jenis' : 'Tambah jenis'}</Btn></li>
                <li><b>Buat tagihan</b><span>Sekali tekan untuk semua siswa aktif atau per kelas.</span><Btn disabled={!jenis.some((j) => j.aktif)} onClick={() => setBuat(true)}>Buat tagihan</Btn></li>
                <li><b>Catat pembayaran</b><span>Kuitansi bernomor otomatis langsung siap dicetak.</span><Btn disabled onClick={() => setTab('tagihan')}>Buka tagihan</Btn></li>
                <li><b>Ingatkan tunggakan</b><span>Kirim pesan WhatsApp atau cetak surat pemberitahuan.</span><Btn disabled onClick={() => setTab('tunggak')}>Buka tunggakan</Btn></li>
              </ol>
            </Card>
          )}
          <Card title="Tunggakan terbesar" actions={tunggak.length ? <Btn kind="ghost" onClick={() => setTab('tunggak')}>Lihat semua</Btn> : undefined}>
            {!tunggak.length ? <Empty icon="uang">{tagihan.length ? 'Tidak ada tunggakan. 🎉' : 'Belum ada tagihan. Tambahkan jenis pembayaran, lalu tekan "Buat tagihan".'}</Empty> : (
              <table className="tbl"><tbody>{tunggak.slice(0, 5).map((x) => <tr key={x.siswaId}><td>{nama(x.siswaId)}</td><td>{kelasDari.get(x.siswaId) ?? '-'}</td><td>{x.hariTerlambat} hari</td><td style={{ textAlign: 'right' }}><b>{rp(x.total)}</b></td></tr>)}</tbody></table>
            )}
          </Card>
        </>
      )}

      {tab === 'tagihan' && (
        <Card title={`${baris.length} tagihan`}>
          <div className="filters bar">
            <input aria-label="Cari nama siswa" placeholder="Cari nama siswa…" value={cari} onChange={(e) => setCari(e.target.value)} />
            <select value={fRombel} onChange={(e) => setFRombel(e.target.value)} aria-label="Kelas"><option value="">Semua kelas</option>{rombelAktif.map((r) => <option key={r.id}>{r.nama}</option>)}</select>
            <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} aria-label="Status"><option value="">Semua status</option>{(Object.keys(PILL) as StatusTagihan[]).map((s) => <option key={s}>{s}</option>)}</select>
          </div>
          {!baris.length ? <Empty icon="uang">{tagihan.length ? 'Tidak ada tagihan yang cocok dengan saringan.' : 'Belum ada tagihan. Tekan "Buat tagihan" di kanan atas.'}</Empty> : (
            <div className="table-wrap"><table className="tbl">
              <thead><tr><th>Siswa</th><th>Kelas</th><th>Pembayaran</th><th>Jatuh tempo</th><th className="r">Tagihan</th><th className="r">Dibayar</th><th className="r">Sisa</th><th>Status</th><th /></tr></thead>
              <tbody>{baris.map(({ t, st, kelas }) => (
                <tr key={t.id}>
                  <td><b>{nama(t.siswaId)}</b></td><td>{kelas || '-'}</td><td>{[t.nama, namaPeriode(t.periode)].filter(Boolean).join(' ')}</td><td>{fmtTanggal(t.jatuhTempo)}</td>
                  <td className="r">{rp(tagihanBersih(t))}{t.potongan ? <small className="muted"> (−{rp(t.potongan)})</small> : null}</td><td className="r">{rp(terbayar(t, bayar))}</td><td className="r">{rp(sisa(t, bayar))}</td>
                  <td><span className={`pill ${PILL[st]}`}>{st}</span></td>
                  <td className="row-actions">{st !== 'Lunas' && <Btn kind="primary" onClick={() => setBayarT(t)}>Bayar</Btn>}<Btn icon="trash" kind="ghost" title="Hapus" onClick={() => void hapusTagihan(t)} /></td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </Card>
      )}

      {tab === 'tunggak' && (
        <Card title={`${tunggak.length} siswa menunggak · ${rp(totTunggak)}`} actions={tunggak.length ? <div className="filters"><label className="chk"><input type="checkbox" checked={lewat7} onChange={(e) => setLewat7(e.target.checked)} /> Belum diingatkan 7 hari terakhir</label><Btn icon="print" onClick={cetakDaftarTunggak}>Cetak daftar</Btn></div> : undefined}>
          {!tunggak.length ? <Empty icon="validasi">Tidak ada tunggakan.</Empty> : (
            <div className="table-wrap"><table className="tbl">
              <thead><tr><th>Siswa</th><th>Kelas</th><th>Rincian</th><th className="r">Terlambat</th><th className="r">Total</th><th>Terakhir diingatkan</th><th className="r">Pengingat</th></tr></thead>
              <tbody>{tunggakTampil.map((x) => (
                <tr key={x.siswaId}>
                  <td><b>{nama(x.siswaId)}</b></td><td>{kelasDari.get(x.siswaId) ?? '-'}</td>
                  <td className="small">{x.item.map((i) => [i.nama, namaPeriode(i.periode)].filter(Boolean).join(' ')).join(', ')}</td>
                  <td className="r">{x.hariTerlambat} hari</td><td className="r"><b>{rp(x.total)}</b></td><td>{terakhir(x) ? fmtTanggal(terakhir(x)) : <span className="muted">Belum pernah</span>}</td>
                  <td className="row-actions">
                    <Btn kind="primary" onClick={() => void kirimPengingat(x.siswaId)} title={sw.get(x.siswaId) && teleponOrtu(sw.get(x.siswaId)!) ? 'Buka WhatsApp dengan pesan siap kirim' : 'Nomor orang tua/wali belum diisi'}>WhatsApp</Btn>
                    <Btn kind="ghost" onClick={() => void kirimPengingat(x.siswaId, 'salin')}>Salin</Btn>
                    <Btn kind="ghost" icon="print" onClick={() => cetakSurat(x.siswaId)}>Surat</Btn>
                  </td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
          <p className="muted small">Aplikasi tidak mengirim pesan otomatis di latar belakang: tombol WhatsApp membuka percakapan dengan pesan yang sudah terisi, lalu Anda menekan kirim.</p>
        </Card>
      )}

      {tab === 'bayar' && (
        <Card title={`${bayar.length} pembayaran`} actions={belum.length ? <Btn icon="induk" onClick={() => void catatSemua()}>Catat {belum.length} ke Buku Kas Umum</Btn> : undefined}>
          {!bayar.length ? <Empty icon="uang">Belum ada pembayaran. Buka tab Tagihan, lalu tekan "Bayar" pada tagihan siswa.</Empty> : (
            <div className="table-wrap"><table className="tbl">
              <thead><tr><th>No. kuitansi</th><th>Tanggal</th><th>Siswa</th><th>Untuk</th><th>Metode</th><th className="r">Jumlah</th><th /></tr></thead>
              <tbody>{[...bayar].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.noKuitansi.localeCompare(a.noKuitansi)).map((b) => {
                const t = tagihanById.get(b.tagihanId)
                return (
                  <tr key={b.id}>
                    <td>{b.noKuitansi}</td><td>{fmtTanggal(b.tanggal)}</td><td>{nama(b.siswaId)}</td><td>{t ? [t.nama, namaPeriode(t.periode)].filter(Boolean).join(' ') : '-'}</td><td>{b.metode}</td><td className="r">{rp(b.jumlah)}</td>
                    <td className="row-actions"><Btn kind="ghost" icon="print" onClick={() => cetakKuitansi(b)}>Kuitansi</Btn><Btn icon="trash" kind="ghost" title="Hapus" onClick={async () => { if (await tanya(`Hapus pembayaran ${b.noKuitansi}? Tagihan kembali belum terbayar dan catatannya di Buku Kas Umum ikut dihapus.`, 'Hapus')) await hapusPembayaran(b.id) }} /></td>
                  </tr>
                )
              })}</tbody>
            </table></div>
          )}
        </Card>
      )}

      {tab === 'laporan' && <LaporanKeuangan />}
      {tab === 'jenis' && <PanelJenis jenis={jenis} />}
      {buat && <ModalBuat jenis={jenis.filter((j) => j.aktif)} onClose={() => setBuat(false)} />}
      {bayarT && <ModalBayar t={bayarT} nama={nama(bayarT.siswaId)} onClose={(b) => { setBayarT(null); if (b) cetakKuitansi(b) }} />}
    </div>
  )
}

function PanelJenis({ jenis }: { jenis: JenisBayar[] }) {
  const baru = (): JenisBayar => ({ id: uid(), nama: '', nominal: 0, periode: 'bulanan', tanggalTempo: 10, aktif: true, sumber: SUMBER_BAYAR })
  const [f, setF] = useState<JenisBayar>(baru())
  const set = (p: Partial<JenisBayar>) => setF((o) => ({ ...o, ...p }))
  const simpan = async () => {
    if (!f.nama.trim() || !(f.nominal > 0)) return toast('Isi nama dan nominal.')
    await put('jenisBayar', { ...f, nama: f.nama.trim() }); setF(baru()); toast('Jenis pembayaran disimpan')
  }
  return (
    <Card title="Jenis pembayaran">
      <div className="form-grid g6">
        <Field label="Nama" span={3}><Inp obj={f} k="nama" set={set} placeholder="mis. SPP, Uang gedung, Seragam" /></Field>
        <Field label="Nominal (Rp)"><Inp obj={f} k="nominal" set={set} type="number" min={0} /></Field>
        <Field label="Periode"><Sel obj={f} k="periode" set={set} options={[['bulanan', 'Bulanan'], ['sekali', 'Sekali bayar']]} /></Field>
        <Field label={f.periode === 'bulanan' ? 'Tanggal jatuh tempo' : 'Tgl tempo (bulan Juli)'}><Inp obj={f} k="tanggalTempo" set={set} type="number" min={1} max={31} /></Field>
        <Field label="Jenjang (opsional)" span={3}><Sel obj={f} k="jenjang" set={set} empty="Semua jenjang" options={[...JENJANG]} /></Field>
        <Field label="Sumber dana di Buku Kas Umum" span={3}><Sel obj={f} k="sumber" set={set} options={SUMBER_DANA} /></Field>
      </div>
      <div className="filters bar"><Btn icon="plus" kind="primary" onClick={() => void simpan()}>Tambah</Btn></div>
      {!jenis.length ? <Empty icon="uang">Belum ada jenis pembayaran. Isi kolom di atas, lalu tekan "Tambah".</Empty> : (
        <table className="tbl"><thead><tr><th>Nama</th><th>Nominal</th><th>Periode</th><th>Tempo</th><th>Sumber dana BKU</th><th>Aktif</th><th /></tr></thead>
          <tbody>{jenis.map((j) => (
            <tr key={j.id}>
              <td><input aria-label="Nama jenis pembayaran" value={j.nama} onChange={(e) => void put('jenisBayar', { ...j, nama: e.target.value })} /></td>
              <td><input aria-label="Nominal" type="number" min={0} value={j.nominal} onChange={(e) => void put('jenisBayar', { ...j, nominal: Number(e.target.value) || 0 })} style={{ width: 120 }} /></td>
              <td>{j.periode === 'bulanan' ? 'Bulanan' : 'Sekali'}{j.jenjang ? ` · ${j.jenjang}` : ''}</td>
              <td>tgl {j.tanggalTempo}</td>
              <td><select aria-label={`Sumber dana ${j.nama}`} value={j.sumber ?? SUMBER_BAYAR} onChange={(e) => void put('jenisBayar', { ...j, sumber: e.target.value })}>{SUMBER_DANA.map((o) => <option key={o}>{o}</option>)}</select></td>
              <td><input type="checkbox" checked={j.aktif} onChange={(e) => void put('jenisBayar', { ...j, aktif: e.target.checked })} aria-label="Aktif" /></td>
              <td className="row-actions"><Btn icon="trash" kind="ghost" title="Hapus" onClick={async () => { if (await tanya(`Hapus jenis "${j.nama}"? Tagihan yang sudah dibuat tidak ikut terhapus.`, 'Hapus')) await remove('jenisBayar', j.id) }} /></td>
            </tr>
          ))}</tbody></table>
      )}
      <p className="muted small">Perubahan nominal hanya berlaku untuk tagihan yang dibuat sesudahnya. Setiap pembayaran otomatis tercatat di Buku Kas Umum menurut sumber dananya.</p>
    </Card>
  )
}

function ModalBuat({ jenis, onClose }: { jenis: JenisBayar[]; onClose: () => void }) {
  const sekolah = useSekolah()
  const rombel = useCol('rombel').filter((r) => r.tahunAjaran === sekolah.tahunAjaranAktif)
  const siswa = useCol('siswa'), tagihan = useCol('tagihan')
  const [jid, setJid] = useState(jenis[0]?.id ?? ''), [rid, setRid] = useState(''), [periode, setPeriode] = useState(bulanIni()), [potong, setPotong] = useState(0)
  const j = jenis.find((x) => x.id === jid)
  const ids = useMemo(() => {
    const aktif = new Set(siswa.filter((s) => s.status === 'Aktif').map((s) => s.id))
    const dari = rid ? (rombel.find((r) => r.id === rid)?.siswaIds ?? []) : [...new Set(rombel.flatMap((r) => r.siswaIds))]
    return dari.filter((id) => aktif.has(id))
  }, [rid, rombel, siswa])
  const proses = async () => {
    if (!j) return
    const per = j.periode === 'bulanan' ? periode : 'sekali'
    const baru = buatTagihan(j, ids, per, sekolah.tahunAjaranAktif, tagihan, uid)
      .map((t) => (potong > 0 ? { ...t, potongan: Math.min(potong, t.jumlah) } : t))
    for (const t of baru) await put('tagihan', t)
    toast(baru.length ? `${baru.length} tagihan dibuat${ids.length - baru.length ? `, ${ids.length - baru.length} sudah ada` : ''}` : 'Semua siswa sudah memiliki tagihan ini')
    onClose()
  }
  return (
    <Modal title="Buat tagihan" onClose={onClose} footer={<><Btn onClick={onClose}>Batal</Btn><Btn kind="primary" disabled={!j || !ids.length} onClick={() => void proses()}>Buat {ids.length} tagihan</Btn></>}>
      <div className="form-grid">
        <Field label="Jenis pembayaran" span={2}><select value={jid} onChange={(e) => setJid(e.target.value)}>{jenis.map((x) => <option key={x.id} value={x.id}>{x.nama} · {rp(x.nominal)}{x.periode === 'bulanan' ? '/bln' : ''}</option>)}</select></Field>
        <Field label="Kelas" span={2}><select value={rid} onChange={(e) => setRid(e.target.value)}><option value="">Semua kelas aktif</option>{rombel.map((r) => <option key={r.id} value={r.id}>{r.nama}</option>)}</select></Field>
        {j?.periode === 'bulanan' && <Field label="Bulan" span={2} hint={periode ? namaPeriode(periode) : BULAN[0]}><input type="month" value={periode} onChange={(e) => setPeriode(e.target.value)} /></Field>}
        <Field label="Potongan per siswa (Rp, opsional)" span={2}><input type="number" min={0} value={potong || ''} onChange={(e) => setPotong(Number(e.target.value) || 0)} /></Field>
      </div>
      <p className="muted small">{ids.length} siswa aktif akan ditagih. Siswa yang sudah memiliki tagihan yang sama dilewati. Potongan/beasiswa tiap siswa bisa diubah kemudian.</p>
    </Modal>
  )
}

function ModalBayar({ t, nama, onClose }: { t: Tagihan; nama: string; onClose: (b?: Pembayaran) => void }) {
  const bayar = useCol('pembayaran')
  const s = sisa(t, bayar)
  const [jumlah, setJumlah] = useState(s), [tanggal, setTanggal] = useState(today()), [metode, setMetode] = useState<Pembayaran['metode']>('Tunai'), [cat, setCat] = useState(''), [pot, setPot] = useState(t.potongan ?? 0)
  const simpan = async () => {
    if (pot !== (t.potongan ?? 0)) await put('tagihan', { ...t, potongan: pot || undefined })
    if (!(jumlah > 0)) return onClose()
    const sisaBaru = Math.max(0, t.jumlah - pot - terbayar(t, bayar))
    if (jumlah > sisaBaru && !(await tanya(`Jumlah melebihi sisa tagihan (${rp(sisaBaru)}). Tetap simpan?`, 'Simpan'))) return
    const b: Pembayaran = { id: uid(), tagihanId: t.id, siswaId: t.siswaId, tanggal, jumlah, metode, noKuitansi: nomorKuitansi(bayar, tanggal), catatan: cat.trim() || undefined }
    await put('pembayaran', b)
    await catatBku(b)
    toast(`Pembayaran ${rp(jumlah)} tercatat (${b.noKuitansi}) dan masuk Buku Kas Umum`)
    onClose(b)
  }
  return (
    <Modal title={`Bayar · ${nama}`} onClose={() => onClose()} footer={<><Btn onClick={() => onClose()}>Batal</Btn><Btn kind="primary" onClick={() => void simpan()}>Simpan & cetak kuitansi</Btn></>}>
      <p style={{ marginTop: 0 }}>{[t.nama, namaPeriode(t.periode)].filter(Boolean).join(' ')} · tagihan {rp(t.jumlah)} · sudah dibayar {rp(terbayar(t, bayar))} · <b>sisa {rp(s)}</b></p>
      <div className="form-grid">
        <Field label="Jumlah dibayar (Rp)" span={2}><input type="number" min={0} value={jumlah || ''} onChange={(e) => setJumlah(Number(e.target.value) || 0)} autoFocus /></Field>
        <Field label="Tanggal" span={2}><input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} /></Field>
        <Field label="Metode" span={2}><select value={metode} onChange={(e) => setMetode(e.target.value as Pembayaran['metode'])}>{METODE_BAYAR.map((m) => <option key={m}>{m}</option>)}</select></Field>
        <Field label="Potongan/beasiswa tagihan ini (Rp)" span={2}><input type="number" min={0} value={pot || ''} onChange={(e) => setPot(Number(e.target.value) || 0)} /></Field>
        <Field label="Catatan" span={4}><input value={cat} onChange={(e) => setCat(e.target.value)} placeholder="mis. dibayar oleh ibu, transfer BRI" /></Field>
      </div>
    </Modal>
  )
}
