import { type CSSProperties, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useCari } from '../kelas'
import { KalenderPendidikan } from '../KalenderPendidikan'
import { PanelLayanan } from '../PanelLayanan'
import { LabelBukuModal } from '../LabelBuku'
import {
  BIDANG_REGISTER, IKON_BIDANG, TEMA_BIDANG, bidangDefId, bidangEfektif, DOKDEF_REGISTER, DOK_REGISTER, STATUS_DOKUMEN, barisRegister, dokDefId, dokId, dokumenBidang, dokumenJatuhTempo, nomorOtomatis, ringkasBidang, totalKolom, fieldTahun,
  type Bidang, type FieldDef, type ItemDef, type RegisterDef,
} from '../administrasi'
import { LABEL_AJUAN, bolehSahkan, registerSurat } from '../aturanPersetujuan'
import { TemplateSiap } from '../PilihTemplate'
import { REGISTER_BANK, templateBank } from '../templateRapor'
import { LabelInventaris, OpnameInventaris, butirInventaris } from '../inventaris'
import { CetakDaftar, CetakItem, labelNilai } from '../cetakAdministrasi'
import { Icon } from '../icons'
import { JadwalMingguan } from '../JadwalMingguan'
import { siapDiterima, siswaDariPendaftar } from '../spmb'
import { TerimaSiswa } from '../TerimaSiswa'
import { getSekolah, put, remove, useCol } from '../store'
import { useCakupan } from '../security/cakupan'
import { boleh, bolehBidang, getSesi } from '../security/sesi'
import type { Arsip, Lampiran, NilaiArsip } from '../types'
import { Btn, Card, Empty, Field, Modal, PageHead, Ringkas, Tabs, printDoc, tanya, toast, useNav } from '../ui'
import { BULAN, fmtTanggal, readFileAsDataUrl, today, uid } from '../util'

export const rupiah = (v: NilaiArsip) => (v === undefined || v === '' ? '' : `Rp ${Number(v).toLocaleString('id-ID')}`)
const MAKS_LAMPIRAN = 2 * 1024 * 1024

/** Susun isian per baris 4 kolom: sisa kolom di ujung baris diberikan ke isian terakhir agar rata kanan. */
function rapatkan(items: { key: string; span: number; node: (span: number) => ReactNode }[]) {
  const spans = items.map((i) => Math.min(4, i.span))
  let used = 0
  for (let i = 0; i < items.length; i++) {
    if (used + spans[i] > 4) { spans[i - 1] += 4 - used; used = 0 }
    used += spans[i]
    if (used === 4) used = 0
  }
  if (used > 0) spans[items.length - 1] += 4 - used
  return items.map((it, i) => it.node(spans[i]))
}

type Lokasi = { bidang?: string; reg?: string }
/** Posisi terakhir di Administrasi, dipulihkan saat pengguna menekan "Kembali" dari modul terkait. */
let lokKembali: Lokasi | null = null
/** Panggil sebelum nav.open('administrasi') untuk langsung membuka satu buku. */
export const keBuku = (bidang: string, reg: string) => { lokKembali = { bidang, reg }; window.dispatchEvent(new Event('simas-buku')) }

function BackBar({ onBack, ke, children }: { onBack: () => void; ke: string; children: ReactNode }) {
  useEffect(() => {
    // Alt+← atau tombol "back" mouse juga kembali ke menu sebelumnya
    const k = (e: KeyboardEvent) => { if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); onBack() } }
    const m = (e: MouseEvent) => { if (e.button === 3) { e.preventDefault(); onBack() } }
    window.addEventListener('keydown', k); window.addEventListener('mouseup', m)
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('mouseup', m) }
  }, [onBack])
  return (
    <div className="back-bar">
      <Btn icon="chevL" onClick={onBack} title={`Kembali ke ${ke} (Alt+←)`}>Kembali</Btn>
      <div className="crumb">{children}</div>
    </div>
  )
}

export default function Administrasi() {
  const [lok, setLokState] = useState<Lokasi>(() => { const l = lokKembali ?? {}; lokKembali = null; return l })
  useEffect(() => { const f = () => { if (lokKembali) { setLokState(lokKembali); lokKembali = null } }; window.addEventListener('simas-buku', f); return () => window.removeEventListener('simas-buku', f) }, [])
  const setLok = (l: Lokasi) => { setLokState(l); document.querySelector('.content')?.scrollTo(0, 0) }
  const arsip = useCol('arsip')
  const semua = bidangEfektif(arsip, true)
  const bidang = semua.filter((b) => !b.tersembunyi && bolehBidang(b.id))
  const b = bidang.find((x) => x.id === lok.bidang)
  const r = b?.items.find((i): i is Extract<ItemDef, { jenis: 'register' }> => i.jenis === 'register' && i.reg.id === lok.reg)?.reg
  if (b && r) return <RegisterView bidang={b} reg={r} onBack={() => setLok({ bidang: b.id })} />
  if (b) return <BidangView bidang={b} onBack={() => setLok({})} onHapus={() => setLok({})} onReg={(id) => setLok({ bidang: b.id, reg: id })} />
  return <Beranda bidang={bidang} tersembunyi={semua.filter((b) => b.tersembunyi)} onOpen={(id) => setLok({ bidang: id })} />
}

