// Daftar template bank kalimat rapor: dipakai di halaman bank (salin ke bank sekolah) dan sebagai jendela pilihan saat mengisi rapor.
import { useMemo, useState } from 'react'
import { put, useCol } from './store'
import { cocokTemplate, idTemplate, salinTemplate, templateBank, type DataTemplate } from './templateRapor'
import { Btn, Card, Empty, Modal, tanya, toast } from './ui'

const SARINGAN: Record<string, [string, string][]> = {
  'bank-narasi': [['elemen', 'Elemen'], ['usia', 'Usia'], ['capaian', 'Capaian']],
  'bank-deskripsi': [['bagian', 'Bagian'], ['jenjang', 'Jenjang'], ['rumpun', 'Kelompok mapel'], ['tingkat', 'Tingkat']],
  'bank-rapor': [['bagian', 'Bagian'], ['jenjang', 'Jenjang'], ['topik', 'Topik'], ['capaian', 'Capaian']],
}
const BATAS = 30, SEKALIGUS = 200

function useSaring(register: string, awal: Record<string, string>, semua: DataTemplate[]) {
  const [f, setF] = useState(awal), [q, setQ] = useState(''), [n, setN] = useState(BATAS)
  const tampil = semua.filter((d) => cocokTemplate(d, f, q.trim()))
  const pilihan = (k: string) => [...new Set(semua.filter((d) => cocokTemplate(d, { ...f, [k]: '' })).map((d) => d[k]).filter((v) => v && v !== 'Semua'))]
  const alat = (kunci: string[] = []) => <div className="filters bar tpl-saring">
    <input type="search" placeholder="Cari kalimat…" aria-label="Cari template" value={q} onChange={(e) => { setQ(e.target.value); setN(BATAS) }} />
    {SARINGAN[register].filter(([k]) => !kunci.includes(k)).map(([k, l]) => { const o = pilihan(k); return (o.length > 1 || f[k]) && <select key={k} aria-label={l} value={f[k] ?? ''} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setN(BATAS) }}><option value="">{l}: semua</option>{f[k] && !o.includes(f[k]) && <option>{f[k]}</option>}{o.map((v) => <option key={v}>{v}</option>)}</select> })}
  </div>
  return { tampil, alat, potong: tampil.slice(0, n), lagi: tampil.length > n ? <Btn onClick={() => setN(n + BATAS)}>Tampilkan lagi ({tampil.length - n})</Btn> : null }
}
const Tanda = ({ register, d }: { register: string; d: DataTemplate }) => <div className="tpl-tanda">{SARINGAN[register].map(([k]) => d[k] && d[k] !== 'Semua' && <span key={k} className="pill">{d[k]}</span>)}</div>

/** Isi tab Template siap pakai di halaman bank. */
export function TemplateSiap({ register, onUbah }: { register: string; onUbah: (d: DataTemplate) => void }) {
  const semua = templateBank(register), arsip = useCol('arsip'), punya = useMemo(() => new Set(arsip.filter((a) => a.register === register).map((a) => a.id)), [arsip, register])
  const { tampil, alat, potong, lagi } = useSaring(register, {}, semua), baru = tampil.filter((d) => !punya.has(idTemplate(register, d)))
  const salinSemua = async () => {
    if (!await tanya(`Salin ${baru.length} template ke bank sekolah? Kalimat di bank sekolah dipakai lebih dulu daripada kalimat bawaan.`, 'Salin')) return
    for (const d of baru) await put('arsip', salinTemplate(register, d))
    toast(`${baru.length} template disalin ke bank sekolah`)
  }
  return <>
    {alat()}
    <Card title={`${tampil.length.toLocaleString('id-ID')} template`} actions={<Btn icon="plus" disabled={!baru.length || baru.length > SEKALIGUS} title={baru.length > SEKALIGUS ? `Saring dulu sampai paling banyak ${SEKALIGUS} template` : undefined} onClick={salinSemua}>Salin yang tampil</Btn>}>
      <p className="muted small">Semua template ini langsung bisa dipilih saat mengisi rapor tanpa disalin. Salin hanya bila sekolah ingin mengubah kalimatnya.</p>
      {!tampil.length ? <Empty>Tidak ada template yang cocok. Kurangi saringannya.</Empty> : <ul className="tpl">{potong.map((d) => {
        const ada = punya.has(idTemplate(register, d))
        return <li key={idTemplate(register, d)}><Tanda register={register} d={d} /><p>{d.teks}</p><div className="tpl-aksi">{ada ? <span className="pill ok">Ada di bank sekolah</span> : <Btn kind="ghost" onClick={async () => { await put('arsip', salinTemplate(register, d)); toast('Template disalin ke bank sekolah') }}>Salin</Btn>}<Btn kind="ghost" icon="edit" onClick={() => onUbah(d)}>Salin dan ubah</Btn></div></li>
      })}</ul>}
      {lagi}
    </Card>
  </>
}

/** Jendela pilihan saat mengisi rapor. Kalimat buatan sekolah tampil paling atas. */
export function PilihTemplate({ judul, register, awal, kunci, isi, onPilih, onClose }: { judul: string; register: string; awal: Record<string, string>; /** saringan yang tidak perlu ditampilkan */ kunci?: string[]; isi: (teks: string) => string; onPilih: (teks: string) => void; onClose: () => void }) {
  const arsip = useCol('arsip')
  const { semua, milik } = useMemo(() => {
    const sekolah = arsip.filter((a) => a.register === register && String(a.data.teks ?? '').trim()).map((a) => Object.fromEntries(Object.entries(a.data).map(([k, v]) => [k, String(v ?? '')])) as DataTemplate)
    return { semua: [...sekolah, ...templateBank(register)], milik: new Set(sekolah) }
  }, [arsip, register])
  const { alat, potong, lagi } = useSaring(register, awal, semua), tampil = potong.map((d) => ({ d, t: isi(d.teks) })).filter((x) => x.t)
  return <Modal besar title={judul} onClose={onClose} footer={<Btn onClick={onClose}>Tutup</Btn>}>
    {alat(kunci)}
    {!tampil.length ? <Empty>Tidak ada template yang cocok. Kurangi saringannya.</Empty> : <ul className="tpl pilih">{tampil.map(({ d, t }, i) => <li key={i}><button type="button" onClick={() => { onPilih(t); onClose() }}>{milik.has(d) && <span className="pill ok">Bank sekolah</span>}<Tanda register={register} d={d} /><p>{t}</p></button></li>)}</ul>}
    {lagi}
  </Modal>
}
