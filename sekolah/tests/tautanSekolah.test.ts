import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { createHash } from 'node:crypto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { aktifkanAkses, bacaJawaban, cariBerkas, daftar, gantiAkses, pangkas, rapikanTautan, tautanSah, timpa, unduh, unggah } from '../src/cloud'
import type { CloudSetting } from '../src/types'

// Code.gs yang asli dijalankan dengan Drive tiruan; fetch diteruskan ke doPost, google.script.run ke simasApi.
const iter = <T,>(a: T[]) => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] } }
let x: any, terkirim: string[]
beforeEach(() => {
  const props = new Map<string, string>(), berkas: any[] = []; let n = 0
  const folder: any = { getId: () => 'F', createFile: (b: any) => berkas.push(mk(b.nama, b.isi, folder)), getFilesByName: (q: string) => iter(berkas.filter((f) => f.getName() === q && f.induk === folder)), getFiles: () => iter(berkas.filter((f) => f.induk === folder)) }
  const mk = (nama: string, isi: Buffer, induk: any) => { const f: any = { induk, isi, id: 'id' + n++, getId: () => f.id, getName: () => nama, getSize: () => f.isi.length, getLastUpdated: () => new Date(1e12 + n++), setContent: (t: string) => { f.isi = Buffer.from(t) }, getParents: () => iter([induk]), getBlob: () => ({ getDataAsString: () => f.isi.toString('utf8') }), setTrashed: () => berkas.splice(berkas.indexOf(f), 1) }; return f }
  berkas.push(mk('gaji.json', Buffer.from('rahasia'), { getId: () => 'LAIN' }))
  const p = { getProperty: (k: string) => props.get(k) ?? null, setProperty: (k: string, v: string) => props.set(k, v), deleteProperty: (k: string) => props.delete(k) }
  x = vm.createContext({
    PropertiesService: { getScriptProperties: () => p, getUserProperties: () => p },
    Utilities: { DigestAlgorithm: {}, computeDigest: (_: unknown, t: string) => createHash('sha256').update(t).digest(), base64Encode: (b: Buffer) => b.toString('base64'), base64Decode: (b: string) => Buffer.from(b, 'base64'), newBlob: (isi: Buffer, _m: string, nama: string) => ({ isi, nama, getDataAsString: () => isi.toString('utf8') }) },
    ContentService: { MimeType: {}, createTextOutput: (t: string) => ({ t, setMimeType() { return this } }) },
    DriveApp: { getFoldersByName: () => iter([folder]), getFileById: (id: string) => berkas.find((f) => f.id === id) },
  })
  vm.runInContext(readFileSync('appsscript/Code.gs', 'utf8'), x)
  terkirim = []
  vi.stubGlobal('fetch', async (_: string, o: { body: string }) => { terkirim.push(o.body); return { status: 200, text: async () => x.doPost({ postData: { contents: o.body } }).t } })
})
afterEach(() => vi.unstubAllGlobals())
const SANDI = 'sandi-sekolah-1', N = 'sinkron-simas.simas.json'
const c = (sandiOto = SANDI): CloudSetting => ({ tujuan: 'hub', hub: 'https://script.google.com/macros/s/AK/exec', sandiOto, otomatis: 'mati', simpanTerbaru: 10 })

