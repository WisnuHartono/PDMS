// Template Excel peserta didik & guru/karyawan: penulis berkas berformat, pembaca .xlsx/.csv, dan pencocokan dengan data yang ada.
import { parseCsv } from './csv'
import { buatZip, esc, kol } from './ekspor'
import { bacaNik, emailSah, pilihanTugas } from './isian'
import { KOLOM, KOLOM_ID, NAMA_LEMBAR, PETA, type JenisData, type Kolom } from './kolomData'
import type { Mapel, Pegawai, Rombel, Siswa } from './types'
import { fmtTanggal, isoDate, uid } from './util'

type Dok = Siswa | Pegawai
type Nilai = string | number | boolean | string[] | undefined
export interface Acuan { siswa: Siswa[]; pegawai: Pegawai[]; rombel: Rombel[]; mapel: Mapel[]; tahunAjaran: string; sekolah: string; tugasTambahan?: string[] }
export const HAPUS = 'HAPUS'

const ambil = (d: unknown, k: string): Nilai => k.split('.').reduce<unknown>((o, x) => (o as Record<string, unknown> | undefined)?.[x], d) as Nilai
function pasang<T>(d: T, k: string, v: Nilai): T {
  const [a, b] = k.split('.')
  const o = d as Record<string, unknown>
  return { ...o, [a]: b ? { ...(o[a] as object), [b]: v } : v } as T
}
const rombelAktif = (a: Acuan) => a.rombel.filter((r) => r.tahunAjaran === a.tahunAjaran)
/** Kelas utama siswa pada tahun ajaran aktif; rombel reguler didahulukan. */
const kelasDari = (a: Acuan, id: string) => {
  const r = rombelAktif(a).filter((x) => x.siswaIds.includes(id))
  return r.find((x) => (x.jenis ?? 'Reguler') === 'Reguler') ?? r[0]
}

function nilaiSaatIni(a: Acuan, d: Dok, c: Kolom): Nilai {
  if (c.k === '_kelas') return kelasDari(a, d.id)?.nama
  if (c.k === '_mapel') return ((d as Pegawai).mapelIds ?? []).map((id) => a.mapel.find((m) => m.id === id)?.kode).filter(Boolean).join(', ') || undefined
  return ambil(d, c.k)
}
export function tampil(c: Kolom, v: Nilai): string {
  if (v === undefined || v === '') return ''
  const p = PETA[c.k]?.find((x) => x[1] === v)
  if (p) return p[0]
  return c.t === 'tgl' ? fmtTanggal(String(v)) : String(v)
}

// ---------- Penulis template ----------
const G = { judul: 1, sub: 2, grupA: 3, grupB: 4, kepala: 5, wajib: 6, teks: 7, tgl: 8, angka: 9, id: 10, isi: 11, isiB: 12, opsi: 13 }
const BARIS_DATA = 5
const BARIS_AKHIR = 3000
const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
const sel = (r: number, c: number, v: string | number | undefined, s: number) => {
  const p = `<c r="${kol(c)}${r}" s="${s}"`
  return v === undefined || v === '' ? `${p}/>` : typeof v === 'number' ? `${p}><v>${v}</v></c>` : `${p} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`
}
const baris = (r: number, isi: string, tinggi?: number) => `<row r="${r}"${tinggi ? ` ht="${tinggi}" customHeight="1"` : ''}>${isi}</row>`
const seriDari = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5) + 25569 }

const GAYA = (() => {
  const f = (sz: number, warna: string, ex = '') => `<font>${ex}<sz val="${sz}"/><color rgb="FF${warna}"/><name val="Calibri"/><family val="2"/></font>`
  const isi = (w: string) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${w}"/><bgColor indexed="64"/></patternFill></fill>`
  const tepi = (w: string) => `<border>${['left', 'right', 'top', 'bottom'].map((x) => `<${x} style="thin"><color rgb="FF${w}"/></${x}>`).join('')}<diagonal/></border>`
  const xf = (num: number, font: number, fill: number, border: number, al = '') => `<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"${al}/></xf>`
  const xfs = [
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
    xf(0, 1, 2, 0, ' horizontal="left" indent="1"'), xf(0, 2, 3, 0, ' horizontal="left" indent="1"'),
    xf(0, 3, 4, 1, ' horizontal="left" indent="1"'), xf(0, 3, 5, 1, ' horizontal="left" indent="1"'),
    xf(49, 4, 3, 1, ' horizontal="center" wrapText="1"'), xf(49, 4, 6, 1, ' horizontal="center" wrapText="1"'),
    xf(49, 0, 0, 2, ' horizontal="left" indent="1"'), xf(164, 0, 0, 2, ' horizontal="center"'), xf(0, 0, 0, 2, ' horizontal="center"'),
    xf(49, 5, 7, 2), xf(49, 0, 0, 2, ' horizontal="left" indent="1" wrapText="1"'), xf(49, 4, 0, 2, ' horizontal="left" indent="1" wrapText="1"'), xf(49, 0, 0, 2, ' horizontal="left" indent="1"'),
  ]
  return `${X}<styleSheet ${NS}><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>`
    + `<fonts count="6">${f(11, '1F2937')}${f(16, 'FFFFFF', '<b/>')}${f(10, '3F5A4C', '<i/>')}${f(11, 'FFFFFF', '<b/>')}${f(10, '1F3D30', '<b/>')}${f(9, '8A948F')}</fonts>`
    + `<fills count="8"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${['1F4D3A', 'E4EEE8', '2F6B50', '8A5A2B', 'FBE7A8', 'F3F5F4'].map(isi).join('')}</fills>`
    + `<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border>${tepi('FFFFFF')}${tepi('D5DED9')}</borders>`
    + `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs>`
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
})()

