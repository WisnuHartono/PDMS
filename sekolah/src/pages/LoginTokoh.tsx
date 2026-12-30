// Tokoh di halaman login: tubuh bersendi, tinggi 100 satuan, titik asal di telapak kaki, menghadap ke kanan.
type Rambut = 'pendek' | 'ikal' | 'kuncir' | 'panjang' | 'bob' | 'sanggul'
type Bawah = 'celana' | 'panjang' | 'rok'
export interface Rupa {
  /** Tinggi pada gambar. */
  t: number
  kulit: string; rambut: Rambut; warnaRambut?: string
  baju: string; bawahan: string; bawah: Bawah
  dasi?: string; tas?: string; dewasa?: boolean; lenganPanjang?: boolean
}

const GAYA: Record<Rambut, { belakang?: string; depan: string }> = {
  pendek: { depan: 'M-7.800-7C-10-19-3-22.500 2-22 8.500-21.500 9.600-16 8.200-11.500 7.200-14.500 5-16 2.500-16.200 0-14.500-2.500-14.500-3.800-13.500-4.200-11.500-4.500-9-5-7-6-5.500-7.200-5.500-7.800-7z' },
  ikal: { depan: 'M-8-6q-2.500-2-1.200-4.500-2.300-2.500.2-4.800-1-3.500 2.600-4.200 1-3.300 4.200-2.500 2.600-2.200 5 0 3.600-.4 4 2.800 2.800 1.600 1.600 4.500 1 1.800-.4 3.200-1-3.300-3-3.600-2 1.300-3.600-.2-2 1.500-3.600.2-1 2.200-2 2.600.2 3.600-1.200 5.700-1.500 1.800-2.600.8z' },
  kuncir: { belakang: 'M-6-15c-6-1-9 3-9 8 0 4-1.500 6-3.500 8 5 .5 8.500-2 9-7 .3-3 1.500-5 4.500-5z', depan: 'M-7.800-8C-9.500-19-3-22.500 2-22 8.500-21.500 9.600-16 8.200-11.500 7.500-14.500 6-17 3-17.500 0-15-3-13.500-4.500-12.500-5-10.500-5.500-8-7.800-8z' },
  panjang: { belakang: 'M-7-14c-4 6-3 14-4 21 4 2.500 12 2.500 15 .5 1-6-1-13-1-19z', depan: 'M-8-3C-10.500-18-4-22.500 2-22 8.500-21.500 9.800-16 8.300-10.500 7.800-14 6-17 3-17.500 0-15.500-3-14-4-12-4.300-8-4-3-4.500 0-6 1-7.600 0-8-3z' },
  bob: { belakang: 'M-7-14c-3 5-3.300 10-2 15 4 1 9 1 11-.5V-14z', depan: 'M-8.600-2C-11-18-4-22.500 2-22 9-21.500 10-15 8.600-10 8.200-13 7.800-14.500 7-15.500 3-14.500-1-14.600-3.800-15-4.400-10-4-5-4.500-1.500-6-.5-8-.5-8.600-2z' },
  sanggul: { belakang: 'M-6-19a5 5 0 1 0-4 7.500c2.500 0 4.500-2 4.500-4.500z', depan: 'M-7.600-7C-9.500-18.500-3-22.300 2-22 8.500-21.500 9.500-16 8.100-11.500 7.500-14.500 6-17 3-17.500-.5-16.500-3.500-14.500-4.200-12-4.600-9.500-5.500-6.500-7.600-7z' },
}

