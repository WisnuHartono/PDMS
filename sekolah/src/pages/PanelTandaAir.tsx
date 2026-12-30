import { useEffect, useState } from 'react'
import { gambarTandaAir } from '../logo'
import { kertasDari } from '../kertas'
import { JENIS_TANDA_AIR, setelanTandaAir, svgTandaAir, type GambarTA } from '../tandaAir'
import type { Sekolah, SetelanTandaAir, TampilanSetting } from '../types'
import { Btn, Card, Field } from '../ui'

const nonAktif = 'Tidak ditampilkan'

/** Pengaturan tanda air: setelan umum, lalu setelan sendiri untuk tiap jenis dokumen bila diperlukan. */
export default function PanelTandaAir({ s, t, ubah }: { s: Sekolah; t: Required<TampilanSetting>; ubah: (p: Partial<TampilanSetting>) => void }) {
  const [jenis, setJenis] = useState(''), [g, setG] = useState<GambarTA>(null)
  const v = setelanTandaAir(t, jenis), J = JENIS_TANDA_AIR[jenis]
  useEffect(() => { let hidup = true; if (s.logo) void gambarTandaAir(s.logo, v.tandaAirAbu).then((x) => { if (hidup) setG(x) }); else setG(null); return () => { hidup = false } }, [s.logo, v.tandaAirAbu])
  const setDok = (k: string, p?: SetelanTandaAir) => { const { [k]: _, ...sisa } = t.tandaAirDok; ubah({ tandaAirDok: p && Object.keys(p).length ? { ...sisa, [k]: p } : sisa }) }
  const ganti = (p: SetelanTandaAir) => jenis ? setDok(jenis, { ...t.tandaAirDok[jenis], ...p }) : ubah(p)
  const tampil = (k: string, on: boolean) => {
    if (!k) return ubah({ tandaAir: on })
    const { tandaAir: _, ...lain } = t.tandaAirDok[k] ?? {}
    setDok(k, on === t.tandaAir ? lain : { ...lain, tandaAir: on })
  }
  const status = (k: string) => !setelanTandaAir(t, k).tandaAir ? nonAktif : !k ? 'Dipakai semua dokumen' : Object.keys(t.tandaAirDok[k] ?? {}).some((x) => x !== 'tandaAir') ? 'Setelan sendiri' : 'Ikut setelan umum'
  const geser = (k: 'tandaAirUkuran' | 'tandaAirOpasitas' | 'tandaAirPutar', label: string, min: number, max: number, sat: string, step = 1) => (
    <Field label={`${label}: ${v[k]}${sat}`}><input type="range" min={min} max={max} step={step} value={v[k]} onChange={(e) => ganti({ [k]: Number(e.target.value) })} /></Field>)
  const k = kertasDari(s), [w, h] = jenis === 'kuitansi' ? [210, 100] : jenis === 'piagam' ? [297, 210] : J?.arah === 'l' ? [k.h, k.w] : [k.w, k.h]
  const svg = v.tandaAir ? svgTandaAir(w, h, v, g, s.nama || 'Nama Sekolah') : ''
  return (
    <Card title="Tanda air dokumen" className="mb">
      <div className="ta-panel">
        <div className="ta-daftar" role="group" aria-label="Jenis dokumen">
          {['', ...Object.keys(JENIS_TANDA_AIR)].map((x) => { const nama = JENIS_TANDA_AIR[x]?.nama ?? 'Umum'; return (
            <div key={x} className={x === jenis ? 'on' : ''}>
              <input type="checkbox" aria-label={`Tampilkan tanda air: ${nama}`} title="Tampilkan tanda air" checked={setelanTandaAir(t, x).tandaAir} onChange={(e) => tampil(x, e.target.checked)} />
              <button type="button" aria-pressed={x === jenis} onClick={() => setJenis(x)}><b>{nama}</b><small>{status(x)}</small></button>
            </div>) })}
        </div>
        <div className="ta-atur">
          <h4>{J ? J.nama : 'Setelan umum'}</h4>
          <fieldset disabled={!v.tandaAir} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}><div className="form-grid">
            <Field label="Isi tanda air"><select value={v.tandaAirIsi} onChange={(e) => ganti({ tandaAirIsi: e.target.value as typeof v.tandaAirIsi })}><option value="logo">Logo sekolah</option><option value="teks">Tulisan</option><option value="dua">Logo + tulisan</option></select></Field>
            <Field label="Letak"><select value={v.tandaAirPosisi} onChange={(e) => ganti({ tandaAirPosisi: e.target.value as typeof v.tandaAirPosisi })}><option value="tengah">Tengah</option><option value="atas">Atas</option><option value="bawah">Bawah</option><option value="ulang">Berulang</option></select></Field>
            {v.tandaAirIsi !== 'logo' && <>
              <Field label="Tulisan"><input value={v.tandaAirTeks} maxLength={60} placeholder={s.nama || 'Nama sekolah'} onChange={(e) => ganti({ tandaAirTeks: e.target.value })} /></Field>
              <Field label="Warna tulisan"><input type="color" value={v.tandaAirWarna} disabled={v.tandaAirAbu} onChange={(e) => ganti({ tandaAirWarna: e.target.value })} /></Field></>}
            {geser('tandaAirUkuran', 'Ukuran', 15, 100, '%', 5)}
            {geser('tandaAirOpasitas', 'Kejelasan', 3, 80, '%')}
            {geser('tandaAirPutar', 'Kemiringan', -90, 90, '°', 5)}
            <Field label="Warna"><div className="radio-row"><label><input type="checkbox" checked={v.tandaAirAbu} onChange={(e) => ganti({ tandaAirAbu: e.target.checked })} /> Abu-abu</label></div></Field>
          </div></fieldset>
          {jenis && t.tandaAirDok[jenis] && <Btn kind="ghost" icon="refresh" onClick={() => setDok(jenis)}>Ikuti setelan umum</Btn>}
          <p className="muted small">{jenis ? 'Perubahan di sini hanya berlaku untuk dokumen ini.' : 'Berlaku untuk semua dokumen yang tidak punya setelan sendiri, termasuk register dan laporan.'} Kejelasan kecil berarti lebih transparan. Label inventaris tidak diberi tanda air.</p>
          {!s.logo && v.tandaAirIsi !== 'teks' && <p className="small bad-t">Logo sekolah belum diunggah, jadi logonya belum tampil.</p>}
        </div>
        <div className="ta-contoh">
          <div className="ta-kertas" style={{ aspectRatio: `${w} / ${h}` }} aria-label="Contoh tanda air">
            <div><b>{J?.nama ?? 'Dokumen sekolah'}</b>{Array.from({ length: h < w ? (h < 150 ? 7 : 18) : 40 }, (_, i) => <i key={i} />)}</div>
            {svg && <img src={`data:image/svg+xml,${encodeURIComponent(svg)}`} alt="" />}
          </div>
        </div>
      </div>
    </Card>
  )
}
