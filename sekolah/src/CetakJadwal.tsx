import type { ReactNode } from 'react'
import { PapanJadwal } from './PapanJadwal'
import { KopSurat, TandaTangan, pejabat } from './print'
import { useSekolah } from './store'
import type { Arsip } from './types'

export type TemaJadwal = 'ceria' | 'elegan' | 'hemat'
export const TEMA_JADWAL: [TemaJadwal, string][] = [['ceria', 'Warna-warni'], ['elegan', 'Elegan'], ['hemat', 'Hemat tinta']]

/** Satu lembar jadwal mendatar: pita judul, papan seminggu, dan tanda tangan. */
export function CetakJadwal({ tema, judul, jadwal, ket, wali }: { tema: TemaJadwal; judul: string; jadwal: Arsip[]; ket: (a: Arsip) => ReactNode; wali?: { nama: string; nip?: string } }) {
  const s = useSekolah()
  return (
    <div className={`doc landscape cj-lembar tema-${tema}`}>
      <KopSurat judul="" />
      <header className="cj-pita">
        <div><small>Jadwal Pembelajaran</small><h1>{judul}</h1></div>
        <dl>{wali && <div><dt>Wali kelas</dt><dd>{wali.nama}</dd></div>}<div><dt>Tahun ajaran</dt><dd>{s.tahunAjaranAktif}</dd></div><div><dt>Semester</dt><dd>{s.semesterAktif === 1 ? 'Ganjil' : 'Genap'}</dd></div></dl>
      </header>
      <PapanJadwal cetak jadwal={jadwal} ket={ket} />
      <TandaTangan kiri={wali ? { jabatan: 'Wali Kelas', nama: wali.nama, nip: wali.nip ?? '' } : undefined} kanan={pejabat('kepsek')} />
    </div>
  )
}
