// Form satu halaman: semua bagian ditumpuk dan digulir, menu di kiri melompat ke bagian dan mengikuti posisi gulir.
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent as KeyEvt, type ReactNode } from 'react'
import { Icon, type IconName } from './icons'
import { angka } from './isian'
import { linkWa } from './keuangan'
import { useSekolah } from './store'
import { Avatar, Btn, Field, Inp, LabelIsian, StatusIsian, tanya, toast } from './ui'
import { fotoKecil } from './util'
import { cariWilayah, isiDari, muatWilayah, tebakAlamat, type Wilayah, type WilayahIsi } from './wilayah'

/** Isian penting: `l` sama dengan label kolomnya, `salah` berisi pesan bila isinya perlu diperiksa. */
export interface Cek { l: string; v: unknown; salah?: string }
export interface Bagian { id: string; judul: string; ket?: string; ikon: IconName; isi: ReactNode; info?: ReactNode; cek?: Cek[] }

const terisi = (c: Cek) => c.v !== undefined && c.v !== null && String(c.v).trim() !== ''

const hitung = (b: Bagian) => {
  const c = b.cek ?? []
  const n = c.filter((x) => terisi(x) && !x.salah).length
  return { total: c.length, n, salah: c.some((x) => x.salah), beres: c.length > 0 && n === c.length }
}

