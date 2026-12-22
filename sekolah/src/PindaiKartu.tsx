import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pemindai } from './inventaris'
import { JAM_MASUK, pesanAlpa, pindai, tandaiAlpa, type HasilPindai } from './kartuAbsen'
import { linkWa, teleponOrtu } from './keuangan'
import { useCakupan } from './security/cakupan'
import { boleh } from './security/sesi'
import { getState, put, useCol, useSekolah } from './store'
import type { Rombel } from './types'
import { Avatar, Btn, Card, Empty, Ringkas, tanya, toast } from './ui'
import { fmtTanggalHari, today } from './util'

let audio: AudioContext | undefined
function bunyi(ok: boolean) {
  try {
    audio ??= new AudioContext()
    const o = audio.createOscillator(), g = audio.createGain()
    o.frequency.value = ok ? 1040 : 260; g.gain.value = 0.08
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + (ok ? 0.12 : 0.35))
  } catch { /* tanpa suara */ }
}
const NADA = { hadir: 'ok', terlambat: 'warn', pulang: 'info', ganda: '' }

export function PindaiKartu({ rombel, pegawai }: { rombel: Rombel[]; pegawai?: boolean }) {
  const sk = useSekolah(), cak = useCakupan(), siswa = useCol('siswa'), absensi = useCol('absensi'), orang = useCol('pegawai')
  const [kamera, setKamera] = useState(false), [input, setInput] = useState(''), [log, setLog] = useState<(HasilPindai & { n: number })[]>([])
  const kotak = useRef<HTMLInputElement>(null), n = useRef(0), antre = useRef(Promise.resolve())
  const hari = today()
  const proses = (kode: string) => {
    if (!kode.trim()) return
    // satu per satu: dua kartu yang dipindai berdekatan tidak saling menimpa
    antre.current = antre.current.then(async () => {
      let h: HasilPindai
      try { h = await pindai(kode, new Date(), { rombel: cak.rombel, pegawai: boleh('absensiPegawai') }) } catch (e) { h = { ok: false, pesan: `Gagal menyimpan: ${(e as Error).message}` } }
      bunyi(h.ok)
      setLog((l) => [{ ...h, n: ++n.current }, ...l].slice(0, 30))
    })
  }
  const ref = useRef(proses); ref.current = proses
  const dariKamera = useCallback((k: string) => ref.current(k), [])
  useEffect(() => { kotak.current?.focus() }, [])

  const aktif = useMemo(() => new Set(siswa.filter((s) => s.status === 'Aktif').map((s) => s.id)), [siswa])
  const hitung = useMemo(() => {
    const st: Record<string, string> = {}, sebutan = pegawai ? 'pegawai' : 'siswa'
    if (pegawai) { const a = absensi.find((x) => x.id === `pegawai|${hari}|pegawai`); for (const p of orang) if (p.aktif) st[p.id] = a?.data[p.id]?.status ?? '' }
    for (const r of rombel) { const a = absensi.find((x) => x.id === `siswa|${hari}|${r.id}`); for (const id of r.siswaIds) if (aktif.has(id)) st[`${r.id}|${id}`] = a?.data[id]?.status ?? '' }
    const v = Object.values(st)
    return { sebutan, total: v.length, hadir: v.filter((x) => x === 'H').length, telat: v.filter((x) => x === 'T').length, belum: v.filter((x) => !x).length }
  }, [rombel, absensi, aktif, hari, pegawai, orang])
  const akhir = log[0]
  const alpa = async () => {
    if (!(await tanya(`Tandai ${hitung.belum} siswa yang belum tercatat hari ini sebagai Alpa? Lakukan setelah jam masuk berakhir. Statusnya masih dapat diubah di Input Harian.`, 'Tandai Alpa'))) return
    toast(`${await tandaiAlpa(rombel, hari)} siswa ditandai alpa`)
  }
  if (!rombel.length && !boleh('absensiPegawai')) return <Empty>{cak.alasan || 'Belum ada rombel di tahun ajaran aktif.'}</Empty>
  return (
    <>
      <Ringkas butir={[
        { l: 'Hadir', v: hitung.hadir, ket: `dari ${hitung.total} ${hitung.sebutan}`, icon: 'cek', nada: 'ok' },
        { l: 'Terlambat', v: hitung.telat, ket: `masuk setelah ${sk.jamMasuk || JAM_MASUK}`, icon: 'absensi', nada: hitung.telat ? 'warn' : 'ok' },
        { l: 'Belum tercatat', v: hitung.belum, ket: `${hitung.sebutan} aktif`, icon: 'siswa', nada: hitung.belum ? 'warn' : 'ok' },
      ]} />
      <div className="grid-2 pk-dua">
        <Card title={`Pindai kartu · ${fmtTanggalHari(hari)}`} actions={<label className="pk-jam">Jam masuk <input type="time" aria-label="Jam masuk" value={sk.jamMasuk || JAM_MASUK} disabled={!boleh('pengaturan')} onChange={(e) => e.target.value && void put('sekolah', { ...sk, jamMasuk: e.target.value })} /></label>}>
          <form className="opn-scan" onSubmit={(e) => { e.preventDefault(); proses(input); setInput(''); kotak.current?.focus() }}>
            <input ref={kotak} className="opn-input" aria-label="Kode kartu, NIS, atau NIP" placeholder="Pindai kartu, atau ketik NIS / NIP lalu Enter" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" />
            <Btn type="submit" kind="primary">Catat</Btn>
            <Btn icon="kamera" type="button" onClick={() => setKamera(!kamera)}>{kamera ? 'Tutup kamera' : 'Kamera'}</Btn>
          </form>
          {kamera && <Pemindai onKode={dariKamera} />}
          {akhir ? (
            <div className={`pk-hasil ${akhir.ok ? NADA[akhir.hasil!] : 'bad'}`} role="status" key={akhir.n}>
              {akhir.nama && <Avatar nama={akhir.nama} foto={akhir.foto} size={72} />}
              <div><b>{akhir.nama ?? akhir.pesan}</b>{akhir.nama && <span>{akhir.ket}</span>}{akhir.nama && <strong>{akhir.pesan}{akhir.jam && akhir.hasil !== 'ganda' ? ` · ${akhir.jam}` : ''}</strong>}</div>
            </div>
          ) : <p className="pk-tunggu">Arahkan QR pada kartu identitas ke pemindai USB atau kamera.</p>}
          <p className="muted small">{pegawai ? 'Kartu siswa juga dapat dipindai di sini. ' : 'Kartu guru dan pegawai juga dapat dipindai di sini. '}Pindaian kedua setelah satu jam dicatat sebagai jam pulang. Kartu dicetak dari menu Peserta Didik dan Guru & Pegawai.</p>
        </Card>
        <Card title="Pindaian terakhir" actions={!pegawai && hitung.belum > 0 ? <Btn onClick={() => void alpa()}>Tandai {hitung.belum} belum hadir sebagai Alpa</Btn> : undefined}>
          {!log.length ? <Empty icon="absensi">Belum ada pindaian pada sesi ini.</Empty> : (
            <div className="table-wrap pk-log"><table className="tbl"><tbody>{log.map((h) => <tr key={h.n}><td><b>{h.nama ?? h.pesan}</b>{h.ket && <small className="muted"> · {h.ket}</small>}</td><td className="r nowrap"><span className={`pill ${h.ok ? NADA[h.hasil!] : 'bad'}`}>{h.ok ? h.pesan : 'Gagal'}</span></td><td className="r mono">{h.hasil === 'ganda' ? '' : h.jam}</td></tr>)}</tbody></table></div>
          )}
        </Card>
      </div>
    </>
  )
}

