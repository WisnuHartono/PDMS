// Dokumen cetak RPP: identitas, identifikasi, desain, pengalaman belajar, asesmen, tindak lanjut, dan lampiran.
import type { ReactNode } from 'react'
import { getKurikulum } from './curricula'
import { KopSurat, pejabat, TandaTangan } from './print'
import { anakUsiaDini, KOLOM, kolomUntuk, labelKolom, LABEL_STATUS, TAHAP, totalMenit } from './rpp'
import { getState } from './store'
import type { Rpp } from './types'
import { fmtTanggal, namaPegawai } from './util'

/** Pada LKPD, baris "Judul: Kolom 1 | Kolom 2" dicetak sebagai tabel kosong untuk diisi peserta didik.
 * Teks bebas: baris berawalan "- " atau "1." menjadi butir dengan inden gantung. */
export function Teks({ v, tabel }: { v?: string; tabel?: boolean }) {
  return <>{(v ?? '').split('\n').filter((b) => b.trim()).map((b, i) => {
    if (tabel && b.includes(' | ')) {
      const [, judul, kolom] = /^(?:([^|:]*):\s)?(.*)$/.exec(b)!, k = kolom.split('|').map((x) => x.trim())
      return <div key={i}>{judul && <div>{judul}:</div>}<table className="rpp-lk"><tbody><tr>{k.map((x) => <th key={x}>{x}</th>)}</tr>{[0, 1, 2, 3].map((n) => <tr key={n}>{k.map((x) => <td key={x}>&nbsp;</td>)}</tr>)}</tbody></table></div>
    }
    const m = /^\s*(?:[-•*]|(\d+[.)]))\s+(.*)$/.exec(b)
    return m ? <div key={i} className="rpp-butir"><span>{m[1] ?? '•'}</span><span>{m[2]}</span></div> : <div key={i}>{b}</div>
  })}</>
}

