// Papan jadwal pelajaran: satu susunan tabel untuk layar, dashboard, dan cetak. Tinggi sel sesuai lamanya pelajaran, warna sesuai mata pelajaran.
import { useEffect, useState, type ReactNode } from 'react'
import { menitMinggu } from './polaJadwal'
import { IkonMapel, gayaMapel } from './gayaMapel'
import { Icon } from './icons'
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

/** Nama dan warna untuk isi jadwal. */
export function useNamaJadwal() {
  const mapel = useCol('mapel'), pegawai = useCol('pegawai'), rombel = useCol('rombel')
  const nMapel = (a: Arsip) => mapel.find((m) => m.id === a.data.mapel)?.nama ?? (String(a.data.kegiatan ?? '') || 'Kegiatan')
  return {
    mapel: nMapel,
    guru: (a: Arsip) => namaPegawai(pegawai.find((p) => p.id === a.data.guru)) || (a.data.mapel ? 'Guru belum diisi' : ''),
    kelas: (a: Arsip) => rombel.find((r) => r.id === a.data.rombel)?.nama ?? '-',
    warna: (a: Arsip) => gayaMapel(nMapel(a)).gaya,
  }
}
const jamMenit = (m: number) => `${Math.floor(m / 60) ? `${Math.floor(m / 60)} jam ` : ''}${m % 60 ? `${m % 60} menit` : ''}`.trim() || '0 menit'

/** Pita ringkas: pelajaran yang sedang berjalan, berikutnya, dan beban seminggu. */
export function SorotJadwal({ jadwal, ket }: { jadwal: Arsip[]; ket: (a: Arsip) => ReactNode }) {
  const n = useNamaJadwal(), menit = useMenit(), hari = hariDari(today()), { semua, kini, nanti } = kiniDanNanti(jadwal, hari ?? '', menit)
  const nama = new Set(jadwal.filter((a) => a.data.mapel).map(n.mapel)).size, total = menitMinggu(jadwal.map((a) => a.data))
  const isi = (label: string, j: typeof kini, sisa: string) => (
    <div className="sj-kotak" style={j && n.warna(j.a)}>
      <span className="sj-ikon">{j ? <IkonMapel nama={n.mapel(j.a)} size={24} /> : <Icon name="absensi" size={24} />}</span>
      <span className="sj-isi"><small>{label}</small><b>{j ? n.mapel(j.a) : sisa}</b>{j && <span>{ket(j.a)}{ket(j.a) ? ' · ' : ''}{sisa}</span>}</span>
    </div>
  )
  return (
    <div className="sj">
      {isi('Sekarang', kini, kini ? `selesai ${jamMenit(kini.selesai - menit)} lagi` : !semua.length ? `Tidak ada pelajaran hari ${hari ?? 'Minggu'}` : nanti ? 'Belum ada pelajaran berjalan' : 'Pelajaran hari ini selesai')}
      {isi('Berikutnya', nanti, nanti ? `mulai ${tulisJam(nanti).split('–')[0]}, ${jamMenit(nanti.mulai - menit)} lagi` : 'Tidak ada lagi hari ini')}
      <dl><div><dt>Jam seminggu</dt><dd>{jamMenit(total)}</dd></div><div><dt>Mata pelajaran</dt><dd>{nama}</dd></div><div><dt>Pertemuan</dt><dd>{jadwal.length}</dd></div></dl>
    </div>
  )
}

export function PapanJadwal({ jadwal, ket, onUbah, onTambah, kena, cetak }: {
  jadwal: Arsip[]; ket: (a: Arsip) => ReactNode; onUbah?: (a: Arsip) => void; onTambah?: (hari: string, jam: string) => void; kena?: Set<string>; cetak?: boolean
}) {
  const n = useNamaJadwal(), menit = useMenit(), hariIni = hariDari(today())
  // Sabtu hanya ditampilkan bila dipakai.
  const hari = HARI.filter((h) => h !== 'Sabtu' || jadwal.some((a) => a.data.hari === h))
  const baris = tabelJadwal(jadwal, hari)
  const [sorot, setSorot] = useState('')
  const legenda = [...jadwal.reduce((m, a) => m.set(n.mapel(a), [...(m.get(n.mapel(a)) ?? []), a]), new Map<string, Arsip[]>())].sort((a, b) => b[1].length - a[1].length)
  const [pilih, setPilih] = useState(hariIni && hari.includes(hariIni) ? hariIni : hari[0])
  const kartu = (a: Arsip, h: string) => {
    const j = bacaJam(a.data.jam)!, kini = !cetak && h === hariIni && j.mulai <= menit && menit < j.selesai
    const nama = n.mapel(a), k = ket(a), isi = <><IkonMapel nama={nama} size={cetak ? 13 : 17} /><span className="pj-teks"><b>{nama}</b>{k && <span>{k}</span>}{!cetak && <small>{tulisJam(j)}{kini && <em>Sekarang</em>}</small>}</span>{kini && <i className="pj-jalan" style={{ width: `${((menit - j.mulai) / (j.selesai - j.mulai)) * 100}%` }} />}</>
    const kelas = `pj-kartu${kini ? ' kini' : ''}${kena?.has(a.id) ? ' bentrok' : ''}${sorot && sorot !== nama ? ' redup' : ''}`
    return onUbah
      ? <button key={a.id} type="button" className={kelas} style={n.warna(a)} onClick={() => onUbah(a)} title={kena?.has(a.id) ? 'Bentrok dengan jadwal lain' : 'Ubah jadwal'}>{isi}</button>
      : <div key={a.id} className={kelas} style={n.warna(a)}>{isi}</div>
  }
  const sehari = kiniDanNanti(jadwal, pilih, -1).semua
  return (
    <>
      {!cetak && legenda.length > 1 && <div className="pj-legenda" role="group" aria-label="Sorot mata pelajaran">{legenda.map(([m, x]) => <button key={m} type="button" style={gayaMapel(m).gaya} aria-pressed={sorot === m} title={`${m}: ${jamMenit(menitMinggu(x.map((a) => a.data)))} seminggu`} onClick={() => setSorot(sorot === m ? '' : m)}><IkonMapel nama={m} size={14} />{m}<b>{x.length}×</b></button>)}</div>}
      <div className={cetak ? '' : 'pj-wrap'}>
        <table className={`pj${cetak ? ' pj-cetak' : ''}`}>
          <thead><tr><th className="pj-jam">Jam</th>{hari.map((h) => <th key={h} className={`h-${HARI.indexOf(h)}${!cetak && h === hariIni ? ' ini' : ''}`}>{h}{!cetak && h === hariIni && <small>Hari ini</small>}</th>)}</tr></thead>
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
