// Papan jadwal pelajaran: satu susunan tabel untuk layar, dashboard, dan cetak. Tinggi sel sesuai lamanya pelajaran, warna sesuai mata pelajaran.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { HARI, bacaJam, hariDari, kiniDanNanti, tabelJadwal, tulisJam } from './jadwal'
import { useCol } from './store'
import type { Arsip } from './types'
import { namaPegawai, today } from './util'

export const menitKini = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }
/** Menit sejak tengah malam, diperbarui tiap 30 detik. */
export function useMenit() {
  const [m, setM] = useState(menitKini)
  useEffect(() => { const t = setInterval(() => setM(menitKini()), 30_000); return () => clearInterval(t) }, [])
  return m
}

/** Nama dan warna untuk isi jadwal. Warna mengikuti urutan mapel di jenjangnya, sehingga mapel dalam satu kelas mudah dibedakan. */
const RONA = [152, 215, 32, 330, 265, 188, 52, 2, 98, 240, 300, 18]
export function useNamaJadwal() {
  const mapel = useCol('mapel'), pegawai = useCol('pegawai'), rombel = useCol('rombel')
  const nMapel = (a: Arsip) => mapel.find((m) => m.id === a.data.mapel)?.nama ?? 'Kegiatan'
  return {
    mapel: nMapel,
    guru: (a: Arsip) => namaPegawai(pegawai.find((p) => p.id === a.data.guru)) || 'Guru belum diisi',
    kelas: (a: Arsip) => rombel.find((r) => r.id === a.data.rombel)?.nama ?? '-',
    warna: (a: Arsip) => {
      const m = mapel.find((x) => x.id === a.data.mapel), i = m ? mapel.filter((x) => x.jenjang[0] === m.jenjang[0]).sort((x, y) => x.urutan - y.urutan).indexOf(m) : 0
      return { '--h': RONA[i % RONA.length] } as CSSProperties
    },
  }
}

export function PapanJadwal({ jadwal, ket, onUbah, onTambah, kena, cetak }: {
  jadwal: Arsip[]; ket: (a: Arsip) => ReactNode; onUbah?: (a: Arsip) => void; onTambah?: (hari: string, jam: string) => void; kena?: Set<string>; cetak?: boolean
}) {
  const n = useNamaJadwal(), menit = useMenit(), hariIni = hariDari(today())
  // Sabtu hanya ditampilkan bila dipakai.
  const hari = HARI.filter((h) => h !== 'Sabtu' || jadwal.some((a) => a.data.hari === h))
  const baris = tabelJadwal(jadwal, hari)
  const [pilih, setPilih] = useState(hariIni && hari.includes(hariIni) ? hariIni : hari[0])
  const kartu = (a: Arsip, h: string) => {
    const j = bacaJam(a.data.jam)!, kini = !cetak && h === hariIni && j.mulai <= menit && menit < j.selesai
    const isi = <><b>{n.mapel(a)}</b><span>{ket(a)}</span><small>{tulisJam(j)}{kini && <em>Sekarang</em>}</small></>
    const kelas = `pj-kartu${kini ? ' kini' : ''}${kena?.has(a.id) ? ' bentrok' : ''}`
    return onUbah
      ? <button key={a.id} type="button" className={kelas} style={n.warna(a)} onClick={() => onUbah(a)} title={kena?.has(a.id) ? 'Bentrok dengan jadwal lain' : 'Ubah jadwal'}>{isi}</button>
      : <div key={a.id} className={kelas} style={n.warna(a)}>{isi}</div>
  }
  const sehari = kiniDanNanti(jadwal, pilih, -1).semua
  return (
    <>
      <div className={cetak ? '' : 'pj-wrap'}>
        <table className={`pj${cetak ? ' pj-cetak' : ''}`}>
          <thead><tr><th className="pj-jam">Jam</th>{hari.map((h) => <th key={h} className={!cetak && h === hariIni ? 'ini' : ''}>{h}{!cetak && h === hariIni && <small>Hari ini</small>}</th>)}</tr></thead>
          <tbody>
            {baris.map((b) => b.jeda ? (
              <tr key={b.mulai} className="pj-jeda"><td className="pj-jam">{tulisJam(b)}</td><td colSpan={hari.length}>Istirahat · {b.selesai - b.mulai} menit</td></tr>
            ) : (
              <tr key={b.mulai} style={{ height: cetak ? undefined : Math.max(34, Math.min(96, (b.selesai - b.mulai) * 0.95)) }}>
                <td className={`pj-jam${!cetak && hariIni && b.mulai <= menit && menit < b.selesai ? ' ini' : ''}`}><b>{tulisJam(b).split('–')[0]}</b><span>{tulisJam(b).split('–')[1]}</span></td>
                {hari.map((h) => {
                  const s = b.sel[h]
                  if (s === null) return null
                  return <td key={h} rowSpan={s?.span} className={!cetak && h === hariIni ? 'ini' : ''}>{s ? <div className="pj-isi">{s.isi.map((a) => kartu(a, h))}</div>
                    : onTambah && <button type="button" className="jd-kosong" aria-label={`Tambah jadwal ${h} ${tulisJam(b)}`} onClick={() => onTambah(h, tulisJam(b))}>+</button>}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!cetak && (
        <div className="pj-hp">
          <div className="pj-hari" role="group" aria-label="Pilih hari">{hari.map((h) => <button key={h} type="button" aria-pressed={h === pilih} onClick={() => setPilih(h)}>{h.slice(0, 3)}</button>)}</div>
          <div className="pj-daftar">
            {sehari.map((x, i) => <div key={x.a.id}>{i > 0 && x.mulai > sehari[i - 1].selesai && <p className="pj-istirahat">Istirahat {tulisJam({ mulai: sehari[i - 1].selesai, selesai: x.mulai })}</p>}{kartu(x.a, pilih)}</div>)}
            {!sehari.length && <p className="muted">Tidak ada pelajaran pada hari {pilih}.</p>}
          </div>
        </div>
      )}
    </>
  )
}