/** Lembar dengan cetak mendatar dan judul berulang. Urutan unsur mengikuti skema OOXML. */
const lembarXml = (p: { warna: string; bekuK?: number; bekuB: number; kolom: { w: number; s: number }[]; isi: string; saring?: string; gabung?: string[]; validasi?: string[] }) =>
  `${X}<worksheet ${NS}><sheetPr><tabColor rgb="FF${p.warna}"/>${p.saring ? '' : '<pageSetUpPr fitToPage="1"/>'}</sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ${p.bekuK ? `xSplit="${p.bekuK}" ` : ''}ySplit="${p.bekuB}" topLeftCell="${kol(p.bekuK ?? 0)}${p.bekuB + 1}" activePane="${p.bekuK ? 'bottomRight' : 'bottomLeft'}" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18" customHeight="1"/>`
  + `<cols>${p.kolom.map((k, i) => `<col min="${i + 1}" max="${i + 1}" width="${k.w}" style="${k.s}" customWidth="1"/>`).join('')}</cols><sheetData>${p.isi}</sheetData>`
  + (p.saring ? `<autoFilter ref="${p.saring}"/>` : '')
  + (p.gabung?.length ? `<mergeCells count="${p.gabung.length}">${p.gabung.map((g) => `<mergeCell ref="${g}"/>`).join('')}</mergeCells>` : '')
  + (p.validasi?.length ? `<dataValidations count="${p.validasi.length}">${p.validasi.join('')}</dataValidations>` : '')
  + `<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" ${p.saring ? 'scale="65" ' : 'fitToHeight="0" '}orientation="landscape"/></worksheet>`

const formatKet = (c: Kolom) => c.t === 'tgl' ? 'Tanggal: hari/bulan/tahun' : c.t === 'pilih' ? (c.k === '_kelas' ? 'Pilih dari daftar kelas' : `Pilih: ${c.opsi!.join(', ')}`)
  : c.t === 'saran' ? 'Pilih dari daftar atau ketik sendiri' : c.t === 'angka' ? 'Angka' : c.n ? `${c.n} digit angka` : c.t === 'nomor' ? 'Nomor' : 'Teks'

