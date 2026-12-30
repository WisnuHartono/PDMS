import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './icons'
import { JAM_MASUK, nomorKartu, pesanAlpa, pindai, tandaiAlpa, type HasilPindai } from './kartuAbsen'
import { adaNfc, Pemindai, TombolNfc, useAlatPindai } from './Pemindai'
import { linkWa, teleponOrtu } from './keuangan'
import { useCakupan } from './security/cakupan'
import { boleh } from './security/sesi'
import { getState, put, useCol, useSekolah } from './store'
import type { Rombel } from './types'
import { Avatar, Btn, Card, Empty, Modal, Ringkas, tanya, toast } from './ui'
import { fmtTanggalHari, namaPegawai, today } from './util'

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
type Catatan = HasilPindai & { n: number }

/** Kartu asing: pilih pemiliknya sekali, selanjutnya langsung dikenali. */
function DaftarkanKartu({ kode, onSelesai }: { kode: string; onSelesai: () => void }) {
  const siswa = useCol('siswa'), pegawai = useCol('pegawai'), [q, setQ] = useState('')
  const bs = boleh('siswa'), bp = boleh('pegawai'), x = q.trim().toLowerCase()
  if (!bs && !bp) return <p className="muted small">Minta Administrator mendaftarkan kartu ini.</p>
  const cocok = x.length < 2 ? [] : [
    ...(bs ? siswa.filter((s) => s.status === 'Aktif' && (s.nama.toLowerCase().includes(x) || s.noInduk.includes(x))).map((o) => ({ o, nama: o.nama, ket: `NIPD ${o.noInduk || '-'}`, simpan: () => put('siswa', { ...o, kartu: nomorKartu(kode) }) })) : []),
    ...(bp ? pegawai.filter((p) => p.aktif && (p.nama.toLowerCase().includes(x) || p.nip?.includes(x))).map((o) => ({ o, nama: namaPegawai(o), ket: o.jabatan ?? o.jenis, simpan: () => put('pegawai', { ...o, kartu: nomorKartu(kode) }) })) : []),
  ].slice(0, 5)
  return (
    <div className="pk-daftar">
      <input autoFocus data-pindai aria-label="Cari pemilik kartu" placeholder="Milik siapa? Ketik nama, NIPD, atau NIP" value={q} onChange={(e) => setQ(e.target.value)} />
      {cocok.map((c) => <button key={c.o.id} type="button" onClick={async () => {
        if (c.o.kartu && !(await tanya(`${c.nama} sudah punya kartu ${c.o.kartu}. Ganti dengan kartu ini?`, 'Ganti kartu'))) return
        await c.simpan(); onSelesai()
      }}><Avatar nama={c.nama} foto={c.o.foto} size={32} /><b>{c.nama}</b><small>{c.ket}</small></button>)}
      {x.length > 1 && !cocok.length && <p className="muted small">Nama tidak ditemukan.</p>}
    </div>
  )
}

function PopupHasil({ h, onTutup, onDaftar }: { h: Catatan; onTutup: () => void; onDaftar: (kode: string) => void }) {
  const tutup = useRef(onTutup); tutup.current = onTutup
  useEffect(() => {
    const t = h.baru ? undefined : setTimeout(() => tutup.current(), 4000)
    // Esc hanya menutup popup, bukan jendela pemindai di belakangnya
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); tutup.current() } }
    window.addEventListener('keydown', k, true)
    return () => { clearTimeout(t); window.removeEventListener('keydown', k, true) }
  }, [h])
  const nada = h.ok ? NADA[h.hasil!] || 'netral' : h.baru ? 'warn' : 'bad'
  return createPortal(
    <div className="modal-bg pk-pop-bg" onMouseDown={(e) => e.target === e.currentTarget && onTutup()}>
      <div className={`pk-pop ${nada}`} key={h.n} role="dialog" aria-label="Hasil pindai kartu">
        <button type="button" className="icon-btn" aria-label="Tutup" onClick={onTutup}><Icon name="close" size={18} /></button>
        {h.nama ? <div className="pk-pop-foto">{h.foto ? <img src={h.foto} alt="" /> : <Avatar nama={h.nama} size={120} />}</div> : <div className="pk-pop-ikon"><Icon name="kamera" size={40} /></div>}
        <div role="status">
          {h.nama ? <><h2>{h.nama}</h2><p>{h.ket}</p></> : <h2>{h.pesan}</h2>}
          {h.nama && <strong>{h.pesan}</strong>}
          {h.nama && h.jam && h.hasil !== 'ganda' && <time>{h.jam}</time>}
          {!h.nama && h.kode && <code>{h.kode.slice(0, 48)}</code>}
        </div>
        {h.baru && <DaftarkanKartu kode={h.kode!} onSelesai={() => onDaftar(h.kode!)} />}
        {!h.baru && <i className="pk-pop-sisa" aria-hidden />}
      </div>
    </div>, document.body)
}

