// Kuitansi/kwitansi dengan ukuran pilihan: lembar kwitansi asli (21 × 10 cm) atau A4. Dipakai Keuangan dan register kas.
import { useSyncExternalStore, type ReactNode } from 'react'
import { rp, terbilang } from './keuangan'
import { alamatLengkap, kontakLengkap, KopSurat } from './print'
import { getSekolah } from './store'

/** Ukuran halaman (mm); `tepi` = margin keempat sisi, tanpa footer nomor halaman. */
export const UKURAN_KW = {
  kwitansi: { nama: 'Kwitansi (21 × 10 cm)', w: 210, h: 100, tepi: 6 },
  a4: { nama: 'A4 (21 × 29,7 cm)', w: 210, h: 297, tepi: undefined },
} as const
export type UkuranKw = keyof typeof UKURAN_KW

// Disimpan per perangkat, karena bergantung pada printer yang terpasang.
const KUNCI = 'simas.ukuranKwitansi'
let kini: UkuranKw = (() => { try { return localStorage.getItem(KUNCI) === 'a4' ? 'a4' : 'kwitansi' } catch { return 'kwitansi' } })()
const pendengar = new Set<() => void>()
export const setUkuranKw = (v: UkuranKw) => { kini = v; try { localStorage.setItem(KUNCI, v) } catch { /* diblokir */ } pendengar.forEach((f) => f()) }
export const useUkuranKw = () => useSyncExternalStore((f) => { pendengar.add(f); return () => { pendengar.delete(f) } }, () => kini, () => kini)

/** `baris` ditulis di bawah "Uang sejumlah"; baris pertama (penyetor/penerima) di atasnya. */
export function KuitansiDoc({ judul, no, baris: [dari, ...lain], jumlah, ttd }: { judul: string; no: string; baris: [string, ReactNode][]; jumlah: number; ttd: ReactNode }) {
  const id = useUkuranKw(), u = UKURAN_KW[id], s = getSekolah(), k = s.kop ?? {}
  const huruf = <i>{terbilang(jumlah).replace(/^./, (c) => c.toUpperCase())} rupiah</i>
  const semua: [string, ReactNode][] = [dari, ['Uang sejumlah', huruf], ...lain]
  const tabel = <table className={u.tepi ? 'kw-baris' : 'ident'}><tbody>{semua.map(([l, v]) => <tr key={l}><td style={u.tepi ? undefined : { width: 170 }}>{l}</td><td className={v === huruf ? 'kw-huruf' : undefined}><span className="kl">:&nbsp;</span>{v}</td></tr>)}</tbody></table>
  const logo = k.logoKiri || s.logo, nama = k.namaTampil || s.nama
  return (
    <div className={`doc kuitansi${u.tepi ? ' kw-asli' : ''}`} data-ukuran={`${u.w}x${u.h}`} data-tepi={u.tepi}>
      {u.tepi ? (
        <div className="kw-lembar">
          <table className="kw-kepala"><tbody><tr>
            {logo && <td className="kw-logo"><img src={logo} alt="" /></td>}
            <td><b style={{ fontSize: `${Math.min(1.75, 64 / nama.length)}em` }}>{nama}</b><div>{k.alamatTampil || alamatLengkap(s)}</div><div>{k.kontakTampil || kontakLengkap(s)}</div></td>
          </tr></tbody></table>
          <div className="kw-judul"><h1 className="doc-title">{judul}</h1><span>No. {no}</span></div>
          {tabel}
          <div className="kw-kaki"><div className="kw-jml">{rp(jumlah)}</div>{ttd}</div>
        </div>
      ) : <><KopSurat judul={judul} sub={`No. ${no}`} />{tabel}<div className="kw-jml">{rp(jumlah)}</div>{ttd}</>}
    </div>
  )
}
