// Form satu halaman: semua bagian ditumpuk dan digulir, menu di kiri melompat ke bagian dan mengikuti posisi gulir.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon, type IconName } from './icons'
import { Btn, Field, Inp } from './ui'
import { cariWilayah, isiDari, muatWilayah, tebakAlamat, type Wilayah, type WilayahIsi } from './wilayah'

export interface Bagian { id: string; judul: string; ket?: string; ikon: IconName; isi: ReactNode }

export function FormBagian({ kepala, bagian }: { kepala?: ReactNode; bagian: Bagian[] }) {
  const gulir = useRef<HTMLDivElement>(null)
  const kunci = useRef(false) // setelah menu diklik, sorotan tidak berubah sampai pengguna menggulir sendiri
  const [aktif, setAktif] = useState(bagian[0].id)
  const el = (id: string) => gulir.current?.querySelector<HTMLElement>(`[data-bagian="${id}"]`)
  const ikuti = () => {
    const g = gulir.current
    if (!g || kunci.current) return
    if (g.scrollTop + g.clientHeight >= g.scrollHeight - 4) return setAktif(bagian[bagian.length - 1].id)
    const atas = g.getBoundingClientRect().top + 90
    setAktif([...bagian].reverse().find((b) => (el(b.id)?.getBoundingClientRect().top ?? Infinity) <= atas)?.id ?? bagian[0].id)
  }
  const lepas = () => { kunci.current = false }
  return (
    <div className="fb">
      <aside className="fb-sisi">
        {kepala && <div className="fb-kepala">{kepala}</div>}
        <nav className="fb-menu" aria-label="Bagian formulir">
          {bagian.map((b) => (
            <button key={b.id} type="button" className={aktif === b.id ? 'on' : ''} aria-current={aktif === b.id ? 'true' : undefined}
              onClick={() => { kunci.current = true; setAktif(b.id); el(b.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>
              <Icon name={b.ikon} size={16} /><span>{b.judul}</span>
            </button>
          ))}
        </nav>
      </aside>
      <div className="fb-isi" ref={gulir} onScroll={ikuti} onWheel={lepas} onPointerDown={lepas} onKeyDown={lepas} onTouchMove={lepas}>
        {bagian.map((b) => (
          <section key={b.id} className="fb-kartu" data-bagian={b.id} aria-label={b.judul}>
            <header><span className="fb-ikon"><Icon name={b.ikon} size={17} /></span><div><h4>{b.judul}</h4>{b.ket && <p>{b.ket}</p>}</div></header>
            {b.isi}
          </section>
        ))}
      </div>
    </div>
  )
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
      <Field label="Alamat (jalan, nomor, RT/RW)" span={4} hint="Tempel atau ketik alamat lengkap, mis. Jl. Dago 10 RT 01/02, Dago, Coblong, Bandung. Wilayah dan kode pos terisi sendiri.">
        <Inp obj={obj} k="alamat" set={set} onBlur={(e) => deteksi(e.target.value, 'alamat')} />
      </Field>
      <div className="field span-4 fb-cari" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHasil([]) }}>
        <label className="field-l" htmlFor="fb-cari">Cari wilayah</label>
        <input id="fb-cari" role="combobox" aria-expanded={hasil.length > 0} aria-controls="fb-hasil" autoComplete="off" value={q} disabled={!data}
          placeholder={gagal ? 'Data wilayah gagal dimuat, isi manual di bawah' : data ? 'Ketik kelurahan, kecamatan, atau kode pos' : 'Memuat data wilayah…'}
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
        <div className="fb-info span-4" role="status"><span>{info.teks}</span>
          <Btn kind="ghost" onClick={() => { if (info.aksi === 'Pakai') terapkan(info.nilai); else { pasang(info.nilai); setInfo(undefined) } }}>{info.aksi}</Btn>
        </div>
      )}
      <Field label="Kelurahan / desa"><Inp obj={obj} k="kelurahan" set={set} /></Field>
      <Field label="Kecamatan"><Inp obj={obj} k="kecamatan" set={set} /></Field>
      <Field label="Kabupaten / kota"><Inp obj={obj} k="kabupaten" set={set} /></Field>
      <Field label="Provinsi"><Inp obj={obj} k="provinsi" set={set} /></Field>
      <Field label="Kode pos"><Inp obj={obj} k="kodePos" set={set} inputMode="numeric" maxLength={5} onBlur={(e) => { if (/^\d{5}$/.test(e.target.value)) deteksi(e.target.value, 'kodePos') }} /></Field>
    </div>
  )
}