/** `isi` = data yang ditulis ke template; kosongkan untuk template kosong. */
export function buatTemplate(jenis: JenisData, a: Acuan, isi: Dok[] = []): Uint8Array {
  const kolom = KOLOM[jenis]
  const orang = jenis === 'siswa' ? 'Peserta Didik' : 'Guru & Karyawan'
  const nCol = kolom.length + 1

  // Lembar Pilihan: satu kolom per daftar yang berbeda
  const daftar: { judul: string; isi: string[] }[] = []
  const rujuk = new Map<string, string>()
  const opsiKelas = [...new Set(rombelAktif(a).map((r) => r.nama))].sort((x, y) => x.localeCompare(y, 'id', { numeric: true }))
  for (const c of kolom) {
    const o = c.k === '_kelas' ? opsiKelas : c.k === 'tugasTambahan' ? pilihanTugas(a.tugasTambahan, a.pegawai.map((p) => p.tugasTambahan)) : c.opsi
    if (!o?.length) continue
    let i = daftar.findIndex((d) => d.isi.join('|') === o.join('|'))
    if (i < 0) { i = daftar.length; daftar.push({ judul: c.l.replace(/ (ayah|ibu|wali)$/, ''), isi: o }) }
    rujuk.set(c.k, `Pilihan!$${kol(i)}$2:$${kol(i)}$${o.length + 1}`)
  }
  if (jenis === 'pegawai' && a.mapel.length) {
    const m = [...a.mapel].sort((x, y) => x.urutan - y.urutan)
    daftar.push({ judul: 'Kode mapel', isi: m.map((x) => x.kode) }, { judul: 'Nama mapel', isi: m.map((x) => x.nama) })
  }
  const tinggiPil = Math.max(...daftar.map((d) => d.isi.length))
  const pilihan = lembarXml({
    warna: '8A5A2B', bekuB: 1, kolom: daftar.map((d) => ({ w: Math.min(40, Math.max(14, ...[d.judul, ...d.isi].map((x) => x.length + 3))), s: 0 })),
    isi: baris(1, daftar.map((d, i) => sel(1, i, d.judul, G.kepala)).join(''), 26)
      + Array.from({ length: tinggiPil }, (_, r) => baris(r + 2, daftar.map((d, i) => (d.isi[r] !== undefined ? sel(r + 2, i, d.isi[r], G.opsi) : '')).join(''))).join(''),
  })

  // Lembar data
  const grup: { n: string; dari: number; ke: number }[] = []
  kolom.forEach((c, i) => { const g = grup[grup.length - 1]; if (g?.n === c.grup) g.ke = i + 1; else grup.push({ n: c.grup, dari: i ? i + 1 : 0, ke: i + 1 }) })
  const gayaKol = (c: Kolom) => (c.t === 'tgl' ? G.tgl : c.t === 'angka' ? G.angka : G.teks)
  const isiSel = (r: number, i: number, c: Kolom, d: Dok) => {
    const v = nilaiSaatIni(a, d, c)
    if (v === undefined || v === '') return sel(r, i, undefined, gayaKol(c))
    if (c.t === 'tgl') return sel(r, i, /^\d{4}-\d\d-\d\d$/.test(String(v)) && String(v) >= '1900-03-01' ? seriDari(String(v)) : String(v), G.tgl)
    return sel(r, i, c.t === 'angka' && typeof v === 'number' ? v : tampil(c, v), gayaKol(c))
  }
  const validasi = kolom.flatMap((c, i) => {
    const sq = `${kol(i + 1)}${BARIS_DATA}:${kol(i + 1)}${BARIS_AKHIR}`
    const bantu = `showInputMessage="1" promptTitle="${esc(c.l.slice(0, 32))}" prompt="${esc([c.wajib && 'Wajib diisi.', `${formatKet(c)}.`, c.ket && `${c.ket}.`].filter(Boolean).join(' ').slice(0, 250))}"`
    const f = rujuk.get(c.k)
    if (f) return [`<dataValidation type="list" allowBlank="1" ${c.t === 'pilih' ? 'showErrorMessage="1" errorTitle="Pilihan tidak dikenal" error="Pilih nilai dari daftar." ' : ''}${bantu} sqref="${sq}"><formula1>${f}</formula1></dataValidation>`]
    if (c.n) return [`<dataValidation type="textLength" errorStyle="warning" operator="equal" allowBlank="1" showErrorMessage="1" errorTitle="Jumlah digit" error="${esc(c.l)} seharusnya ${c.n} digit." ${bantu} sqref="${sq}"><formula1>${c.n}</formula1></dataValidation>`]
    return c.wajib || c.ket || c.t === 'tgl' ? [`<dataValidation allowBlank="1" ${bantu} sqref="${sq}"/>`] : []
  })
  const semua = Array.from({ length: nCol }, (_, i) => i)
  const data = lembarXml({
    warna: '1F4D3A', bekuK: 2, bekuB: BARIS_DATA - 1,
    kolom: [{ w: 13, s: G.id }, ...kolom.map((c) => ({ w: c.lebar ?? 16, s: gayaKol(c) }))],
    isi: baris(1, semua.map((i) => sel(1, i, i ? undefined : `DATA ${orang.toUpperCase()} · ${a.sekolah}`, G.judul)).join(''), 32)
      + baris(2, semua.map((i) => sel(2, i, i ? undefined : 'Isi mulai baris 5, satu orang satu baris. Kolom kuning wajib diisi. Sel kosong tidak mengubah data yang sudah ada.', G.sub)).join(''), 20)
      + baris(3, grup.map((g, gi) => Array.from({ length: g.ke - g.dari + 1 }, (_, j) => sel(3, g.dari + j, j ? undefined : g.n, gi % 2 ? G.grupB : G.grupA)).join('')).join(''), 22)
      + baris(4, sel(4, 0, KOLOM_ID, G.kepala) + kolom.map((c, i) => sel(4, i + 1, c.l + (c.wajib ? ' *' : ''), c.wajib ? G.wajib : G.kepala)).join(''), 34)
      + isi.map((d, r) => baris(r + BARIS_DATA, sel(r + BARIS_DATA, 0, d.id, G.id) + kolom.map((c, i) => isiSel(r + BARIS_DATA, i + 1, c, d)).join(''))).join(''),
    saring: `A4:${kol(nCol - 1)}${Math.max(BARIS_DATA, BARIS_DATA + isi.length - 1)}`,
    gabung: grup.filter((g) => g.ke > g.dari).map((g) => `${kol(g.dari)}3:${kol(g.ke)}3`), validasi,
  })

  // Lembar Petunjuk
  const langkah = [
    `Isi data di lembar "${NAMA_LEMBAR[jenis]}" mulai baris 5. Satu baris untuk satu orang.`,
    `Untuk data baru, kosongkan kolom ${KOLOM_ID}. Untuk memperbarui data, unduh template "berisi data saat ini" dan jangan ubah kolom ${KOLOM_ID}.`,
    'Kolom berjudul kuning dan bertanda * wajib diisi untuk data baru. Kolom lain boleh dikosongkan.',
    `Sel kosong tidak menghapus data yang sudah tersimpan. Untuk menghapus satu isian, ketik ${HAPUS} di sel itu.`,
    'NIK, NISN, NIP, NUPTK, dan nomor telepon sudah berformat teks agar angka nol di depan tidak hilang. Bila menyalin dari berkas lain, gunakan Tempel Nilai (Paste Values).',
    'Jangan mengubah judul kolom di baris 4. Kolom yang tidak dipakai boleh dihapus dan urutannya boleh diubah.',
    `Simpan sebagai .xlsx, lalu di Jejak Tumbuh buka ${jenis === 'siswa' ? 'Peserta Didik' : 'Guru & Pegawai'} → Template & Unggah, pilih berkas ini, periksa pratinjau, dan simpan.`,
  ]
  const r0 = langkah.length + 4
  const petunjuk = lembarXml({
    warna: '2F6B50', bekuB: 1, kolom: [{ w: 28, s: 0 }, { w: 12, s: 0 }, { w: 58, s: 0 }, { w: 34, s: 0 }, { w: 58, s: 0 }],
    isi: baris(1, [0, 1, 2, 3, 4].map((i) => sel(1, i, i ? undefined : `PETUNJUK PENGISIAN DATA ${orang.toUpperCase()}`, G.judul)).join(''), 32)
      + langkah.map((t, i) => baris(i + 2, sel(i + 2, 0, `Langkah ${i + 1}`, G.isiB) + [1, 2, 3, 4].map((c) => sel(i + 2, c, c === 1 ? t : undefined, G.isi)).join(''), 32)).join('')
      + baris(r0, ['Nama kolom', 'Wajib', 'Cara mengisi', 'Contoh', 'Keterangan'].map((t, i) => sel(r0, i, t, G.kepala)).join(''), 26)
      + kolom.map((c, i) => baris(r0 + 1 + i, [c.l, c.wajib ? 'Ya' : '', formatKet(c), c.contoh ?? '', c.ket ?? ''].map((t, j) => sel(r0 + 1 + i, j, t, j ? G.isi : G.isiB)).join(''), formatKet(c).length > 56 ? 32 : undefined)).join(''),
    gabung: langkah.map((_, i) => `B${i + 2}:E${i + 2}`),
  })

  const lembar = [[NAMA_LEMBAR[jenis], data], ['Petunjuk', petunjuk], ['Pilihan', pilihan]]
  const T = 'http://schemas.openxmlformats.org'
  return buatZip([
    { nama: '[Content_Types].xml', isi: `${X}<Types xmlns="${T}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${lembar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
    { nama: '_rels/.rels', isi: `${X}<Relationships xmlns="${T}/package/2006/relationships"><Relationship Id="rId1" Type="${T}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { nama: 'xl/workbook.xml', isi: `${X}<workbook ${NS} xmlns:r="${T}/officeDocument/2006/relationships"><sheets>${lembar.map(([n], i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${esc(lembar[0][0])}'!$A$4:$${kol(nCol - 1)}$${Math.max(BARIS_DATA, BARIS_DATA + isi.length - 1)}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">'${esc(lembar[0][0])}'!$A:$B,'${esc(lembar[0][0])}'!$3:$4</definedName></definedNames></workbook>` },
    { nama: 'xl/_rels/workbook.xml.rels', isi: `${X}<Relationships xmlns="${T}/package/2006/relationships">${lembar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${T}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId9" Type="${T}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { nama: 'xl/styles.xml', isi: GAYA },
    ...lembar.map(([, x], i) => ({ nama: `xl/worksheets/sheet${i + 1}.xml`, isi: x })),
  ])
}

// ---------- Pembaca .xlsx ----------
/** `angka` = sel bertipe angka di Excel (nol di depan bisa hilang, lebih dari 15 digit pasti berubah). */
export interface SelBaca { v: string; angka?: boolean }
export interface LembarBaca { nama: string; baris: { no: number; sel: SelBaca[] }[]; d1904?: boolean }

async function bukaZip(b: Uint8Array): Promise<(nama: string) => Promise<string | undefined>> {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  let e = b.length - 22
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--
  if (e < 0) throw new Error('Berkas bukan Excel .xlsx yang sah. Simpan ulang dari Excel sebagai .xlsx.')
  const isi = new Map<string, { m: number; uk: number; dari: number }>()
  let p = v.getUint32(e + 16, true)
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    const ln = v.getUint16(p + 28, true)
    isi.set(new TextDecoder().decode(b.subarray(p + 46, p + 46 + ln)), { m: v.getUint16(p + 10, true), uk: v.getUint32(p + 20, true), dari: v.getUint32(p + 42, true) })
    p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true)
  }
  return async (nama) => {
    const f = isi.get(nama)
    if (!f) return undefined
    const mulai = f.dari + 30 + v.getUint16(f.dari + 26, true) + v.getUint16(f.dari + 28, true)
    const d = b.slice(mulai, mulai + f.uk)
    return f.m === 0 ? new TextDecoder().decode(d) : new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
  }
}

