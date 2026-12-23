import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as KE, type ReactNode } from 'react'
import { JAM_MASUK, catatanPindai } from './kartuAbsen'
import { belumTercatat, sisanyaHadir, statusTombol, terapkan } from './hadir'
import { getState, put, useCol, useSekolah } from './store'
import { STATUS_HADIR_LABEL, type Absensi, type CatatanHadir, type StatusHadir } from './types'
import { Avatar, Btn, Card, Empty, Modal, toast } from './ui'
import { Icon } from './icons'
import { fmtTanggalHari, isoDate, parseIso, today } from './util'

export interface OrangHadir { id: string; nama: string; sub?: string; foto?: string }
type Ubah = Record<string, CatatanHadir | undefined>

const SARAN: Record<StatusHadir, string[]> = {
  H: ['Pulang lebih awal', 'Tugas sekolah'], S: ['Demam', 'Batuk pilek', 'Sakit perut', 'Berobat', 'Ada surat dokter'], I: ['Acara keluarga', 'Keperluan keluarga', 'Mengikuti lomba', 'Ada surat izin'],
  A: ['Tanpa kabar', 'Sudah dihubungi'], T: ['Kendala kendaraan', 'Hujan', 'Bangun kesiangan'], C: ['Cuti tahunan', 'Cuti melahirkan', 'Cuti sakit'], DL: ['Rapat dinas', 'Pelatihan', 'Mendampingi siswa'],
}
const jamKini = () => new Date().toTimeString().slice(0, 5)
const bacaTampilan = () => { try { return localStorage.getItem('simas-papan-hadir') === 'daftar' } catch { return false } }

export function PilihHari({ tgl, onChange }: { tgl: string; onChange: (t: string) => void }) {
  const geser = (n: number) => { const d = parseIso(tgl); d.setDate(d.getDate() + n); onChange(isoDate(d)) }
  return (
    <div className="ph-hari">
      <button className="icon-btn" aria-label="Hari sebelumnya" title="Hari sebelumnya" onClick={() => geser(-1)}><Icon name="chevL" size={18} /></button>
      <input aria-label="Tanggal absensi" type="date" value={tgl} onChange={(e) => e.target.value && onChange(e.target.value)} />
      <button className="icon-btn" aria-label="Hari berikutnya" title="Hari berikutnya" onClick={() => geser(1)}><Icon name="chevR" size={18} /></button>
      {tgl !== today() && <Btn onClick={() => onChange(today())}>Hari ini</Btn>}
    </div>
  )
}

