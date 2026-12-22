import { describe, expect, it } from 'vitest'
import { FRASA_KAKU, haluskanTp, sebutNama } from '../src/bahasaRapor'
import * as mapel from '../src/bankMapel'
import * as paud from '../src/narasiPaud'
import * as wali from '../src/catatanWali'
import { NAMA_TINGKAT, setBankSekolah, susunDeskripsi } from '../src/deskripsiRapor'
import { fotoDari, rasioFoto, simpanFoto } from '../src/fotoKegiatan'
import type { Arsip } from '../src/types'

const semua = (x: unknown): string[] => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(semua) : x && typeof x === 'object' ? Object.values(x).flatMap(semua) : [])
const { UMUM, UMUM_FASE, KUAT, LEMAH, PADU, SARAN, SAS_NAIK, SAS_TURUN, SAS_SEJALAN, TREN_NAIK, TREN_TURUN } = mapel
const BANK = semua([UMUM, UMUM_FASE, KUAT, LEMAH, PADU, SARAN, SAS_NAIK, SAS_TURUN, SAS_SEJALAN, TREN_NAIK, TREN_TURUN, paud.PEMBUKA, paud.PERILAKU, paud.PENUTUP, wali.PEMBUKA_WALI, wali.PENUTUP_WALI, wali.PAUD_WALI])
const NAMA = ['Raka', 'Sari', 'Bima', 'Dewi', 'Tio', 'Lala', 'Made', 'Ucok', 'Nur', 'Yosef']
const JENJANG = ['SD', 'SMP', 'SMA', 'SMK', 'PKBM'], MAPEL = ['Matematika', 'Bahasa Indonesia', 'IPAS', 'Informatika', 'Seni Rupa', 'PJOK', 'Dasar Kejuruan']