// ---------- Beranda: 8 kartu bidang ----------
function Beranda({ bidang, tersembunyi, onOpen }: { bidang: Bidang[]; tersembunyi: Bidang[]; onOpen: (id: string) => void }) {
  const arsip = useCol('arsip')
  const [formB, setFormB] = useState<Arsip | null>(null)
  const tempo = dokumenJatuhTempo(arsip)
  const jml = bidang.map((b) => ringkasBidang(b, arsip))
  return (
    <div>
      <PageHead title="Administrasi Sekolah" sub={`${bidang.length} bidang administrasi: buku/register, dokumen wajib, dan modul terkait`}>
        <Btn icon="plus" kind="primary" onClick={() => setFormB(baruBidang())}>Tambah bidang</Btn>
      </PageHead>
      <Ringkas butir={[
        { l: 'Buku & register', v: jml.reduce((a, s) => a + s.register, 0), ket: `${bidang.length} bidang`, icon: 'induk' },
        { l: 'Catatan tersimpan', v: jml.reduce((a, s) => a + s.catatan, 0), ket: 'semua buku', icon: 'administrasi' },
        { l: 'Dokumen wajib', v: `${jml.reduce((a, s) => a + s.dokAda, 0)}/${jml.reduce((a, s) => a + s.dokumen, 0)}`, ket: 'sudah tersedia', icon: 'validasi', nada: jml.every((s) => s.dokAda === s.dokumen) ? 'ok' : 'warn' },
        { l: 'Perlu diperbarui', v: tempo.length, ket: 'habis atau segera berakhir', icon: 'surat', nada: tempo.length ? 'bad' : 'ok' },
      ]} />
      {tempo.length > 0 && (
        <div className="notice warn mb">
          <b>Dokumen perlu diperbarui:</b>{' '}
          {tempo.slice(0, 4).map((t, i) => <span key={i}>{i ? ' · ' : ''}{t.nama} ({t.lewat ? 'habis' : 'berakhir'} {fmtTanggal(t.berlaku)})</span>)}
          {tempo.length > 4 && ` dan ${tempo.length - 4} lainnya`}
        </div>
      )}
      {!bidang.length && <Empty>Jenis akun Anda belum diberi akses ke bidang administrasi mana pun.</Empty>}
      <div className="adm-list" role="list">
        <div className="adm-list-h" aria-hidden>
          <span>No</span><span>Bidang administrasi</span><span className="r">Buku</span><span className="r">Catatan</span><span className="r">Dokumen wajib</span><span />
        </div>
        {bidang.map((b) => {
          const s = ringkasBidang(b, arsip)
          const lengkap = s.dokumen > 0 && s.dokAda === s.dokumen
          return (
            <button key={b.id} role="listitem" className={`adm-row t-${b.tema}`} onClick={() => onOpen(b.id)}>
              <span className="adm-no2">{b.no}</span>
              <span className="adm-nama">
                <span className="adm-ikon2"><Icon name={b.ikon} size={20} /></span>
                <span><b>{b.nama}</b><small>{b.ket}</small></span>
              </span>
              <span className="r">{s.register}</span>
              <span className="r">{s.catatan}</span>
              <span className="r">{s.dokumen ? <em className={`pill ${lengkap ? 'ok' : s.dokAda ? 'warn' : ''}`}>{s.dokAda}/{s.dokumen}</em> : <span className="muted">-</span>}</span>
              <span className="adm-go"><Icon name="chevR" size={16} /></span>
            </button>
          )
        })}
      </div>
      {tersembunyi.length > 0 && (
        <p className="muted small mt">Bidang disembunyikan: {tersembunyi.map((b, i) => (
          <span key={b.id}>{i ? ', ' : ''}{b.nama} <button className="link" onClick={() => remove('arsip', bidangDefId(b.id), true)}>tampilkan</button></span>
        ))}</p>
      )}
      {formB && <FormBidang awal={formB} onClose={() => setFormB(null)} />}
    </div>
  )
}

const baruBidang = (): Arsip => ({ id: bidangDefId('x-' + uid()), register: BIDANG_REGISTER, data: { tema: 'biru', ikon: 'umum' }, dibuat: new Date().toISOString() })

function FormBidang({ awal, onClose }: { awal: Arsip; onClose: () => void }) {
  return (
    <FormArsip
      judul={awal.data.nama ? 'Ubah bidang administrasi' : 'Tambah bidang administrasi'}
      fields={[
        { k: 'nama', l: 'Nama bidang', wajib: true, span: 4 },
        { k: 'ket', l: 'Keterangan', span: 4 },
        { k: 'tema', l: 'Warna', t: 'select', opsi: TEMA_BIDANG, wajib: true, span: 2 },
        { k: 'ikon', l: 'Ikon', t: 'select', opsi: IKON_BIDANG, wajib: true, span: 2 },
      ]}
      awal={awal} onClose={onClose}
      onSimpan={async (a) => { await put('arsip', a); toast('Bidang disimpan. Tambahkan dokumen wajib di dalamnya.') }}
    />
  )
}

/** Jumlah kolom yang membagi habis jumlah kartu, agar baris terakhir tidak menyisakan ruang kosong. */
const kolomPas = (n: number) => ({ '--kol': n <= 5 ? n : [5, 4, 3].find((k) => n % k === 0) ?? 4 }) as CSSProperties

