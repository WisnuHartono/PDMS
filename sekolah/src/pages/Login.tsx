import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Icon } from '../icons'
import { IdentitasSekolah, Suasana } from './LoginSuasana'
import { TombolGoogle } from './ProfilForm'
import { adaAppsScript, googleTerhubung, hubungkanGoogle, KOSONG } from '../cloud'
import { IsianLokasi, TUJUAN, lokasiLengkap } from '../lokasiCloud'
import { bacaBersama } from '../sinkron'
import type { CloudSetting, TujuanCadangan } from '../types'
import { cekSandi, gantiSandi, kebijakan, kekuatan, masuk, masukGoogle, pasangAwal, pasangDariPaket, type PaketAkun, pulihkan, sandiKedaluwarsa, type HasilLogin, type Sesi } from '../security/akun'
import { mulaiUlang } from '../security/sesi'

export function SandiInput({ id, value, onChange, label, autoComplete = 'current-password', meter, username, samaDengan, autoFocus }: {
  id: string; value: string; onChange: (v: string) => void; label: string; autoComplete?: string; meter?: boolean; username?: string; samaDengan?: string; autoFocus?: boolean
}) {
  const [lihat, setLihat] = useState(false)
  const [kapital, setKapital] = useState(false)
  const k = kekuatan(value)
  const err = meter && value ? cekSandi(value, username ?? '') : []
  return (
    <label className="field" htmlFor={id}>
      <span className="field-l">{label}</span>
      <div className="pw">
        <input id={id} type={lihat ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} spellCheck={false} autoFocus={autoFocus}
          onKeyUp={(e) => setKapital(e.getModifierState('CapsLock'))} onBlur={() => setKapital(false)} />
        <button type="button" className="icon-btn" onClick={() => setLihat((x) => !x)} aria-label={lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}><Icon name={lihat ? 'mataTutup' : 'mata'} size={17} /></button>
      </div>
      {kapital && <small className="pw-info">Caps Lock menyala</small>}
      {samaDengan !== undefined && value && <small className={`pw-info ${value === samaDengan ? 'ok' : ''}`}>{value === samaDengan ? 'Kata sandi sama' : samaDengan.startsWith(value) ? 'Lanjutkan mengetik' : 'Kata sandi belum sama'}</small>}
      {meter && value && (
        <>
          <div className="pw-meter" data-k={k}><i /><i /><i /><i /></div>
          {err.length > 0 && <ul className="errs small">{err.map((e) => <li key={e}>{e}</li>)}</ul>}
        </>
      )}
    </label>
  )
}

function Layar({ judul, sub, nyala = 0, buka, children }: { judul: string; sub?: ReactNode; nyala?: number; buka?: boolean; children: ReactNode }) {
  return (
    <div className="welcome lg">
      <main className="lg-kartu">
        <Suasana nyala={nyala} buka={buka} />
        <section className="lg-form">
          <IdentitasSekolah />
          <h1>{judul}</h1>
          {sub && <p className="muted lg-sub">{sub}</p>}
          {children}
          <p className="lg-aman"><Icon name="kunci" size={14} /><span title="Kata sandi di-hash dengan Argon2id, data dienkripsi AES-256-GCM.">Data sekolah terenkripsi di perangkat ini</span><b>SIMAS</b></p>
        </section>
      </main>
    </div>
  )
}

const Galat = ({ err }: { err: string }) => (err ? <div className="errs lg-galat" role="alert" key={err}>{err}</div> : null)
const bagian = (...v: unknown[]) => v.filter(Boolean).length / v.length

const KUNCI_NAMA = 'simas.namaPengguna'
const namaTersimpan = () => { try { return localStorage.getItem(KUNCI_NAMA) ?? '' } catch { return '' } }
const simpanNama = (v?: string) => { try { if (v) localStorage.setItem(KUNCI_NAMA, v); else localStorage.removeItem(KUNCI_NAMA) } catch { /* diblokir */ } }

export interface Gabungan { c: CloudSetting; waktu?: string; paket: Awaited<ReturnType<typeof bacaBersama>>['paket'] }

