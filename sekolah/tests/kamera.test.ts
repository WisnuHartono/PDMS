import { expect, it } from 'vitest'
import { pesanKamera } from '../src/inventaris'
it('pesan kamera menunjuk tempat memperbaikinya', () => {
  expect(pesanKamera({ name: 'NotAllowedError', message: 'Permission denied by system' })).toMatch(/Windows/)
  expect(pesanKamera({ name: 'NotAllowedError', message: 'Permission denied' })).toMatch(/browser/)
  expect(pesanKamera({ name: 'X', message: 'lain' })).toContain('lain')
})