// ---------- Isi satu bidang ----------
function BidangView({ bidang, onBack, onReg, onHapus }: { bidang: Bidang; onBack: () => void; onReg: (id: string) => void; onHapus: () => void }) {
  const arsip = useCol('arsip')
  const [formB, setFormB] = useState<Arsip | null>(null)
  const hapusBidang = async () => {
    if (bidang.kustom) {
      if (!(await tanya('Hapus bidang "' + bidang.nama + '" beserta daftar dokumen wajibnya? Status dan lampiran dokumen ikut terhapus.', 'Hapus'))) return
      const defs = arsip.filter((a) => a.register === DOKDEF_REGISTER && a.data.bidang === bidang.id)
      for (const d of defs) { await remove('arsip', d.id); await remove('arsip', dokId(d.id.slice(7))) }
      await remove('arsip', bidangDefId(bidang.id))
      toast('Bidang dihapus')
    } else {
      if (!(await tanya('Sembunyikan bidang bawaan "' + bidang.nama + '"? Data tidak dihapus dan bidang dapat ditampilkan kembali.', 'Sembunyikan'))) return
      await put('arsip', { id: bidangDefId(bidang.id), register: BIDANG_REGISTER, data: { sembunyi: 'Ya' }, dibuat: new Date().toISOString() })
    }
    onHapus()
  }
  const nav = useNav()
  const halaman = bidang.items.filter((i): i is Extract<ItemDef, { jenis: 'halaman' }> => i.jenis === 'halaman')
  const regs = bidang.items.filter((i): i is Extract<ItemDef, { jenis: 'register' }> => i.jenis === 'register')
  const doks = dokumenBidang(bidang, arsip)
  return (
    <div>
      <BackBar onBack={onBack} ke="Administrasi Sekolah"><button className="link" onClick={onBack}>Administrasi Sekolah</button> / <b>{bidang.nama}</b></BackBar>
      <div className={`adm-head t-${bidang.tema}`}>
        <span className="adm-ikon"><Icon name={bidang.ikon} size={28} /></span>
        <div><h2>{bidang.nama}</h2><p className="muted">{bidang.ket}</p></div>
        <div className="adm-aksi">
        {bidang.kustom && <Btn icon="edit" onClick={() => setFormB(arsip.find((a) => a.id === bidangDefId(bidang.id)) ?? null)}>Ubah bidang</Btn>}
        <Btn kind="ghost" onClick={hapusBidang}>{bidang.kustom ? 'Hapus bidang' : 'Sembunyikan bidang'}</Btn>
        </div>
      </div>
      {formB && <FormBidang awal={formB} onClose={() => setFormB(null)} />}

      {halaman.length > 0 && (
        <>
          <h4 className="sec">Modul terkait</h4>
          <div className="adm-items" style={kolomPas(halaman.length)}>
            {halaman.map((h) => (
              <button key={h.page} className="adm-item link-item" onClick={() => nav.open(h.page, { label: bidang.nama, page: 'administrasi', onBack: () => { lokKembali = { bidang: bidang.id } } })}>
                <b>{h.nama} <Icon name="chevR" size={14} /></b><span>{h.ket}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {regs.length > 0 && (
        <>
          <h4 className="sec">Buku dan register</h4>
          <div className="adm-items" style={kolomPas(regs.length)}>
            {regs.map(({ reg }) => {
              const jml = arsip.filter((a) => a.register === reg.id).length
              return (
                <button key={reg.id} className="adm-item" onClick={() => onReg(reg.id)}>
                  <b>{reg.nama}</b><span>{reg.ket}</span>
                  <small className={jml ? 'ok-t' : 'muted'}>{jml ? `${jml} catatan` : 'Belum ada catatan'}</small>
                </button>
              )
            })}
          </div>
        </>
      )}

      <DokumenWajib bidang={bidang} doks={doks} arsip={arsip} />
    </div>
  )
}

function DokumenWajib({ bidang, doks, arsip }: { bidang: Bidang; doks: Extract<ItemDef, { jenis: 'dokumen' }>[]; arsip: Arsip[] }) {
  const [def, setDef] = useState<{ item?: Extract<ItemDef, { jenis: 'dokumen' }>; a: Arsip } | null>(null)
  const [edit, setEdit] = useState<{ item: Extract<ItemDef, { jenis: 'dokumen' }>; a: Arsip } | null>(null)
  const kini = today()
  return (
    <Card title={`Dokumen wajib (${doks.filter((d) => arsip.find((a) => a.id === dokId(d.id))?.data.status === 'Ada').length}/${doks.length} lengkap)`} className="mt" actions={<Btn icon="plus" onClick={() => setDef({ a: { id: dokDefId('x-' + uid()), register: DOKDEF_REGISTER, data: { bidang: bidang.id, berlaku: '' }, dibuat: new Date().toISOString() } })}>Tambah dokumen</Btn>}>
      {doks.length === 0 && <p className="muted small">Belum ada dokumen wajib pada bidang ini. Gunakan "Tambah dokumen" untuk menyusun daftar sesuai kebutuhan sekolah.</p>}
      {doks.length > 0 && <div className="table-wrap">
        <table className="tbl">
          <thead><tr><th>Dokumen</th><th>Status</th><th>Nomor</th><th>Tanggal</th><th>Berlaku s.d.</th><th>Berkas</th><th></th></tr></thead>
          <tbody>
            {doks.map((d) => {
              const a = arsip.find((x) => x.id === dokId(d.id))
              const st = String(a?.data.status ?? 'Belum ada')
              const bl = a?.data.berlaku ? String(a.data.berlaku) : ''
              return (
                <tr key={d.id}>
                  <td><b>{d.nama}</b><div className="muted small">{d.ket}</div></td>
                  <td><span className={`pill ${st === 'Ada' ? 'ok' : st === 'Perlu diperbarui' ? 'warn' : ''}`}>{st}</span></td>
                  <td>{a?.data.nomor ?? '-'}</td>
                  <td className="nowrap">{a?.data.tanggal ? fmtTanggal(String(a.data.tanggal)) : '-'}</td>
                  <td className={`nowrap ${bl && bl < kini ? 'bad-t' : ''}`}>{bl ? fmtTanggal(bl) : '-'}</td>
                  <td>{a?.lampiran?.length ? <LampiranLink l={a.lampiran[0]} /> : <span className="muted">-</span>}</td>
                  <td className="row-actions"><Btn icon="edit" kind="ghost" onClick={() => setEdit({ item: d, a: a ?? { id: dokId(d.id), register: DOK_REGISTER, data: { status: 'Belum ada' }, dibuat: new Date().toISOString() } })}>Perbarui</Btn>
                    <Btn kind="ghost" onClick={() => setDef({ item: d, a: arsip.find((x) => x.id === dokDefId(d.id)) ?? { id: dokDefId(d.id), register: DOKDEF_REGISTER, data: { bidang: bidang.id, nama: d.nama, ket: d.ket, berlaku: d.berlaku ? 'Ya' : '' }, dibuat: new Date().toISOString() } })}>Ubah</Btn></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>}
      {def && (
        <FormArsip
          judul={def.item ? 'Ubah dokumen wajib' : 'Tambah dokumen wajib'}
          fields={[
            { k: 'nama', l: 'Nama dokumen', wajib: true, span: 4 },
            { k: 'ket', l: 'Keterangan / dasar kewajiban', span: 4 },
            { k: 'berlaku', l: 'Memiliki masa berlaku?', t: 'select', opsi: ['Ya'], span: 2 },
          ]}
          awal={def.a} onClose={() => setDef(null)}
          onSimpan={async (a) => { await put('arsip', { ...a, data: { ...a.data, bidang: bidang.id } }); toast('Daftar dokumen wajib disimpan') }}
          onHapus={def.item ? async () => {
            const k = def.item!
            if (k.kustom) { await remove('arsip', dokDefId(k.id)); await remove('arsip', dokId(k.id)) }
            else await put('arsip', { ...def.a, data: { ...def.a.data, sembunyi: 'Ya' } })
            setDef(null); toast(k.kustom ? 'Dokumen dihapus dari daftar' : 'Dokumen bawaan disembunyikan')
          } : undefined}
        />
      )}
      {edit && (
        <FormArsip
          judul={edit.item.nama}
          fields={[
            { k: 'status', l: 'Status', t: 'select', opsi: STATUS_DOKUMEN, wajib: true },
            { k: 'nomor', l: 'Nomor dokumen' }, { k: 'tanggal', l: 'Tanggal terbit', t: 'date' },
            ...(edit.item.berlaku ? [{ k: 'berlaku', l: 'Berlaku sampai', t: 'date' } as FieldDef] : []),
            { k: 'ket', l: 'Keterangan', span: 4 },
          ]}
          awal={edit.a} lampiran onClose={() => setEdit(null)}
          onSimpan={async (a) => { await put('arsip', a); toast('Status dokumen disimpan') }}
        />
      )}
    </Card>
  )
}

// ---------- Satu buku/register ----------
function RegisterView({ bidang, reg, onBack }: { bidang: Bidang; reg: RegisterDef; onBack: () => void }) {
  const arsip = useCol('arsip')
  const [q, setQ] = useCari('administrasi')
  const [tahun, setTahun] = useState('')
  const [bulan, setBulan] = useState('')
  const [kel, setKel] = useState('')
  const [edit, setEdit] = useState<Arsip | null>(null)
  const [hapus, setHapus] = useState('')
  const [alat, setAlat] = useState<'' | 'label' | 'opname' | 'terima'>('')
  const [lihat, setLihat] = useState<'minggu' | 'daftar'>('minggu'), bank = REGISTER_BANK.includes(reg.id), siapPakai = bank && lihat === 'minggu'
  const butirInv = useMemo(() => (reg.id === 'inventaris' ? butirInventaris(arsip) : []), [reg.id, arsip])
  useEffect(() => { if (!hapus) return; const t = setTimeout(() => setHapus(''), 4000); return () => clearTimeout(t) }, [hapus])

  const surat = registerSurat(reg), sah = bolehSahkan(surat ? 'Surat' : 'Cuti', getSesi(), getSekolah())
  const ajukan = async (a: Arsip) => {
    const s = getSesi()
    await put('arsip', { ...a, setuju: { ...(a.setuju ?? { pengaju: s?.akun.username, namaPengaju: s?.akun.nama, diajukan: today() }), ...(sah ? { status: 'disetujui', pemeriksa: s?.akun.nama, tanggal: today(), catatan: undefined } : { status: 'diajukan', diajukan: today() }) } })
    toast(sah ? 'Surat disetujui' : 'Surat diajukan ke kepala sekolah')
  }
  const cak = useCakupan()
  const siswa = useCol('siswa')
  // Guru dan wali kelas hanya melihat catatan siswa di kelasnya sendiri
  const semua = useMemo(() => {
    const kSiswa = cak.terbatas ? reg.fields.filter((f) => f.t === 'siswa').map((f) => f.k) : []
    return barisRegister(reg, arsip).filter((r) => kSiswa.every((k) => !r.d[k] || cak.siswa(String(r.d[k]))))
  }, [reg, arsip, cak])
  const minggu = reg.id === 'jadwal' && lihat === 'minggu', kalender = reg.id === 'kaldik' && lihat === 'minggu'
  const siap = reg.id === 'spmb' ? siapDiterima(arsip, siswa).length : 0
  const tg = reg.tanggal
  const tahunList = tg ? [...new Set(semua.map((r) => String(r.d[tg] ?? '').slice(0, 4)).filter(Boolean))].sort().reverse() : []
  const tglAkhir = tg ? semua.map((r) => String(r.d[tg] ?? '')).sort().pop() : ''
  const ubahAkhir = semua.map((r) => r.a.diubah ?? r.a.dibuat).sort().pop()
  const kelompokKas = reg.kas?.kelompok
  const fieldKel = kelompokKas ? reg.fields.find((f) => f.k === kelompokKas) : undefined

  // Saldo dihitung ulang untuk subset kelompok (mis. per sumber dana), lalu difilter periode.
  const baris = useMemo(() => {
    let rows = semua
    if (kel && kelompokKas) {
      let saldo = 0
      rows = rows.filter((r) => r.d[kelompokKas] === kel).map((r) => { saldo += Number(r.d[reg.kas!.masuk] ?? 0) - Number(r.d[reg.kas!.keluar] ?? 0); return { ...r, saldo } })
    }
    const awal = (() => {
      if (!reg.kas || !tg || !tahun) return 0
      const batas = `${tahun}-${bulan ? String(Number(bulan) + 1).padStart(2, '0') : '01'}-01`
      const sebelum = rows.filter((r) => String(r.d[tg] ?? '') < batas)
      return sebelum.length ? sebelum[sebelum.length - 1].saldo : 0
    })()
    const filtered = rows.filter((r) => {
      const t = tg ? String(r.d[tg] ?? '') : ''
      if (tahun && !t.startsWith(tahun)) return false
      if (bulan && tahun && t.slice(5, 7) !== String(Number(bulan) + 1).padStart(2, '0')) return false
      if (q) {
        const s = q.toLowerCase()
        return reg.fields.some((f) => labelNilai(f, r.d[f.k]).toLowerCase().includes(s))
      }
      return true
    })
    return { rows: filtered, saldoAwal: awal }
  }, [semua, kel, kelompokKas, tahun, bulan, q, reg, tg])

  const kolom = reg.fields.filter((f) => f.daftar)
  const periode = tahun ? `${bulan ? `${BULAN[Number(bulan)]} ` : ''}${tahun}` : ''
  const cetakDaftar = () => printDoc(<CetakDaftar reg={reg} rows={baris.rows} saldoAwal={baris.saldoAwal} periode={periode} kelompok={kel} />)
  const baru = (): Arsip => ({ id: uid(), register: reg.id, data: tg ? { [tg]: today() } : {}, dibuat: new Date().toISOString() })

  return (
    <div>
      <BackBar onBack={onBack} ke={bidang.nama}><button className="link" onClick={onBack}>{bidang.nama}</button> / <b>{reg.nama}</b></BackBar>
      <PageHead title={reg.nama} sub={reg.ket}>
        {reg.id === 'inventaris' && <><Btn icon="asesmen" onClick={() => setAlat('opname')}>Stok opname</Btn><Btn icon="print" onClick={() => setAlat('label')}>Label QR / barcode</Btn></>}
        {reg.id === 'buku-teks' && <Btn icon="print" onClick={() => setAlat('label')}>Label buku</Btn>}
        {siap > 0 && boleh('siswa') && !cak.terbatas && <Btn icon="siswa" onClick={() => setAlat('terima')}>Jadikan peserta didik ({siap})</Btn>}
        <Btn icon="print" onClick={cetakDaftar} disabled={!baris.rows.length}>Cetak{reg.id === 'jadwal' || reg.id === 'kaldik' ? ' daftar' : ''}{reg.kelompokCetak ? ' KIR' : ''}</Btn>
        <Btn icon="plus" kind="primary" onClick={() => setEdit(baru())}>Tambah</Btn>
      </PageHead>
      <Ringkas butir={[
        { l: 'Jumlah catatan', v: semua.length, ket: 'seluruh periode', icon: 'administrasi' },
        ...(tg ? [
          { l: 'Bulan ini', v: semua.filter((r) => String(r.d[tg] ?? '').startsWith(today().slice(0, 7))).length, ket: 'catatan baru', icon: 'absensi' },
          { l: 'Catatan terakhir', v: tglAkhir ? fmtTanggal(tglAkhir) : 'Belum ada', ket: 'menurut tanggal catatan', icon: 'refresh' },
        ] : [{ l: 'Terakhir diperbarui', v: ubahAkhir ? fmtTanggal(ubahAkhir.slice(0, 10)) : 'Belum ada', ket: 'waktu simpan', icon: 'refresh' }]),
        ...(reg.kas ? [{ l: 'Saldo akhir', v: rupiah(semua.length ? semua[semua.length - 1].saldo : 0), ket: 'semua sumber dana', icon: 'uang' }]
          : reg.lampiran ? [{ l: 'Dengan berkas', v: `${semua.filter((r) => r.a.lampiran?.length).length}/${semua.length}`, ket: 'catatan berlampiran', icon: 'upload' }] : []),
      ]} />
      {reg.id === 'jadwal' && <Tabs tabs={[['minggu', 'Mingguan'], ['daftar', 'Daftar']]} value={lihat} onChange={setLihat} />}
      {reg.id === 'kaldik' && <Tabs tabs={[['minggu', 'Kalender'], ['daftar', 'Daftar']]} value={lihat} onChange={setLihat} />}
      {bank && <Tabs tabs={[['minggu', `Template siap pakai (${templateBank(reg.id).length.toLocaleString('id-ID')})`], ['daftar', `Bank sekolah (${semua.length})`]]} value={lihat} onChange={setLihat} />}
      {siapPakai ? <TemplateSiap register={reg.id} onUbah={(d) => setEdit({ ...baru(), data: { ...d } })} /> : kalender ? <KalenderPendidikan onUbah={setEdit} onTambah={(d) => setEdit({ ...baru(), data: d })} /> : minggu ? <JadwalMingguan jadwal={semua.map((r) => r.a)} onUbah={setEdit} onTambah={(d) => setEdit({ ...baru(), data: d })} /> : <>
      <PanelLayanan reg={reg.id} onTambah={(d) => setEdit({ ...baru(), data: { ...baru().data, ...d } })} />
      <div className="filters bar">
        <input placeholder="Cari…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari" />
        {tg && (
          <>
            <select value={tahun} onChange={(e) => { setTahun(e.target.value); if (!e.target.value) setBulan('') }} aria-label="Tahun"><option value="">Semua tahun</option>{tahunList.map((t) => <option key={t}>{t}</option>)}</select>
            {tahun && <select value={bulan} onChange={(e) => setBulan(e.target.value)} aria-label="Bulan"><option value="">Semua bulan</option>{BULAN.map((b, i) => <option key={b} value={i}>{b}</option>)}</select>}
          </>
        )}
        {fieldKel && <select value={kel} onChange={(e) => setKel(e.target.value)} aria-label={fieldKel.l}><option value="">Semua {fieldKel.l.toLowerCase()}</option>{fieldKel.opsi?.map((o) => <option key={o}>{o}</option>)}</select>}
      </div>
      <Card title={`${baris.rows.length} catatan${periode ? ` · ${periode}` : ''}`}>
        {!baris.rows.length ? <Empty>Belum ada catatan. Klik <b>Tambah</b> untuk mengisi {reg.nama}.</Empty> : (
          <div className="table-wrap">
            <table className="tbl reg">
              <thead>
                <tr>
                  <th className="num">No</th>
                  {kolom.map((f) => <th key={f.k} className={f.t === 'rupiah' || f.t === 'number' ? 'r' : ''}>{f.l}</th>)}
                  {reg.kolomHitung?.map((k) => <th key={k.k} className={k.rupiah ? 'r' : ''}>{k.l}</th>)}
                  {reg.kas && <th className="r">Saldo</th>}
                  {reg.lampiran && <th>Berkas</th>}
                  {surat && <th className="c">Persetujuan</th>}
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {reg.kas && tahun && <tr className="muted"><td /><td colSpan={kolom.length + (reg.kolomHitung?.length ?? 0)}>Saldo awal periode</td><td className="r">{rupiah(baris.saldoAwal)}</td>{reg.lampiran && <td />}<td /></tr>}
                {baris.rows.map((r, i) => (
                  <tr key={r.a.id}>
                    <td className="num">{i + 1}</td>
                    {kolom.map((f) => <td key={f.k} className={f.t === 'rupiah' || f.t === 'number' ? 'r nowrap' : f.t === 'textarea' ? 'small desc' : (f.span ?? 1) >= 2 ? 'wide' : 'nowrap'}>{f.t === 'textarea' ? potong(labelNilai(f, r.d[f.k])) : labelNilai(f, r.d[f.k])}</td>)}
                    {reg.kolomHitung?.map((k) => <td key={k.k} className={k.rupiah ? 'r nowrap' : ''}>{k.rupiah ? rupiah(r.d[k.k]) : <Predikat v={r.d[k.k]} />}</td>)}
                    {reg.kas && <td className="r nowrap strong">{rupiah(r.saldo)}</td>}
                    {reg.lampiran && <td>{r.a.lampiran?.length ? <LampiranLink l={r.a.lampiran[0]} n={r.a.lampiran.length} /> : ''}</td>}
                    {surat && <td className="c nowrap">{r.a.setuju ? <span className={`pill ${LABEL_AJUAN[r.a.setuju.status][1]}`} title={r.a.setuju.catatan || r.a.setuju.pemeriksa}>{LABEL_AJUAN[r.a.setuju.status][0]}</span> : <span className="muted small">Belum diajukan</span>}</td>}
                    <td className="row-actions nowrap">
                      {surat && (sah ? r.a.setuju?.status !== 'disetujui' : !r.a.setuju || r.a.setuju.status === 'revisi') && <Btn kind="ghost" icon="setuju" onClick={() => ajukan(r.a)}>{sah ? 'Setujui' : 'Ajukan'}</Btn>}
                      {reg.id === 'spmb' && siswaDariPendaftar(r.a, siswa) && <span className="pill ok">Sudah terdaftar</span>}
                      {reg.cetak && <Btn icon="print" kind="ghost" title="Cetak" onClick={() => printDoc(<CetakItem reg={reg} a={r.a} d={r.d} />)} />}
                      <Btn icon="edit" kind="ghost" title="Ubah" onClick={() => setEdit(r.a)} />
                      <Btn icon="trash" kind={hapus === r.a.id ? 'danger' : 'ghost'} title="Hapus" onClick={async () => {
                        if (hapus !== r.a.id) { setHapus(r.a.id); toast('Klik ikon hapus sekali lagi untuk menghapus'); return }
                        await remove('arsip', r.a.id); await reg.onHapus?.(r.a.id); setHapus(''); toast('Catatan dihapus')
                      }} />
                    </td>
                  </tr>
                ))}
              </tbody>
              {(reg.total?.length || reg.kas) && (
                <tfoot>
                  <tr>
                    <td />
                    {kolom.map((f, i) => <td key={f.k} className="r nowrap strong">{i === 0 ? 'Jumlah' : !fieldTahun(f) && (reg.total?.includes(f.k) || (reg.kas && (f.k === reg.kas.masuk || f.k === reg.kas.keluar))) ? (f.t === 'rupiah' ? rupiah(totalKolom(baris.rows, f.k)) : totalKolom(baris.rows, f.k).toLocaleString('id-ID')) : ''}</td>)}
                    {reg.kolomHitung?.map((k) => <td key={k.k} className="r nowrap strong">{reg.total?.includes(k.k) ? (k.rupiah ? rupiah(totalKolom(baris.rows, k.k)) : totalKolom(baris.rows, k.k)) : ''}</td>)}
                    {reg.kas && <td className="r nowrap strong">{rupiah(baris.rows.length ? baris.rows[baris.rows.length - 1].saldo : baris.saldoAwal)}</td>}
                    {reg.lampiran && <td />}<td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </Card>
      </>}
      {alat === 'terima' && <TerimaSiswa onClose={() => setAlat('')} />}
      {alat === 'label' && reg.id === 'buku-teks' && <LabelBukuModal sumber="teks" onClose={() => setAlat('')} />}
      {alat === 'label' && reg.id === 'inventaris' && <LabelInventaris butir={butirInv} onClose={() => setAlat('')} />}
      {alat === 'opname' && <OpnameInventaris butir={butirInv} onClose={() => setAlat('')} />}
      {edit && (
        <FormArsip
          judul={reg.nama} fields={reg.id === 'cuti' && !sah ? reg.fields.filter((f) => f.k !== 'status' && f.k !== 'catatan') : reg.fields} awal={edit} lampiran={reg.lampiran} reg={reg} onClose={() => setEdit(null)}
          onSimpan={async (a) => {
            const data = nomorOtomatis(reg, arsip.filter((x) => x.id !== a.id), a.data)
            // Isi yang diubah setelah disetujui harus diajukan lagi, kecuali diubah oleh pengesah sendiri.
            if (reg.id === 'cuti' && !sah) { data.status = 'Diajukan'; delete a.setuju }
            else if (surat && !sah && a.setuju) { delete a.setuju; toast('Surat berubah. Ajukan kembali untuk disetujui.') }
            await put('arsip', { ...a, data })
            await reg.onSimpan?.(data, { ...a, data })
            toast('Catatan disimpan')
          }}
        />
      )}
    </div>
  )
}

const potong = (s: string, n = 90) => (s.length > n ? `${s.slice(0, n)}…` : s)

function Predikat({ v }: { v: NilaiArsip }) {
  if (v === undefined || v === '') return <span className="muted">-</span>
  const s = String(v)
  const cls = /amat baik|dikembalikan/i.test(s) ? 'ok' : /^baik$/i.test(s) ? 'info' : /terlambat|kurang/i.test(s) ? 'bad' : /cukup|dipinjam/i.test(s) ? 'warn' : ''
  return cls ? <span className={`pill ${cls}`}>{s}</span> : <>{s}</>
}

export function LampiranLink({ l, n }: { l: Lampiran; n?: number }) {
  return <a href={l.data} download={l.nama} className="link small" title={`${l.nama} · ${(l.ukuran / 1024).toFixed(0)} KB`}>📎 {potong(l.nama, 22)}{n && n > 1 ? ` +${n - 1}` : ''}</a>
}

// ---------- Formulir generik ----------
function FormArsip({ judul, fields, awal, lampiran, reg, onClose, onSimpan, onHapus }: {
  judul: string; fields: FieldDef[]; awal: Arsip; lampiran?: boolean; reg?: RegisterDef; onClose: () => void; onSimpan: (a: Arsip) => Promise<void>; onHapus?: () => Promise<void>
}) {
  const [a, setA] = useState<Arsip>(awal)
  const [err, setErr] = useState('')
  const set = (k: string, v: NilaiArsip) => setA((o) => ({ ...o, data: { ...o.data, [k]: v } }))
  const hitung = reg?.hitung?.(a.data) ?? {}
  const simpan = async () => {
    const kurang = fields.filter((f) => f.wajib && (a.data[f.k] === undefined || a.data[f.k] === '')).map((f) => f.l)
    if (kurang.length) return setErr(`Wajib diisi: ${kurang.join(', ')}`)
    const masalah = reg?.periksa?.(a) ?? []
    if (masalah.length && !(await tanya(`${masalah.join('. ')}. Tetap simpan?`, 'Simpan'))) return
    const sesi = getSesi()
    await onSimpan({ ...a, diubah: new Date().toISOString(), oleh: sesi?.akun.username })
    onClose()
  }
  const unggah = async (f?: File) => {
    if (!f) return
    if (f.size > MAKS_LAMPIRAN) return setErr('Ukuran berkas maksimal 2 MB.')
    if (!/^(application\/pdf|image\/(png|jpeg|webp))$/.test(f.type)) return setErr('Berkas harus PDF, JPG, PNG, atau WEBP.')
    setErr('')
    const l: Lampiran = { nama: f.name, ukuran: f.size, tipe: f.type, data: await readFileAsDataUrl(f) }
    setA((o) => ({ ...o, lampiran: [...(o.lampiran ?? []), l] }))
  }
  return (
    <Modal title={judul} onClose={onClose} wide footer={<>{onHapus && <Btn kind="danger" onClick={onHapus}>Hapus dari daftar</Btn>}<Btn onClick={onClose}>Batal</Btn><Btn kind="primary" onClick={simpan}>Simpan</Btn></>}>
      <div className="form-grid four">
        {rapatkan([
          ...fields.map((f) => ({ key: f.k, span: f.span ?? (f.t === 'textarea' ? 4 : 1), node: (span: number) => (
            <Field key={f.k} label={`${f.l}${f.wajib ? ' *' : ''}`} span={span as 1 | 2 | 3 | 4}>
              <Masukan f={f} v={a.data[f.k]} data={a.data} on={(v) => set(f.k, v)} otomatis={reg?.nomor?.k === f.k} />
            </Field>
          ) })),
          ...(reg?.kolomHitung ?? []).map((k) => ({ key: k.k, span: 1, node: (span: number) => (
            <Field key={k.k} label={`${k.l} (otomatis)`} span={span as 1 | 2 | 3 | 4}><input readOnly value={k.rupiah ? rupiah(hitung[k.k]) : String(hitung[k.k] ?? '')} /></Field>
          ) })),
        ])}
      </div>
      {lampiran && (
        <>
          <h4 className="sec">Lampiran (PDF/JPG/PNG, maks. 2 MB)</h4>
          <ul className="lampiran">
            {(a.lampiran ?? []).map((l, i) => (
              <li key={i}><LampiranLink l={l} /> <span className="muted small">{(l.ukuran / 1024).toFixed(0)} KB</span>
                <Btn icon="trash" kind="ghost" title="Hapus lampiran" onClick={() => setA((o) => ({ ...o, lampiran: o.lampiran?.filter((_, j) => j !== i) }))} /></li>
            ))}
          </ul>
          <input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" onChange={(e) => { unggah(e.target.files?.[0]); e.target.value = '' }} aria-label="Unggah lampiran" />
        </>
      )}
      {err && <div className="errs">{err}</div>}
    </Modal>
  )
}

function Masukan({ f, v, on, otomatis, data }: { f: FieldDef; v: NilaiArsip; on: (v: NilaiArsip) => void; otomatis?: boolean; data: Arsip['data'] }): ReactNode {
  const cak = useCakupan()
  const siswa = useCol('siswa').filter((x) => cak.siswa(x.id) || x.id === v)
  const pegawai = useCol('pegawai')
  const rombel = useCol('rombel')
  const mapel = useCol('mapel')
  const ruang = useCol('ruang')
  const s = v === undefined ? '' : String(v)
  const num = (x: string) => on(x === '' ? undefined : Number(x))
  switch (f.t) {
    case 'textarea': return <textarea rows={3} value={s} onChange={(e) => on(e.target.value)} placeholder={f.ph} />
    case 'date': return <input type="date" value={s} onChange={(e) => on(e.target.value || undefined)} />
    case 'time': return <input type="time" value={s} onChange={(e) => on(e.target.value || undefined)} />
    case 'number': return <input type="number" step="any" value={s} onChange={(e) => num(e.target.value)} />
    case 'rupiah': return <input type="number" min={0} step={500} value={s} onChange={(e) => num(e.target.value)} placeholder="Rp" />
    case 'select': return <select value={s} onChange={(e) => on(e.target.value || undefined)}><option value="">-</option>{f.opsi?.map((o) => <option key={o}>{o}</option>)}{s && !f.opsi?.includes(s) && <option>{s}</option>}</select>
    case 'siswa': return (
      <select value={s} onChange={(e) => on(e.target.value || undefined)}>
        <option value="">- pilih -</option>
        {[...siswa].sort((a, b) => a.nama.localeCompare(b.nama)).map((x) => <option key={x.id} value={x.id}>{x.nama} · {x.noInduk} · {x.jenjang}{x.status !== 'Aktif' ? ` (${x.status})` : ''}</option>)}
      </select>
    )
    case 'pegawai': return <select value={s} onChange={(e) => on(e.target.value || undefined)}><option value="">- pilih -</option>{pegawai.filter((p) => p.aktif || p.id === s).map((p) => <option key={p.id} value={p.id}>{p.nama}{p.jabatan ? ` · ${p.jabatan}` : ''}</option>)}</select>
    case 'rombel': return <select value={s} onChange={(e) => on(e.target.value || undefined)}><option value="">-</option>{rombel.map((r) => <option key={r.id} value={r.id}>{r.nama} · {r.tahunAjaran}</option>)}</select>
    case 'mapel': return <select value={s} onChange={(e) => on(e.target.value || undefined)}><option value="">-</option>{mapel.map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}</select>
    case 'ruang': return (
      <>
        <input list="ruang-list" value={s} onChange={(e) => on(e.target.value)} placeholder="Pilih atau ketik nama ruang" />
        <datalist id="ruang-list">{ruang.filter((r) => !r.dihapus).map((r) => <option key={r.id} value={r.nama} />)}</datalist>
      </>
    )
    default: if (f.saran) return <><input list={`saran-${f.k}`} value={s} onChange={(e) => on(e.target.value)} placeholder={f.ph ?? 'Pilih atau ketik'} /><datalist id={`saran-${f.k}`}>{[...new Set(f.saran(data))].map((x) => <option key={x} value={x} />)}</datalist></>
      return <input value={s} onChange={(e) => on(e.target.value)} placeholder={otomatis ? 'Otomatis bila dikosongkan' : f.ph} />
  }
}