export function SiswaAlpa({ rombel }: { rombel: Rombel[] }) {
  const sk = useSekolah(), siswa = useCol('siswa'), absensi = useCol('absensi')
  const [tgl, setTgl] = useState(today())
  const daftar = rombel.flatMap((r) => {
    const a = absensi.find((x) => x.id === `siswa|${tgl}|${r.id}`)
    return a ? r.siswaIds.filter((id) => a.data[id]?.status === 'A').flatMap((id) => { const s = siswa.find((x) => x.id === id); return s ? [{ s, r, c: a.data[id], aid: a.id }] : [] }) : []
  }).sort((a, b) => a.r.nama.localeCompare(b.r.nama, 'id', { numeric: true }) || a.s.nama.localeCompare(b.s.nama))
  const kabari = async (d: (typeof daftar)[number], cara: 'wa' | 'salin') => {
    const pesan = pesanAlpa({ sekolah: sk.nama, siswa: d.s.nama, kelas: d.r.nama, tanggal: fmtTanggalHari(tgl), kontak: sk.telepon })
    if (cara === 'wa') {
      const tel = teleponOrtu(d.s)
      if (!tel) return toast('Nomor telepon orang tua/wali belum diisi pada data siswa.')
      window.open(linkWa(tel, pesan), '_blank', 'noopener')
    } else { try { await navigator.clipboard.writeText(pesan) } catch { return toast('Gagal menyalin pesan') } toast('Pesan disalin') }
    const a = getState().absensi.find((x) => x.id === d.aid)
    if (a) await put('absensi', { ...a, data: { ...a.data, [d.s.id]: { ...a.data[d.s.id], kabar: new Date().toTimeString().slice(0, 5) } } })
  }
  const sudah = daftar.filter((d) => d.c.kabar).length
  return (
    <Card title={`${daftar.length} siswa alpa · ${fmtTanggalHari(tgl)}`} actions={<input aria-label="Tanggal" type="date" value={tgl} onChange={(e) => e.target.value && setTgl(e.target.value)} />}>
      {!daftar.length ? <Empty icon="absensi">Tidak ada siswa berstatus alpa pada tanggal ini.</Empty> : (
        <div className="table-wrap"><table className="tbl">
          <thead><tr><th>Siswa</th><th>Kelas</th><th>Telepon orang tua</th><th>Status</th><th className="r">Kabari orang tua</th></tr></thead>
          <tbody>{daftar.map((d) => <tr key={d.aid + d.s.id}><td><b>{d.s.nama}</b></td><td>{d.r.nama}</td><td className="mono">{teleponOrtu(d.s) ?? <span className="muted">Belum diisi</span>}</td><td>{d.c.kabar ? <span className="pill ok">Dikabari {d.c.kabar}</span> : <span className="pill warn">Belum dikabari</span>}</td>
            <td className="row-actions"><Btn kind="primary" onClick={() => void kabari(d, 'wa')}>WhatsApp</Btn><Btn kind="ghost" onClick={() => void kabari(d, 'salin')}>Salin</Btn></td></tr>)}</tbody>
        </table></div>
      )}
      <p className="muted small">{daftar.length ? `${sudah} dari ${daftar.length} orang tua sudah dikabari. ` : ''}Tombol WhatsApp membuka percakapan dengan pesan yang sudah terisi, lalu Anda menekan kirim.</p>
    </Card>
  )
}
