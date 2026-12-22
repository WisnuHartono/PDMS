// Bank draf RPP siap pakai. Teks draf ada di bankRppPaud.ts, bankRppPaudSd.ts, bankRppMenengah.ts, dan bankRppAgama.ts dengan format:
//   === JENJANG | tingkat,tingkat | kunci mapel atau - | semester | model | Topik
//   #kolom isi (sebaris atau baris berikutnya)   @Topik pertemuan   A/M/L/R kegiatan awal/memahami/mengaplikasi/merefleksi
import { AGAMA_SOAL, agamaDari, cocokKunciAgama } from './agama'
import { DRAF_AGAMA } from './bankRppAgama'
import { DRAF_MENENGAH } from './bankRppMenengah'
import { DRAF_PAUD } from './bankRppPaud'
import { DRAF_PAUD_SD } from './bankRppPaudSd'
import { fase } from './rapor'
import { anakUsiaDini, bagiWaktu, langkahModel, MENIT_JP, susunOtomatis } from './rpp'
import type { Jenjang, Mapel, Rombel, Rpp, RppRubrik } from './types'
import { uid } from './util'

export interface DrafRpp {
  id: string; jenjang: Jenjang; tingkat: string[]; kunci: string; semester: 1 | 2; model: string; topik: string
  dimensi: string[]; isi: Record<string, string>; rubrik: RppRubrik[]
  pertemuan: { topik: string; A: string[]; M: string[]; L: string[]; R: string[] }[]
}

/** Kunci mapel pada draf: nama tampilan dan pola untuk mencari mata pelajaran sekolah. */
export const MAPEL_DRAF: Record<string, [string, RegExp]> = {
  mtk: ['Matematika', /matematika/i], bin: ['Bahasa Indonesia', /bahasa indonesia/i], ipas: ['IPAS', /alam dan sosial|\bipas\b/i],
  ipa: ['Ilmu Pengetahuan Alam', /^(ilmu pengetahuan alam|ipa)\b(?! dan sosial)/i], ips: ['Ilmu Pengetahuan Sosial', /^(ilmu pengetahuan sosial|ips)\b/i],
  bing: ['Bahasa Inggris', /bahasa inggris/i], pp: ['Pendidikan Pancasila', /pancasila|\bppkn\b/i], pjok: ['PJOK', /jasmani|\bpjok\b/i], seni: ['Seni', /\bseni\b/i],
  inf: ['Informatika', /informatika/i], bio: ['Biologi', /biologi/i], fis: ['Fisika', /fisika/i], kim: ['Kimia', /kimia/i], eko: ['Ekonomi', /ekonomi/i], sej: ['Sejarah', /sejarah/i],
  kejuruan: ['Dasar dan konsentrasi kejuruan', /kejuruan|keahlian/i], tkj: ['Teknik Komputer dan Jaringan', /komputer|jaringan|\btkj\b/i], akuntansi: ['Akuntansi', /akuntansi/i], pkk: ['Projek Kreatif dan Kewirausahaan', /kreatif|kewirausahaan/i],
  ...Object.fromEntries(Object.entries(AGAMA_SOAL).map(([k, n]) => [k, [`Pendidikan Agama ${n} dan Budi Pekerti`, /agama/i] as [string, RegExp]])),
}
const cocokMapelDraf = (kunci: string, nama: string) => (AGAMA_SOAL[kunci] ? cocokKunciAgama(kunci, nama) : MAPEL_DRAF[kunci][1].test(nama))

export function bacaDraf(teks: string): DrafRpp[] {
  return teks.split(/^=== /m).slice(1).map((blok) => {
    const [kepala, ...baris] = blok.split('\n')
    const [jenjang, tingkat, kunci, sem, model, topik] = kepala.split('|').map((x) => x.trim())
    const d: DrafRpp = { id: `${jenjang}|${tingkat}|${topik}`, jenjang: jenjang as Jenjang, tingkat: tingkat.split(',').map((x) => x.trim()), kunci, semester: sem === '2' ? 2 : 1, model, topik, dimensi: [], isi: {}, rubrik: [], pertemuan: [] }
    let kol = ''
    for (const b of baris) {
      const h = /^#(\w+)\s*(.*)$/.exec(b)
      if (h) { kol = h[1]; d.isi[kol] = h[2] }
      else if (b.startsWith('@')) { kol = ''; d.pertemuan.push({ topik: b.slice(1).trim(), A: [], M: [], L: [], R: [] }) }
      else if (kol) d.isi[kol] += `\n${b}`
      else if (/^[AMLR] /.test(b)) d.pertemuan[d.pertemuan.length - 1][b[0] as 'A'].push(b.slice(2).trim())
      else if (b.trim()) throw new Error(`Draf "${topik}": baris tidak dikenal "${b}"`)
    }
    for (const k of Object.keys(d.isi)) d.isi[k] = d.isi[k].trim()
    d.dimensi = (d.isi.dimensi ?? '').split(',').map((x) => x.trim()).filter(Boolean)
    d.rubrik = (d.isi.rubrik ?? '').split('\n').filter(Boolean).map((x) => { const [aspek, a, b, c, e] = x.split('|').map((y) => y.trim()); return { aspek, a, b, c, d: e } })
    delete d.isi.dimensi; delete d.isi.rubrik
    return d
  })
}
export const BANK_RPP = bacaDraf(DRAF_PAUD + DRAF_PAUD_SD + DRAF_MENENGAH + DRAF_AGAMA)
export const namaMapelDraf = (d: DrafRpp) => MAPEL_DRAF[d.kunci]?.[0] ?? 'Kegiatan terpadu PAUD'

