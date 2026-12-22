// Ikon garis sederhana (SVG inline, tanpa dependensi).
import type { ReactNode } from 'react'

const P: Record<string, ReactNode> = {
  kartu: <><rect x="2.5" y="5" width="19" height="14" rx="2" /><circle cx="8.5" cy="11" r="2" /><path d="M5.5 16c.5-1.5 1.6-2.2 3-2.2s2.5.7 3 2.2M14 10h4.5M14 13.5h4.5" /></>,
  dashboard: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  siswa: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.6.8 2.7 2.5 3 5.2" /></>,
  guru: <><circle cx="8" cy="7" r="3" /><path d="M2.5 20c.6-3.4 2.8-5.2 5.5-5.2 1.4 0 2.6.4 3.6 1.3" /><rect x="13" y="4" width="8.5" height="7" rx="1" /><path d="M15 15h6M18 11v4" /></>,
  induk: <><path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H19v15H5.5A1.5 1.5 0 0 0 4 19.5z" /><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H19v-3" /><path d="M8 7h7M8 10.5h5" /></>,
  rombel: <><path d="M12 3 2.5 8 12 13l9.5-5z" /><path d="m2.5 12.5 9.5 5 9.5-5" /><path d="m2.5 16.5 9.5 5 9.5-5" /></>,
  rpp: <><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4" /><path d="m9 12 1.3 1.3L12.5 11M9 17l1.3 1.3 2.2-2.3M14.5 12.5H16M14.5 17.5H16" /></>,
  mapel: <><path d="M2.5 5c3-1.3 6.3-1.3 9.5.8v14c-3.2-2-6.5-2-9.5-.7z" /><path d="M21.5 5c-3-1.3-6.3-1.3-9.5.8v14c3.2-2 6.5-2 9.5-.7z" /></>,
  absensi: <><rect x="3" y="4.5" width="18" height="16.5" rx="2" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /><path d="m8.5 15 2.5 2.5 4.5-4.5" /></>,
  absenPegawai: <><rect x="3" y="4.5" width="18" height="16.5" rx="2" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /><circle cx="12" cy="14" r="2" /><path d="M8.5 19c.6-1.4 1.9-2.2 3.5-2.2s2.9.8 3.5 2.2" /></>,
  nilai: <><rect x="5" y="3.5" width="14" height="18" rx="2" /><path d="M9 3.5V2h6v1.5" /><path d="M8.5 10h7M8.5 14h7M8.5 18h4" /></>,
  rapor: <><path d="M6 9V3h12v6" /><rect x="3" y="9" width="18" height="8" rx="2" /><path d="M6 14h12v7H6z" /></>,
  ekskul: <><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H4.5a2.5 2.5 0 0 0 3 3.5M16 6h3.5a2.5 2.5 0 0 1-3 3.5M12 13v4M10 17h4M8.5 20.5h7" /></>,
  pengaturan: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" /></>,
  bell: <><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  cek: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  minus: <path d="M6 12h12" />,
  bawah: <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />,
  kamera: <><path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13" r="3.3" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  more: <><circle cx="12" cy="5" r="1.3" /><circle cx="12" cy="12" r="1.3" /><circle cx="12" cy="19" r="1.3" /></>,
  refresh: <><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></>,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>,
  trash: <><path d="M4 7h16M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
  print: <><path d="M6 9V3h12v6" /><rect x="3" y="9" width="18" height="8" rx="2" /><path d="M6 14h12v7H6z" /></>,
  download: <><path d="M12 4v11M7 10l5 5 5-5" /><path d="M4 20h16" /></>,
  upload: <><path d="M12 20V9M7 14l5-5 5 5" /><path d="M4 4h16" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  chevL: <path d="m15 6-6 6 6 6" />,
  chevR: <path d="m9 6 6 6-6 6" />,
  prasarana: <><path d="M3 21h18" /><path d="M5 21V8l7-4 7 4v13" /><path d="M9 21v-5h6v5" /><path d="M9 10h.01M15 10h.01M9 13h.01M15 13h.01" /></>,
  ai: <><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></>,
  asesmen: <><rect x="4.5" y="3.5" width="15" height="17.5" rx="2" /><path d="M9 3.5V2.5h6v1" /><path d="m8 10 1.6 1.6L12.5 8.5M8 16l1.6 1.6 2.9-3.1M14.5 11h2.5M14.5 17H17" /></>,
  alat: <><path d="M14.5 6.5a4 4 0 0 1 5-3.8l-2.6 2.6 1.8 1.8 2.6-2.6a4 4 0 0 1-5.3 5L8.5 17a2.1 2.1 0 0 1-3-3z" /><path d="M4 4l5 5M15 15l5 5" /></>,
  alKelompok: <><circle cx="8" cy="8" r="3" /><circle cx="17" cy="9" r="2.4" /><path d="M2.5 19c.4-3.4 2.6-5 5.5-5s5.1 1.6 5.5 5M15 14.2c3.300-.6 5.600.9 6.300 4" /></>,
  alDenah: <><path d="M5 4h14M4 9h4v4H4zM10 9h4v4h-4zM16 9h4v4h-4zM4 16h4v4H4zM10 16h4v4h-4zM16 16h4v4h-4z" /></>,
  alTimer: <><circle cx="12" cy="13.500" r="7.500" /><path d="M12 9.500v4l2.500 1.500M9.500 2.500h5M12 2.500V6" /></>,
  alUjian: <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.500" cy="11" r="2" /><path d="M5.500 16c.5-1.600 1.500-2.300 3-2.300s2.500.7 3 2.300M14 10h4M14 14h4" /></>,
  alButir: <><path d="M4 4v16h16" /><path d="M8 16v-4M12 16V7M16 16v-6" /></>,
  alEfektif: <><rect x="3.500" y="5" width="17" height="15.500" rx="2" /><path d="M3.500 10h17M8 3v4M16 3v4M8.500 15l2.500 2.500 4.500-4.500" /></>,
  alHadir: <><path d="M6 3h9l4 4v14H6z" /><path d="M9 11h6M9 15h3M13.500 17.500l1.500 1.500 3-3.500" /></>,
  alPiagam: <><path d="M3 4h18v12h-5M9 16H3V4" /><circle cx="12.500" cy="14" r="3" /><path d="M10.800 16.500L10 21.500l2.500-1.500 2.500 1.500-.8-5M7 8h10" /></>,
  alPesan: <><path d="M4 5h16v11H10l-5 4v-4H4z" /><path d="M8 9h8M8 12h5" /></>,
  alUsia: <><path d="M4 20h16v-7H4zM7 13v-3M12 13v-3M17 13v-3M4 16.500c2 1.500 3 1.500 4.500 0s2.500-1.500 4 0 3 1.500 4 0 2-1 3.500 0" /><path d="M7 7V6M12 7V6M17 7V6" /></>,
  telepon: <><path d="M6 3h3.500l1.500 5-2.200 1.500a12 12 0 0 0 5.700 5.700L16 13l5 1.500V18a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z" /></>,
  lokasi: <><path d="M12 21.500s7-6.500 7-11.700a7 7 0 0 0-14 0c0 5.200 7 11.700 7 11.700z" /><circle cx="12" cy="9.800" r="2.500" /></>,
  email: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3.500 7l8.500 6 8.500-6" /></>,
  kunci: <><rect x="4" y="10.5" width="16" height="10.5" rx="2" /><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" /><path d="M12 15v2.5" /></>,
  administrasi: <><path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M8 13h8M8 16h5" /></>,
  anak: <><circle cx="12" cy="4.8" r="2.3" /><path d="M5 9.5c2.3 1 4.6 1.5 7 1.5s4.7-.5 7-1.5" /><path d="M12 11v4.5M9 21l1.2-5.5h3.6L15 21" /></>,
  umum: <><path d="M3 21h18M4 21V10l8-6 8 6v11" /><path d="M8 21v-7h8v7M8 17.5h8" /></>,
  kepsek: <><circle cx="12" cy="7" r="3.5" /><path d="M5 21c.8-4 3.5-6.5 7-6.5s6.2 2.5 7 6.5" /><path d="m12 14.5-1.2 2.3L12 21l1.2-4.2z" /></>,
  uang: <><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.8" /><path d="M6 9.5v5M18 9.5v5" /></>,
  surat: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></>,
  validasi: <><path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></>,
  mata: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /></>,
  mataTutup: <><path d="M4 4l16 16" /><path d="M9.5 6A9.6 9.6 0 0 1 12 5.5c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.600M6.300 7.600A17 17 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-.9" /></>,
  school: <><path d="M3 10 12 5l9 5-9 5z" /><path d="M7 12.5V17c1.5 1.3 3.2 2 5 2s3.5-.7 5-2v-4.5" /><path d="M21 10v5" /></>,
}

export type IconName = keyof typeof P

export function Icon({ name, size = 20, className }: { name: IconName | string; size?: number; className?: string }) {
  return (
    <svg className={className ? `ico ${className}` : 'ico'} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {P[name] ?? P.dashboard}
    </svg>
  )
}
