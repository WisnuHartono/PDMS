// Laporan bulanan kepala sekolah untuk yayasan atau dinas: kehadiran, keuangan, dan akademik.
import { useMemo, useState, type ReactNode } from 'react'
import { bolehSahkan } from './aturanPersetujuan'
import { dataBulanan, type DataBulanan } from './dataBulanan'
import { namaPeriode, rp } from './keuangan'
import { KopSurat, TandaTangan, pejabat } from './print'
import { boleh, getSesi } from './security/sesi'
import { getSekolah, getState, put, useCol, useSekolah } from './store'
import { Btn, Card, Field, Ringkas, printDoc } from './ui'
import { fmtTanggal, today } from './util'

export const bolehBulanan = () => bolehSahkan('Cuti', getSesi(), getSekolah()) || getSesi()?.peran.id === 'operator'
const p = (n?: number) => (n === undefined ? '-' : `${n.toLocaleString('id-ID')}%`)
const angka = (n?: number) => (n === undefined ? '-' : n.toLocaleString('id-ID'))

function Dokumen({ d, bln, catatan, uang }: { d: DataBulanan; bln: string; catatan: string; uang: boolean }) {
  const s = getSekolah()
  let no = 0
  const bagian = (judul: string, isi: ReactNode) => <><h4 className="sec">{String.fromCharCode(65 + no++)}. {judul}</h4>{isi}</>
  const dua = (baris: [string, ReactNode][]) => <table className="nilai lb-dua"><tbody>{baris.map(([k, v]) => <tr key={k}><td>{k}</td><td className="r">{v}</td></tr>)}</tbody></table>
  return (
    <div className="doc lb">
      <KopSurat judul="LAPORAN BULANAN SEKOLAH" sub={`${namaPeriode(bln)} · Tahun Pelajaran ${d.ta} Semester ${d.semester}`} />
      {bagian('Ringkasan', dua([
        ['Peserta didik aktif saat laporan dicetak', `${d.siswaAktif} siswa`], ['Peserta didik masuk bulan ini', `${d.masuk} siswa`],
        ['Guru dan tenaga kependidikan', `${d.guru} guru, ${d.tendik} tendik`], ['Kehadiran peserta didik', p(d.persenSiswa)], ['Kehadiran guru dan pegawai', p(d.persenPegawai)],
      ]))}
      {bagian('Kehadiran peserta didik', <table className="nilai"><thead><tr><th style={{ width: 28 }}>No</th><th>Kelas</th><th>Wali kelas</th><th>Siswa</th><th>Hari tercatat</th><th>Sakit</th><th>Izin</th><th>Alpa</th><th>Kehadiran</th></tr></thead>
        <tbody>{d.kelas.map((k, i) => <tr key={k.id}><td className="c">{i + 1}</td><td>{k.nama}</td><td>{k.wali || '-'}</td><td className="c">{k.siswa}</td><td className="c">{k.hari}</td><td className="c">{k.rek.S}</td><td className="c">{k.rek.I}</td><td className="c">{k.rek.A}</td><td className="c">{p(k.persen)}</td></tr>)}
          <tr><td colSpan={3}><b>Jumlah</b></td><td className="c"><b>{d.kelas.reduce((a, k) => a + k.siswa, 0)}</b></td><td /><td className="c"><b>{d.totalSiswa.S}</b></td><td className="c"><b>{d.totalSiswa.I}</b></td><td className="c"><b>{d.totalSiswa.A}</b></td><td className="c"><b>{p(d.persenSiswa)}</b></td></tr></tbody></table>)}
      {d.alpa.length > 0 && <><p><b>Peserta didik dengan alpa tiga hari atau lebih</b></p><table className="nilai"><thead><tr><th style={{ width: 28 }}>No</th><th>Nama</th><th>Kelas</th><th>Alpa</th></tr></thead><tbody>{d.alpa.map((x, i) => <tr key={x.id}><td className="c">{i + 1}</td><td>{x.nama}</td><td>{x.kelas}</td><td className="c">{x.alpa} hari</td></tr>)}</tbody></table></>}
      {bagian('Kehadiran guru dan pegawai', d.pegawai.length ? <table className="nilai"><thead><tr><th style={{ width: 28 }}>No</th><th>Nama</th><th>Jabatan</th><th>Hadir</th><th>Terlambat</th><th>Sakit</th><th>Izin</th><th>Cuti</th><th>Dinas</th><th>Alpa</th></tr></thead>
        <tbody>{d.pegawai.map((x, i) => <tr key={x.id}><td className="c">{i + 1}</td><td>{x.nama}</td><td>{x.jabatan}</td>{(['H', 'T', 'S', 'I', 'C', 'DL', 'A'] as const).map((k) => <td key={k} className="c">{x.rek[k]}</td>)}</tr>)}</tbody></table> : <p>Absensi guru dan pegawai belum dicatat pada bulan ini.</p>)}
      {uang && bagian('Keuangan', dua([
        ['Saldo awal Buku Kas Umum', rp(d.kas.saldoAwal)], ['Penerimaan', rp(d.kas.masuk)], ['Pengeluaran', rp(d.kas.keluar)], ['Saldo akhir', rp(d.kas.saldoAkhir)],
        ...d.bayar.jenis.map((j): [string, ReactNode] => [`Pembayaran siswa: ${j.nama} (${j.transaksi} transaksi)`, rp(j.jumlah)]),
        ['Tunggakan pembayaran siswa', `${rp(d.tunggak.total)} (${d.tunggak.siswa} siswa)`],
      ]))}
      {bagian('Akademik', <><table className="nilai"><thead><tr><th style={{ width: 28 }}>No</th><th>Kelas</th><th>Mapel sudah dinilai</th><th>Rata-rata nilai semester</th></tr></thead><tbody>{d.kelas.map((k, i) => <tr key={k.id}><td className="c">{i + 1}</td><td>{k.nama}</td><td className="c">{k.terisi} dari {k.mapel}</td><td className="c">{angka(k.rata)}</td></tr>)}</tbody></table>
        {dua([['RPP disetujui semester ini', `${d.rpp.setuju} dari ${d.rpp.total}`], ['RPP menunggu persetujuan', d.rpp.tunggu], ['Jurnal mengajar bulan ini', d.jurnal], ['Jam yang diisi guru pengganti', d.pengganti]])}</>)}
      {d.acara.length > 0 && bagian('Kegiatan sekolah', <table className="nilai"><thead><tr><th style={{ width: 28 }}>No</th><th>Tanggal</th><th>Kegiatan</th></tr></thead><tbody>{d.acara.map((a, i) => <tr key={a.id}><td className="c">{i + 1}</td><td>{fmtTanggal(a.mulai)}{a.selesai !== a.mulai ? ` s.d. ${fmtTanggal(a.selesai)}` : ''}</td><td>{a.nama}</td></tr>)}</tbody></table>)}
      {catatan.trim() && bagian('Catatan kepala sekolah', <p style={{ whiteSpace: 'pre-wrap', textAlign: 'justify' }}>{catatan.trim()}</p>)}
      <TandaTangan kiri={s.yayasan ? { jabatan: `Ketua ${s.yayasan}` } : undefined} kanan={pejabat('kepsek')} />
    </div>
  )
}