export function FormBagian({ kartu, foto, nama, sub, fakta, onFoto, bagian }: { kartu: string; foto?: string; nama: string; sub: string; fakta: [string, ReactNode][]; onFoto: (f?: string) => void; bagian: Bagian[] }) {
  const sekolah = useSekolah()
  const gulir = useRef<HTMLDivElement>(null)
  const kunci = useRef(false) // setelah menu diklik, sorotan tidak berubah sampai pengguna menggulir sendiri
  const [aktif, setAktif] = useState(bagian[0].id)
  const [seret, setSeret] = useState(false)
  const el = (id: string) => gulir.current?.querySelector<HTMLElement>(`[data-bagian="${id}"]`)
  const ikuti = () => {
    const g = gulir.current
    if (!g || kunci.current) return
    if (g.scrollTop + g.clientHeight >= g.scrollHeight - 4) return setAktif(bagian[bagian.length - 1].id)
    const atas = g.getBoundingClientRect().top + 90
    setAktif([...bagian].reverse().find((b) => (el(b.id)?.getBoundingClientRect().top ?? Infinity) <= atas)?.id ?? bagian[0].id)
  }
  const lepas = () => { kunci.current = false }
  const ke = (id: string) => { kunci.current = true; setAktif(id); el(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  const semua = bagian.flatMap((b) => (b.cek ?? []).map((c) => ({ ...c, b: b.id })))
  const jml = semua.filter((c) => terisi(c) && !c.salah).length
  const persen = semua.length ? Math.round((jml / semua.length) * 100) : 100
  const lanjut = semua.find((c) => c.salah) ?? semua.find((c) => !terisi(c))
  const isi = (c: { b: string; l: string }) => {
    ke(c.b)
    const k = [...(el(c.b)?.querySelectorAll<HTMLElement>('.field-l') ?? [])].find((x) => x.title === c.l)?.closest('.field')
    k?.querySelector<HTMLElement>('input, select, textarea')?.focus({ preventScroll: true })
    k?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const pasangFoto = async (f?: File) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return toast('Berkas foto harus berupa gambar')
    try { onFoto(await fotoKecil(f, 480, 3 / 4)) } catch { toast('Foto tidak bisa dibaca') }
  }
  // Enter pindah ke isian berikutnya; kelompok pilihan dihitung satu isian
  const tekan = (e: KeyEvt<HTMLDivElement>) => {
    lepas()
    const t = e.target as HTMLElement
    if (e.key !== 'Enter' || e.defaultPrevented || e.ctrlKey || e.metaKey || !t.matches('input, select')) return
    e.preventDefault()
    const grup = t.closest('.fb-pilih')
    const tujuan = [...e.currentTarget.querySelectorAll<HTMLElement>('input:not(:disabled):not([type=radio]):not([type=checkbox]), select, textarea, .fb-pilih')]
      .find((x) => x !== grup && t.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING)
    const k = tujuan?.matches('.fb-pilih') ? tujuan.querySelector<HTMLElement>('input:checked') ?? tujuan.querySelector<HTMLElement>('input') : tujuan
    k?.focus()
  }
  return (
    <div className="fb">
      <aside className="fb-sisi">
        <div className={`fb-kepala ${seret ? 'seret' : ''}`} onDragOver={(e) => { e.preventDefault(); setSeret(true) }} onDragLeave={() => setSeret(false)}
          onDrop={(e) => { e.preventDefault(); setSeret(false); pasangFoto(e.dataTransfer.files[0]) }}>
          <div className="fb-instansi">{sekolah.logo ? <img src={sekolah.logo} alt="" /> : <Icon name="school" size={18} />}<span><b>{sekolah.nama}</b><small>{kartu}</small></span></div>
          <label className="fb-foto" title="Klik atau seret gambar ke sini. Foto dipotong otomatis ke ukuran 3 × 4.">
            <Avatar nama={nama || '?'} foto={foto} size={72} />
            <span className="fb-foto-t"><Icon name="kamera" size={13} /> {foto ? 'Ganti' : 'Foto 3 × 4'}</span>
            <input type="file" accept="image/*" aria-label="Pilih foto" onChange={(e) => { pasangFoto(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          <div className="fb-nama"><b>{nama || 'Nama lengkap'}</b><small>{sub}</small>
            {foto && <button type="button" className="fb-tautan" onClick={() => onFoto(undefined)}>Hapus foto</button>}</div>
          {fakta.length > 0 && <dl>{fakta.map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>}
        </div>
        <div className={`fb-lengkap ${persen === 100 ? 'penuh' : ''}`} aria-live="polite">
          <div className="fb-cincin" style={{ '--persen': `${persen}%` } as CSSProperties}><b>{persen}%</b></div>
          <div className="fb-lengkap-t"><span>Data penting</span><small>{persen === 100 ? 'Sudah lengkap' : `${jml} dari ${semua.length} terisi`}</small></div>
          {lanjut && <button type="button" className={lanjut.salah ? 'salah' : ''} title={lanjut.salah} onClick={() => isi(lanjut)}><span>{lanjut.salah ? 'Periksa' : 'Isi berikutnya'}: <b>{lanjut.l.replace(' *', '')}</b></span><Icon name="chevR" size={14} /></button>}
        </div>
        <nav className="fb-menu" aria-label="Bagian formulir">
          {bagian.map((b) => {
            const { total, n, salah, beres } = hitung(b)
            return (
              <button key={b.id} type="button" className={`${aktif === b.id ? 'on' : ''} ${salah ? 'salah' : beres ? 'beres' : ''}`} aria-current={aktif === b.id ? 'true' : undefined} onClick={() => ke(b.id)}>
                <span className="fb-titik"><Icon name={beres ? 'cek' : b.ikon} size={15} /></span><span>{b.judul}</span>
                {total > 0 && <i>{salah ? 'Periksa' : beres ? 'Lengkap' : `${n}/${total}`}</i>}
              </button>
            )
          })}
        </nav>
      </aside>
      <div className="fb-isi" ref={gulir} onScroll={ikuti} onWheel={lepas} onPointerDown={lepas} onKeyDown={tekan} onTouchMove={lepas}>
        {bagian.map((b) => {
          const { beres } = hitung(b)
          return (
            <section key={b.id} className={`fb-kartu ${beres ? 'beres' : ''}`} data-bagian={b.id} aria-label={b.judul}>
              <header><span className="fb-ikon"><Icon name={beres ? 'cek' : b.ikon} size={18} /></span><div><h4>{b.judul}</h4>{b.ket && <p>{b.ket}</p>}</div>{b.info && <div className="fb-ringkas">{b.info}</div>}</header>
              <StatusIsian.Provider value={Object.fromEntries((b.cek ?? []).map((c) => [c.l, c.salah ? 'salah' : terisi(c) ? 'beres' : 'perlu']))}>{b.isi}</StatusIsian.Provider>
            </section>
          )
        })}
      </div>
    </div>
  )
}

/** Baris bawah formulir: keadaan simpan dan pintasan papan ketik. */
export function StatusForm({ berubah }: { berubah: boolean }) {
  return <span className={`fb-status ${berubah ? 'ubah' : ''}`}><em>{berubah ? 'Ada perubahan belum disimpan' : 'Belum ada perubahan'}</em><kbd>Enter</kbd> isian berikutnya<kbd>Ctrl+S</kbd> simpan</span>
}

type Pasang<T> = (p: Partial<T>) => void
type Span = 1 | 2 | 3 | 4 | 5 | 6

/** Pilihan pendek yang langsung terlihat semua, satu klik. Klik lagi pada pilihan aktif untuk mengosongkan. */
export function Pilihan<T>({ label, obj, k, set, opsi, span = 1, wajib }: { label: string; obj: T; k: keyof T; set: Pasang<T>; opsi: (string | [string, string])[]; span?: Span; wajib?: boolean }) {
  const nama = useId()
  return (
    <div className={`field span-${span}`} role="radiogroup" aria-label={label}>
      <LabelIsian label={label} />
      <div className="fb-pilih">
        {opsi.map((o) => {
          const [v, l] = Array.isArray(o) ? o : [o, o]
          const on = obj[k] === v
          return <label key={v} className={on ? 'on' : ''}><input type="radio" name={nama} checked={on} onChange={() => set({ [k]: v } as Partial<T>)} onClick={() => { if (on && !wajib) set({ [k]: undefined } as Partial<T>) }} />{l}</label>
        })}
      </div>
    </div>
  )
}

/** Kotak teks dengan daftar saran yang bisa disaring, dipilih dengan klik atau panah + Enter. Teks bebas tetap boleh. */
export function Kombo({ id, value, onChange, saran, placeholder, onPilih = onChange }: { id: string; value: string; onChange: (v: string) => void; saran: string[]; placeholder?: string; onPilih?: (v: string) => void }) {
  const [buka, setBuka] = useState(false)
  const [pilih, setPilih] = useState(-1)
  const daftar = useRef<HTMLUListElement>(null)
  const q = value.trim().toLowerCase()
  const cocok = (!q || saran.includes(value) ? saran : saran.filter((x) => x.toLowerCase().includes(q))).slice(0, 60)
  const tampil = buka && cocok.length > 0
  useEffect(() => { if (tampil) daftar.current?.scrollIntoView({ block: 'nearest' }) }, [tampil])
  useEffect(() => { daftar.current?.children[pilih]?.scrollIntoView({ block: 'nearest' }) }, [pilih])
  const ambil = (v: string) => { onPilih(v); setBuka(false); setPilih(-1) }
  const geser = (n: number) => { setBuka(true); setPilih((i) => (tampil ? (i + n + cocok.length) % cocok.length : Math.max(0, cocok.indexOf(value)))) }
  return (
    <div className="fb-kombo" onBlur={() => { setBuka(false); setPilih(-1) }}>
      <input id={id} role="combobox" aria-expanded={tampil} aria-controls={`${id}-l`} aria-activedescendant={tampil && pilih >= 0 ? `${id}-${pilih}` : undefined} aria-autocomplete="list" autoComplete="off" placeholder={placeholder} value={value}
        onClick={() => setBuka(true)} onChange={(e) => { onChange(e.target.value); setBuka(true); setPilih(-1) }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); geser(1) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); geser(-1) }
          else if (e.key === 'Enter' && tampil && cocok[pilih]) { e.preventDefault(); ambil(cocok[pilih]) }
          else if (e.key === 'Escape' && tampil) { e.stopPropagation(); setBuka(false) }
        }} />
      <Icon name="bawah" size={15} />
      {tampil && (
        <ul id={`${id}-l`} ref={daftar} role="listbox">
          {cocok.map((x, i) => <li key={x} id={`${id}-${i}`} role="option" aria-selected={i === pilih} className={x === value ? 'on' : ''} onMouseDown={(e) => { e.preventDefault(); ambil(x) }}>{x}{x === value && <Icon name="cek" size={14} />}</li>)}
        </ul>
      )}
    </div>
  )
}

/** Isian teks bebas dengan daftar saran. */
export function Usul<T>({ label, obj, k, set, saran, span = 1, placeholder }: { label: string; obj: T; k: keyof T; set: Pasang<T>; saran: string[]; span?: Span; placeholder?: string }) {
  const id = useId()
  return <div className={`field span-${span}`}><label htmlFor={id}><LabelIsian label={label} /></label><Kombo id={id} value={String(obj[k] ?? '')} onChange={(v) => set({ [k]: v || undefined } as Partial<T>)} saran={saran} placeholder={placeholder} /></div>
}

/** Bilangan kecil dengan tombol kurang/tambah. */
export function Hitungan<T>({ label, obj, k, set, min = 0, mulai = min, span = 1 }: { label: string; obj: T; k: keyof T; set: Pasang<T>; min?: number; mulai?: number; span?: Span }) {
  const id = useId()
  const v = obj[k] as number | undefined
  const ubah = (n: number) => set({ [k]: v === undefined ? mulai : Math.max(min, v + n) } as Partial<T>)
  return (
    <div className={`field span-${span}`}><label htmlFor={id}><LabelIsian label={label} /></label>
      <div className="fb-hitung">
        <button type="button" tabIndex={-1} aria-label={`Kurangi ${label}`} disabled={v !== undefined && v <= min} onClick={() => ubah(-1)}><Icon name="minus" size={14} /></button>
        <Inp id={id} obj={obj} k={k} set={set} type="number" min={min} />
        <button type="button" tabIndex={-1} aria-label={`Tambah ${label}`} onClick={() => ubah(1)}><Icon name="plus" size={14} /></button>
      </div>
    </div>
  )
}

/** Nomor dengan panjang tetap: selain angka dibuang, jumlah digit dihitung. `ganda` = nama pemilik nomor yang sama. */
export function Nomor<T>({ label, obj, k, set, n, span = 1, ganda }: { label: string; obj: T; k: keyof T; set: Pasang<T>; n: number; span?: Span; ganda?: string }) {
  const v = String(obj[k] ?? '')
  const [keluar, setKeluar] = useState(true) // pesan panjang digit baru muncul setelah kolom ditinggalkan
  const salah = salahNomor(v, n, ganda)
  return (
    <Field label={label} span={span} hitung={v ? `${v.length}/${n}` : undefined} galat={keluar || ganda ? salah : undefined}>
      <span className={`fb-nomor ${v.length === n && !ganda ? 'pas' : ''}`} style={{ '--isi': `${(v.length / n) * 100}%` } as CSSProperties}><input value={v} inputMode="numeric" aria-invalid={!!salah && keluar} onFocus={() => setKeluar(false)} onBlur={() => setKeluar(true)} onChange={(e) => set({ [k]: angka(e.target.value, n) || undefined } as Partial<T>)} /></span>
    </Field>
  )
}
export const salahNomor = (v: string | undefined, n: number, ganda?: string) =>
  !v ? undefined : !/^\d+$/.test(v) || v.length !== n ? `Harus ${n} digit angka` : ganda ? `Sama dengan ${ganda}` : undefined

/** Baris saran di dalam formulir: keterangan + satu tombol. */
export function Saran({ teks, aksi, onClick }: { teks: ReactNode; aksi: string; onClick: () => void }) {
  return <div className="fb-info span-6" role="status"><span>{teks}</span><Btn kind="ghost" onClick={onClick}>{aksi}</Btn></div>
}

export function TombolWa({ telepon }: { telepon?: string }) {
  return telepon && telepon.replace(/\D/g, '').length >= 9 ? <a className="fb-tautan" href={linkWa(telepon, '')} target="_blank" rel="noreferrer">Buka WhatsApp</a> : null
}

/** Jaga perubahan yang belum disimpan dan sediakan Ctrl+S. */
export function useJaga(awal: unknown, kini: unknown, onClose: () => void, simpan: () => void) {
  const [mula] = useState(() => JSON.stringify(awal))
  const berubah = JSON.stringify(kini) !== mula
  const bertanya = useRef(false)
  const s = useRef(simpan); s.current = simpan
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (!bertanya.current) s.current() } }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [])
  const tutup = async () => {
    if (bertanya.current) return
    if (berubah) {
      bertanya.current = true
      const ya = await tanya('Perubahan belum disimpan. Tutup formulir?', 'Tutup tanpa menyimpan')
      bertanya.current = false
      if (!ya) return
    }
    onClose()
  }
  return { berubah, tutup }
}