function Kaki({ r, sisi }: { r: Rupa; sisi: 'jauh' | 'dekat' }) {
  const penuh = r.bawah === 'panjang'
  return (
    <g transform={`translate(${sisi === 'jauh' ? 2 : -1.5} -46)`}><g className={`paha ${sisi}`}>
      <path d="M-4.200 0h8.400L3.200 22.500h-6z" fill={penuh ? r.bawahan : r.kulit} />
      <g transform="translate(0 21.500)"><g className="betis">
        <path d="M-3-1q3-1.600 6.200 0 .4 9-1 20h-4Q-4 8-3-1z" fill={penuh ? r.bawahan : r.kulit} />
        {!penuh && !r.dewasa && <path d="M-3 9.500h5.900L2.200 19h-4z" fill="#fbfbf8" />}
        <g transform="translate(0 19.500)"><g className="tapak"><path d="M-3.400-2.500Q-.5-3.600 2.600-2.200L7.600.8q2 .9 1.900 3.200h-13q-.7-3.500.1-6.500z" fill="#23262d" /><path d="M-3.600 4h13.100v1h-13.100z" fill={r.dewasa ? '#111318' : '#e9ebee'} /></g></g>
      </g></g>
      {r.bawah === 'celana' && <path d="M-5-1h10.200l.3 16.500q-5.300 1.300-10.300 0z" fill={r.bawahan} />}
      {sisi === 'jauh' && <path d="M-5-1h10.200L3.200 22h-6.400z" fill="#0b1220" opacity=".16" />}
    </g></g>
  )
}

function Lengan({ r, sisi }: { r: Rupa; sisi: 'jauh' | 'dekat' }) {
  return (
    <g transform={`translate(${sisi === 'jauh' ? 5 : -3} -73)`}><g className={`lengan ${sisi}`}>
      <path d="M-2.600 0h5.200l-.5 14.500h-4.200z" fill={r.lenganPanjang ? r.baju : r.kulit} />
      <g transform="translate(0 14)"><g className="hasta">
        <path d="M-2.100-.6Q0-1.700 2.100-.6L1.600 12h-3z" fill={r.lenganPanjang ? r.baju : r.kulit} />
        <path d="M-1.900 11.500q2-1 3.700 0 1 2.300.2 4.700-1.800 1.900-3.300.2-1.300-2.400-.6-4.900z" fill={r.kulit} />
      </g></g>
      {!r.lenganPanjang && <path d="M-3.600-1.500Q0-4 3.700-1.300L3.900 9.500Q0 11-3.700 9.500z" fill={r.baju} />}
      <path d="M-3.600-1.500-3.700 9.500-1.500 10.200-1-2.500z" fill="#0b1220" opacity={sisi === 'jauh' ? .2 : .1} />
    </g></g>
  )
}