export function LaporanBulanan() {
  const [bln, setBln] = useState(today().slice(0, 7)), uang = boleh('keuangan'), sekolah = useSekolah()
  const arsip = useCol('arsip'), absensi = useCol('absensi'), nilai = useCol('nilai'), bayar = useCol('pembayaran')
  const d = useMemo(() => dataBulanan(getState(), bln, today()), [bln, arsip, absensi, nilai, bayar]) // eslint-disable-line react-hooks/exhaustive-deps
  const id = `laporan-bulanan|${bln}`, tersimpan = String(arsip.find((a) => a.id === id)?.data.catatan ?? '')
  const [tulis, setTulis] = useState<{ bln: string; v: string }>(), catatan = tulis?.bln === bln ? tulis.v : tersimpan
  const simpan = () => { if (catatan !== tersimpan) void put('arsip', { id, register: 'laporan-bulanan', data: { catatan }, dibuat: new Date().toISOString() }) }
  return <>
    <Card title={`Laporan ${namaPeriode(bln)}`} actions={<div className="filters">
      <input aria-label="Bulan laporan" type="month" max={today().slice(0, 7)} value={bln} onChange={(e) => e.target.value && setBln(e.target.value)} />
      <Btn icon="print" kind="primary" onClick={() => { simpan(); printDoc(<Dokumen d={d} bln={bln} catatan={catatan} uang={uang} />) }}>Buat laporan</Btn>
    </div>}>
      <Ringkas butir={[
        { l: 'Kehadiran siswa', v: p(d.persenSiswa), ket: `${d.totalSiswa.A} alpa`, icon: 'absensi', nada: d.persenSiswa === undefined ? undefined : d.persenSiswa < 90 ? 'warn' : 'ok' },
        { l: 'Kehadiran pegawai', v: p(d.persenPegawai), ket: `${d.pengganti} jam diganti`, icon: 'absenPegawai' },
        ...(uang ? [{ l: 'Penerimaan kas', v: rp(d.kas.masuk), ket: `keluar ${rp(d.kas.keluar)}`, icon: 'uang' }, { l: 'Tunggakan', v: rp(d.tunggak.total), ket: `${d.tunggak.siswa} siswa`, icon: 'uang', nada: d.tunggak.siswa ? 'bad' as const : 'ok' as const }] : []),
        { l: 'RPP disetujui', v: `${d.rpp.setuju}/${d.rpp.total}`, ket: `semester ${d.semester}`, icon: 'rpp' },
      ]} />
      <Field label="Catatan kepala sekolah" hint={`Dicetak di akhir laporan${sekolah.yayasan ? ` untuk ${sekolah.yayasan}` : ''}. Tersimpan untuk bulan ini.`}><textarea rows={4} value={catatan} placeholder="Capaian, kendala, dan rencana bulan berikutnya" onChange={(e) => setTulis({ bln, v: e.target.value })} onBlur={simpan} /></Field>
      <p className="muted small">Kehadiran dan keuangan dihitung dari tanggal 1 sampai akhir bulan. Nilai dan jumlah siswa mengikuti keadaan saat laporan dibuat.</p>
    </Card>
  </>
}
