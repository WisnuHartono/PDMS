// Pencarian cepat (Ctrl K): siswa, pegawai, menu, alat, buku administrasi, isi register, dan koleksi perpustakaan.
import { useEffect, useMemo, useRef, useState } from 'react'
import { bidangEfektif } from './administrasi'
import { Icon } from './icons'
import { keCari, keTab } from './kelas'
import { useCakupan } from './security/cakupan'
import { boleh, bolehBidang } from './security/sesi'
import { useCol } from './store'
import { useNav, type PageId } from './ui'
import { namaPegawai } from './util'

export interface Hasil { id: string; t: string; d: string; ikon: string; grup: string; buka: () => void }
/** Semua kata harus ada; yang diawali kata pertama tampil lebih dulu. Ketikan pendek hanya dicocokkan ke awal kata ("kas" tidak menemukan "berkas"). */
export function saring<T>(isi: T[], teks: (x: T) => string, q: string, maks: number): T[] {
  const kata = q.toLowerCase().split(/\s+/).filter(Boolean), out: [T, number][] = []
  if (!kata.length) return []
  for (const x of isi) { const t = teks(x).toLowerCase(); if (!kata.every((k) => t.includes(k))) continue; const i = t.startsWith(kata[0]) ? 0 : /[\s(/·-]/.test(t[t.indexOf(kata[0]) - 1] ?? '') || t.includes(` ${kata[0]}`) ? 1 : 2; if (i < 2 || kata[0].length > 3 || /\d/.test(kata[0])) out.push([x, i]) }
  return out.sort((a, b) => a[1] - b[1]).slice(0, maks).map(([x]) => x)
}

type Alat = { id: string; nama: string; ket: string; ikon: string; hak?: () => boolean }
export function CariCepat({ menu }: { menu: { id: PageId; label: string; icon: string; group: string }[] }) {
  const [q, setQ] = useState(''), [buka, setBuka] = useState(false), [i, setI] = useState(0), nav = useNav(), cak = useCakupan(), input = useRef<HTMLInputElement>(null)
  const siswa = useCol('siswa'), pegawai = useCol('pegawai'), arsip = useCol('arsip'), buku = useCol('buku')
  const [malas, setMalas] = useState<{ alat: Alat[]; keBuku: (b: string, r: string) => void }>()
  const muat = () => { setBuka(true); if (!malas) void Promise.all([import('./pages/Alat'), import('./pages/Administrasi')]).then(([a, b]) => setMalas({ alat: a.ALAT, keBuku: b.keBuku })) }
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setBuka(true); input.current?.focus() } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  const s = q.trim()
  const hasil = useMemo((): Hasil[] => {
    if (s.length < 2) return []
    const reg = boleh('administrasi') ? bidangEfektif(arsip).filter((b) => bolehBidang(b.id)).flatMap((b) => b.items.flatMap((x) => (x.jenis === 'register' ? [{ b, r: x.reg }] : []))) : []
    const peta = new Map(reg.map((x) => [x.r.id, x])), orang = new Map([...siswa, ...pegawai].map((o) => [o.id, o.nama]))
    const teksArsip = (a: (typeof arsip)[number]) => Object.values(a.data).map((v) => orang.get(String(v)) ?? v).join(' ')
    const keReg = (b: string, r: string, cari = '') => () => { malas?.keBuku(b, r); keCari('administrasi', cari); nav.open('administrasi') }
    return [
      ...saring(siswa.filter((x) => boleh('siswa') && cak.siswa(x.id)), (x) => `${x.nama} ${x.noInduk} ${x.nisn ?? ''}`, s, 6).map((x) => ({ id: x.id, t: x.nama, d: `${x.noInduk} · ${x.jenjang}${x.status === 'Aktif' ? '' : ` · ${x.status}`}`, ikon: 'siswa', grup: 'Peserta didik', buka: () => { keCari('siswa', x.nama); nav.open('siswa') } })),
      ...saring(boleh('pegawai') ? pegawai : [], (x) => `${x.nama} ${x.nip ?? ''}`, s, 4).map((x) => ({ id: x.id, t: namaPegawai(x), d: [x.jenis, x.jabatan].filter(Boolean).join(' · '), ikon: 'guru', grup: 'Guru dan pegawai', buka: () => { keCari('pegawai', x.nama); nav.open('pegawai') } })),
      ...saring(menu, (x) => `${x.label} ${x.group}`, s, 4).map((x) => ({ id: x.id, t: x.label, d: x.group, ikon: x.icon, grup: 'Menu', buka: () => nav.open(x.id) })),
      ...saring((malas?.alat ?? []).filter((x) => boleh('alat') && (!x.hak || x.hak())), (x) => `${x.nama} ${x.ket}`, s, 4).map((x) => ({ id: `alat-${x.id}`, t: x.nama, d: x.ket, ikon: x.ikon, grup: 'Alat bantu', buka: () => { keTab('alat', x.id); nav.open('alat') } })),
      ...saring(reg, (x) => `${x.r.nama} ${x.r.ket}`, s, 4).map((x) => ({ id: `reg-${x.r.id}`, t: x.r.nama, d: x.b.nama, ikon: 'administrasi', grup: 'Buku administrasi', buka: keReg(x.b.id, x.r.id) })),
      ...saring(s.length < 3 ? [] : arsip.filter((a) => peta.has(a.register)), teksArsip, s, 6).map((a) => { const x = peta.get(a.register)!, d = a.data, judul = String(d.perihal ?? d.nama ?? d.uraian ?? d.kegiatan ?? d.judul ?? d.topik ?? orang.get(String(d.siswa ?? d.pegawai ?? '')) ?? teksArsip(a)).slice(0, 80)
        return { id: a.id, t: judul, d: [x.r.nama, d.nomor ?? d.noSurat, d.tanggal].filter(Boolean).join(' · '), ikon: 'surat', grup: 'Surat dan catatan', buka: keReg(x.b.id, a.register, s) } }),
      ...saring(boleh('perpus') ? buku : [], (x) => `${x.judul} ${x.pengarang ?? ''} ${x.kode} ${x.isbn ?? ''}`, s, 4).map((x) => ({ id: x.id, t: x.judul, d: [x.kode, x.pengarang, x.rak && `rak ${x.rak}`].filter(Boolean).join(' · '), ikon: 'mapel', grup: 'Perpustakaan', buka: () => { keTab('perpus', 'katalog'); keCari('perpus', x.judul); nav.open('perpus') } })),
    ]
  }, [s, siswa, pegawai, arsip, buku, menu, malas, cak, nav])
  const pilih = (h?: Hasil) => { if (!h) return; h.buka(); setQ(''); setBuka(false); input.current?.blur() }
  const aktif = Math.min(i, hasil.length - 1)
  const tombol = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const j = (aktif + (e.key === 'ArrowDown' ? 1 : hasil.length - 1)) % (hasil.length || 1); setI(j); document.getElementById(`qs-${j}`)?.scrollIntoView({ block: 'nearest' }) }
    else if (e.key === 'Enter') pilih(hasil[aktif])
    else if (e.key === 'Escape') { setQ(''); setBuka(false); input.current?.blur() }
  }
  const tampil = buka && s.length >= 2
  return <>
    <button type="button" className="icon-btn light qs-hp" aria-label="Cari" onClick={() => { muat(); setTimeout(() => input.current?.focus(), 30) }}><Icon name="search" size={20} /></button>
    <div className={`qsearch ${buka ? 'buka' : ''}`} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setBuka(false) }}>
      <Icon name="search" size={18} />
      <input ref={input} className="qs" role="combobox" aria-expanded={tampil} aria-controls="qs-daftar" aria-activedescendant={tampil && hasil.length ? `qs-${aktif}` : undefined} placeholder="Cari apa saja…  (Ctrl K)" value={q} onFocus={muat} onChange={(e) => { setQ(e.target.value); setI(0) }} onKeyDown={tombol} aria-label="Pencarian cepat" />
      {tampil && <div className="qsearch-res" id="qs-daftar" role="listbox">
        {!hasil.length && <p className="muted small">Tidak ada yang cocok dengan &quot;{s}&quot;.</p>}
        {hasil.map((h, j) => <div key={`${h.grup}-${h.id}`}>
          {h.grup !== hasil[j - 1]?.grup && <div className="qs-grup">{h.grup}</div>}
          <button type="button" id={`qs-${j}`} role="option" aria-selected={j === aktif} tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setI(j)} onClick={() => pilih(h)}><Icon name={h.ikon} size={17} /><span><b>{h.t}</b><small>{h.d}</small></span></button>
        </div>)}
      </div>}
    </div>
  </>
}
