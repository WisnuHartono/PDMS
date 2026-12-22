// Gambar sekolah di halaman login: langit mengikuti jam, jendela menyala seiring formulir terisi.
import { useEffect, useState, type CSSProperties } from 'react'
import { Icon } from '../icons'
import { fmtTanggalHari, isoDate } from '../util'

const KUNCI = 'simas.sampul'
export interface Sampul { nama: string; logo?: string }
/** Nama dan logo sekolah saja yang disimpan di luar data terenkripsi, supaya bisa tampil sebelum masuk. */
export function simpanSampul(s: Sampul) {
  try { localStorage.setItem(KUNCI, JSON.stringify({ nama: s.nama, logo: (s.logo?.length ?? 0) < 400_000 ? s.logo : undefined })) } catch { /* diblokir atau penuh */ }
}
const bacaSampul = (): Sampul | undefined => { try { return JSON.parse(localStorage.getItem(KUNCI) ?? 'null') ?? undefined } catch { return undefined } }

export type Waktu = 'pagi' | 'siang' | 'sore' | 'malam'
export const waktuDari = (jam: number): Waktu => (jam >= 5 && jam < 11 ? 'pagi' : jam >= 11 && jam < 15 ? 'siang' : jam >= 15 && jam < 18 ? 'sore' : 'malam')

const LANTAI = [[176, 1], [222, 0]] as const // y jendela, 1 = lantai atas
const KOLOM = [112, 152, 192, 248, 288, 328]
// Urutan menyala: dari pintu ke luar
const JENDELA = LANTAI.flatMap(([y, atas]) => KOLOM.filter((x) => atas || (x !== 192 && x !== 248)).map((x) => ({ x, y }))).sort((a, b) => Math.abs(a.x - 220) - Math.abs(b.x - 220) || b.y - a.y)

export function Suasana({ nyala, buka }: { nyala: number; buka?: boolean }) {
  const [kini, setKini] = useState(() => new Date())
  const [sampul] = useState(bacaSampul)
  useEffect(() => { const t = setInterval(() => setKini(new Date()), 10_000); return () => clearInterval(t) }, [])
  const w = waktuDari(kini.getHours())
  const n = buka ? JENDELA.length : Math.round(Math.min(1, Math.max(0, nyala)) * JENDELA.length)
  return (
    <div className={`lg-suasana ${w}`}>
      <svg viewBox="0 0 440 320" preserveAspectRatio="xMidYMax meet" aria-hidden>
        <g className="lg-bintang">{[[40, 40], [92, 74], [150, 28], [212, 60], [268, 24], [330, 84], [404, 36], [382, 110], [24, 112]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.4" />)}</g>
        <circle className="lg-surya" cx="358" cy={w === 'siang' ? 62 : w === 'malam' ? 66 : 112} r="24" />
        <g className="lg-awan"><path d="M20 116h70a12 12 0 0 0-4-23 20 20 0 0 0-37-4 15 15 0 0 0-23 8 10 10 0 0 0-6 19z" /></g>
        <g className="lg-awan b"><path d="M250 92h54a9 9 0 0 0-3-17 15 15 0 0 0-28-3 11 11 0 0 0-17 6 7 7 0 0 0-6 14z" /></g>
        <path className="lg-bukit" d="M0 236c60-46 120-40 176-14 70-44 150-44 264 8v90H0z" />
        {/* gedung */}
        <path className="lg-atap" d="M84 164 104 134h232l20 30z" /><path className="lg-atap" d="M178 134 220 102l42 32z" />
        <rect className="lg-dinding" x="96" y="164" width="248" height="106" />
        <rect className="lg-lis" x="96" y="212" width="248" height="4" />
        <circle className="lg-jam" cx="220" cy="123" r="7" />
        <g className="lg-jarum"><path d="M220 123v-4.6" transform={`rotate(${(kini.getHours() % 12) * 30 + kini.getMinutes() / 2} 220 123)`} /><path d="M220 123v-5.8" transform={`rotate(${kini.getMinutes() * 6} 220 123)`} /></g>
        {JENDELA.map((j, i) => (
          <g key={`${j.x}${j.y}`} className={`lg-jendela ${i < n ? 'on' : ''}`} style={{ '--i': i } as CSSProperties}><rect x={j.x - 12} y={j.y} width="24" height="26" rx="1.5" /><path d={`M${j.x} ${j.y}v26M${j.x - 12} ${j.y + 13}h24`} /></g>
        ))}
        <rect className="lg-ruang" x="202" y="226" width="36" height="44" />
        <rect className={`lg-pintu ${buka ? 'buka' : ''}`} x="202" y="226" width="18" height="44" /><rect className={`lg-pintu kanan ${buka ? 'buka' : ''}`} x="220" y="226" width="18" height="44" />
        <path className="lg-tangga" d="M194 270h52v5h-52zM188 275h64v5h-64z" />
        {/* halaman, tiang bendera, pohon */}
        <path className="lg-tanah" d="M0 270h440v50H0z" /><path className="lg-jalan" d="M188 280h64l40 40H148z" />
        <path className="lg-tiang" d="M62 288V150" />
        <g className="lg-bendera"><path fill="#dc2626" d="M63 152h38v12H63z" /><path fill="#fff" d="M63 164h38v12H63z" /></g>
        <g className="lg-pohon"><path className="batang" d="M392 284v-34" /><circle cx="392" cy="232" r="24" /><circle cx="374" cy="246" r="15" /><circle cx="410" cy="246" r="15" /></g>
        <g className="lg-pohon"><path className="batang" d="M26 294v-26" /><circle cx="26" cy="256" r="18" /></g>
      </svg>
      <div className="lg-teks">
        <div className="lg-sekolah">{sampul?.logo ? <img src={sampul.logo} alt="" /> : <span className="brand-mark"><Icon name="school" size={20} /></span>}<b>{sampul?.nama || 'SIMAS'}</b></div>
        <p className="lg-salam">Selamat {w}</p>
        <p className="lg-waktu"><time>{String(kini.getHours()).padStart(2, '0')}.{String(kini.getMinutes()).padStart(2, '0')}</time> {fmtTanggalHari(isoDate(kini))}</p>
      </div>
    </div>
  )
}
