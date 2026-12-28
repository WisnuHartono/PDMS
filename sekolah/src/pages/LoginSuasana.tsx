// Gambar sekolah di halaman login: langit mengikuti jam, jendela menyala seiring formulir terisi.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { LogoJejak } from '../logo'
import { fmtTanggalHari, isoDate } from '../util'
import { Tokoh } from './LoginTokoh'

const KUNCI = 'simas.sampul'
export interface Sampul { nama: string; logo?: string; alamat?: string }
/** Nama, alamat, dan logo sekolah saja yang disimpan di luar data terenkripsi, supaya bisa tampil sebelum masuk. */
export function simpanSampul(s: Sampul) {
  try { localStorage.setItem(KUNCI, JSON.stringify({ nama: s.nama, alamat: s.alamat, logo: (s.logo?.length ?? 0) < 400_000 ? s.logo : undefined })) } catch { /* diblokir atau penuh */ }
}
const bacaSampul = (): Sampul | undefined => { try { return JSON.parse(localStorage.getItem(KUNCI) ?? 'null') ?? undefined } catch { return undefined } }

export function IdentitasSekolah() {
  const [s] = useState(bacaSampul)
  return <div className="lg-sekolah">{s?.logo ? <img src={s.logo} alt="" /> : <span className="brand-mark"><LogoJejak /></span>}<b>{s?.nama || 'Jejak Tumbuh'}</b>{s?.alamat && <small>{s.alamat}</small>}</div>
}

export type Waktu = 'pagi' | 'siang' | 'sore' | 'malam'
export const waktuDari = (jam: number): Waktu => (jam >= 5 && jam < 11 ? 'pagi' : jam >= 11 && jam < 15 ? 'siang' : jam >= 15 && jam < 18 ? 'sore' : 'malam')

const LANTAI = [[302, 1], [353, 0]] as const // y jendela, 1 = lantai atas
const KOLOM = [112, 150, 192, 248, 290, 328]
// Urutan menyala: dari pintu ke luar
const JENDELA = LANTAI.flatMap(([y, atas]) => KOLOM.filter((x) => atas || (x !== 192 && x !== 248)).map((x) => ({ x, y }))).sort((a, b) => Math.abs(a.x - 220) - Math.abs(b.x - 220) || b.y - a.y)
const BINTANG = [[34, 96], [88, 132], [140, 104], [176, 158], [214, 88], [258, 140], [300, 60], [326, 168], [404, 40], [420, 128], [24, 176], [120, 190], [276, 188], [384, 176]]
const SEMAK = [[104, 9], [122, 11], [142, 9], [298, 9], [318, 11], [337, 9]]

const SD = { baju: '#fdfdfb', bawahan: '#c4242f', dasi: '#c4242f' }, SMP = { baju: '#fdfdfb', bawahan: '#1f3a7d', dasi: '#1f3a7d' }, SMA = { baju: '#fdfdfb', bawahan: '#6f7c8b', dasi: '#6f7c8b' }

