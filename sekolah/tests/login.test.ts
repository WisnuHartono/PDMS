import { expect, it } from 'vitest'
import { waktuDari } from '../src/pages/LoginSuasana'
it('salam login mengikuti jam', () => {
  expect([0, 4, 5, 10, 11, 14, 15, 17, 18, 23].map(waktuDari)).toEqual(['malam', 'malam', 'pagi', 'pagi', 'siang', 'siang', 'sore', 'sore', 'malam', 'malam'])
})
