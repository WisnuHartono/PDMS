// Gambar sekolah di halaman login: langit mengikuti jam, jendela menyala seiring formulir terisi.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Icon } from '../icons'
import { fmtTanggalHari, isoDate } from '../util'

const KUNCI = 'simas.sampul'
export interface Sampul { nama: string; logo?: string; alamat?: string }
/** Nama, alamat, dan logo sekolah saja yang disimpan di luar data terenkripsi, supaya bisa tampil sebelum masuk. */
export function simpanSampul(s: Sampul) {
  try { localStorage.setItem(KUNCI, JSON.stringify({ nama: s.nama, alamat: s.alamat, logo: (s.logo?.length ?? 0) < 400_000 ? s.logo : undefined })) } catch { /* diblokir atau penuh */ }
}
const bacaSampul = (): Sampul | undefined => { try { return JSON.parse(localStorage.getItem(KUNCI) ?? 'null') ?? undefined } catch { return undefined } }

export function IdentitasSekolah() {
  const [s] = useState(bacaSampul)
  return <div className="lg-sekolah">{s?.logo ? <img src={s.logo} alt="" /> : <span className="brand-mark"><Icon name="school" size={30} /></span>}<b>{s?.nama || 'SIMAS Administrasi Sekolah'}</b>{s?.alamat && <small>{s.alamat}</small>}</div>
}

export type Waktu = 'pagi' | 'siang' | 'sore' | 'malam'
export const waktuDari = (jam: number): Waktu => (jam >= 5 && jam < 11 ? 'pagi' : jam >= 11 && jam < 15 ? 'siang' : jam >= 15 && jam < 18 ? 'sore' : 'malam')

const LANTAI = [[302, 1], [353, 0]] as const // y jendela, 1 = lantai atas
const KOLOM = [112, 150, 192, 248, 290, 328]
// Urutan menyala: dari pintu ke luar
const JENDELA = LANTAI.flatMap(([y, atas]) => KOLOM.filter((x) => atas || (x !== 192 && x !== 248)).map((x) => ({ x, y }))).sort((a, b) => Math.abs(a.x - 220) - Math.abs(b.x - 220) || b.y - a.y)
const BINTANG = [[34, 96], [88, 132], [140, 104], [176, 158], [214, 88], [258, 140], [300, 60], [326, 168], [404, 40], [420, 128], [24, 176], [120, 190], [276, 188], [384, 176]]
const SEMAK = [[104, 9], [122, 11], [142, 9], [298, 9], [318, 11], [337, 9]]

type Seragam = 'sd' | 'smp' | 'sma' | 'guru'
/** Tokoh kecil; titik asal di telapak kaki. */
function Tokoh({ s, jilbab, rok, tas }: { s: Seragam; jilbab?: boolean; rok?: boolean; tas?: string }) {
  return (
    <g className={`lg-tokoh ${s}`}>
      <ellipse className="bayang" cx="0" cy="0" rx="8" ry="1.8" />
      <g className="lompatan">
        <path className="kaki a" d="M-2-10V-1h2" /><path className="kaki b" d="M2-10V-1h2" />
        {tas && <rect x="-9" y="-24" width="6" height="11" rx="2" fill={tas} />}
        <path className="lengan a" d="M-4-21l-2 8" />
        <rect className="baju" x="-5" y="-24" width="10" height="13" rx="3" />
        <path className="bawah" d={rok ? 'M-5-13H5l2 8H-7z' : 'M-5-13H5v7H1l-1-3-1 3h-4z'} />
        {s !== 'guru' && <path className="dasi" d="M0-23l1.200 1.500L0-16l-1.200-5.500z" />}
        <path className="lengan b" d="M4-21l2 8" />
        {jilbab && <path className="jilbab" d="M-7-20c-1-14 15-14 14 0z" />}
        <circle className="kepala" cx="0" cy="-29" r="5" />
        {jilbab ? <path className="jilbab" d="M-6-27c-1-10 13-10 12 0-2-5-10-5-12 0z" /> : <path className="rambut" d="M-5.500-29c0-8 11-8 11 0-3-3-8-3-11 0z" />}
        <path className="wajah" d="M-1.800-29v.8M1.800-29v.8M-1.500-26.500q1.500 1.300 3 0" />
      </g>
    </g>
  )
}