export function Tokoh(r: Rupa) {
  const g = GAYA[r.rambut], wr = r.warnaRambut ?? '#2a1c16', s = r.t / 100
  return (
    <g className="lg-tokoh" transform={`scale(${s})`}>
      <path className="bayang" d="M-9 1Q0-3 10 1L-34 13q-16 2-14-3z" /><ellipse className="bayang" cx="0" cy="1" rx="12" ry="2.600" />
      <g className="lompatan"><g className="badan">
        <Lengan r={r} sisi="jauh" />
        <Kaki r={r} sisi="jauh" /><Kaki r={r} sisi="dekat" />
        {r.tas && <><path d="M-7-75q-10-1-11 6l-1 16q0 5 5 5h7z" fill={r.tas} /><path d="M-18.500-61h9v9q-6 1-9-.5z" fill="#0b1220" opacity=".2" /><path d="M-17-70q3-3 9-3" stroke="#fff" strokeOpacity=".4" fill="none" /></>}
        {r.bawah === 'rok' && <g transform="translate(0 -50)"><path className="rok" d={r.dewasa ? 'M-7.500 0h15.500q3.500 14 2.800 30-10 2.500-20.600 0Q-10.500 14-7.500 0z' : 'M-7.500 0h15.500l5.200 23.500q-13 4-26 0z'} fill={r.bawahan} /><path className="rok" d="M-7.500 0-12 23.500l5 1.200L-3.500 1M1 2v23M5 2l3 22" fill="#0b1220" fillOpacity=".14" stroke="#0b1220" strokeOpacity=".2" strokeWidth=".7" /></g>}
        <path d="M-3-78h7l3.500 2.400Q9.500-74 9-68L8.300-47.500q-8 2-16 0L-8.500-68q-.6-6 1.800-7.600z" fill={r.baju} />
        <path d="M-6.700-75.600Q-9-74-8.500-68l.8 20.500 4.700.9Q-5-60-3-76z" fill="#0b1220" opacity=".12" />
        {r.bawah !== 'rok' && <path d="M-7.900-50h16.400l.2 6.500q-8.500 2-17 0z" fill={r.bawahan} />}
        {!r.dewasa && <path d="M-7.700-50.500h16v2.200h-16z" fill="#1d1f24" />}
        <path d="M-2.500-81h6.500l.6 5q-3.500 4-7.700 0z" fill={r.kulit} /><path d="M-2.500-81h6.500l.3 3q-4 1.500-7 0z" fill="#3b1406" opacity=".22" />
        <path d="M-3.700-77.500 1.500-73l4-4.500 1.500 2.300L3.600-70 1.500-73-1.600-70.200-5-75z" fill={r.dewasa ? r.baju : '#fff'} stroke="#0b1220" strokeOpacity=".22" strokeWidth=".5" />
        {r.dasi && <path d="M.6-73h2l.6 2.200L4-60l-2 3-2.200-3 .3-10.800z" fill={r.dasi} />}
        {r.dewasa && <path d="M1.700-72v24" stroke="#0b1220" strokeOpacity=".25" strokeWidth=".6" />}
        {r.tas && <path d="M-4.500-75.500q3 9-2.300 21" fill="none" stroke={r.tas} strokeWidth="2.400" />}
        <g transform={`translate(.6 -78) scale(${r.dewasa ? 1 : 1.22})`}><g className="kepala">
          {g.belakang && <path className="ekor-rambut" d={g.belakang} fill={wr} />}
          <path d="M-6.800-10C-7.500-19 7.800-20.500 8.200-10.500 8.400-5 6.300.8 2.600.8-1.500.8-6-3.500-6.800-10z" fill={r.kulit} />
          <path d="M-6.800-10C-6-3.500-1.500.8 2.600.8 0-1-3-5-3.200-13z" fill="#5a1f0a" opacity=".13" />
          <ellipse cx="0" cy="-5.600" rx="1.700" ry="1.100" fill="#e2564a" opacity=".22" /><ellipse cx="6.600" cy="-5.600" rx="1.100" ry="1" fill="#e2564a" opacity=".2" />
          <g className="mata"><ellipse cx="1.200" cy="-8.800" rx="1" ry="1.350" fill="#20140f" /><ellipse cx="5.900" cy="-8.800" rx=".85" ry="1.350" fill="#20140f" /><circle cx="1.550" cy="-9.300" r=".35" fill="#fff" /><circle cx="6.200" cy="-9.300" r=".32" fill="#fff" /></g>
          <path d="M-.4-11.500q1.500-1 2.900-.3M5-11.800q1.200-.6 2.200.2" stroke={wr} strokeWidth=".7" fill="none" strokeLinecap="round" />
          <path d="M4-8.200q1 1.700.2 2.200-.6.3-1.200 0" stroke="#7a3517" strokeOpacity=".6" strokeWidth=".5" fill="none" />
          <path d="M1.300-3.900q2.300 2.300 4.600-.1-2.200.7-4.600.1z" fill="#a8362c" />
          <path d={g.depan} fill={wr} /><path d="M-4.500-17.500Q0-21.500 5-19.500" stroke="#fff" strokeOpacity=".2" strokeWidth="1.300" fill="none" strokeLinecap="round" />
          {r.rambut !== 'panjang' && r.rambut !== 'bob' && <ellipse cx="-4.400" cy="-7.700" rx="1.500" ry="2.100" fill={r.kulit} stroke="#5a1f0a" strokeOpacity=".25" strokeWidth=".4" />}
        </g></g>
        <Lengan r={r} sisi="dekat" />
      </g></g>
    </g>
  )
}