export function PindaiKartu({ rombel, pegawai }: { rombel: Rombel[]; pegawai?: boolean }) {
  const sk = useSekolah(), cak = useCakupan(), siswa = useCol('siswa'), absensi = useCol('absensi'), orang = useCol('pegawai')
  const [kamera, setKamera] = useState(false), [input, setInput] = useState(''), [log, setLog] = useState<Catatan[]>([]), [pop, setPop] = useState<Catatan>()
  const kotak = useRef<HTMLInputElement>(null), n = useRef(0), antre = useRef(Promise.resolve())
  const hari = today()
  const proses = (kode: string) => {
    if (!kode.trim()) return
    // satu per satu: dua kartu yang dipindai berdekatan tidak saling menimpa
    antre.current = antre.current.then(async () => {
      let h: HasilPindai
      try { h = await pindai(kode, new Date(), { rombel: cak.rombel, pegawai: boleh('absensiPegawai') }) } catch (e) { h = { ok: false, pesan: `Gagal menyimpan: ${(e as Error).message}` } }
      bunyi(h.ok)
      const c = { ...h, n: ++n.current }
      setPop(c); setLog((l) => [c, ...l].slice(0, 30))
    })
  }
  const ref = useRef(proses); ref.current = proses
  const dariKamera = useCallback((k: string) => ref.current(k), [])
  useAlatPindai(proses, kotak, () => setInput(''))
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
            <input ref={kotak} className="opn-input" aria-label="Kode kartu, NIPD, atau NIP" placeholder="Pindai kartu, atau ketik NIPD / NIP lalu Enter" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" />
            <Btn type="submit">Catat</Btn>
            <Btn icon="kamera" kind="primary" type="button" onClick={() => setKamera(true)}>Buka pemindai</Btn>
          </form>
          {akhir ? (
            <div className={`pk-hasil ${akhir.ok ? NADA[akhir.hasil!] : 'bad'}`} role="status" key={akhir.n}>
              {akhir.nama && <Avatar nama={akhir.nama} foto={akhir.foto} size={72} />}
              <div><b>{akhir.nama ?? akhir.pesan}</b>{akhir.nama && <span>{akhir.ket}</span>}{akhir.nama && <strong>{akhir.pesan}{akhir.jam && akhir.hasil !== 'ganda' ? ` · ${akhir.jam}` : ''}</strong>}</div>
            </div>
          ) : <Empty icon="kamera">Pindai kartu dengan alat USB, tempelkan pada pembaca NFC/RFID, atau tekan Buka pemindai untuk memakai kamera.<p className="muted small">{pegawai ? 'Kartu siswa juga dapat dipindai di sini. ' : 'Kartu guru dan pegawai juga dapat dipindai di sini. '}Kartu NFC atau barcode lama yang belum dikenal bisa langsung didaftarkan. Pindaian kedua setelah satu jam dicatat sebagai jam pulang. Kartu dicetak dari menu Peserta Didik dan Guru & Pegawai.</p></Empty>}
        </Card>
        <Card title="Pindaian terakhir" actions={!pegawai && hitung.belum > 0 ? <Btn onClick={() => void alpa()}>Tandai {hitung.belum} belum hadir sebagai Alpa</Btn> : undefined}>
          {!log.length ? <Empty icon="absensi">Belum ada pindaian pada sesi ini.</Empty> : (
            <div className="table-wrap pk-log"><table className="tbl"><tbody>{log.map((h) => <tr key={h.n}><td><b>{h.nama ?? h.pesan}</b>{h.ket && <small className="muted"> · {h.ket}</small>}</td><td className="r nowrap"><span className={`pill ${h.ok ? NADA[h.hasil!] : 'bad'}`}>{h.ok ? h.pesan : 'Gagal'}</span></td><td className="r mono">{h.hasil === 'ganda' ? '' : h.jam}</td></tr>)}</tbody></table></div>
          )}
        </Card>
      </div>
      {kamera && <Modal wide title="Pindai kartu" onClose={() => { setKamera(false); kotak.current?.focus() }}>
        <div className="pk-pos">
          <Pemindai onKode={dariKamera} />
          <div className="pk-pos-sisi">
            <p>Arahkan QR atau barcode kartu ke dalam bingkai.</p>
            <div className="pk-sumber"><span className="pill ok">Alat USB dan pembaca NFC/RFID siap</span><TombolNfc onKode={dariKamera} /></div>
            <p className="muted small">{adaNfc() ? 'NFC ponsel bisa dipakai bersamaan dengan kamera.' : 'NFC bawaan ponsel tidak tersedia di sini. Pakai pembaca NFC/RFID USB yang mengetik nomor kartu.'}</p>
            <div className="pk-angka"><span><b>{hitung.hadir}</b>Hadir</span><span><b>{hitung.telat}</b>Terlambat</span><span><b>{hitung.belum}</b>Belum</span></div>
            {log.slice(0, 4).map((h) => <div className="pk-baris" key={h.n}><b>{h.nama ?? h.pesan}</b><span className={`pill ${h.ok ? NADA[h.hasil!] : 'bad'}`}>{h.ok ? h.pesan : 'Gagal'}</span></div>)}
          </div>
        </div>
      </Modal>}
      {pop && <PopupHasil h={pop} onTutup={() => { setPop(undefined); if (!kamera) kotak.current?.focus() }} onDaftar={(k) => { setPop(undefined); proses(k) }} />}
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
