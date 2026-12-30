import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { _setDbName, buatAkun, daftarAkun, eksporAkun, gabungAkun, hapusAkun, masuk, pasangAwal, selesaiGabung, pasangDariPaket, ubahAkun } from '../src/security/akun'

const S = 'qZ7#vLm9$Xr2@Tp8wN'
describe('akun bersama', () => {
  it('perangkat baru menerima akun, lalu perubahan dan penghapusan ikut tersebar', async () => {
    _setDbName('perangkat-1')
    const { sesi } = await pasangAwal({ username: 'kepala', nama: 'Kepala', password: S })
    await buatAkun(sesi, { username: 'guru1', nama: 'Guru Satu', peranId: 'guru', sandiSementara: 'Kd4!pTz8&nQw6' })
    const paket = await eksporAkun()

    _setDbName('perangkat-2')
    await pasangDariPaket(paket); await selesaiGabung()
    expect((await daftarAkun()).map((a) => a.username).sort()).toEqual(['guru1', 'kepala'])
    const m = await masuk('kepala', S)
    expect(m.ok).toBe(true)
    const s2 = (m as { sesi: typeof sesi }).sesi
    await new Promise((r) => setTimeout(r, 5))
    await ubahAkun(s2, (await daftarAkun()).find((a) => a.username === 'guru1')!, { nama: 'Guru Baru' })
    const paket2 = await eksporAkun()

    _setDbName('perangkat-1')
    await gabungAkun(paket2)
    const g = (await daftarAkun()).find((a) => a.username === 'guru1')!
    expect(g.nama).toBe('Guru Baru')
    await new Promise((r) => setTimeout(r, 5))
    await hapusAkun(sesi, g)
    const paket3 = await eksporAkun()

    _setDbName('perangkat-2')
    await gabungAkun(paket3)
    expect((await daftarAkun()).map((a) => a.username)).toEqual(['kepala'])
    expect(await gabungAkun(paket3)).toBe(false)
  })
})
