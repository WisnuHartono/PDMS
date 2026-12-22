// Form satu halaman: semua bagian ditumpuk dan digulir, menu di kiri melompat ke bagian dan mengikuti posisi gulir.
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Icon, type IconName } from './icons'
import { angka } from './isian'
import { linkWa } from './keuangan'
import { Avatar, Btn, Field, Inp, tanya, toast } from './ui'
import { fotoKecil } from './util'
import { cariWilayah, isiDari, muatWilayah, tebakAlamat, type Wilayah, type WilayahIsi } from './wilayah'

/** Isian penting: `l` sama dengan label kolomnya, `salah` berisi pesan bila isinya perlu diperiksa. */
export interface Cek { l: string; v: unknown; salah?: string }
export interface Bagian { id: string; judul: string; ket?: string; ikon: IconName; isi: ReactNode; info?: ReactNode; cek?: Cek[] }

const terisi = (c: Cek) => c.v !== undefined && c.v !== null && String(c.v).trim() !== ''

export function FormBagian({ foto, nama, sub, fakta, onFoto, bagian }: { foto?: string; nama: string; sub: string; fakta: [string, ReactNode][]; onFoto: (f?: string) => void; bagian: Bagian[] }) {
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
    try { onFoto(await fotoKecil(f)) } catch { toast('Foto tidak bisa dibaca') }
  }
  return (
    <div className="fb">
      <aside className="fb-sisi">
        <div className={`fb-kepala ${seret ? 'seret' : ''}`} onDragOver={(e) => { e.preventDefault(); setSeret(true) }} onDragLeave={() => setSeret(false)}
          onDrop={(e) => { e.preventDefault(); setSeret(false); pasangFoto(e.dataTransfer.files[0]) }}>
          <label className="fb-foto" title="Klik atau seret gambar ke sini" style={{ '--persen': `${persen}%` } as CSSProperties}>
            <Avatar nama={nama || '?'} foto={foto} size={72} />
            <span className="fb-foto-t"><Icon name="upload" size={13} /></span>
            <input type="file" accept="image/*" aria-label="Pilih foto" onChange={(e) => { pasangFoto(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          <div className="fb-nama"><b>{nama || 'Belum bernama'}</b><small>{sub}</small>
            {foto && <button type="button" className="fb-tautan" onClick={() => onFoto(undefined)}>Hapus foto</button>}</div>
          {fakta.length > 0 && <dl>{fakta.map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>}
        </div>
        <div className="fb-lengkap" aria-live="polite">
          <div><span>Kelengkapan</span><b>{persen}%</b></div>
          <div className="fb-bar"><i style={{ width: `${persen}%` }} /></div>
          {lanjut
            ? <button type="button" className={lanjut.salah ? 'salah' : ''} title={lanjut.salah} onClick={() => isi(lanjut)}>{lanjut.salah ? 'Periksa' : 'Isi berikutnya'}: <b>{lanjut.l.replace(' *', '')}</b></button>
            : <small>Data penting sudah lengkap</small>}
        </div>
        <nav className="fb-menu" aria-label="Bagian formulir">
          {bagian.map((b) => {
            const c = b.cek ?? []; const n = c.filter((x) => terisi(x) && !x.salah).length; const salah = c.some((x) => x.salah)
            return (
              <button key={b.id} type="button" className={aktif === b.id ? 'on' : ''} aria-current={aktif === b.id ? 'true' : undefined} onClick={() => ke(b.id)}>
                <Icon name={b.ikon} size={16} /><span>{b.judul}</span>
                {c.length > 0 && <i className={salah ? 'salah' : n === c.length ? 'ok' : ''}>{salah ? 'Periksa' : n === c.length ? 'Lengkap' : `${n}/${c.length}`}</i>}
              </button>
            )
          })}
        </nav>
      </aside>
      <div className="fb-isi" ref={gulir} onScroll={ikuti} onWheel={lepas} onPointerDown={lepas} onKeyDown={lepas} onTouchMove={lepas}>
        {bagian.map((b) => (
          <section key={b.id} className="fb-kartu" data-bagian={b.id} aria-label={b.judul}>
            <header><span className="fb-ikon"><Icon name={b.ikon} size={15} /></span><h4>{b.judul}</h4>{b.ket && <p>{b.ket}</p>}{b.info && <div className="fb-ringkas">{b.info}</div>}</header>
            {b.isi}
          </section>
        ))}
      </div>
    </div>
  )
}

type Pasang<T> = (p: Partial<T>) => void
type Span = 1 | 2 | 3 | 4 | 5 | 6

/** Pilihan pendek yang langsung terlihat semua, satu klik. Klik lagi pada pilihan aktif untuk mengosongkan. */
export function Pilihan<T>({ label, obj, k, set, opsi, span = 1, wajib }: { label: string; obj: T; k: keyof T; set: Pasang<T>; opsi: (string | [string, string])[]; span?: Span; wajib?: boolean }) {
  const nama = useId()
  return (
    <div className={`field span-${span}`} role="radiogroup" aria-label={label}>
      <span className="field-l" title={label}>{label}</span>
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

/** Isian teks bebas dengan daftar saran. */
export function Usul<T>({ label, obj, k, set, saran, span = 1, ...rest }: { label: string; obj: T; k: keyof T; set: Pasang<T>; saran: string[]; span?: Span; placeholder?: string }) {
  const id = useId()
  return <Field label={label} span={span}><Inp obj={obj} k={k} set={set} list={id} autoComplete="off" {...rest} /><datalist id={id}>{saran.map((x) => <option key={x} value={x} />)}</datalist></Field>
}

/** Nomor dengan panjang tetap: selain angka dibuang, jumlah digit dihitung. `ganda` = nama pemilik nomor yang sama. */
export function Nomor<T>({ label, obj, k, set, n, span = 1, ganda }: { label: string; obj: T; k: keyof T; set: Pasang<T>; n: number; span?: Span; ganda?: string }) {
  const v = String(obj[k] ?? '')
  const [keluar, setKeluar] = useState(true) // pesan panjang digit baru muncul setelah kolom ditinggalkan
  const salah = salahNomor(v, n, ganda)
  return (
    <Field label={label} span={span} hitung={v ? `${v.length}/${n}` : undefined} galat={keluar || ganda ? salah : undefined}>
      <input value={v} inputMode="numeric" aria-invalid={!!salah && keluar} onFocus={() => setKeluar(false)} onBlur={() => setKeluar(true)} onChange={(e) => set({ [k]: angka(e.target.value, n) || undefined } as Partial<T>)} />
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
