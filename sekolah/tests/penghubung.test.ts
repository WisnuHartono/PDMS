import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cariBerkas, daftar, hubSah, timpa, unduh, unggah } from '../src/cloud'
import type { CloudSetting } from '../src/types'

// Penghubung.gs yang asli dijalankan dengan Drive tiruan; fetch diteruskan ke doPost.
const iter = <T,>(a: T[]) => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] } }
let url: string, post: (isi: object) => any
const KODE_SALAH = 'x'.repeat(64)
beforeEach(() => {
  const props = new Map<string, string>(), berkas: any[] = []; let n = 0, log = ''
  const folder: any = { getId: () => 'F', createFile: (b: any) => berkas.push(mk(b.nama, b.isi, folder)), getFilesByName: (x: string) => iter(berkas.filter((f) => f.getName() === x && f.induk === folder)), getFiles: () => iter(berkas.filter((f) => f.induk === folder)) }
  const mk = (nama: string, isi: Buffer, induk: any) => { const f: any = { induk, isi, getId: () => f.id, id: 'id' + n++, getName: () => nama, getSize: () => f.isi.length, getLastUpdated: () => new Date(1e12 + n++), setContent: (t: string) => { f.isi = Buffer.from(t) }, getParents: () => iter([induk]), getBlob: () => ({ getDataAsString: () => f.isi.toString('utf8') }), setTrashed: () => berkas.splice(berkas.indexOf(f), 1) }; return f }
  berkas.push(mk('gaji.json', Buffer.from('rahasia'), { getId: () => 'LAIN' }))
  const x: any = vm.createContext({
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k: string) => props.get(k) ?? null, setProperty: (k: string, v: string) => props.set(k, v), deleteProperty: (k: string) => props.delete(k) }) },
    Utilities: { getUuid: () => crypto.randomUUID(), base64Decode: (b: string) => Buffer.from(b, 'base64'), newBlob: (isi: Buffer, _m: string, nama: string) => ({ isi, nama, getDataAsString: () => isi.toString('utf8') }) },
    Logger: { log: (t: string) => { log = t } }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'j' }, createTextOutput: (t: string) => ({ t, setMimeType() { return this } }) },
    DriveApp: { getFoldersByName: () => iter([folder]), getFileById: (id: string) => berkas.find((f) => f.id === id) },
  })
  vm.runInContext(readFileSync('appsscript/penghubung/Penghubung.gs', 'utf8'), x)
  x.lihatKode()
  url = 'https://script.google.com/macros/s/AK/exec' + log.split('\n')[1]
  post = (isi) => JSON.parse(x.doPost({ postData: { contents: JSON.stringify(isi) } }).t)
  vi.stubGlobal('fetch', async (u: string, o: { body: string }) => { expect(u).not.toContain('#'); return { json: async () => post(JSON.parse(o.body)) } })
})
afterEach(() => vi.unstubAllGlobals())
const c = (hub = url): CloudSetting => ({ tujuan: 'hub', hub, otomatis: 'mati', simpanTerbaru: 10 })
const N = 'sinkron-simas.simas.json'

it('timpa, cari, daftar, unduh lewat penghubung', async () => {
  expect(hubSah(url)).toBe(true)
  expect(await cariBerkas(c(), N)).toBeUndefined()
  await timpa(c(), N, '{"a":1}', 'application/json')
  await timpa(c(), N, '{"a":"Ibu Siti – ✓"}', 'application/json')
  const b = await daftar(c())
  expect(b.length).toBe(1)
  expect(await unduh(c(), b[0])).toBe('{"a":"Ibu Siti – ✓"}')
  expect(await unggah(c(), 'a.xlsx', 'x', 'x')).toContain('Drive sekolah')
})
it('menolak kode salah, fungsi lain, dan berkas di luar folder', async () => {
  await expect(cariBerkas(c(url.split('#')[0] + '#' + KODE_SALAH), N)).rejects.toThrow('Kode sambungan salah')
  await expect(cariBerkas(c(url.split('#')[0]), N)).rejects.toThrow('belum lengkap')
  const kode = url.split('#')[1]
  expect(post({ fn: 'simasDaftar' }).galat).toContain('Kode')
  expect(post({ kode, fn: 'constructor' }).galat).toContain('tidak dikenal')
  expect(post({ kode, fn: 'gantiKode' }).galat).toContain('tidak dikenal')
  expect(post({ kode, fn: 'simasUnduh', args: ['id0'] }).galat).toContain('bukan bagian')
  expect(post({ kode, fn: 'simasTimpa', args: ['../x.js', '', 'a'] }).galat).toContain('tidak valid')
})