/** Acak yang selalu sama, supaya bentuk pohon tetap. */
const acakTetap = (n: number) => () => { n = (n * 16807) % 2147483647; return n / 2147483647 }
type Gumpal = readonly (readonly [x: number, y: number, r: number])[]
/** Tajuk pohon: gumpalan gelap di dasar, lalu helai daun tengah dan terang yang condong ke arah cahaya. */
function tajuk(gumpal: Gumpal, benih: number, rapat = 1) {
  const a = acakTetap(benih)
  const helai = (x: number, y: number) => { const s = a() * 6.28, p = 2.6 + a() * 2.4, dx = Math.cos(s) * p, dy = Math.sin(s) * p, f = (n: number) => n.toFixed(1); return `M${f(x - dx)} ${f(y - dy)}Q${f(x - dy * .7)} ${f(y + dx * .7)} ${f(x + dx)} ${f(y + dy)}Q${f(x + dy * .7)} ${f(y - dx * .7)} ${f(x - dx)} ${f(y - dy)}z` }
  let gelap = '', tengah = '', terang = ''
  for (const [x, y, r] of gumpal) {
    gelap += `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
    for (let i = 0; i < r * 1.9 * rapat; i++) { const s = a() * 6.28; gelap += helai(x + Math.cos(s) * r, y + Math.sin(s) * r) }
    for (let i = 0; i < r * 3.2 * rapat; i++) { const s = a() * 6.28, d = Math.sqrt(a()) * r * .95; tengah += helai(x + Math.cos(s) * d + r * .08, y + Math.sin(s) * d - r * .12) }
    for (let i = 0; i < r * 1.9 * rapat; i++) { const s = a() * 6.28, d = Math.sqrt(a()) * r * .62; terang += helai(x + Math.cos(s) * d + r * .28, y + Math.sin(s) * d - r * .34) }
  }
  return { gelap, tengah, terang }
}
const POHON_KANAN = tajuk([[394, 372, 17], [440, 368, 21], [418, 372, 19], [400, 348, 18], [434, 344, 19], [417, 330, 17]], 7)
const POHON_KIRI = tajuk([[-6, 402, 14], [28, 402, 13], [12, 404, 13], [2, 384, 15], [22, 382, 14], [12, 370, 12]], 21)
const POHON_JAUH = tajuk([[60, 362, 13], [78, 356, 16], [92, 366, 11], [362, 356, 16], [380, 362, 13], [348, 366, 11], [-40, 368, 15], [-70, 362, 18], [480, 366, 16], [512, 360, 19]], 33, .7)
const SEMAK_DAUN = tajuk(SEMAK.flatMap(([x, r]) => [[x - 4, 394, r - 3], [x + 4, 395, r - 3]] as const), 5, .9)
const RUMPUT = (() => { const a = acakTetap(11); let d = ''; for (let i = 0; i < 210; i++) { const x = -195 + a() * 830, y = 404 + a() * 56, t = 2.5 + (y - 400) / 14; if (x > 180 - (y - 398) * 1.1 && x < 260 + (y - 398) * 1.1) continue; d += `M${x.toFixed(1)} ${y.toFixed(1)}l${(-t * .45).toFixed(1)} ${(-t).toFixed(1)}M${x.toFixed(1)} ${y.toFixed(1)}l.3 ${(-t * 1.3).toFixed(1)}M${x.toFixed(1)} ${y.toFixed(1)}l${(t * .5).toFixed(1)} ${(-t * .9).toFixed(1)}` } return d })()
const Tajuk = ({ t }: { t: ReturnType<typeof tajuk> }) => <><path className="tj-a" d={t.gelap} /><path className="tj-b" d={t.tengah} /><path className="tj-c" d={t.terang} /></>
const Awan = () => <><path d="M-46 8c-12 0-14-15-2-17 0-12 15-17 22-9 5-15 27-16 32-1 10-6 21 1 20 10 14-1 16 17 2 17z" fill="url(#lg-aw)" /><path d="M-40 7c4-6 14-7 19-3 6-6 17-6 22 0 7-4 17-3 20 3z" className="perut" /></>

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
          <linearGradient id="lg-aw" x2="0" y2="1"><stop offset="0" stopColor="var(--awan)" /><stop offset="1" stopColor="var(--awan-b)" /></linearGradient>
          <linearGradient id="lg-gn" x2="0" y2="1"><stop offset="0" stopColor="var(--gunung)" /><stop offset="1" stopColor="var(--langit-b)" /></linearGradient>
          <linearGradient id="lg-bk" x2="0" y2="1"><stop offset="0" stopColor="var(--bukit)" /><stop offset="1" stopColor="var(--tanah)" /></linearGradient>
          <linearGradient id="lg-rm" x2="0" y2="1"><stop offset="0" stopColor="var(--tanah)" /><stop offset="1" stopColor="var(--rumput)" /></linearGradient>
          <linearGradient id="lg-kc" x2="1" y2="1"><stop offset="0" stopColor="var(--kaca-a)" /><stop offset=".55" stopColor="var(--kaca-b)" /><stop offset="1" stopColor="var(--kaca-a)" /></linearGradient>
          <linearGradient id="lg-sisi" x2="1" y2="0"><stop offset="0" stopColor="#1b2433" stopOpacity=".26" /><stop offset=".5" stopColor="#1b2433" stopOpacity=".04" /><stop offset="1" stopColor="#fff" stopOpacity=".14" /></linearGradient>
          <linearGradient id="lg-lipat" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity=".2" /><stop offset=".3" stopColor="#fff" stopOpacity=".2" /><stop offset=".6" stopColor="#000" stopOpacity=".18" /><stop offset="1" stopColor="#fff" stopOpacity=".12" /></linearGradient>
          <linearGradient id="lg-btg" x2="1" y2="0"><stop offset="0" stopColor="#3f2a1b" /><stop offset=".6" stopColor="#7a5638" /><stop offset="1" stopColor="#94704c" /></linearGradient>
          <pattern id="lg-gt" width="9" height="6.500" patternUnits="userSpaceOnUse"><path d="M0 6Q2.250 7.600 4.500 6T9 6M4.500 0v6" fill="none" stroke="#000" strokeOpacity=".28" strokeWidth=".7" /><path d="M0 5Q2.250 6.600 4.500 5T9 5" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth=".6" /></pattern>
          <linearGradient id="lg-sorot" x2="0" y2="1"><stop offset="0" stopColor="#ffe08a" stopOpacity=".6" /><stop offset="1" stopColor="#ffe08a" stopOpacity="0" /></linearGradient>
        </defs>
        {malam && <g className="lap l0">{BINTANG.map(([x, y], i) => <circle key={x} className="lg-bintang" cx={x} cy={y} r={i % 3 ? 1.1 : 1.7} style={{ animationDelay: `${i * -0.7}s` }} />)}</g>}
        <g className="lap l1"><g className="lg-surya" transform={`translate(362 ${w === 'siang' || malam ? 84 : 205})`}>
          <circle className="pendar" r="62" fill="url(#lg-pendar)" />
          <circle className="bulat" r="22" />
          {malam && <g className="kawah"><circle cx="-7" cy="-5" r="4" /><circle cx="6" cy="7" r="5.5" /><circle cx="8" cy="-9" r="2.5" /></g>}
        </g></g>
        <g className="lap l2">
          <g transform="translate(86 192) scale(1.050)"><g className="lg-awan"><Awan /></g></g>
          <g transform="translate(268 176) scale(.8)"><g className="lg-awan b"><Awan /></g></g>
          <g transform="translate(212 122) scale(.62)"><g className="lg-awan c"><Awan /></g></g>
        </g>
        {!malam && <g className="lg-burung">{[[0, 0], [16, 9], [-15, 11], [31, 20]].map(([x, y], i) => <path key={x} d="M-6-3q3-3 6 2 3-5 6-2" transform={`translate(${x} ${y})`} style={{ animationDelay: `${i * -0.17}s` }} />)}</g>}
        <path className="lap l2 lg-gunung" d="M-200 400V300L-60 262 20 300 92 228q8-8 16 0l44 44 36-38q9-9 18 0l66 62 52-50q8-7 16 0l80 58 220-20v140z" />
        <path className="lap l2 lg-lereng" d="M-60 262 20 300-20 318-36 296-70 322-96 286zM100 222l24 24-14 12 10 26-30-16-16 20-18-10 18-28zM196 226l30 28-16 8 14 26-26-14-14 16-16-10 16-28zM360 262l34 25-20 7 10 18-26-10-12 14-20-8 18-22z" />
        <path className="lap l3 lg-bukit" d="M-200 420v-90c60-10 120-30 200-8 60-34 130-34 204 2 70-36 150-36 236-6 60-12 120-6 200 10v92z" />
        <g className="lap l3 lg-pepohonan"><Tajuk t={POHON_JAUH} /></g>
        <g className="lap l4">
          <path className="lg-tanah" d="M-200 392h840v80H-200z" />
          <path className="lg-rumput" d={RUMPUT} />
          <path className="lg-tepi" d="M189 398h62l68 62H121z" /><path className="lg-jalan" d="M193 398h54l64 62H129z" /><path className="lg-ubin" d="M185 405h70M177 413h86M168 422h104M156 434h128M141 448h158M211 398l-22 62M229 398l22 62" />
          <path className="lg-teduh" d="M92 396h256l-10 9H40q-6-6 52-9z" />
          {/* gedung */}
          <rect className="lg-dinding" x="92" y="290" width="256" height="106" fill="url(#lg-gd)" />
          <path fill="url(#lg-sisi)" d="M92 290h256v106H92z" /><path className="lg-plin" d="M92 388h256v8H92z" />
          <path className="lg-atap" d="M76 294l26-38h236l26 38z" /><path fill="url(#lg-gt)" d="M76 294l26-38h236l26 38z" /><path fill="url(#lg-sisi)" d="M76 294l26-38h236l26 38z" /><path className="lg-lisplang" d="M75 292h290v4H75zM101 254h238v3H101z" />
          <path className="lg-bayang" d="M92 296h256v9H92zM92 338h256v6H92z" />
          <rect className="lg-dinding" x="172" y="284" width="96" height="112" fill="url(#lg-gd)" />
          <path fill="url(#lg-sisi)" d="M172 284h96v112h-96z" /><path className="lg-bayang" d="M172 292h96l-4 8h-88zM164 300l8-6v102h-8z" />
          <path className="lg-atap depan" d="M162 292l58-64 58 64z" /><path fill="url(#lg-gt)" d="M162 292l58-64 58 64z" /><path className="lg-gewel" d="M182 287l38-42 38 42z" /><path className="lg-bayang" d="M220 245l-38 42h6l32-35 32 35h6z" /><path className="lg-lisplang" d="M220 226l61 67h-5l-56-61-56 61h-5z" />
          <circle className="lg-jam" cx="220" cy="272" r="9.5" />
          <g className="lg-jarum"><path d="M220 272v-5" transform={`rotate(${(j % 12) * 30 + m / 2} 220 272)`} /><path d="M220 272v-7.500" transform={`rotate(${m * 6} 220 272)`} /></g>
          <path className="lg-balkon" d="M92 334h256v4H92z" /><path className="lg-pagar" d="M96 344H172M268 344H344M100 338v8M108 338v8M116 338v8M124 338v8M132 338v8M140 338v8M148 338v8M156 338v8M164 338v8M276 338v8M284 338v8M292 338v8M300 338v8M308 338v8M316 338v8M324 338v8M332 338v8M340 338v8" />
          {JENDELA.map((k, i) => (
            <g key={`${k.x}${k.y}`} className={`lg-jendela ${i < n ? 'on' : ''}`} style={{ '--i': i } as CSSProperties}>
              <rect className="kusen" x={k.x - 13.5} y={k.y - 1.5} width="27" height="29" rx="2" /><rect className="kaca" x={k.x - 11.5} y={k.y} width="23" height="26" /><path className="tirai" d={`M${k.x - 11.5} ${k.y}h5q1 12-3 26h-2zM${k.x + 11.5} ${k.y}h-5q-1 12 3 26h2z`} /><path className="kilau" d={`M${k.x - 9} ${k.y + 11}l8-9M${k.x + 1} ${k.y + 23}l8-9`} /><path className="jeruji" d={`M${k.x} ${k.y}v26M${k.x - 11.5} ${k.y + 13}h23`} />
            <path className="ambang" d={`M${k.x - 15} ${k.y + 27}h30v2.500h-30z`} /></g>
          ))}
          <rect className="lg-papan" x="184" y="333" width="72" height="13" rx="2" /><text className="lg-tulisan" x="220" y="342.500">SEKOLAH</text>
          <rect className="lg-ruang" x="202" y="352" width="36" height="44" />
          <rect className={`lg-pintu ${buka ? 'buka' : ''}`} x="202" y="352" width="18" height="44" /><rect className={`lg-pintu kanan ${buka ? 'buka' : ''}`} x="220" y="352" width="18" height="44" />
          <path className="lg-panel" d="M205 357h12v14h-12zM205 375h12v17h-12zM223 357h12v14h-12zM223 375h12v17h-12z" /><circle cx="217" cy="374" r="1" fill="#f0c75a" /><circle cx="223" cy="374" r="1" fill="#f0c75a" />
          <path className="lg-tiang-teras" d="M178 346v50M262 346v50" /><path className="lg-bayang" d="M175 346h2.500v50H175zM259 346h2.500v50H259z" />
          <path className="lg-tangga" d="M188 396h64v4h-64z" /><path className="lg-tangga b" d="M182 400h76v4h-76z" />
          <g className="lg-semak"><Tajuk t={SEMAK_DAUN} /></g>
          {SEMAK.map(([x], i) => <g key={x}><circle className={`lg-bunga ${i % 2 ? 'b' : ''}`} cx={x - 4} cy={392} r="1.500" /><circle className={`lg-bunga ${i % 2 ? '' : 'b'}`} cx={x + 4} cy={395} r="1.500" /></g>)}
        </g>
        <g className="lap l5">
          {!malam && <g className="lg-jalan-kaki tiga"><Tokoh t={46} {...SMA} kulit="#dba578" rambut="panjang" bawah="rok" tas="#6d4bb8" /></g>}
          <path className="lg-tiang" d="M58 424V246" /><circle cx="58" cy="244" r="3" fill="#f5c542" /><path className="lg-umpak" d="M46 422h24v5H46zM41 427h34v5H41z" />
          <path className="lg-kain merah" fill="#dc2626" d="M59 250C73 243 87 257 101 250V264C87 271 73 257 59 264Z" /><path className="lg-kain putih" fill="#fff" d="M59 264C73 257 87 271 101 264V278C87 285 73 271 59 278Z" /><path className="lg-kain lipat" fill="url(#lg-lipat)" d="M59 250C73 243 87 257 101 250V278C87 285 73 271 59 278Z" />
          {[154, 286].map((x) => <g key={x} className="lg-lampu"><path d={`M${x} 426V382`} />{malam && <path className="sorot" d={`M${x - 4} 380h8l16 48h-40z`} />}<circle cx={x} cy="379" r="4.500" /></g>)}
          {!malam ? <>
            <g className="lg-diam"><g transform="translate(296 409) scale(-1 1)"><Tokoh t={50} dewasa kulit="#c68a5e" rambut="pendek" baju="#3f6f9f" lenganPanjang bawah="panjang" bawahan="#2c3440" /></g></g>
            <g className="lg-diam lg-sapa"><g transform="translate(276 412) scale(-1 1)"><Tokoh t={48} dewasa kulit="#e6b48c" rambut="sanggul" warnaRambut="#3a241a" baju="#e0893f" bawah="rok" bawahan="#34495e" /></g></g>
            <g className="lg-jalan-kaki satu"><g transform="translate(-26 -3)"><Tokoh t={41} {...SD} kulit="#e8b88f" rambut="kuncir" warnaRambut="#33211a" bawah="rok" tas="#d6457f" /></g><Tokoh t={43} {...SD} kulit="#bd8054" rambut="ikal" warnaRambut="#1d1411" bawah="celana" tas="#2f6fd0" /></g>
            <g className="lg-diam lg-main"><g transform="translate(304 446)"><Tokoh t={43} {...SD} kulit="#d9a274" rambut="pendek" warnaRambut="#241812" bawah="celana" /></g></g>
            <g className="lg-diam lg-main b"><g transform="translate(376 446) scale(-1 1)"><Tokoh t={45} {...SMP} kulit="#eabd95" rambut="bob" warnaRambut="#2b1a14" bawah="rok" /></g></g>
            <ellipse className="lg-bola-bayang" cx="0" cy="0" rx="4" ry="1.200" /><g className="lg-bola"><circle r="4" /><path d="M0-1.700 1.600-.5 1 1.400h-2L-1.600-.5zM0-4v2.300M3.700-1.200 1.600-.5M2.300 3.200 1 1.400M-2.300 3.200-1 1.400M-3.700-1.200-1.600-.5" /></g>
            <g className="lg-jalan-kaki dua"><g transform="scale(-1 1)"><Tokoh t={51} {...SMP} kulit="#cf9668" rambut="pendek" bawah="celana" tas="#1f8a86" /></g></g>
          </> : <>
            <g className="lg-kucing" transform="translate(330 432)"><path className="ekor" d="M9-3q11 0 8-12" /><path d="M-9 0q-1-11 6-12h7q6 2 6 12z" /><path d="M-12-10l-1-8 5 3h5l5-3-1 8q-6.500 5-13 0z" /><path className="mata" d="M-8.500-11.500v1.500M-3.500-11.500v1.500" /></g>
            {[[92, 400], [128, 418], [250, 424], [352, 396], [384, 414], [30, 392]].map(([x, y], i) => <circle key={x} className="lg-kunang" cx={x} cy={y} r="1.800" style={{ animationDelay: `${i * -1.300}s` }} />)}
          </>}
        </g>
        <g className="lap l6">
          <ellipse className="lg-teduh" cx="396" cy="449" rx="58" ry="6" /><ellipse className="lg-teduh" cx="0" cy="453" rx="42" ry="5" />
          <g className="lg-pohon"><path fill="url(#lg-btg)" d="M404 450q8-6 7-28-1-24-1-34l-13-14 3-3 13 11 2-18h6l1 20 13-13 3 3-13 16q-1 16 0 32 1 22 9 28-6-3-10-2-5-3-9 0-5-1-11 2z" /><path className="kulit-kayu" d="M414 398q2 20 0 42M419 392q0 24 1 50M423 410q0 18 2 30" /><g className="daun"><Tajuk t={POHON_KANAN} /></g></g>
          <g className="lg-pohon kiri"><path fill="url(#lg-btg)" d="M4 454q5-5 5-22l-1-26h8l1 26q1 17 6 22-5-2-9-1-5-1-10 1z" /><path className="kulit-kayu" d="M11 414q1 16 0 32M14 410q0 18 1 36" /><g className="daun"><Tajuk t={POHON_KIRI} /></g></g>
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