export function Suasana({ nyala, buka }: { nyala: number; buka?: boolean }) {
  const [kini, setKini] = useState(() => new Date())
  const [lompat, setLompat] = useState(false)
  const akar = useRef<HTMLDivElement>(null)
  useEffect(() => { const t = setInterval(() => setKini(new Date()), 10_000); return () => clearInterval(t) }, [])
  // Lapisan gambar bergeser mengikuti kursor sehingga terasa berjarak.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const f = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      akar.current?.style.setProperty('--mx', (1 - (2 * e.clientX) / innerWidth).toFixed(3))
      akar.current?.style.setProperty('--my', (1 - (2 * e.clientY) / innerHeight).toFixed(3))
    }
    window.addEventListener('pointermove', f)
    return () => window.removeEventListener('pointermove', f)
  }, [])
  useEffect(() => { if (!lompat) return; const t = setTimeout(() => setLompat(false), 1300); return () => clearTimeout(t) }, [lompat])
  const w = waktuDari(kini.getHours())
  const malam = w === 'malam'
  const n = buka ? JENDELA.length : Math.round(Math.min(1, Math.max(0, nyala)) * JENDELA.length)
  const j = kini.getHours(), m = kini.getMinutes()
  return (
    <div ref={akar} className={`lg-suasana ${w} ${lompat || buka ? 'lompat' : ''}`} onClick={() => setLompat(true)}>
      <svg viewBox="0 0 440 460" preserveAspectRatio="xMidYMax meet" aria-hidden>
        <defs>
          <radialGradient id="lg-pendar"><stop offset="0" stopColor="var(--surya)" stopOpacity=".75" /><stop offset="1" stopColor="var(--surya)" stopOpacity="0" /></radialGradient>
          <linearGradient id="lg-gd" x2="0" y2="1"><stop offset="0" stopColor="var(--dinding)" /><stop offset="1" stopColor="var(--dinding-b)" /></linearGradient>
          <linearGradient id="lg-sorot" x2="0" y2="1"><stop offset="0" stopColor="#ffe08a" stopOpacity=".6" /><stop offset="1" stopColor="#ffe08a" stopOpacity="0" /></linearGradient>
        </defs>
        {malam && <g className="lap l0">{BINTANG.map(([x, y], i) => <circle key={x} className="lg-bintang" cx={x} cy={y} r={i % 3 ? 1.1 : 1.7} style={{ animationDelay: `${i * -0.7}s` }} />)}</g>}
        <g className="lap l1"><g className="lg-surya" transform={`translate(362 ${w === 'siang' || malam ? 84 : 205})`}>
          <circle className="pendar" r="62" fill="url(#lg-pendar)" />
          {!malam && <g className="sinar">{[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => <path key={a} d="M0-30v-9" transform={`rotate(${a})`} />)}</g>}
          <circle className="bulat" r="22" />
          {malam && <g className="kawah"><circle cx="-7" cy="-5" r="4" /><circle cx="6" cy="7" r="5.5" /><circle cx="8" cy="-9" r="2.5" /></g>}
        </g></g>
        <g className="lap l2">
          <path className="lg-awan" d="M40 200h84a13 13 0 0 0-5-25 23 23 0 0 0-43-5 17 17 0 0 0-27 9 11 11 0 0 0-9 21z" />
          <path className="lg-awan b" d="M236 186h62a10 10 0 0 0-4-19 17 17 0 0 0-32-4 13 13 0 0 0-20 7 8 8 0 0 0-6 16z" />
          <path className="lg-awan c" d="M196 128h50a8 8 0 0 0-3-15 14 14 0 0 0-26-3 11 11 0 0 0-16 6 7 7 0 0 0-5 12z" />
        </g>
        {!malam && <g className="lg-burung">{[[0, 0], [16, 9], [-15, 11], [31, 20]].map(([x, y], i) => <path key={x} d="M-6-3q3-3 6 2 3-5 6-2" transform={`translate(${x} ${y})`} style={{ animationDelay: `${i * -0.17}s` }} />)}</g>}
        <path className="lap l2 lg-gunung" d="M-200 400V300L-60 262 20 300 92 228q8-8 16 0l44 44 36-38q9-9 18 0l66 62 52-50q8-7 16 0l80 58 220-20v140z" />
        <path className="lap l3 lg-bukit" d="M-200 420v-90c60-10 120-30 200-8 60-34 130-34 204 2 70-36 150-36 236-6 60-12 120-6 200 10v92z" />
        <g className="lap l3 lg-pepohonan">{[[62, 356, 15], [80, 350, 18], [360, 350, 18], [380, 356, 15], [344, 360, 13]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}</g>
        <g className="lap l4">
          <path className="lg-tanah" d="M-200 392h840v80H-200z" />
          <path className="lg-rumput" d="M-200 392h840v7q-105 7-210 0t-210 0-210 0-210 0z" />
          <path className="lg-jalan" d="M192 398h56l66 62H126z" /><path className="lg-ubin" d="M186 407h68M176 418h88M163 432h114M147 448h146" />
          {/* gedung */}
          <rect className="lg-dinding" x="92" y="290" width="256" height="106" fill="url(#lg-gd)" />
          <path className="lg-atap" d="M76 294l26-38h236l26 38z" /><path className="lg-genteng" d="M97 263h246M91 272h258M85 281h270M80 289h280" />
          <path className="lg-bayang" d="M92 294h256v7H92z" />
          <rect className="lg-dinding" x="172" y="284" width="96" height="112" fill="url(#lg-gd)" />
          <path className="lg-atap depan" d="M162 292l58-64 58 64z" /><path className="lg-gewel" d="M182 287l38-42 38 42z" />
          <circle className="lg-jam" cx="220" cy="272" r="9.5" />
          <g className="lg-jarum"><path d="M220 272v-5" transform={`rotate(${(j % 12) * 30 + m / 2} 220 272)`} /><path d="M220 272v-7.500" transform={`rotate(${m * 6} 220 272)`} /></g>
          <path className="lg-balkon" d="M92 334h256v4H92z" /><path className="lg-pagar" d="M96 344H172M268 344H344M100 338v8M108 338v8M116 338v8M124 338v8M132 338v8M140 338v8M148 338v8M156 338v8M164 338v8M276 338v8M284 338v8M292 338v8M300 338v8M308 338v8M316 338v8M324 338v8M332 338v8M340 338v8" />
          {JENDELA.map((k, i) => (
            <g key={`${k.x}${k.y}`} className={`lg-jendela ${i < n ? 'on' : ''}`} style={{ '--i': i } as CSSProperties}>
              <rect className="kusen" x={k.x - 13.5} y={k.y - 1.5} width="27" height="29" rx="2" /><rect className="kaca" x={k.x - 11.5} y={k.y} width="23" height="26" /><path className="kilau" d={`M${k.x - 9} ${k.y + 11}l8-9M${k.x + 1} ${k.y + 23}l8-9`} /><path className="jeruji" d={`M${k.x} ${k.y}v26M${k.x - 11.5} ${k.y + 13}h23`} />
            </g>
          ))}
          <rect className="lg-papan" x="184" y="333" width="72" height="13" rx="2" /><text className="lg-tulisan" x="220" y="342.500">SEKOLAH</text>
          <rect className="lg-ruang" x="202" y="352" width="36" height="44" />
          <rect className={`lg-pintu ${buka ? 'buka' : ''}`} x="202" y="352" width="18" height="44" /><rect className={`lg-pintu kanan ${buka ? 'buka' : ''}`} x="220" y="352" width="18" height="44" />
          <path className="lg-tiang-teras" d="M178 346v50M262 346v50" />
          <path className="lg-tangga" d="M188 396h64v4h-64z" /><path className="lg-tangga b" d="M182 400h76v4h-76z" />
          {SEMAK.map(([x, r], i) => <g key={x}><ellipse className="lg-semak" cx={x} cy={397} rx={r + 3} ry={r - 1} /><circle className={`lg-bunga ${i % 2 ? 'b' : ''}`} cx={x - 4} cy={394} r="1.8" /><circle className={`lg-bunga ${i % 2 ? '' : 'b'}`} cx={x + 4} cy={396} r="1.800" /></g>)}
        </g>
        <g className="lap l5">
          <path className="lg-tiang" d="M58 424V246" /><circle cx="58" cy="244" r="3" fill="#f5c542" /><path className="lg-umpak" d="M46 422h24v5H46zM41 427h34v5H41z" />
          <path className="lg-kain merah" fill="#dc2626" d="M59 250C73 243 87 257 101 250V264C87 271 73 257 59 264Z" /><path className="lg-kain putih" fill="#fff" d="M59 264C73 257 87 271 101 264V278C87 285 73 271 59 278Z" />
          {[154, 286].map((x) => <g key={x} className="lg-lampu"><path d={`M${x} 426V382`} />{malam && <path className="sorot" d={`M${x - 4} 380h8l16 48h-40z`} />}<circle cx={x} cy="379" r="4.500" /></g>)}
          {!malam ? <>
            <g className="lg-jalan-kaki satu"><Tokoh s="sd" tas="#2563eb" /><g transform="translate(-19 2)"><Tokoh s="sd" jilbab rok tas="#db2777" /></g></g>
            <g className="lg-jalan-kaki dua"><g transform="scale(-1 1)"><Tokoh s="smp" tas="#0f7a8c" /></g></g>
            <g className="lg-jalan-kaki tiga"><Tokoh s="sma" jilbab rok tas="#7c3aed" /></g>
            <g className="lg-sapa" transform="translate(272 412)"><Tokoh s="guru" rok jilbab /></g>
            <g className="lg-main" transform="translate(322 442) scale(1.100)"><Tokoh s="sd" /></g>
            <g className="lg-main b" transform="translate(396 442) scale(-1.100 1.100)"><Tokoh s="smp" /></g>
            <g className="lg-bola"><circle r="4" /><path d="M-4 0h8M0-4v8" /></g>
          </> : <>
            <g className="lg-kucing" transform="translate(330 432)"><path className="ekor" d="M9-3q11 0 8-12" /><path d="M-9 0q-1-11 6-12h7q6 2 6 12z" /><path d="M-12-10l-1-8 5 3h5l5-3-1 8q-6.500 5-13 0z" /><path className="mata" d="M-8.500-11.500v1.500M-3.500-11.500v1.500" /></g>
            {[[92, 400], [128, 418], [250, 424], [352, 396], [384, 414], [30, 392]].map(([x, y], i) => <circle key={x} className="lg-kunang" cx={x} cy={y} r="1.800" style={{ animationDelay: `${i * -1.300}s` }} />)}
          </>}
        </g>
        <g className="lap l6">
          <g className="lg-pohon"><path className="batang" d="M409 446q3-34 1-58l6-14 5 14q0 30 6 58z" /><g className="daun"><circle cx="418" cy="350" r="32" /><circle cx="394" cy="370" r="20" /><circle cx="440" cy="366" r="24" /><circle className="terang" cx="408" cy="340" r="15" /><circle className="terang" cx="432" cy="352" r="10" /></g></g>
          <g className="lg-pohon kiri"><path className="batang" d="M9 452q2-26 1-44h7q0 22 4 44z" /><g className="daun"><circle cx="13" cy="386" r="25" /><circle cx="-4" cy="400" r="17" /><circle cx="29" cy="402" r="15" /><circle className="terang" cx="8" cy="378" r="11" /></g></g>
          {!malam && [[398, 372, 0], [424, 380, 3], [382, 384, 6]].map(([x, y, d]) => <path key={x} className="lg-gugur" d={`M${x} ${y}q4-4 7 0-3 4-7 0z`} style={{ animationDelay: `-${d}s` }} />)}
        </g>
      </svg>
      <div className="lg-teks">
        <p className="lg-salam">Selamat {w}</p>
        <p className="lg-waktu"><time>{String(j).padStart(2, '0')}.{String(m).padStart(2, '0')}</time> {fmtTanggalHari(isoDate(kini))}</p>
      </div>
    </div>
  )
}