const urai = (s: string) => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => (h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(+d) : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" } as Record<string, string>)[n] ?? m))
const atr = (s: string, n: string) => { const m = new RegExp(`(?:^|\\s)${n}="([^"]*)"`).exec(s); return m ? urai(m[1]) : undefined }
const teksT = (x: string) => [...x.replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, '').matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map((m) => urai(m[1])).join('')
const noKolom = (ref: string) => [...ref.replace(/\d/g, '')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1

export async function bacaXlsx(b: Uint8Array): Promise<LembarBaca[]> {
  const buka = await bukaZip(b)
  const wb = await buka('xl/workbook.xml')
  if (!wb) throw new Error('Berkas bukan Excel .xlsx yang sah. Simpan ulang dari Excel sebagai .xlsx.')
  const rel = new Map([...((await buka('xl/_rels/workbook.xml.rels')) ?? '').matchAll(/<(?:\w+:)?Relationship\s([^>]*)>/g)].map((m) => [atr(m[1], 'Id'), atr(m[1], 'Target') ?? '']))
  const ss = [...((await buka('xl/sharedStrings.xml')) ?? '').matchAll(/<(?:\w+:)?si>([\s\S]*?)<\/(?:\w+:)?si>/g)].map((m) => teksT(m[1]))
  const d1904 = /date1904="(1|true)"/.test(wb)
  const out: LembarBaca[] = []
  for (const s of wb.matchAll(/<(?:\w+:)?sheet\s([^>]*)>/g)) {
    const t = rel.get(atr(s[1], '\\w+:id'))
    const x = t && await buka(t.startsWith('/') ? t.slice(1) : `xl/${t}`)
    if (!x) continue
    const rows: LembarBaca['baris'] = []
    let no = 0
    for (const r of x.matchAll(/<(?:\w+:)?row(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g)) {
      no = Number(atr(r[1] ?? '', 'r') ?? no + 1)
      const isi: SelBaca[] = []
      let c = -1
      for (const m of (r[2] ?? '').matchAll(/<(?:\w+:)?c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
        const ref = atr(m[1] ?? '', 'r'), tipe = atr(m[1] ?? '', 't')
        c = ref ? noKolom(ref) : c + 1
        if (!m[2]) continue
        if (tipe === 'inlineStr') { isi[c] = { v: teksT(m[2]) }; continue }
        const mentah = /<(?:\w+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?v>/.exec(m[2])?.[1]
        if (mentah === undefined || tipe === 'e') continue
        const v = urai(mentah)
        isi[c] = tipe === 's' ? { v: ss[Number(v)] ?? '' } : tipe === 'str' || tipe === 'd' ? { v } : tipe === 'b' ? { v: v === '1' ? 'Ya' : 'Tidak' } : { v, angka: true }
      }
      if (isi.some((q) => q?.v.trim())) rows.push({ no, sel: isi })
    }
    out.push({ nama: atr(s[1], 'name') ?? '', baris: rows, d1904 })
  }
  return out
}

export async function bacaBerkas(nama: string, b: Uint8Array): Promise<LembarBaca[]> {
  if (b[0] === 0x50 && b[1] === 0x4b) return bacaXlsx(b)
  if (b[0] === 0xd0 && b[1] === 0xcf) throw new Error('Format .xls lama atau berkas bersandi tidak didukung. Simpan sebagai Excel Workbook (.xlsx) tanpa sandi.')
  if (!/\.(csv|txt)$/i.test(nama)) throw new Error('Jenis berkas tidak didukung. Gunakan .xlsx atau .csv.')
  return [{ nama, baris: parseCsv(new TextDecoder().decode(b)).map((r, i) => ({ no: i + 1, sel: r.map((v) => ({ v })) })) }]
}

// ---------- Pencocokan ----------
export interface BarisHasil {
  no: number
  nama: string
  aksi: 'baru' | 'ubah' | 'sama' | 'galat'
  /** Perlu dilihat dahulu: tidak dicentang secara bawaan */
  ragu?: boolean
  dok?: Dok
  kelasId?: string | null
  beda: { l: string; lama: string; baru: string }[]
  catatan: string[]
}
export interface HasilBaca { baris: BarisHasil[]; dikenal: string[]; asing: string[] }

const rapat = (s: string) => s.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]/gu, '')
const BLN = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des']
const BLN_EN: Record<string, number> = { may: 5, aug: 8, oct: 10, dec: 12, agt: 8, ags: 8, nop: 11 }

export function bacaTanggal(s: SelBaca, d1904 = false): string | undefined {
  const v = s.v.trim()
  if (s.angka) {
    const n = Math.floor(Number(v)) + (d1904 ? 1462 : 0)
    return n > 60 && n < 80000 ? new Date((n - 25569) * 864e5).toISOString().slice(0, 10) : undefined
  }
  let y = 0, m = 0, d = 0
  let c = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ].*)?$/.exec(v)
  if (c) [y, m, d] = [+c[1], +c[2], +c[3]]
  else if ((c = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4})$/.exec(v))) [d, m, y] = [+c[1], +c[2], +c[3]]
  else if ((c = /^(\d{1,2})[-/. ]+([a-z]+)[-/., ]+(\d{4})$/i.exec(v))) { const b = c[2].slice(0, 3).toLowerCase(); [d, m, y] = [+c[1], BLN.indexOf(b) + 1 || BLN_EN[b] || 0, +c[3]] }
  const t = new Date(y, m - 1, d)
  return y >= 1900 && t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d ? isoDate(t) : undefined
}

