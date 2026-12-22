// Daftar berkas akreditasi: butir, bukti yang sudah ada di aplikasi, dan catatan kesiapan.
import { useMemo, useState } from 'react'
import { Atur } from './AlatDasar'
import { KOMPONEN, REG_AKREDITASI, butirUntuk, periksaBukti } from './akreditasi'
import { KopSurat, TandaTangan, pejabat } from './print'
import { getSesi } from './security/sesi'
import { getState, put, useCol, useSekolah } from './store'
import type { Jenjang } from './types'
import { Btn, Card, Field, Ringkas, printDoc } from './ui'

const STATUS = ['Belum', 'Sebagian', 'Siap']

export function Akreditasi() {
  const sekolah = useSekolah(), arsip = useCol('arsip'), [pilih, setPilih] = useState<Jenjang>()
  const jenjang = pilih && sekolah.jenjang.includes(pilih) ? pilih : sekolah.jenjang[0] ?? 'SD', id = `${REG_AKREDITASI}|${jenjang}|${sekolah.tahunAjaranAktif}`, simpanan = arsip.find((a) => a.id === id)
  const isi = (k: string) => String(simpanan?.data[k] ?? '')
  // Dibaca ulang dari penyimpanan supaya dua isian berurutan tidak saling menimpa.
  const simpan = (k: string, v: string) => { const s = getState().arsip.find((a) => a.id === id), kini = new Date().toISOString(); if (String(s?.data[k] ?? '') !== v) void put('arsip', { ...s, id, register: REG_AKREDITASI, dibuat: s?.dibuat ?? kini, diubah: kini, oleh: getSesi()?.akun.username, data: { ...s?.data, [k]: v } }) }
  const butir = useMemo(() => butirUntuk(jenjang).map((b) => ({ ...b, daftar: periksaBukti(b, arsip, (k) => getState()[k].length) })), [jenjang, arsip])
  const status = (no: number) => isi(`s|${no}`) || 'Belum', siap = butir.filter((b) => status(b.no) === 'Siap').length
  const semua = new Map(butir.flatMap((b) => b.daftar).map((x) => [x.kunci, x])), ada = [...semua.values()].filter((x) => x.jumlah).length
  const komponen = ([1, 2, 3, 4] as const).filter((k) => butir.some((b) => b.komponen === k))
  const kepsek = pejabat('kepsek')
  const cetak = () => printDoc(<div className="doc ak-cetak"><KopSurat judul="DAFTAR BERKAS AKREDITASI" sub={`Jenjang ${jenjang}, Tahun Ajaran ${sekolah.tahunAjaranAktif}`} />
    {komponen.map((k) => <table key={k} className="nilai"><thead><tr><th colSpan={4} style={{ textAlign: 'left' }}>Komponen {k}. {KOMPONEN[k]}</th></tr><tr><th style={{ width: 30 }}>No</th><th style={{ width: '36%' }}>Butir</th><th>Bukti di aplikasi dan catatan</th><th style={{ width: 66 }}>Kesiapan</th></tr></thead>
      <tbody>{butir.filter((b) => b.komponen === k).map((b) => <tr key={b.no}><td className="c">{b.no}</td><td>{b.nama}</td><td>{b.daftar.map((x) => <div key={x.kunci}>{x.jumlah ? '☑' : '☐'} {x.nama}{x.jumlah && !x.kunci.startsWith('dok:') ? ` (${x.jumlah.toLocaleString('id-ID')})` : ''}</div>)}{isi(`c|${b.no}`) && <div><b>Catatan:</b> {isi(`c|${b.no}`)}</div>}</td><td className="c">{status(b.no)}</td></tr>)}</tbody></table>)}
    <TandaTangan kanan={{ ...kepsek }} /></div>)

  return <>
    <Atur aksi={<Btn icon="print" kind="primary" onClick={cetak}>Cetak daftar berkas</Btn>}>
      <Field label="Jenjang"><select value={jenjang} onChange={(e) => setPilih(e.target.value as Jenjang)}>{sekolah.jenjang.map((j) => <option key={j}>{j}</option>)}</select></Field>
    </Atur>
    <Ringkas butir={[
      { l: 'Butir siap', v: `${siap} / ${butir.length}`, ket: 'menurut penilaian sekolah', icon: 'rapor', nada: siap === butir.length ? 'ok' : 'warn' },
      { l: 'Bukti di aplikasi', v: `${ada} / ${semua.size}`, ket: 'register, dokumen, dan data', icon: 'alRekap', nada: ada === semua.size ? 'ok' : undefined },
    ]} />
    <p className="muted ak-ket">Butir mengikuti Kepmendikbudristek 246/O/2024. Daftar bukti adalah usulan aplikasi untuk memudahkan pengumpulan. Asesor juga menilai melalui observasi dan wawancara, jadi cocokkan dengan panduan BAN-PDM terbaru.{jenjang !== 'SMK' && ' Hasil belajar dinilai dari data Asesmen Nasional atau rapor pendidikan, sehingga tidak memiliki butir di sini.'}</p>
    {komponen.map((k) => <Card key={k} title={`Komponen ${k}. ${KOMPONEN[k]}`} className="mt"><div className="ak">
      {butir.filter((b) => b.komponen === k).map((b) => <div key={b.no} className="ak-b">
        <span className="ak-no">{b.no}</span>
        <div><b>{b.nama}</b><div className="ak-bukti">{b.daftar.map((x) => <span key={x.kunci} className={x.jumlah ? 'ada' : ''} title={`${x.tempat}: ${x.jumlah ? 'sudah ada' : 'belum ada'}`}>{x.jumlah ? '✓' : '○'} {x.nama}{x.jumlah && !x.kunci.startsWith('dok:') ? ` (${x.jumlah.toLocaleString('id-ID')})` : ''}</span>)}</div></div>
        <div className="ak-isi"><select aria-label={`Kesiapan butir ${b.no}`} value={status(b.no)} onChange={(e) => simpan(`s|${b.no}`, e.target.value)}>{STATUS.map((s) => <option key={s}>{s}</option>)}</select>
          <input key={id} aria-label={`Catatan butir ${b.no}`} placeholder="Catatan atau lokasi berkas" defaultValue={isi(`c|${b.no}`)} onBlur={(e) => simpan(`c|${b.no}`, e.target.value.trim())} /></div>
      </div>)}
    </div></Card>)}
  </>
}
