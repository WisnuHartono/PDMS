import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './icons'

// ---------- Navigasi tab ----------
export type PageId =
  | 'dashboard' | 'siswa' | 'pegawai' | 'induk' | 'rombel' | 'mapel' | 'ekskul'
  | 'absensiSiswa' | 'absensiPegawai' | 'rpp' | 'nilai' | 'soal' | 'lembar' | 'asesmen' | 'rapor' | 'kinerja' | 'perpus' | 'prasarana' | 'administrasi' | 'keuangan' | 'alat' | 'persetujuan' | 'validasi' | 'pengaturan' | 'akun'

/** Asal navigasi: dipakai untuk tombol "Kembali" ke halaman/menu sebelumnya. */
export interface AsalNav { label: string; page: PageId; onBack?: () => void }
export interface NavCtx {
  open: (p: PageId, asal?: AsalNav) => void
}
export const Nav = createContext<NavCtx>({ open: () => {} })
export const useNav = () => useContext(Nav)

/** Ikon menu halaman yang sedang dibuka, untuk kepala halaman. */
/** Status isian penting menurut label kolomnya, diisi oleh FormBagian. */
export const StatusIsian = createContext<Record<string, 'beres' | 'perlu' | 'salah'>>({})
export function LabelIsian({ label, hitung }: { label: string; hitung?: string }) {
  const status = useContext(StatusIsian)[label] ?? ''
  return <span className={`field-l ${status}`} title={label}>{/\*$/.test(label) ? <>{label.slice(0, -1)}<b className="wajib">*</b></> : label}{hitung && <i>{hitung}</i>}</span>
}
export const IkonHalaman = createContext('')

// ---------- Widget card (gaya kartu dashboard) ----------
export function Card({ title, children, actions, onRefresh, className = '', bodyClass = '' }: {
  title: ReactNode; children: ReactNode; actions?: ReactNode; onRefresh?: () => void; className?: string; bodyClass?: string
}) {
  return (
    <section className={`card ${className}`}>
      <header className="card-h">
        <h3>{title}</h3>
        <div className="card-actions">
          {actions}
          {onRefresh && <button className="icon-btn" title="Muat ulang" onClick={onRefresh}><Icon name="refresh" size={16} /></button>}
        </div>
      </header>
      <div className={`card-b ${bodyClass}`}>{children}</div>
    </section>
  )
}

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  const ikon = useContext(IkonHalaman)
  return (
    <div className="page-head">
      {ikon && <span className="page-ikon" aria-hidden="true"><Icon name={ikon} size={22} /></span>}
      <div className="page-judul">
        <h2>{title}</h2>
        {sub && <p className="muted">{sub}</p>}
      </div>
      <div className="page-actions">{children}</div>
    </div>
  )
}