/** Nilai sel → nilai dokumen. Melempar pesan bila tidak sah. */
function olah(c: Kolom, s: SelBaca, a: Acuan, d1904?: boolean): Nilai {
  const v = s.v.trim()
  if (c.t === 'tgl') { const t = bacaTanggal(s, d1904); if (!t) throw `tanggal "${v}" tidak dikenal, gunakan hari/bulan/tahun`; return t }
  if (c.t === 'angka') {
    const n = Number(s.angka ? v : v.replace(',', '.'))
    if (!Number.isFinite(n) || n < 0) throw `"${v}" bukan angka`
    return n
  }
  if (c.t === 'nomor') {
    let x = v
    if (s.angka) {
      x = Number.isInteger(Number(v)) ? Number(v).toFixed(0) : v
      if (x.length > 15) throw 'angka lebih dari 15 digit sudah berubah di Excel, ketik ulang di sel berformat teks'
      if (c.k === 'nisn') x = x.padStart(10, '0')
      if (/telepon/i.test(c.k) && x.startsWith('8')) x = `0${x}`
    }
    if (c.n) {
      x = x.replace(/[\s.'-]/g, '')
      if (!/^\d+$/.test(x) || x.length !== c.n) throw `"${v}" harus ${c.n} digit angka`
    }
    return x
  }
  if (c.k === '_mapel') return v.split(/[,;]/).map((x) => x.trim()).filter(Boolean).map((x) => { const m = a.mapel.find((y) => rapat(y.kode) === rapat(x)); if (!m) throw `kode mapel "${x}" tidak ada`; return m.id })
  if (c.k === '_kelas') { const r = rombelAktif(a).find((x) => rapat(x.nama) === rapat(v)); if (!r) throw `kelas "${v}" belum ada pada tahun ajaran ${a.tahunAjaran}`; return r.id }
  if (c.opsi) {
    const o = c.opsi.find((x) => rapat(x) === rapat(v)) ?? (c.k === 'jk' ? { lakilaki: 'L', pria: 'L', perempuan: 'P', wanita: 'P' }[rapat(v)] : undefined)
    if (o) return PETA[c.k] ? PETA[c.k].find((x) => x[0] === o)![1] as Nilai : o
    if (c.t === 'pilih') throw `"${v}" tidak ada dalam pilihan (${c.opsi.join(', ')})`
  }
  if (c.k === 'email' && !emailSah(v)) throw `"${v}" bukan alamat email yang benar`
  return s.angka && Number.isInteger(Number(v)) ? Number(v).toFixed(0) : v
}

const cocokKepala = (jenis: JenisData, sel: SelBaca[]) => {
  const peta = new Map<number, Kolom | 'id'>()
  const pakai = new Set<string>()
  sel.forEach((s, i) => {
    const n = rapat(s?.v ?? '')
    if (!n) return
    if (n === rapat(KOLOM_ID) || n === rapat('Kode SIMAS')) { peta.set(i, 'id'); return }
    const c = KOLOM[jenis].find((k) => [k.l, ...(k.alias ?? [])].some((x) => rapat(x) === n))
    if (c && !pakai.has(c.k)) { peta.set(i, c); pakai.add(c.k) }
  })
  return { peta, ok: pakai.has('nama') }
}

const kosong = (jenis: JenisData): Dok => jenis === 'siswa'
  ? { id: uid(), noInduk: '', nama: '', jk: 'L', jenjang: 'SD', status: 'Aktif', kewarganegaraan: 'WNI', ayah: {}, ibu: {}, wali: {} }
  : { id: uid(), nama: '', jenis: 'Guru', jk: 'L', aktif: true }

export function cocokkan(jenis: JenisData, lembar: LembarBaca[], a: Acuan): HasilBaca {
  const cari = (j: JenisData) => {
    let best: { l: LembarBaca; i: number; peta: Map<number, Kolom | 'id'> } | undefined
    for (const l of lembar) l.baris.slice(0, 15).forEach((r, i) => { const h = cocokKepala(j, r.sel); if (h.ok && h.peta.size >= 2 && h.peta.size > (best?.peta.size ?? 0)) best = { l, i, peta: h.peta } })
    return best
  }
  const h = cari(jenis)
  const lain = cari(jenis === 'siswa' ? 'pegawai' : 'siswa')
  if (lain && lain.peta.size > (h?.peta.size ?? 0)) throw new Error(jenis === 'siswa' ? 'Ini berkas guru/karyawan. Unggah di menu Guru & Pegawai.' : 'Ini berkas peserta didik. Unggah di menu Peserta Didik.')
  if (!h) throw new Error('Judul kolom tidak dikenal. Unduh template terlebih dahulu, lalu salin data Anda ke template itu.')

  const koleksi: Dok[] = jenis === 'siswa' ? a.siswa : a.pegawai
  const kunci = jenis === 'siswa' ? ['nik', 'nisn', 'noInduk'] : ['nik', 'nip', 'nuptk']
  const labelKunci = (k: string) => KOLOM[jenis].find((c) => c.k === k)!.l
  const asing = h.l.baris[h.i].sel.flatMap((s, i) => (s?.v.trim() && !h.peta.has(i) ? [s.v.trim()] : []))
  const sudah = new Map<string, number>() // id atau kunci → nomor baris
  const out: BarisHasil[] = []
  for (const r of h.l.baris.slice(h.i + 1)) {
    const catatan: string[] = []
    const isi = new Map<Kolom, Nilai>()
    let id = ''
    for (const [i, c] of h.peta) {
      const s = r.sel[i]
      if (!s?.v.trim()) continue
      if (c === 'id') { id = s.v.trim(); continue }
      if (s.v.trim() === HAPUS) {
        if (c.wajib || c.k === '_kelas' || c.k === 'status' || c.k === 'aktif') catatan.push(`${c.l}: tidak dapat dihapus`)
        else isi.set(c, c.k === '_mapel' ? [] : c.k === 'noInduk' ? '' : undefined)
        continue
      }
      if (/^[-–]$/.test(s.v.trim())) continue
      try { isi.set(c, olah(c, s, a, h.l.d1904)) } catch (e) { if (typeof e !== 'string') throw e; catatan.push(`${c.l}: ${e}`) }
    }
    const nil = (k: string) => [...isi].find(([c]) => c.k === k)?.[1]
    const nama = String(nil('nama') ?? '')
    if (!id && !isi.size && !catatan.length) continue

    let ada = id ? koleksi.find((d) => d.id === id) : undefined
    let ragu = false
    if (id && !ada) catatan.push(`${KOLOM_ID} tidak ditemukan, dicocokkan dengan nomor identitas`)
    if (!ada) for (const k of kunci) {
      const v = nil(k)
      ada = v ? koleksi.find((d) => ambil(d, k) === v) : undefined
      if (ada) {
        if (nama && rapat(nama) !== rapat(ada.nama)) { ragu = true; catatan.push(`${labelKunci(k)} milik ${ada.nama}. Centang bila memang orang yang sama`) }
        break
      }
    }
    if (!ada && nama) {
      const senama = koleksi.filter((d) => rapat(d.nama) === rapat(nama))
      const lahir = nil('tanggalLahir')
      ada = lahir ? senama.find((d) => d.tanggalLahir === lahir) : undefined
      if (!ada && senama.length) { ragu = true; catatan.push('Nama sudah ada, tetapi nomor identitas dan tanggal lahirnya tidak cocok. Centang untuk menambah sebagai orang baru') }
    }

    const namaTampil = nama || ada?.nama || '(tanpa nama)'
    const galat = (t: string) => out.push({ no: r.no, nama: namaTampil, aksi: 'galat', beda: [], catatan: [t, ...catatan] })
    if (!ada) {
      const kurang = KOLOM[jenis].filter((c) => c.wajib && (isi.get(c) === undefined || isi.get(c) === ''))
      if (kurang.length) { galat(`Belum dapat disimpan, lengkapi: ${kurang.map((c) => c.l).join(', ')}`); continue }
    }
    // Baris ganda di berkas yang sama
    const tanda = [ada && `#${ada.id}`, ...kunci.map((k) => nil(k) && `${k}:${nil(k)}`), !ada && `n:${rapat(nama)}|${nil('tanggalLahir') ?? ''}`].filter(Boolean) as string[]
    const ganda = tanda.map((t) => sudah.get(t)).find(Boolean)
    if (ganda) { galat(`Data yang sama sudah ada di baris ${ganda}`); continue }
    tanda.forEach((t) => sudah.set(t, r.no))

    let dok = ada ?? kosong(jenis)
    let kelasId: string | undefined
    const beda: BarisHasil['beda'] = []
    for (const [c, v] of isi) {
      if (kunci.includes(c.k) && v) {
        const milik = koleksi.find((d) => d.id !== dok.id && ambil(d, c.k) === v)
        if (milik) { catatan.push(`${c.l}: sudah dipakai ${milik.nama}, dilewati`); continue }
      }
      const lama = ada ? nilaiSaatIni(a, ada, c) : undefined
      if (c.k === '_kelas') {
        if (ada && kelasDari(a, ada.id)?.id === v) continue
        kelasId = v as string
        beda.push({ l: c.l, lama: tampil(c, lama), baru: a.rombel.find((x) => x.id === v)!.nama })
      } else if (c.k === '_mapel') {
        const ids = v as string[], dulu = (ada as Pegawai | undefined)?.mapelIds ?? []
        if (ids.length === dulu.length && ids.every((x) => dulu.includes(x))) continue
        dok = pasang(dok, 'mapelIds', ids)
        beda.push({ l: c.l, lama: tampil(c, lama), baru: ids.map((x) => a.mapel.find((m) => m.id === x)!.kode).join(', ') })
      } else {
        const samaTulisan = c.t === 'saran' && !!v && !!lama && rapat(String(v)) === rapat(String(lama)) // beda huruf besar saja
        if (samaTulisan || (v ?? '') === (lama ?? '') || (c.k === 'pesertaKln' && !v && !lama)) continue
        dok = pasang(dok, c.k, v)
        beda.push({ l: c.l, lama: tampil(c, lama), baru: tampil(c, v) })
      }
    }
    const n = bacaNik(dok.nik, jenis === 'pegawai' ? 17 : 0)
    if (n && beda.length && ((dok.tanggalLahir && n.tanggalLahir !== dok.tanggalLahir) || n.jk !== dok.jk)) catatan.push(`NIK menunjukkan lahir ${fmtTanggal(n.tanggalLahir)}, ${n.jk === 'L' ? 'laki-laki' : 'perempuan'}. Periksa kembali`)
    out.push({ no: r.no, nama: namaTampil, aksi: ada ? (beda.length ? 'ubah' : 'sama') : 'baru', ragu: ragu || undefined, dok, kelasId, beda, catatan })
  }
  if (!out.length) throw new Error('Tidak ada baris data di berkas ini. Isi data mulai baris 5 pada lembar data.')
  return { baris: out, dikenal: [...h.peta.values()].flatMap((c) => (c === 'id' ? [] : [c.l])), asing }
}

/** Rombel yang berubah setelah siswa dipindahkan. Hanya kelas utama lama yang ditinggalkan. */
export function rombelBaru(a: Acuan, baris: BarisHasil[]): Rombel[] {
  const ubah = new Map<string, Rombel>()
  const baca = (id: string) => ubah.get(id) ?? a.rombel.find((r) => r.id === id)!
  for (const b of baris) {
    if (!b.kelasId || !b.dok) continue
    const id = b.dok.id, lama = kelasDari(a, id)
    if (lama) ubah.set(lama.id, { ...baca(lama.id), siswaIds: baca(lama.id).siswaIds.filter((x) => x !== id) })
    const r = baca(b.kelasId)
    if (!r.siswaIds.includes(id)) ubah.set(r.id, { ...r, siswaIds: [...r.siswaIds, id] })
  }
  return [...ubah.values()]
}
