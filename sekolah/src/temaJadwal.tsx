// Tema jadwal pelajaran: satu pilihan untuk layar, dashboard, dan cetak. Diingat per perangkat.
import { useSyncExternalStore, type ReactNode } from 'react'
import type { CSSProperties } from 'react'

export const TEMA_JADWAL = [
  ['ceria', 'Warna-warni', 'Tiap hari dan mapel berwarna'],
  ['profesional', 'Profesional', 'Biru tua, rapi, dan formal'],
  ['elegan', 'Elegan', 'Biru malam dengan garis emas'],
  ['bersih', 'Clean look', 'Putih, lapang, garis tipis'],
  ['modern', 'Modern', 'Blok warna tegas'],
  ['pastel', 'Pastel lembut', 'Warna muda, sudut membulat'],
  ['nusantara', 'Nusantara', 'Cokelat sogan dan motif kawung'],
  ['papan', 'Papan tulis', 'Hijau papan dan warna kapur'],
  ['hemat', 'Hemat tinta', 'Hitam putih, untuk fotokopi'],
] as const
export type TemaJadwal = (typeof TEMA_JADWAL)[number][0]
export const bacaTema = (v: string | null): TemaJadwal => TEMA_JADWAL.find(([k]) => k === v)?.[0] ?? 'ceria'

const KUNCI = 'simas-tema-jadwal'
let kini = (() => { try { return bacaTema(localStorage.getItem(KUNCI)) } catch { return bacaTema(null) } })()
const pendengar = new Set<() => void>()
export const setTemaJadwal = (v: TemaJadwal) => { kini = v; try { localStorage.setItem(KUNCI, v) } catch { /* diblokir */ } pendengar.forEach((f) => f()) }
export const useTemaJadwal = () => useSyncExternalStore((f) => { pendengar.add(f); return () => pendengar.delete(f) }, () => kini)

/** Membungkus papan jadwal di layar dengan tema terpilih. */
export const BertemaJadwal = ({ children }: { children: ReactNode }) => <div className={`tj tj-${useTemaJadwal()}`}>{children}</div>

const RONA = [215, 26, 152, 330, 188, 265, 125, 48]
/** Galeri tema dengan contoh kecil yang memakai gaya aslinya. */
export function GaleriTema() {
  const tema = useTemaJadwal()
  return (
    <div className="tj-galeri" role="group" aria-label="Tema jadwal">
      {TEMA_JADWAL.map(([k, l, ket]) => (
        <button key={k} type="button" className={`tema-opsi${k === tema ? ' on' : ''}`} aria-pressed={k === tema} onClick={() => setTemaJadwal(k)}>
          <span className={`tj-mini tj tj-${k}`} aria-hidden="true">
            <span className="cj-pita">Jadwal</span>
            <span className="tj-grid">{[0, 1, 2, 3].map((i) => <i key={i} className={`tj-th h-${i}`} />)}{RONA.map((h) => <span key={h} className="pj-kartu" style={{ '--h': h } as CSSProperties}><b>Aa</b></span>)}</span>
          </span>
          <b>{l}</b><small>{ket}</small>
        </button>
      ))}
    </div>
  )
}
