import { afterEach, describe, expect, it } from 'vitest'
import { adaAppsScript, cariBerkas, daftar, timpa, unduh } from '../src/cloud'
import type { CloudSetting } from '../src/types'

// Tiruan google.script.run + Code.gs lama (belum punya simasApi): berkas disimpan di Map.
function pasangGas() {
  const berkas = new Map<string, { id: string; nama: string; teks: string; waktu: string }>()
  const fn: Record<string, (...a: any[]) => unknown> = {
    simasTimpa: (n: string, b64: string) => { berkas.set(n, { id: 'id-' + n, nama: n, teks: Buffer.from(b64, 'base64').toString('utf8'), waktu: new Date().toISOString() }); return true },
    simasCari: (n: string) => { const f = berkas.get(n); return f ? { id: f.id, nama: f.nama, waktu: f.waktu } : null },
    simasDaftar: () => [...berkas.values()].map((f) => ({ id: f.id, nama: f.nama, waktu: f.waktu })),
    simasUnduh: (id: string) => [...berkas.values()].find((f) => f.id === id)!.teks,
  }
  const mk = (ok?: (r: unknown) => void, gagal?: (e: { message: string }) => void): any => new Proxy({}, {
    get: (_t, k: string) => {
      if (k === 'withSuccessHandler') return (f: (r: unknown) => void) => mk(f, gagal)
      if (k === 'withFailureHandler') return (f: (e: { message: string }) => void) => mk(ok, f)
      if (!fn[k]) return undefined
      return (...a: unknown[]) => { try { ok?.(fn[k](...a)) } catch (e) { gagal?.({ message: (e as Error).message }) } }
    },
  })
  ;(globalThis as any).google = { script: { run: mk() } }
}
afterEach(() => { delete (globalThis as any).google })

const c: CloudSetting = { tujuan: 'appsscript', otomatis: 'mati', simpanTerbaru: 10 }

describe('transport Apps Script', () => {
  it('tidak aktif di luar Apps Script', () => { expect(adaAppsScript()).toBe(false) })
  it('timpa, cari, daftar, unduh bolak-balik (teks Unicode utuh)', async () => {
    pasangGas()
    expect(adaAppsScript()).toBe(true)
    await timpa(c, 'sinkron-simas.simas.json', '{"a":"Ibu Siti – Rapor ✓"}', 'application/json')
    expect((await cariBerkas(c, 'sinkron-simas.simas.json'))?.nama).toBe('sinkron-simas.simas.json')
    expect(await cariBerkas(c, 'tidak-ada.simas.json')).toBeUndefined()
    const [b] = await daftar(c)
    expect(await unduh(c, b)).toBe('{"a":"Ibu Siti – Rapor ✓"}')
  })
})