/** Perangkat baru memakai data dan akun yang sudah ada di data bersama sekolah. */
function Gabung({ onSelesai, onBatal }: { onSelesai: (g: Gabungan) => void; onBatal: () => void }) {
  const [c, setC] = useState<CloudSetting>({ ...KOSONG, tujuan: adaAppsScript() ? 'appsscript' : 'folder', sinkron: true })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const ubah = (p: Partial<CloudSetting>) => setC((o) => ({ ...o, ...p }))
  const sandi = c.sandiOto ?? ''
  const kirim = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      if (c.tujuan === 'gdrive' && !googleTerhubung()) await hubungkanGoogle(c.gClientId!)
      const { waktu, paket } = await bacaBersama(c)
      await pasangDariPaket(paket.akun as PaketAkun | undefined)
      onSelesai({ c, waktu, paket })
    } catch (x) { setErr((x as Error).message.replace('Kata sandi cadangan salah.', 'Kata sandi enkripsi salah.')); setBusy(false) }
  }
  return (
    <Layar nyala={bagian(lokasiLengkap(c), sandi.length >= 12)} buka={busy} judul="Gabung ke data bersama" sub="Pakai lokasi dan kata sandi enkripsi yang sama dengan perangkat utama (Pengaturan, Data & Cadangan).">
      <form onSubmit={kirim} className="auth-form">
        <label className="field"><span className="field-l">Lokasi data bersama</span>
          <select value={c.tujuan} onChange={(e) => ubah({ tujuan: e.target.value as TujuanCadangan })}>{TUJUAN.filter(([id]) => id !== 'lokal' && (id !== 'appsscript' || adaAppsScript())).map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
        </label>
        <div className="lg-lokasi"><IsianLokasi c={c} ubah={ubah} /></div>
        <SandiInput id="sb" label="Kata sandi enkripsi" value={sandi} onChange={(v) => ubah({ sandiOto: v })} autoComplete="off" />
        <Galat err={err} />
        <button className="btn btn-primary wide" disabled={busy || sandi.length < 12 || !lokasiLengkap(c)}>{busy ? 'Mengambil data…' : 'Sambungkan perangkat ini'}</button>
        <button type="button" className="btn btn-ghost" disabled={busy} onClick={onBatal}>Kembali</button>
      </form>
    </Layar>
  )
}