export function RppDoc({ r }: { r: Rpp }) {
  const st = getState(), guru = st.pegawai.find((p) => p.id === r.guruId), mapel = st.mapel.find((m) => m.id === r.mapelId)
  const kelas = r.rombelIds.map((id) => st.rombel.find((x) => x.id === id)?.nama).filter(Boolean).join(', ')
  const ud = anakUsiaDini(r.jenjang), menit = totalMenit(r), n = r.pertemuan.length
  const waktu = ud ? `${n} hari × ${menit} menit` : `${n} pertemuan × ${r.jp} JP (@ ${r.menitJp} menit)`
  let huruf = 0
  // Dipanggil sebagai fungsi, bukan komponen, agar urutan huruf mengikuti urutan tulis.
  const H = (judul: string) => <tr className="kel"><td colSpan={2}>{String.fromCharCode(65 + huruf++)}. {judul}</td></tr>
  const lebar = <colgroup><col style={{ width: '27%' }} /><col /></colgroup>
  const baris = (b: keyof typeof KOLOM) => kolomUntuk(b, r.jenjang).filter((f) => r.isi[f.k]?.trim())
    .map((f) => <tr key={f.k}><td className="rpp-l">{labelKolom(f, r.kurikulumId)}</td><td>{f.k === 'tujuan' ? <Teks v={r.isi.tujuan.split('\n').filter((x) => x.trim()).map((x, i) => `${i + 1}. ${x.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, '')}`).join('\n')} /> : <Teks v={r.isi[f.k]} tabel={f.k === 'lkpd'} />}</td></tr>)
  const lampiran = baris('lampiran'), lanjut = baris('lanjut')
  const id: [string, ReactNode, string, ReactNode][] = [
    ['Satuan pendidikan', st.sekolah[0]?.nama, 'Tahun pelajaran', r.tahunAjaran],
    [ud ? 'Tema / topik' : 'Mata pelajaran', ud ? r.topik : mapel?.nama ?? '-', 'Semester', r.semester === 1 ? '1 (Ganjil)' : '2 (Genap)'],
    ['Kelas / fase', `${kelas || r.tingkat}${r.fase ? ` / ${r.fase}` : ''}`, 'Alokasi waktu', waktu],
    ['Penyusun', guru ? namaPegawai(guru) : '-', 'Tanggal pelaksanaan', r.tanggal ? fmtTanggal(r.tanggal) : '-'],
  ]
  return (
    <div className="doc rpp-doc" data-footer={`RPP ${mapel?.nama ?? r.jenjang} | ${kelas || r.tingkat} | ${r.topik}`.slice(0, 95)}>
      <KopSurat judul={ud ? 'RENCANA PELAKSANAAN PEMBELAJARAN PAUD' : 'RENCANA PELAKSANAAN PEMBELAJARAN'} sub={<>{!ud && <b>{r.topik}</b>}{!ud && <br />}{getKurikulum(r.kurikulumId).nama}</>} />
      <table className="rpp-id"><tbody>{id.map((x) => <tr key={x[0]}><td>{x[0]}</td><td>:</td><td>{x[1]}</td><td>{x[2]}</td><td>:</td><td>{x[3]}</td></tr>)}</tbody></table>
      <table className="nilai rpp-t">{lebar}<tbody>
        {H('Identifikasi')}{baris('identifikasi')}
        {!!r.dimensi.length && <tr><td className="rpp-l">Dimensi profil lulusan</td><td>{r.dimensi.map((d) => <div key={d} className="rpp-butir"><span>✓</span><span>{d}</span></div>)}</td></tr>}
        {ud && !!r.elemen?.length && <tr><td className="rpp-l">Elemen CP fase Fondasi</td><td>{r.elemen.map((d) => <div key={d} className="rpp-butir"><span>✓</span><span>{d}</span></div>)}</td></tr>}
        {H('Desain Pembelajaran')}{baris('desain')}
      </tbody></table>
      <h4 className="rpp-h">{String.fromCharCode(65 + huruf++)}. Pengalaman Belajar</h4>
      {r.pertemuan.map((p, i) => (
        <table key={i} className="nilai rpp-l3">
          <thead><tr><th className="rpp-tahap">Tahap</th><th>{ud ? 'Hari' : 'Pertemuan'} ke-{i + 1}{p.topik ? `: ${p.topik}` : ''}</th><th className="rpp-w">Waktu</th></tr></thead>
          <tbody>{TAHAP.map((t, j) => <tr key={t.k}><td className="rpp-l">{t.inti && <small>Kegiatan inti</small>}{t.l}</td><td><Teks v={p[t.k]} /></td><td className="c">{p.menit[j]} menit</td></tr>)}</tbody>
        </table>
      ))}
      <table className="nilai rpp-t">{lebar}<tbody>{H('Asesmen Pembelajaran')}{baris('asesmen')}</tbody></table>
      {r.rubrik.some((x) => x.aspek.trim()) && (
        <table className="nilai rpp-r">
          <thead><tr><th>Kriteria ketercapaian</th>{(ud ? ['Mulai muncul', 'Berkembang', 'Sesuai harapan', 'Sangat berkembang'] : ['Perlu bimbingan', 'Cukup', 'Baik', 'Sangat baik']).map((x) => <th key={x}>{x}</th>)}</tr></thead>
          <tbody>{r.rubrik.filter((x) => x.aspek.trim()).map((x, i) => <tr key={i}><td className="rpp-l">{x.aspek}</td><td>{x.a}</td><td>{x.b}</td><td>{x.c}</td><td>{x.d}</td></tr>)}</tbody>
        </table>
      )}
      {/* satu blok: tanda tangan tidak boleh sendirian di halaman baru */}
      <div className="rapor-akhir">
      {!!lanjut.length && <table className="nilai rpp-t">{lebar}<tbody>{H('Tindak Lanjut dan Refleksi')}{lanjut}</tbody></table>}
      <TandaTangan kiri={pejabat('kepsek')} kanan={{ jabatan: ud || /guru kelas/i.test(guru?.jabatan ?? '') ? 'Guru Kelas' : 'Guru Mata Pelajaran', nama: guru ? namaPegawai(guru) : undefined, nip: guru?.nip ?? '' }} tanggal={r.tanggal} />
      {r.status === 'disetujui' && <p className="rpp-sah">{LABEL_STATUS.disetujui[0]} oleh {r.pemeriksa} pada {r.tanggalStatus ? fmtTanggal(r.tanggalStatus) : '-'}.</p>}
      </div>
      {!!lampiran.length && <table className="nilai rpp-t hal-baru">{lebar}<tbody>{H('Lampiran')}{lampiran}</tbody></table>}
    </div>
  )
}