/** Papan absensi harian. Setiap ketukan langsung tersimpan, sehingga pindaian kartu dan perangkat lain tidak saling menimpa. */
export function PapanHadir({ lembar, orang, pilihan, lalu, jam, judul, aksi, sesudah, children }: {
  lembar: Omit<Absensi, 'data'>; orang: OrangHadir[]; pilihan: StatusHadir[]; lalu?: Absensi; jam?: boolean; judul: ReactNode; aksi?: ReactNode; sesudah?: ReactNode; children?: ReactNode
}) {
  const sk = useSekolah(), daftarSaran = useId(), papan = useRef<HTMLDivElement>(null)
  const data = useCol('absensi').find((a) => a.id === lembar.id)?.data ?? {}
  const [saring, setSaring] = useState<StatusHadir | 'belum' | ''>(''), [cari, setCari] = useState('')
  const [baris, setBaris] = useState(bacaTampilan), [panggil, setPanggil] = useState(false), [catatan, setCatatan] = useState('')
  const [riwayat, setRiwayat] = useState<Ubah[]>([]), [gagal, setGagal] = useState('')
  const hariIni = lembar.tanggal === today()

  const simpan = (ubah: Ubah) => {
    const ada = getState().absensi.find((a) => a.id === lembar.id)
    put('absensi', { ...lembar, ...ada, data: terapkan(ada?.data ?? {}, ubah) }).then(() => setGagal(''), (e: Error) => setGagal(e.message))
  }
  const catat = (ubah: Ubah) => {
    setRiwayat((r) => [...r.slice(-49), Object.fromEntries(Object.keys(ubah).map((i) => [i, data[i]]))])
    simpan(ubah)
  }
  const urung = () => { const u = riwayat[riwayat.length - 1]; if (u) { setRiwayat((r) => r.slice(0, -1)); simpan(u) } }
  const tandai = (id: string, status: StatusHadir) => { if (data[id]?.status !== status) catat({ [id]: { ...data[id], kabar: undefined, status } }) }
  const masuk = (id: string) => catat({ [id]: catatanPindai(data[id]?.masuk ? undefined : data[id], jamKini(), sk.jamMasuk || JAM_MASUK).catatan })

  const ids = useMemo(() => orang.map((o) => o.id), [orang])
  const belum = belumTercatat(ids, { data }), terisi = ids.length - belum
  const jml = (s: StatusHadir) => ids.filter((i) => data[i]?.status === s).length
  const tampil = orang.filter((o) => (!saring || (saring === 'belum' ? !data[o.id] : data[o.id]?.status === saring)) && o.nama.toLowerCase().includes(cari.trim().toLowerCase()))
  const sisanya = () => { catat(sisanyaHadir(ids, data)); toast(`${belum} orang ditandai hadir`) }
  const ganti = (b: boolean) => { setBaris(b); try { localStorage.setItem('simas-papan-hadir', b ? 'daftar' : 'kartu') } catch { /* hanya kenyamanan */ } }

  const tombol = (e: KE<HTMLDivElement>) => {
    const t = e.target as HTMLElement, kartu = t.closest<HTMLElement>('.ph-kartu')
    if (!kartu || t.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return
    const semua = [...papan.current!.querySelectorAll<HTMLElement>('.ph-kartu')], i = semua.indexOf(kartu)
    const kolom = semua.filter((k) => k.offsetTop === semua[0].offsetTop).length
    const langkah = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: kolom, ArrowUp: -kolom } as Record<string, number>)[e.key]
    if (langkah) { e.preventDefault(); return semua[i + langkah]?.focus() }
    const id = kartu.dataset.id!
    if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); if (data[id]) catat({ [id]: undefined }); return }
    const st = e.key.length === 1 ? statusTombol(e.key, pilihan) : undefined
    if (st) { e.preventDefault(); semua[i + 1]?.focus(); tandai(id, st) }
  }

  return (
    <Card title={judul} actions={aksi} className="ph">
      {children}
      <div className="ph-maju" role="progressbar" aria-label="Absensi terisi" aria-valuemin={0} aria-valuemax={ids.length} aria-valuenow={terisi}>
        {pilihan.map((s) => <i key={s} className={`st-${s}`} style={{ flexGrow: jml(s) }} />)}<i style={{ flexGrow: belum }} />
      </div>
      <div className="ph-alat">
        <div className="ph-saring" role="group" aria-label="Saring menurut status">
          <button aria-pressed={!saring} onClick={() => setSaring('')}>Semua <b>{ids.length}</b></button>
          {pilihan.map((s) => <button key={s} className={`st-${s}`} aria-pressed={saring === s} onClick={() => setSaring(saring === s ? '' : s)}><i />{STATUS_HADIR_LABEL[s]} <b>{jml(s)}</b></button>)}
          <button className={belum ? 'sisa' : ''} aria-pressed={saring === 'belum'} onClick={() => setSaring(saring === 'belum' ? '' : 'belum')}>Belum <b>{belum}</b></button>
        </div>
        <div className="ph-aksi">
          <input type="search" aria-label="Cari nama" placeholder="Cari nama" value={cari} onChange={(e) => setCari(e.target.value)} />
          <div className="ph-pilih" role="group" aria-label="Tampilan"><button aria-pressed={!baris} onClick={() => ganti(false)}>Kartu</button><button aria-pressed={baris} onClick={() => ganti(true)}>Daftar</button></div>
          <Btn onClick={urung} disabled={!riwayat.length}>Urungkan</Btn>
          <Btn icon="siswa" onClick={() => setPanggil(true)} disabled={!ids.length}>Panggil satu per satu</Btn>
          <Btn icon="cek" kind="primary" onClick={sisanya} disabled={!belum}>{belum === ids.length ? 'Semua hadir' : 'Sisanya hadir'}</Btn>
        </div>
      </div>
      {gagal ? <div className="notice warn" role="alert">Perubahan terakhir belum tersimpan: {gagal}</div>
        : <p className="ph-ket" role="status">{!ids.length ? '' : belum ? `${terisi} dari ${ids.length} terisi. Perubahan tersimpan otomatis.` : 'Semua sudah terisi dan tersimpan.'}<span className="ph-kunci"> Papan ketik: panah untuk berpindah, huruf {pilihan.map((s) => s[0]).join(' ')} untuk menandai.</span></p>}
      {!!ids.length && !belum && sesudah}
      {!tampil.length ? <Empty icon="absensi">{ids.length ? 'Tidak ada nama yang cocok dengan saringan ini.' : 'Belum ada anggota.'}</Empty> : (
        <div className={`ph-papan ${baris ? 'baris' : ''} ${jam ? 'jam' : ''}`} ref={papan} onKeyDown={tombol}>
          {tampil.map((o, i) => {
            const c = data[o.id], l = lalu?.data[o.id]?.status, perluKet = baris || (c && (c.status !== 'H' || !!c.ket || catatan === o.id))
            return (
              <article key={o.id} className={`ph-kartu ${c ? `on st-${c.status}` : ''}`} data-id={o.id} tabIndex={i ? -1 : 0} role="group" aria-label={`${o.nama}: ${c ? STATUS_HADIR_LABEL[c.status] : 'belum diisi'}`}>
                <button className="ph-orang" tabIndex={-1} title="Tandai hadir" onClick={() => tandai(o.id, 'H')}>
                  <Avatar nama={o.nama} foto={o.foto} size={44} />
                  <span><b>{o.nama}</b><small>{o.sub}{baris && !jam && c?.masuk ? ` · masuk ${c.masuk}` : ''}</small>{l && 'SIA'.includes(l) && <em className={`pill st-${l}`}>Sebelumnya {STATUS_HADIR_LABEL[l].toLowerCase()}</em>}</span>
                </button>
                <div className="ph-st">
                  {pilihan.map((s) => <button key={s} tabIndex={-1} className={`st-${s}`} aria-pressed={c?.status === s} aria-label={`${o.nama} ${STATUS_HADIR_LABEL[s]}`} title={STATUS_HADIR_LABEL[s]} onClick={() => tandai(o.id, s)}><span className="pd">{s}</span><span className="pj">{STATUS_HADIR_LABEL[s]}</span></button>)}
                </div>
                {jam && (
                  <div className="ph-jam">
                    {hariIni && !c?.masuk ? <Btn onClick={() => masuk(o.id)}>Masuk sekarang</Btn> : <label>Masuk<input type="time" aria-label={`Jam masuk ${o.nama}`} value={c?.masuk ?? ''} onChange={(e) => catat({ [o.id]: { ...c, status: c?.status ?? 'H', masuk: e.target.value || undefined } })} /></label>}
                    {hariIni && c?.masuk && !c.pulang ? <Btn onClick={() => catat({ [o.id]: { ...c, pulang: jamKini() } })}>Pulang sekarang</Btn> : (c?.masuk || c?.pulang) && <label>Pulang<input type="time" aria-label={`Jam pulang ${o.nama}`} value={c.pulang ?? ''} onChange={(e) => catat({ [o.id]: { ...c, pulang: e.target.value || undefined } })} /></label>}
                  </div>
                )}
                {perluKet ? <input className="ph-cat" list={c && `${daftarSaran}${c.status}`} disabled={!c} aria-label={`Keterangan ${o.nama}`} placeholder={c ? 'Keterangan' : 'Tandai kehadiran dulu'} value={c?.ket ?? ''} onChange={(e) => c && simpan({ [o.id]: { ...c, ket: e.target.value || undefined } })} />
                  : c && <button className="ph-tambah" tabIndex={-1} onClick={() => setCatatan(o.id)}>+ Catatan{!jam && c.masuk ? ` · masuk ${c.masuk}` : ''}</button>}
              </article>
            )
          })}
        </div>
      )}
      {pilihan.map((s) => <datalist key={s} id={`${daftarSaran}${s}`}>{SARAN[s].map((x) => <option key={x} value={x} />)}</datalist>)}
      {panggil && <Panggil orang={orang} data={data} pilihan={pilihan} tandai={tandai} judul={fmtTanggalHari(lembar.tanggal)} onTutup={() => setPanggil(false)} />}
    </Card>
  )
}