const ringkas = (w: WilayahIsi) => [w.kelurahan, w.kecamatan, w.kabupaten, w.provinsi, w.kodePos].filter(Boolean).join(', ')

/** Kolom alamat + wilayah. Alamat lengkap yang diketik/ditempel dipecah otomatis; wilayah juga bisa dicari. */
export function IsianAlamat<T extends WilayahIsi>({ obj, set, dekat }: { obj: T; set: (p: Partial<T>) => void; dekat?: string }) {
  const [data, setData] = useState<Wilayah[]>()
  const [gagal, setGagal] = useState(false)
  const [q, setQ] = useState('')
  const [hasil, setHasil] = useState<Wilayah[]>([])
  const [pilih, setPilih] = useState(0)
  const [info, setInfo] = useState<{ teks: string; aksi: string; nilai: WilayahIsi }>()
  useEffect(() => { let hidup = true; muatWilayah().then((d) => hidup && setData(d), () => hidup && setGagal(true)); return () => { hidup = false } }, [])

  const pasang = (v: WilayahIsi) => set(v as Partial<T>)
  const kini = (): WilayahIsi => ({ alamat: obj.alamat, kelurahan: obj.kelurahan, kecamatan: obj.kecamatan, kabupaten: obj.kabupaten, provinsi: obj.provinsi, kodePos: obj.kodePos })
  const terapkan = (v: WilayahIsi) => { const lama = kini(); pasang(v); setInfo({ teks: `Terisi otomatis: ${ringkas(v)}`, aksi: 'Urungkan', nilai: lama }) }
  const deteksi = (teks: string, sumber: 'alamat' | 'kodePos') => {
    if (!data || !teks.trim()) return
    const { isi, pilihan } = tebakAlamat(data, teks)
    const lama = kini()
    if (pilihan.length) { setHasil(pilihan); setPilih(0) }
    if (!isi) return
    const v: WilayahIsi = { ...isi, alamat: sumber === 'alamat' ? isi.alamat : lama.alamat }
    if (!(lama.kelurahan || lama.kecamatan || lama.kabupaten || lama.provinsi)) return terapkan(v)
    const beda = (['kelurahan', 'kecamatan', 'kabupaten', 'provinsi'] as const).some((k) => v[k] && v[k] !== lama[k])
    if (beda) setInfo({ teks: `Terdeteksi: ${ringkas(v)}`, aksi: 'Pakai', nilai: v })
  }
  const cari = (t: string) => { setQ(t); setPilih(0); setHasil(data ? cariWilayah(data, t, dekat) : []) }
  const ambil = (w: Wilayah) => { terapkan({ ...kini(), ...isiDari(w) }); setQ(''); setHasil([]) }

  return (
    <div className="form-grid">
      <Field label="Alamat (jalan, nomor, RT/RW)" span={4}>
        <Inp obj={obj} k="alamat" set={set} placeholder="Tempel alamat lengkap, wilayah dan kode pos terisi sendiri" onBlur={(e) => deteksi(e.target.value, 'alamat')} />
      </Field>
      <div className="field span-2 fb-cari" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHasil([]) }}>
        <label className="field-l" htmlFor="fb-cari">Cari wilayah</label>
        <input id="fb-cari" role="combobox" aria-expanded={hasil.length > 0} aria-controls="fb-hasil" autoComplete="off" value={q} disabled={!data}
          placeholder={gagal ? 'Gagal dimuat, isi manual' : data ? 'Kelurahan, kecamatan, kode pos' : 'Memuat data wilayah…'}
          onChange={(e) => cari(e.target.value)}
          onKeyDown={(e) => {
            if (!hasil.length) return
            if (e.key === 'ArrowDown') { e.preventDefault(); setPilih((i) => (i + 1) % hasil.length) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setPilih((i) => (i + hasil.length - 1) % hasil.length) }
            else if (e.key === 'Enter') { e.preventDefault(); ambil(hasil[pilih]) }
            else if (e.key === 'Escape') { e.stopPropagation(); setHasil([]) }
          }} />
        {hasil.length > 0 && (
          <ul id="fb-hasil" role="listbox">
            {hasil.map((w, i) => (
              <li key={`${w.kab}${w.kec}${w.desa}${w.pos}${i}`} role="option" aria-selected={i === pilih} onMouseDown={(e) => { e.preventDefault(); ambil(w) }}>
                <b>{w.desa}</b> <span>Kec. {w.kec}, {w.kab}, {w.prov}</span> <i>{w.pos}</i>
              </li>
            ))}
          </ul>
        )}
      </div>
      {info && (
        <div className="fb-info span-6" role="status"><span>{info.teks}</span>
          <Btn kind="ghost" onClick={() => { if (info.aksi === 'Pakai') terapkan(info.nilai); else { pasang(info.nilai); setInfo(undefined) } }}>{info.aksi}</Btn>
        </div>
      )}
      <Field label="Kelurahan / desa"><Inp obj={obj} k="kelurahan" set={set} /></Field>
      <Field label="Kecamatan"><Inp obj={obj} k="kecamatan" set={set} /></Field>
      <Field label="Kabupaten / kota"><Inp obj={obj} k="kabupaten" set={set} /></Field>
      <Field label="Provinsi" span={2}><Inp obj={obj} k="provinsi" set={set} /></Field>
      <Field label="Kode pos"><Inp obj={obj} k="kodePos" set={set} inputMode="numeric" maxLength={5} onBlur={(e) => { if (/^\d{5}$/.test(e.target.value)) deteksi(e.target.value, 'kodePos') }} /></Field>
    </div>
  )
}