it('perangkat utama mengaktifkan, perangkat lain membaca dan menulis dengan sandi yang sama', async () => {
  expect(tautanSah(c().hub)).toBe(true)
  expect(rapikanTautan('Ini tautannya: https://script.google.com/macros/s/AK/exec#abc terima kasih')).toBe(c().hub)
  expect(tautanSah('https://script.google.com/macros/s/AK/dev')).toBe(false)
  await expect(cariBerkas(c(), N)).rejects.toThrow('belum aktif')
  await aktifkanAkses(c())
  await timpa(c(), N, '{"a":1}', 'application/json')
  await timpa(c(), N, '{"a":"Ibu Siti – ✓"}', 'application/json')
  const b = await daftar(c())
  expect(b.length).toBe(1)
  expect(await unduh(c(), b[0])).toBe('{"a":"Ibu Siti – ✓"}')
  expect(await unggah(c(), 'a.xlsx', 'x', 'x')).toContain('Drive sekolah')
  expect(terkirim.join()).not.toContain(SANDI)
})
it('halaman web memakai penyimpanan dan kunci yang sama', async () => {
  await aktifkanAkses(c()); await timpa(c(), N, '{}', 'application/json')
  const jalan = (ok?: any, gagal?: any): any => ({ withSuccessHandler: (f: any) => jalan(f, gagal), withFailureHandler: (f: any) => jalan(ok, f), simasApi: (m: object) => { try { ok(x.simasApi(m)) } catch (e) { gagal(e) } } })
  vi.stubGlobal('google', { script: { run: jalan() } })
  expect((await cariBerkas({ ...c(), tujuan: 'appsscript' }, N))?.nama).toBe(N)
  await expect(cariBerkas({ ...c('sandi-yang-lain'), tujuan: 'appsscript' }, N)).rejects.toThrow('tidak cocok')
})
it('menolak sandi salah, fungsi lain, berkas di luar folder, dan perebutan kunci', async () => {
  await aktifkanAkses(c())
  await expect(cariBerkas(c('sandi-yang-lain'), N)).rejects.toThrow('tidak cocok')
  await expect(aktifkanAkses(c('sandi-yang-lain'))).rejects.toThrow('tidak cocok')
  await expect(cariBerkas(c('pendek'), N)).rejects.toThrow('min. 12')
  const kunci = JSON.parse(terkirim[0]).kunci, api = (m: object) => () => x.simasApi(m)
  expect(api({ fn: 'simasDaftar' })).toThrow('Kunci')
  expect(api({ kunci, fn: 'resetKunci_' })).toThrow('tidak dikenal')
  expect(api({ kunci, fn: 'simasUnduh', args: ['id0'] })).toThrow('bukan bagian')
  // google.script.run hanya bisa memanggil fungsi tanpa garis bawah di akhir namanya.
  expect(Object.keys(x).filter((k) => typeof x[k] === 'function' && !k.endsWith('_')).sort()).toEqual(['doGet', 'doPost', 'simasApi', 'simasWilayah'])
})
it('cadangan harian lama dipangkas tanpa menyentuh data bersama', async () => {
  await aktifkanAkses(c()); await timpa(c(), N, '{}', 'application/json')
  for (const t of ['21', '23', '22', '20']) await timpa(c(), `simas-cadangan-2026-12-${t}.simas.json`, '{}', 'application/json')
  await pangkas({ ...c(), simpanTerbaru: 2 })
  expect((await daftar(c())).map((b) => b.nama).sort()).toEqual(['simas-cadangan-2026-12-22.simas.json', 'simas-cadangan-2026-12-23.simas.json', N])
  const kunci = JSON.parse(terkirim[0]).kunci
  expect(() => x.simasApi({ kunci, fn: 'simasPangkas', args: ['', 1] })).toThrow('tidak valid')
  expect(() => x.simasApi({ kunci, fn: 'simasPangkas', args: ['simas-cadangan-', 0] })).toThrow('tidak valid')
})
it('ganti kata sandi memindahkan akses ke sandi baru', async () => {
  await aktifkanAkses(c()); await gantiAkses(c(), c('sandi-sekolah-2'))
  expect(await cariBerkas(c('sandi-sekolah-2'), N)).toBeUndefined()
  await expect(cariBerkas(c(), N)).rejects.toThrow('tidak cocok')
})
it('halaman kesalahan Google menjadi petunjuk perbaikan', () => {
  expect(() => bacaJawaban(200, '<title>Error</title>Script function not found: doPost')).toThrow('Code.gs')
  expect(() => bacaJawaban(200, '<a href="https://accounts.google.com/ServiceLogin">')).toThrow('Siapa saja')
  expect(() => bacaJawaban(401, '')).toThrow('Siapa saja')
  expect(() => bacaJawaban(404, '<html>')).toThrow('/exec')
  expect(bacaJawaban(200, '{"hasil":null}')).toBeNull()
})