/** Memanggil nama satu per satu dengan foto besar; setelah ditandai langsung ke nama berikutnya. */
function Panggil({ orang, data, pilihan, tandai, judul, onTutup }: { orang: OrangHadir[]; data: Record<string, CatatanHadir>; pilihan: StatusHadir[]; tandai: (id: string, s: StatusHadir) => void; judul: string; onTutup: () => void }) {
  const [i, setI] = useState(() => Math.max(0, orang.findIndex((o) => !data[o.id]))), [suara, setSuara] = useState(false)
  const bisaSuara = typeof speechSynthesis !== 'undefined', o = orang[i]
  const tekan = (s: StatusHadir) => { tandai(o.id, s); setI(i + 1) }
  const ref = useRef(tekan); ref.current = tekan
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'ArrowLeft') return setI((n) => Math.max(0, n - 1))
      if (e.key === 'ArrowRight') return setI((n) => Math.min(orang.length, n + 1))
      const s = e.key.length === 1 && i < orang.length ? statusTombol(e.key, pilihan) : undefined
      if (s) { e.preventDefault(); ref.current(s) }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [i, orang.length, pilihan])
  useEffect(() => {
    if (!bisaSuara || !suara || !o) return
    const u = new SpeechSynthesisUtterance(o.nama)
    u.lang = 'id-ID'
    speechSynthesis.cancel(); speechSynthesis.speak(u)
    return () => speechSynthesis.cancel()
  }, [suara, o, bisaSuara])
  const c = o && data[o.id]
  return (
    <Modal title={`Panggil nama · ${judul}`} onClose={onTutup} footer={<>
      {bisaSuara && <label className="ph-suara"><input type="checkbox" checked={suara} onChange={(e) => setSuara(e.target.checked)} /> Bacakan nama</label>}
      <Btn onClick={() => setI(Math.max(0, i - 1))} disabled={!i}>Sebelumnya</Btn>
      {o ? <Btn onClick={() => setI(i + 1)}>Lewati</Btn> : <Btn kind="primary" onClick={onTutup}>Selesai</Btn>}
    </>}>
      <div className="ph-panggil">
        <div className="ph-maju"><i className="st-H" style={{ flexGrow: i }} /><i style={{ flexGrow: orang.length - i }} /></div>
        {o ? <>
          <small>{i + 1} dari {orang.length}</small>
          <Avatar nama={o.nama} foto={o.foto} size={128} />
          <h2 aria-live="polite">{o.nama}</h2>
          <p>{o.sub}{c ? ` · sekarang ${STATUS_HADIR_LABEL[c.status].toLowerCase()}` : ''}</p>
          <div className="ph-besar">{pilihan.map((s) => <button key={s} className={`st-${s}`} aria-pressed={c?.status === s} onClick={() => tekan(s)}><b>{s}</b>{STATUS_HADIR_LABEL[s]}</button>)}</div>
        </> : <>
          <h2>Semua nama sudah dipanggil</h2>
          <p>{pilihan.map((s) => [s, orang.filter((x) => data[x.id]?.status === s).length] as const).filter(([, n]) => n).map(([s, n]) => `${n} ${STATUS_HADIR_LABEL[s].toLowerCase()}`).join(', ')}{belumTercatat(orang.map((x) => x.id), { data }) ? `, ${belumTercatat(orang.map((x) => x.id), { data })} belum diisi` : ''}</p>
        </>}
      </div>
    </Modal>
  )
}