export function Btn({ icon, children, kind = 'default', ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { icon?: string; kind?: 'default' | 'primary' | 'danger' | 'ghost' }) {
  return (
    <button {...rest} className={`btn btn-${kind} ${rest.className ?? ''}`}>
      {icon && <Icon name={icon} size={16} />}
      {children && <span>{children}</span>}
    </button>
  )
}

// ---------- Modal ----------
export function Modal({ title, onClose, children, footer, wide, besar }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean; besar?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return createPortal(
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''} ${besar ? 'besar' : ''}`} role="dialog" aria-label={title}>
        <header className="modal-h">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup"><Icon name="close" size={18} /></button>
        </header>
        <div className="modal-b">{children}</div>
        {footer && <footer className="modal-f">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}

// ---------- Form ----------
export function Field({ label, children, span = 1, hint, hitung, galat }: { label: string; children: ReactNode; span?: 1 | 2 | 3 | 4 | 5 | 6; hint?: string; hitung?: string; galat?: string }) {
  return (
    <label className={`field span-${span} ${galat ? 'galat' : ''}`}>
      <LabelIsian label={label} hitung={hitung} />
      {children}
      {galat && <small className="field-galat">{galat}</small>}
      {hint && <small className="muted">{hint}</small>}
    </label>
  )
}

type Setter<T> = (patch: Partial<T>) => void

/** Input teks/tanggal/angka terikat ke properti objek. */
export function Inp<T>({ obj, k, set, type = 'text', ...rest }: { obj: T; k: keyof T; set: Setter<T>; type?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const v = obj[k] as unknown
  return (
    <input
      {...rest}
      type={type}
      value={v === undefined || v === null ? '' : String(v)}
      onChange={(e) => set({ [k]: type === 'number' ? (e.target.value === '' ? undefined : Number(e.target.value)) : e.target.value } as Partial<T>)}
    />
  )
}

export function Sel<T>({ obj, k, set, options, empty, disabled }: { obj: T; k: keyof T; set: Setter<T>; options: (string | [string, string])[]; empty?: string; disabled?: boolean }) {
  return (
    <select disabled={disabled} value={String(obj[k] ?? '')} onChange={(e) => set({ [k]: e.target.value || undefined } as Partial<T>)}>
      {empty !== undefined && <option value="">{empty}</option>}
      {options.map((o) => {
        const [v, l] = Array.isArray(o) ? o : [o, o]
        return <option key={v} value={v}>{l}</option>
      })}
    </select>
  )
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: [T, string][]; value: T; onChange: (t: T) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  // Di HP deretan tab bisa digeser; tab yang dibuka selalu dibawa ke tengah.
  useEffect(() => { const w = ref.current, t = w?.querySelector<HTMLElement>('.on'); if (w && t) w.scrollLeft = t.offsetLeft - w.offsetLeft - (w.clientWidth - t.offsetWidth) / 2 }, [value])
  return (
    <div className="subtabs" role="tablist" ref={ref}>
      {tabs.map(([id, l]) => (
        <button key={id} role="tab" aria-selected={value === id} className={value === id ? 'on' : ''} onClick={() => onChange(id)}>{l}</button>
      ))}
    </div>
  )
}

export function Empty({ children, icon = 'administrasi' }: { children: ReactNode; icon?: string }) {
  return <div className="empty"><span className="empty-ikon" aria-hidden="true"><Icon name={icon} size={26} /></span><div>{children}</div></div>
}

/** Baris ringkasan angka di atas daftar. */
export type ButirRingkas = { l: string; v: ReactNode; ket?: string; icon: string; nada?: 'ok' | 'warn' | 'bad' }
export function Ringkas({ butir }: { butir: ButirRingkas[] }) {
  return (
    <div className="ringkas">
      {butir.map((b) => (
        <div key={b.l} className={`ringkas-b ${b.nada ?? ''}`}>
          <span className="ringkas-ikon" aria-hidden="true"><Icon name={b.icon} size={18} /></span>
          <div><small>{b.l}</small><b>{b.v}</b>{b.ket && <em>{b.ket}</em>}</div>
        </div>
      ))}
    </div>
  )
}

export function Avatar({ nama, foto, size = 32 }: { nama: string; foto?: string; size?: number }) {
  const ini = nama.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join('').toUpperCase()
  return foto
    ? <img className="avatar" src={foto} alt="" style={{ width: size, height: size }} />
    : <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }}>{ini}</span>
}

// ---------- Toast ----------
let toastFn: (m: string) => void = () => {}
export const toast = (m: string) => toastFn(m)
let urungFn: (f: () => void) => void = () => {}
/** Tampilkan pesan terhapus dengan tombol Urungkan. */
export const tawarkanUrung = (f: () => void) => urungFn(f)
export function ToastHost() {
  const [t, setT] = useState<{ msg: string; urung?: () => void } | null>(null)
  useEffect(() => {
    let jam: ReturnType<typeof setTimeout>, urung: (() => void) | undefined, sejak = 0
    const tampil = (msg: string, u?: () => void) => { setT({ msg, urung: u }); clearTimeout(jam); jam = setTimeout(() => setT(null), u ? 8000 : 2600) }
    // Pesan "… dihapus" datang sesaat setelah penghapusan: tombol Urungkan ikut menempel padanya.
    toastFn = (m) => tampil(m, Date.now() - sejak < 1000 ? urung : undefined)
    urungFn = (f) => { urung = f; sejak = Date.now(); tampil('Data dihapus', f) }
  }, [])
  return t ? <div className="toast" role="status">{t.msg}{t.urung && <button type="button" onClick={() => { setT(null); t.urung!() }}>Urungkan</button>}</div> : null
}

// ---------- Cetak ----------
let printFn: (n: ReactNode) => void = () => {}
/** Buka pratinjau dokumen (A4) dengan pilihan Cetak, Simpan PDF, Simpan Word, dan Simpan ke Arsip. */
export const printDoc = (n: ReactNode) => printFn(n)
export const _pasangPrint = (f: (n: ReactNode) => void) => { printFn = f }

// ---------- Konfirmasi (pengganti confirm() bawaan browser) ----------
let tanyaFn: (pesan: string, ya?: string) => Promise<boolean> = async () => false
/** Dialog konfirmasi, mis. "Apakah Anda yakin ingin menghapus data tersebut?" → true bila Ya. */
export const tanya = (pesan: string, ya = 'Ya') => tanyaFn(pesan, ya)
export function KonfirmasiHost() {
  const [q, setQ] = useState<{ pesan: string; ya: string; done: (v: boolean) => void } | null>(null)
  useEffect(() => { tanyaFn = (pesan, ya = 'Ya') => new Promise((done) => setQ({ pesan, ya, done })) }, [])
  if (!q) return null
  const tutup = (v: boolean) => { q.done(v); setQ(null) }
  return (
    <Modal title="Konfirmasi" onClose={() => tutup(false)} footer={<><Btn onClick={() => tutup(false)}>Tidak</Btn><Btn kind={/hapus|ganti/i.test(q.pesan) ? 'danger' : 'primary'} autoFocus onClick={() => tutup(true)}>{q.ya}</Btn></>}>
      <p style={{ margin: 0 }}>{q.pesan}</p>
    </Modal>
  )
}