/** Pemasangan pertama: membuat akun Administrator dan kode pemulihan. */
export function Pasang({ onSelesai, onGabung }: { onSelesai: (s: Sesi, demo: boolean) => void; onGabung: (g: Gabungan) => void }) {
  const [gabung, setGabung] = useState(false)
  const [nama, setNama] = useState('')
  const [username, setUsername] = useState('admin')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [demo, setDemo] = useState(true)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [hasil, setHasil] = useState<{ sesi: Sesi; kodePemulihan: string } | null>(null)
  const [simpan, setSimpan] = useState(false)
  const [salin, setSalin] = useState('Salin kode')

  const kirim = async (e: FormEvent) => {
    e.preventDefault()
    setErr('')
    if (pw !== pw2) return setErr('Konfirmasi kata sandi tidak sama.')
    setBusy(true)
    try { setHasil(await pasangAwal({ username, nama, password: pw })) } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }

  if (hasil) return (
    <Layar nyala={1} buka={simpan} judul="Simpan kode pemulihan" sub="Satu-satunya cara membuka data bila kata sandi Administrator hilang.">
      <div className="kode-pemulihan" aria-label="Kode pemulihan">{hasil.kodePemulihan}</div>
      <button type="button" className="btn btn-default" onClick={() => { const p = navigator.clipboard?.writeText(hasil.kodePemulihan); if (p) p.then(() => setSalin('Kode tersalin'), () => setSalin('Gagal, salin manual')); else setSalin('Gagal, salin manual') }}>{salin}</button>
      <p className="small">Tulis di kertas atau pengelola kata sandi, terpisah dari komputer ini.</p>
      <label className="chk"><input type="checkbox" checked={simpan} onChange={(e) => setSimpan(e.target.checked)} /> Saya sudah menyimpan kode pemulihan ini</label>
      <button className="btn btn-primary wide" disabled={!simpan} onClick={() => onSelesai(hasil.sesi, demo)}>Lanjut ke aplikasi</button>
    </Layar>
  )

  if (gabung) return <Gabung onSelesai={onGabung} onBatal={() => setGabung(false)} />

  return (
    <Layar nyala={bagian(nama, username, pw && !cekSandi(pw, username).length, pw2 && pw === pw2)} buka={busy} judul="Pemasangan pertama" sub="Buat akun Administrator. Akun lain ditambahkan setelah masuk.">
      <form onSubmit={kirim} className="auth-form">
        <div className="lg-dua">
          <label className="field"><span className="field-l">Nama lengkap</span><input value={nama} onChange={(e) => setNama(e.target.value)} autoComplete="name" autoFocus /></label>
          <label className="field"><span className="field-l">Nama pengguna</span><input value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} autoComplete="username" /></label>
        </div>
        <SandiInput id="pw1" label="Kata sandi" value={pw} onChange={setPw} autoComplete="new-password" meter username={username} />
        <SandiInput id="pw2" label="Ulangi kata sandi" value={pw2} onChange={setPw2} autoComplete="new-password" samaDengan={pw} />
        <label className="chk"><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} /> Isi dengan data contoh untuk mencoba aplikasi</label>
        <Galat err={err} />
        <button className="btn btn-primary wide" disabled={busy}>{busy ? 'Mengamankan…' : 'Buat akun Administrator'}</button>
        <button type="button" className="fb-tautan lg-gabung" onClick={() => setGabung(true)}>Sekolah sudah memakai SIMAS? Gabung ke data bersama</button>
      </form>
    </Layar>
  )
}