describe('bank narasi rapor', () => {
  it('bebas ungkapan kaku, tanda pisah, kalimat kembar, dan kalimat terlalu panjang', () => {
    expect(BANK.length).toBeGreaterThan(600)
    for (const k of BANK) {
      expect(k).not.toMatch(/[—–]|\s-\s| {2}/)
      for (const f of FRASA_KAKU) expect(k.toLowerCase()).not.toContain(f)
      expect(k, k).toMatch(/^[A-Z{].*[.]$/)
      expect(k.split(/\s+/).length, k).toBeLessThanOrEqual(20)
    }
    expect(BANK.filter((k, i) => BANK.indexOf(k) !== i)).toEqual([])
  })
  it('setiap jenjang, mapel, dan tingkat menghasilkan teks utuh yang berbeda antar murid', () => {
    for (const jenjang of JENJANG) for (const m of MAPEL) for (const v of [[96, 98, 94], [86, 88, 80], [76, 78, 75], [70, 78, 66], [50, 55, 60]]) {
      const teks = NAMA.map((nama) => susunDeskripsi({ nama, mapel: m, jenjang, kkm: 75, akhir: v[0] + 1, tp: v.map((x, i) => ({ t: ['Peserta didik mampu menjelaskan materi pertama.', 'Menyusun laporan', 'Pancasila sebagai dasar negara'][i], v: x })) }))
      expect(new Set(teks).size, `${jenjang} ${m}`).toBeGreaterThanOrEqual(9)
      teks.forEach((t, i) => {
        expect(t).not.toMatch(/[{}]|undefined|\.\.| {2}|peserta didik mampu/i)
        expect(t).toContain(NAMA[i])
        expect(t).not.toMatch(new RegExp(`(^|\\. )${NAMA[i]}[^.]*\\. ${NAMA[i]}`))
      })
    }
  })
  it('kalimat sekolah didahulukan sesuai jenjang, kelompok mapel, dan tingkat', () => {
    const a = (data: Record<string, string>) => ({ id: data.teks, register: 'bank-deskripsi', data }) as unknown as Arsip
    setBankSekolah([a({ jenjang: 'SMK', rumpun: mapel.NAMA_RUMPUN.kejuruan, bagian: 'Saran', tingkat: NAMA_TINGKAT[5], teks: 'Ajak {nama} magang' })])
    const m = { nama: 'Raka', mapel: 'Dasar Kejuruan', kkm: 75, tp: [{ t: 'Mengelas', v: 98 }] }
    expect(susunDeskripsi({ ...m, jenjang: 'SMK' })).toContain('Ajak Raka magang.')
    expect(susunDeskripsi({ ...m, jenjang: 'SMA' })).not.toContain('magang')
    setBankSekolah([])
  })
  it('narasi PAUD memakai kalimat sesuai usia dan tidak mengulang kalimat', () => {
    for (const m of ['Nilai Agama', 'Jati Diri', 'Dasar Literasi', 'Kokurikuler']) for (const capaian of ['BB', 'MB', 'BSH', 'BSB'] as const) for (const usia of ['2-3 tahun', '5-6 tahun', undefined]) for (const nama of NAMA) {
      const t = paud.buatNarasi({ nama, namaMapel: m, capaian, usia, tujuan: nama < 'M' ? ['Anak mampu mengenal bentuk.'] : [] })
      expect(t).toContain(nama); expect(t).not.toMatch(/[{}]|undefined/)
      const k = t.split('. '); expect(new Set(k).size).toBe(k.length)
    }
    const kecil = NAMA.map((nama) => paud.buatNarasi({ nama, namaMapel: 'Dasar Literasi', capaian: 'BSB', usia: '2-3 tahun' })).join()
    expect(kecil).not.toMatch(/membaca beberapa kata|menjumlahkan/)
  })
  it('catatan wali hanya menyebut hal yang ada datanya', () => {
    const d = { nama: 'Raka', jenjang: 'SMP', benih: 'x', mapel: [{ nama: 'Matematika', nilai: 60, kkm: 75 }, { nama: 'IPA', nilai: 90, kkm: 75 }], hadir: { sakit: 0, izin: 0, alpa: 0 } }
    for (let variasi = 0; variasi < 12; variasi++) {
      const t = wali.buatCatatanWali({ ...d, variasi })
      expect(t).toMatch(/Matematika/); expect(t).toMatch(/IPA/); expect(t).not.toMatch(/hadir|tanpa keterangan|[{}]/i)
      expect(wali.buatCatatanWali({ ...d, variasi, hadir: { ...d.hadir, alpa: 4 } })).toMatch(/4 hari tanpa keterangan/)
    }
    expect(wali.buatCatatanWali({ ...d, mapel: [] })).toBe('')
    expect(wali.buatCatatanWali({ ...d, jenjang: 'TK', mapel: [], capaian: [{ nama: 'Jati Diri', kode: 'BSH' }] })).toMatch(/Jati Diri/)
  })
  it('TP dirapikan dan nama tidak diulang berturut-turut', () => {
    expect(haluskanTp('1.2 Peserta didik mampu menjelaskan daur air.')).toBe('menjelaskan daur air')
    expect(haluskanTp('Pancasila sebagai dasar negara')).toBe('Pancasila sebagai dasar negara')
    expect(haluskanTp('Anak usia dini')).toBe('anak usia dini')
    expect(sebutNama('{nama} baik. {nama} rajin. {nama} tekun.', 'Raka')).toBe('Raka baik. Ia rajin. Raka tekun.')
  })
})

describe('foto kegiatan rapor', () => {
  it('menyimpan paling banyak empat foto tanpa celah dan membaca foto lama', () => {
    expect(fotoDari({ foto: 'a' })).toEqual(['a'])
    expect(fotoDari(simpanFoto(['a', 'b', 'c', 'd', 'e']))).toEqual(['a', 'b', 'c', 'd'])
    expect(simpanFoto(['b'])).toEqual({ foto: 'b', foto2: undefined, foto3: undefined, foto4: undefined })
  })
  it('membaca perbandingan ukuran PNG dan memakai 4:3 bila tidak dikenal', () => {
    expect(rasioFoto('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAD0lEQVR4nGP4z8Dwn4EBAAf/Af/0o1eAAAAAAElFTkSuQmCC')).toBe(2)
    expect(rasioFoto('foto.jpg')).toBeCloseTo(4 / 3)
  })
})