/** Kelas yang cocok untuk satu draf, digabung per pengampu dan kurikulum karena satu RPP hanya memiliki satu penyusun. */
export function kelasCocok(d: DrafRpp, kelas: Rombel[], mapel: Mapel[], c: { ajar: (r: Rombel) => { mapelId: string; guruId?: string }[]; boleh: (r: Rombel, mapelId: string) => boolean; pid?: string }): { kelas: Rombel[]; mapelId?: string; guruId?: string }[] {
  const grup = new Map<string, { kelas: Rombel[]; mapelId?: string; guruId?: string }>()
  for (const r of kelas) {
    if (r.jenjang !== d.jenjang || !d.tingkat.includes(r.tingkat)) continue
    let mapelId: string | undefined, guruId = r.waliKelasId
    if (!anakUsiaDini(d.jenjang)) {
      const p = c.ajar(r), calon = mapel.filter((m) => m.jenjang.includes(d.jenjang) && cocokMapelDraf(d.kunci, m.nama) && c.boleh(r, m.id)).sort((a, b) => (AGAMA_SOAL[d.kunci] ? Number(!agamaDari(a.nama)) - Number(!agamaDari(b.nama)) : 0) || a.nama.length - b.nama.length)
      const m = p.length ? calon.find((x) => p.some((y) => y.mapelId === x.id)) : calon[0]
      if (!m) continue
      mapelId = m.id; guruId = p.find((y) => y.mapelId === m.id)?.guruId ?? guruId
    }
    // Guru hanya menambahkan RPP untuk pelajaran yang diampunya sendiri.
    if (c.pid) { if (guruId && guruId !== c.pid) continue; guruId = c.pid }
    const k = `${mapelId}|${guruId}|${r.kurikulumId}`, g = grup.get(k)
    if (g) g.kelas.push(r); else grup.set(k, { kelas: [r], mapelId, guruId })
  }
  return [...grup.values()]
}

/** Draf menjadi RPP berstatus draf. CP sengaja dikosongkan: pendidik menyalinnya dari naskah resmi. */
export function jadikanRpp(d: DrafRpp, o: { tahunAjaran: string; kelas: Rombel[]; mapelId?: string; guruId?: string }): Rpp {
  const ud = anakUsiaDini(d.jenjang), jp = ud ? 1 : 2, menitJp = MENIT_JP[d.jenjang], r0 = o.kelas[0]
  const r: Rpp = {
    id: uid(), tahunAjaran: o.tahunAjaran, semester: d.semester, jenjang: d.jenjang, tingkat: r0?.tingkat ?? d.tingkat.join(', '), fase: fase(r0 ?? ({ jenjang: d.jenjang, tingkat: d.tingkat[0] } as Rombel)),
    kurikulumId: r0?.kurikulumId, rombelIds: o.kelas.map((k) => k.id), mapelId: o.mapelId, guruId: o.guruId, topik: d.topik, jp, menitJp, model: d.model,
    dimensi: [...d.dimensi], isi: { ...d.isi }, rubrik: d.rubrik.map((x) => ({ ...x })), status: 'draf',
    pertemuan: d.pertemuan.map((p) => ({ topik: p.topik, awal: '', memahami: '', mengaplikasi: '', merefleksi: '', penutup: '', menit: bagiWaktu(jp * menitJp) })),
  }
  const butir = (x: string[]) => x.map((y) => `- ${y}`).join('\n')
  r.pertemuan = r.pertemuan.map((p, i) => {
    const [salam, ...sisa] = langkahModel({ ...r, pertemuan: r.pertemuan.map((x) => ({ ...x, topik: '' })) }, i, r.pertemuan.length).awal.split('\n'), s = d.pertemuan[i]
    return { ...p, awal: [salam, butir(s.A), ...sisa].filter(Boolean).join('\n'), memahami: butir(s.M), mengaplikasi: butir(s.L), merefleksi: butir(s.R) }
  })
  if (d.isi.soal) r.isi.asAkhir = d.jenjang === 'SMK' ? 'Teknik: unjuk kerja dan tes tertulis. Instrumen: rubrik KKTP untuk persiapan, proses, hasil, dan sikap kerja, serta soal pada lampiran beserta kuncinya.'
    : 'Teknik: tes tertulis dan pengamatan kinerja. Instrumen: soal pada lampiran beserta kuncinya dan rubrik KKTP.'
  return susunOtomatis(r, { mapel: MAPEL_DRAF[d.kunci]?.[0] })
}
