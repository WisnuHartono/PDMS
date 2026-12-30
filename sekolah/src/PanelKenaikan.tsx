import { useMemo, useState } from 'react'
import { namaKelasBaru, pilihanKeputusan, susunKenaikan, taBerikut, usulKeputusan, type Keputusan } from './kenaikan'
import { catatanId } from './rapor'
import { putMany, useCol, useSekolah } from './store'
import type { Rombel, Siswa } from './types'
import { Btn, Empty, Field, Modal, Ringkas, tanya, toast } from './ui'
import { fmtTanggal, namaPegawai, uid } from './util'
import { rombelUtama } from './validasi'

const LABEL: Record<Keputusan, string> = { Naik: 'Naik', Tinggal: 'Tinggal kelas', Lulus: 'Lulus' }

export function KenaikanKelas({ ta, onClose, onSelesai }: { ta: string; onClose: () => void; onSelesai: (ta: string) => void }) {
  const sekolah = useSekolah()
  const rombel = useCol('rombel'), siswa = useCol('siswa'), rapor = useCol('rapor'), pegawai = useCol('pegawai')
  const next = taBerikut(ta)
  const [ubah, setUbah] = useState<Record<string, Keputusan>>({})
  const [nama, setNama] = useState<Record<string, string>>({})
  const [buka, setBuka] = useState('')
  const [tgl, setTgl] = useState(`${next.slice(0, 4)}-06-30`)
  const [sibuk, setSibuk] = useState(false)

  const aktif = useMemo(() => new Map(siswa.filter((s) => s.status === 'Aktif').map((s) => [s.id, s])), [siswa])
  const sudah = useMemo(() => { const m = new Map<string, string>(); for (const r of rombel) if (r.tahunAjaran === next && rombelUtama(r)) for (const id of r.siswaIds) m.set(id, r.nama); return m }, [rombel, next])
  const teks = useMemo(() => new Map(rapor.map((c) => [c.id, c.keputusan ?? ''])), [rapor])
  const kelas = rombel.filter((r) => r.tahunAjaran === ta && rombelUtama(r)).sort((a, b) => a.nama.localeCompare(b.nama, 'id', { numeric: true }))
  const anggota = (r: Rombel) => r.siswaIds.map((id) => aktif.get(id)).filter((s): s is Siswa => !!s).sort((a, b) => a.nama.localeCompare(b.nama))
  const putus = (r: Rombel, id: string) => ubah[id] ?? usulKeputusan(r, sekolah.jenjang, teks.get(catatanId(ta, 2, id)))
  const namaBaru = (r: Rombel) => nama[r.id] ?? namaKelasBaru(r, sekolah.jenjang)
  const hasil = susunKenaikan({ ta, rombel, siswa, jenjangSekolah: sekolah.jenjang, keputusan: putus, namaBaru, tanggalLulus: tgl, uid })
  const total = hasil.naik + hasil.tinggal + hasil.lulus
  const r = kelas.find((x) => x.id === buka)
  const jml = (x: Rombel, k: Keputusan) => anggota(x).filter((s) => !sudah.has(s.id) && putus(x, s.id) === k).length

  const proses = async () => {
    if (hasil.lulus && !tgl) return toast('Isi tanggal kelulusan dahulu.')
    if (!await tanya(`Proses ${total} siswa ke TA ${next}? ${hasil.naik} naik, ${hasil.tinggal} tinggal kelas, ${hasil.lulus} lulus.${hasil.lulus ? ` Siswa yang lulus langsung berstatus Lulus per ${fmtTanggal(tgl)} dan tidak lagi dihitung sebagai siswa aktif.` : ''}`, 'Proses')) return
    setSibuk(true)
    try {
      await putMany('rombel', hasil.rombel)
      await putMany('siswa', hasil.siswa)
      toast(`${total} siswa diproses, ${hasil.kelasBaru} rombel baru dibuat untuk TA ${next}`)
      onSelesai(next)
    } catch (e) { toast(`Gagal menyimpan: ${(e as Error).message}`) } finally { setSibuk(false) }
  }

  return (
    <Modal wide title={r ? `Kenaikan kelas · ${r.nama}` : `Kenaikan kelas dan kelulusan · TA ${ta} ke ${next}`} onClose={onClose} footer={<>
      {r && <Btn icon="chevL" onClick={() => setBuka('')}>Semua kelas</Btn>}
      <Btn onClick={onClose}>Batal</Btn>
      <Btn kind="primary" icon="cek" disabled={!total || sibuk} onClick={() => void proses()}>{sibuk ? 'Memproses…' : `Proses ${total} siswa`}</Btn>
    </>}>
      <Ringkas butir={[
        { l: 'Naik kelas', v: hasil.naik, icon: 'rombel', nada: 'ok' },
        { l: 'Tinggal kelas', v: hasil.tinggal, icon: 'refresh', nada: hasil.tinggal ? 'warn' : undefined },
        { l: 'Lulus', v: hasil.lulus, icon: 'rapor' },
        { l: `Sudah punya kelas TA ${next}`, v: kelas.flatMap(anggota).filter((s) => sudah.has(s.id)).length, icon: 'siswa' },
      ]} />
      {!kelas.length ? <Empty>Belum ada rombel pada TA {ta}.</Empty> : !r ? (
        <>
          <div className="table-wrap mt">
            <table className="tbl">
              <thead><tr><th>Kelas sekarang</th><th>Wali kelas</th><th>Nama kelas TA {next}</th><th className="num">Naik</th><th className="num">Tinggal</th><th className="num">Lulus</th><th /></tr></thead>
              <tbody>{kelas.map((x) => {
                const p = pilihanKeputusan(x, sekolah.jenjang)
                return (
                  <tr key={x.id}>
                    <td><b>{x.nama}</b> <span className="muted">{x.jenjang}</span></td><td>{namaPegawai(pegawai.find((g) => g.id === x.waliKelasId)) || '-'}</td>
                    <td>{p.includes('Naik') ? <input aria-label={`Nama kelas baru untuk ${x.nama}`} value={namaBaru(x)} onChange={(e) => setNama((o) => ({ ...o, [x.id]: e.target.value }))} /> : <span className="muted">Tingkat akhir</span>}</td>
                    <td className="num">{p.includes('Naik') ? jml(x, 'Naik') : '-'}</td><td className="num">{jml(x, 'Tinggal')}</td><td className="num">{p.includes('Lulus') ? jml(x, 'Lulus') : '-'}</td>
                    <td className="row-actions"><Btn icon="edit" kind="ghost" onClick={() => setBuka(x.id)}>Atur siswa</Btn></td>
                  </tr>
                )
              })}</tbody>
            </table>
          </div>
          <div className="form-grid mt">
            <Field label="Tanggal kelulusan"><input type="date" value={tgl} onChange={(e) => setTgl(e.target.value)} /></Field>
          </div>
          <p className="muted small">Usulan mengikuti kolom Keputusan pada rapor semester 2 bila terisi. Siswa tinggal kelas ditempatkan di kelas setingkat pada TA {next}. Siswa yang sudah punya kelas di TA {next} tidak diubah. Setelah diproses, aktifkan TA {next} di Pengaturan saat tahun ajaran baru dimulai.</p>
        </>
      ) : (
        <>
          <div className="filters mt">
            <span className="muted small">Ubah semua menjadi</span>
            {pilihanKeputusan(r, sekolah.jenjang).map((k) => <Btn key={k} onClick={() => setUbah((o) => ({ ...o, ...Object.fromEntries(anggota(r).map((s) => [s.id, k])) }))}>{LABEL[k]}</Btn>)}
          </div>
          <div className="table-wrap mt">
            <table className="tbl">
              <thead><tr><th className="num">No</th><th>Nama</th><th>NIPD</th><th>Keputusan rapor</th><th>Keputusan</th></tr></thead>
              <tbody>{anggota(r).map((s, i) => (
                <tr key={s.id}>
                  <td className="num">{i + 1}</td><td><b>{s.nama}</b></td><td>{s.noInduk}</td><td>{teks.get(catatanId(ta, 2, s.id)) || <span className="muted">-</span>}</td>
                  <td>{sudah.has(s.id) ? <span className="pill">Sudah di {sudah.get(s.id)}</span> : (
                    <select aria-label={`Keputusan ${s.nama}`} value={putus(r, s.id)} onChange={(e) => setUbah((o) => ({ ...o, [s.id]: e.target.value as Keputusan }))}>
                      {pilihanKeputusan(r, sekolah.jenjang).map((k) => <option key={k} value={k}>{LABEL[k]}</option>)}
                    </select>
                  )}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </>
      )}
    </Modal>
  )
}