/** Login + verifikasi 2 langkah + ganti sandi wajib + pemulihan. */
export function Masuk({ onMasuk }: { onMasuk: (s: Sesi) => void }) {
  const [mode, setMode] = useState<'login' | 'totp' | 'ganti' | 'pulih'>('login')
  const [username, setUsername] = useState(namaTersimpan)
  const [ingat, setIngat] = useState(() => !!namaTersimpan())
  const formTotp = useRef<HTMLFormElement>(null)
  const [pw, setPw] = useState('')
  const [kode, setKode] = useState('')
  const [baru, setBaru] = useState('')
  const [baru2, setBaru2] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [lanjut, setLanjut] = useState<((k: string) => Promise<HasilLogin>) | null>(null)
  const [sesi, setSesi] = useState<Sesi | null>(null)

  const proses = async (h: HasilLogin) => {
    if (h.ok === true) {
      if (h.sesi.akun.wajibGantiSandi || sandiKedaluwarsa(h.sesi.akun, await kebijakan())) { setSesi(h.sesi); setMode('ganti'); return }
      onMasuk(h.sesi)
    } else if (h.ok === 'totp') { setLanjut(() => h.lanjut); setMode('totp') }
    else setErr(h.pesan)
  }
  const jalankan = (f: () => Promise<void>) => async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { await f() } catch (x) { setErr((x as Error).message) } finally { setBusy(false) }
  }

  if (mode === 'totp') return (
    <Layar nyala={kode.length / 6} buka={busy} judul="Verifikasi 2 langkah" sub="Masukkan 6 digit kode dari aplikasi autentikator Anda.">
      <form ref={formTotp} className="auth-form" onSubmit={jalankan(async () => { await proses(await lanjut!(kode)); setKode('') })}>
        <input className="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={kode} onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); setKode(v); if (v.length === 6 && !busy) setTimeout(() => formTotp.current?.requestSubmit()) }} autoFocus aria-label="Kode verifikasi" />
        <Galat err={err} />
        <button className="btn btn-primary wide" disabled={busy || kode.length !== 6}>Verifikasi</button>
        <button type="button" className="btn btn-ghost" onClick={mulaiUlang}>Batal</button>
      </form>
    </Layar>
  )

  if (mode === 'ganti') return (
    <Layar nyala={bagian(baru && !cekSandi(baru, sesi?.akun.username ?? '').length, baru2 && baru === baru2)} buka={busy} judul="Buat kata sandi baru" sub="Kata sandi Anda sementara atau sudah kedaluwarsa.">
      <form className="auth-form" onSubmit={jalankan(async () => {
        if (baru !== baru2) throw new Error('Konfirmasi kata sandi tidak sama.')
        await gantiSandi(sesi!, pw, baru)
        onMasuk(sesi!)
      })}>
        <SandiInput id="nb1" label="Kata sandi baru" value={baru} onChange={setBaru} autoComplete="new-password" meter username={sesi?.akun.username} />
        <SandiInput id="nb2" label="Ulangi kata sandi baru" value={baru2} onChange={setBaru2} autoComplete="new-password" samaDengan={baru} />
        <Galat err={err} />
        <button className="btn btn-primary wide" disabled={busy}>Simpan & masuk</button>
      </form>
    </Layar>
  )

  if (mode === 'pulih') return (
    <Layar nyala={bagian(username, kode, baru && !cekSandi(baru, username).length, baru2 && baru === baru2)} buka={busy} judul="Pulihkan akun Administrator" sub="Pakai kode pemulihan dari pemasangan. Pengguna lain: minta Administrator mengatur ulang kata sandi.">
      <form className="auth-form" onSubmit={jalankan(async () => {
        if (baru !== baru2) throw new Error('Konfirmasi kata sandi tidak sama.')
        await proses(await pulihkan(username, kode, baru))
      })}>
        <label className="field"><span className="field-l">Nama pengguna Administrator</span><input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" /></label>
        <label className="field"><span className="field-l">Kode pemulihan</span><input value={kode} onChange={(e) => setKode(e.target.value.toUpperCase())} placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" spellCheck={false} /></label>
        <SandiInput id="pb1" label="Kata sandi baru" value={baru} onChange={setBaru} autoComplete="new-password" meter username={username} />
        <SandiInput id="pb2" label="Ulangi kata sandi baru" value={baru2} onChange={setBaru2} autoComplete="new-password" samaDengan={baru} />
        <Galat err={err} />
        <button className="btn btn-primary wide" disabled={busy}>Pulihkan & masuk</button>
        <button type="button" className="btn btn-ghost" onClick={() => { setErr(''); setMode('login') }}>Kembali</button>
      </form>
    </Layar>
  )

  return (
    <Layar nyala={bagian(username, pw)} buka={busy} judul="Masuk" sub="Gunakan akun yang diberikan Administrator.">
      <form className="auth-form" onSubmit={jalankan(async () => { simpanNama(ingat ? username.trim() : undefined); await proses(await masuk(username, pw)) })}>
        <label className="field"><span className="field-l">Nama pengguna atau email</span><input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus={!username} /></label>
        <SandiInput id="pw" label="Kata sandi" value={pw} onChange={setPw} autoFocus={!!username} />
        <div className="lg-baris">
          <label className="chk"><input type="checkbox" checked={ingat} onChange={(e) => { setIngat(e.target.checked); if (!e.target.checked) simpanNama() }} /> Ingat nama pengguna</label>
          <button type="button" className="fb-tautan" onClick={() => { setErr(''); setMode('pulih') }}>Lupa kata sandi?</button>
        </div>
        <Galat err={err} />
        <button className={`btn btn-primary wide ${busy ? 'sibuk' : ''}`} disabled={busy || !username || !pw}>{busy ? 'Memeriksa…' : 'Masuk'}</button>
      </form>
      <div className="g-sep">atau</div>
      <TombolGoogle teks="signin_with" onProfil={async (g) => { setErr(''); setBusy(true); try { await proses(await masukGoogle(g)) } catch (x) { setErr((x as Error).message) } finally { setBusy(false) } }} />
    </Layar>
  )
}
