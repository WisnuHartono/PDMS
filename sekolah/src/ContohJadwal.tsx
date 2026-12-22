import { useMemo, useState } from 'react'
import { PapanJadwal } from './PapanJadwal'
import { CetakJadwal } from './CetakJadwal'
import { BertemaJadwal, TEMA_JADWAL, setTemaJadwal, useTemaJadwal, type TemaJadwal } from './temaJadwal'
import { TINGKAT_CONTOH, cariMapel, catatanContoh, contohJadwal, sebagaiArsip } from './polaJadwal'
import { getState, putMany, remove, useCol } from './store'
import { JENJANG, type Arsip, type Jenjang, type Rombel } from './types'
import { Btn, Modal, printDoc, tanya, toast } from './ui'
import { uid } from './util'

const labelTingkat = (j: Jenjang, t: string, singkat?: boolean) => (j === 'PKBM' ? t : j === 'TK' ? `TK ${t}` : j === 'PAUD' ? (t === 'KB' ? 'Kelompok Bermain' : 'Penitipan Anak') : `Kelas ${t}${singkat ? '' : ` ${j}`}`)

/** Contoh jadwal seminggu untuk setiap tingkat, yang dapat langsung dipakai kelas dengan tingkat yang sama. */
export function ContohJadwal({ kelas, jadwal, onTutup }: { kelas: Rombel[]; jadwal: Arsip[]; onTutup: (rombelId?: string) => void }) {
  const mapel = useCol('mapel'), pegawai = useCol('pegawai')
  const [j, setJ] = useState<Jenjang>(kelas[0]?.jenjang ?? 'SD'), [t, setT] = useState(kelas[0]?.tingkat ?? '1')
  const [tidak, setTidak] = useState<string[]>([]), tema = useTemaJadwal(), [sibuk, setSibuk] = useState(false)
  const contoh = useMemo(() => sebagaiArsip(contohJadwal({ id: 'contoh', jenjang: j, tingkat: t }).isi), [j, t])
  const cocok = kelas.filter((r) => !r.indukId && r.jenjang === j && r.tingkat === t), dipakai = cocok.filter((r) => !tidak.includes(r.id))
  const punya = (id: string) => jadwal.filter((a) => a.data.rombel === id)
  const pakai = async () => {
    const timpa = dipakai.filter((r) => punya(r.id).length)
    if (timpa.length && !await tanya(`${timpa.map((r) => r.nama).join(', ')} sudah punya jadwal. Jadwal lama akan dihapus dan diganti contoh ini. Lanjutkan?`, 'Ganti jadwal')) return
    setSibuk(true)
    try {
      const dibuat = new Date().toISOString(), milik = mapel.filter((m) => m.jenjang.includes(j)), ganti = new Set(dipakai.map((r) => r.id))
      let ada = getState().arsip.filter((a) => a.register === 'jadwal' && kelas.some((r) => r.id === a.data.rombel) && !ganti.has(String(a.data.rombel))), sisa = 0
      const baru: Arsip[] = []
      for (const r of dipakai) {
        const guru = (m?: string) => {
          const id = (m && r.pembelajaran?.find((p) => p.mapelId === m)?.guruId) || (['PAUD', 'TK', 'SD'].includes(j) ? m && r.waliKelasId : m && pegawai.find((p) => p.aktif && p.mapelIds?.includes(m))?.id)
          return id || undefined
        }
        const h = contohJadwal(r, { mapel: (n) => cariMapel(n, milik)?.id, guru, ada })
        const x = h.isi.map((data): Arsip => ({ id: uid(), register: 'jadwal', data, dibuat }))
        baru.push(...x); ada = [...ada, ...x]; sisa += h.sisa
      }
      const lama = timpa.flatMap((r) => punya(r.id))
      // Jadwal baru disimpan dulu; bila gagal di tengah jalan, jadwal lama tidak hilang.
      await putMany('arsip', baru)
      for (const a of lama) await remove('arsip', a.id)
      toast(`Jadwal ${dipakai.map((r) => r.nama).join(', ')} dibuat${sisa ? `. ${sisa} JP belum mendapat tempat karena gurunya mengajar di kelas lain` : ''}`)
      onTutup(dipakai[0].id)
    } catch (e) { toast(`Gagal menyimpan: ${(e as Error).message}`); setSibuk(false) }
  }
  const nama = labelTingkat(j, t)
  return (
    <Modal title="Contoh jadwal pembelajaran" besar onClose={() => onTutup()} footer={<>
      <div className="cj-kelas">{!cocok.length ? <span className="muted">Belum ada {nama} pada tahun ajaran ini.</span> : <><b>Pakai untuk</b>{cocok.map((r) => <label key={r.id}><input type="checkbox" checked={!tidak.includes(r.id)} onChange={() => setTidak(tidak.includes(r.id) ? tidak.filter((x) => x !== r.id) : [...tidak, r.id])} /> {r.nama}{punya(r.id).length ? <small> (ganti jadwal lama)</small> : ''}</label>)}</>}</div>
      <select aria-label="Tema jadwal" value={tema} onChange={(e) => setTemaJadwal(e.target.value as TemaJadwal)}>{TEMA_JADWAL.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      <Btn icon="print" onClick={() => printDoc(<CetakJadwal tema={tema} judul={nama} jadwal={contoh} ket={() => ''} />)}>Cetak contoh</Btn>
      <Btn kind="primary" icon="cek" disabled={!dipakai.length || sibuk} onClick={() => void pakai()}>{sibuk ? 'Menyimpan…' : 'Pakai jadwal ini'}</Btn>
    </>}>
      <div className="cj">
        <div className="cj-pilih">
          <div role="group" aria-label="Jenjang">{JENJANG.map((x) => <button key={x} aria-pressed={x === j} onClick={() => { setJ(x); setT(TINGKAT_CONTOH[x][0]); setTidak([]) }}>{x}</button>)}</div>
          <div role="group" aria-label="Tingkat">{TINGKAT_CONTOH[j].map((x) => <button key={x} aria-pressed={x === t} onClick={() => { setT(x); setTidak([]) }}>{labelTingkat(j, x, true)}</button>)}</div>
        </div>
        <p className="muted">{catatanContoh(j, t)} Mapel dan guru yang sudah ada di aplikasi dipasangkan otomatis; semuanya dapat diubah setelah dipakai.</p>
        <BertemaJadwal><PapanJadwal key={j + t} jadwal={contoh} ket={() => ''} /></BertemaJadwal>
      </div>
    </Modal>
  )
}
