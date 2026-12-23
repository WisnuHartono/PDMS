// Ringkasan satu halaman untuk rapat kepala sekolah: tren kehadiran, tunggakan, nilai, anggaran, dan dokumen yang belum lengkap.
import { useMemo, useState } from 'react'
import { bidangEfektif, dokumenJatuhTempo, ringkasBidang } from './administrasi'
import { realisasiAnggaran } from './anggaran'
import { LineChart } from './charts'
import { dataBulanan } from './dataBulanan'
import { daftarTunggakan, namaPeriode, rp } from './keuangan'
import { usePerhatian } from './PanelPerhatian'
import { petaKelas } from './kelas'
import { KopSurat, TandaTangan, pejabat } from './print'
import { boleh } from './security/sesi'
import { getState, useCol } from './store'
import { Btn, Card, Field, Ringkas, printDoc } from './ui'
import { BULAN } from './keuangan'
import { fmtTanggal, today } from './util'

const geser = (bln: string, n: number) => { const [y, m] = bln.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7) }
export function dataRapat(bln: string, hariIni: string) {
  const st = getState(), enam = Array.from({ length: 6 }, (_, i) => geser(bln, i - 5)).map((b) => ({ b, d: dataBulanan(st, b, hariIni) })), d = enam[5].d
  const peta = petaKelas(st.rombel, d.ta), nama = new Map(st.siswa.map((s) => [s.id, s.nama]))
  const dokumen = bidangEfektif(st.arsip).map((b) => ({ nama: b.nama, ...ringkasBidang(b, st.arsip) })).filter((b) => b.dokumen > b.dokAda).sort((a, b) => b.dokumen - b.dokAda - (a.dokumen - a.dokAda))
  return {
    d, tren: enam.filter((x) => x.d.persenSiswa !== undefined).map((x) => ({ x: BULAN[Number(x.b.slice(5)) - 1].slice(0, 3), y: x.d.persenSiswa! })), sebelumnya: enam[4].d.persenSiswa,
    tunggak: daftarTunggakan(st.tagihan, st.pembayaran, hariIni).sort((a, b) => b.total - a.total).slice(0, 5).map((t) => ({ nama: nama.get(t.siswaId) ?? '-', kelas: peta.get(t.siswaId) ?? '-', total: t.total })),
    anggaran: realisasiAnggaran(st.arsip, Number(bln.slice(0, 4))), dokumen, tempo: dokumenJatuhTempo(st.arsip, 60, new Date(`${hariIni}T12:00:00`)),
  }
}
const p = (n?: number) => (n === undefined ? '-' : `${n.toLocaleString('id-ID')}%`)

function Lembar({ x, bln, perhatian, catatan }: { x: ReturnType<typeof dataRapat>; bln: string; perhatian: number; catatan: string }) {
  const { d } = x, uang = boleh('keuangan'), kurang = x.dokumen.reduce((a, b) => a + b.dokumen - b.dokAda, 0), dua = d.kelas.length > 10, tengah = Math.ceil(d.kelas.length / 2)
  const angka: [string, string, string][] = [
    ['Siswa aktif', String(d.siswaAktif), `${d.kelas.length} kelas`], ['Kehadiran siswa', p(d.persenSiswa), x.sebelumnya !== undefined ? `bulan lalu ${p(x.sebelumnya)}` : 'bulan ini'], ['Kehadiran pegawai', p(d.persenPegawai), `${d.guru} guru, ${d.tendik} tendik`],
    ...(uang ? [['Tunggakan', rp(d.tunggak.total), `${d.tunggak.siswa} siswa`], ['Saldo kas', rp(d.kas.saldoAkhir), `masuk ${rp(d.kas.masuk)}`]] as [string, string, string][] : []), ['Perlu perhatian', String(perhatian), 'siswa'],
  ]
  const tabelKelas = (l: typeof d.kelas) => <table className="nilai"><thead><tr><th>Kelas</th><th>Siswa</th><th>Hadir</th><th>Alpa</th><th>Mapel dinilai</th><th>Rata-rata</th></tr></thead><tbody>{l.map((k) => <tr key={k.id}><td>{k.nama}</td><td className="c">{k.siswa}</td><td className="c">{p(k.persen)}</td><td className="c">{k.rek.A}</td><td className="c">{k.terisi}/{k.mapel}</td><td className="c">{k.rata?.toLocaleString('id-ID') ?? '-'}</td></tr>)}</tbody></table>
  return <div className="doc rk"><KopSurat judul="RINGKASAN RAPAT KEPALA SEKOLAH" sub={`${namaPeriode(bln)} · Tahun Pelajaran ${d.ta} Semester ${d.semester}`} />
    <div className="rk-angka">{angka.map(([l, v, k]) => <div key={l}><span>{l}</span><b>{v}</b><small>{k}</small></div>)}</div>
    <div className="rk-dua">
      <section><h4>Tren kehadiran siswa</h4>{x.tren.length > 1 ? <LineChart points={x.tren} max={100} suffix="%" height={118} /> : <p>Belum cukup data untuk tren.</p>}</section>
      {uang && <section><h4>Tunggakan terbesar</h4>{x.tunggak.length ? <table className="nilai"><tbody>{x.tunggak.map((t) => <tr key={t.nama + t.kelas}><td>{t.nama}</td><td>{t.kelas}</td><td className="r">{rp(t.total)}</td></tr>)}</tbody></table> : <p>Tidak ada tunggakan.</p>}</section>}
    </div>
    <h4>Kehadiran dan nilai per kelas</h4>{dua ? <div className="rk-dua">{tabelKelas(d.kelas.slice(0, tengah))}{tabelKelas(d.kelas.slice(tengah))}</div> : tabelKelas(d.kelas)}
    <div className="rk-dua">
      {uang && x.anggaran.pos.length > 0 && <section><h4>Serapan anggaran {bln.slice(0, 4)}</h4><table className="nilai"><tbody>{x.anggaran.sumber.map((s) => <tr key={s.nama}><td>{s.nama}</td><td className="r">{rp(s.realisasi)} dari {rp(s.anggaran)}</td><td className="c">{s.anggaran ? Math.round((s.realisasi / s.anggaran) * 100) : 0}%</td></tr>)}</tbody></table></section>}
      <section><h4>Dokumen wajib belum ada ({kurang})</h4>{x.dokumen.length ? <table className="nilai"><tbody>{x.dokumen.slice(0, 5).map((b) => <tr key={b.nama}><td>{b.nama}</td><td className="c">{b.dokumen - b.dokAda} dari {b.dokumen}</td></tr>)}</tbody></table> : <p>Semua dokumen wajib sudah ada.</p>}{x.tempo.length > 0 && <p>Segera habis masa berlaku: {x.tempo.slice(0, 3).map((t) => `${t.nama} (${fmtTanggal(t.berlaku)})`).join(', ')}.</p>}</section>
    </div>
    <p className="rk-rpp">RPP disetujui {d.rpp.setuju} dari {d.rpp.total}. Jurnal mengajar bulan ini {d.jurnal}. Jam yang diisi guru pengganti {d.pengganti}.</p>
    <h4>Catatan dan keputusan rapat</h4>{catatan.trim() ? <p style={{ whiteSpace: 'pre-wrap' }}>{catatan.trim()}</p> : <div className="rk-garis"><i /><i /><i /></div>}
    <TandaTangan kanan={pejabat('kepsek')} tanggal={today()} /></div>
}

export function RingkasanRapat() {
  const [bln, setBln] = useState(today().slice(0, 7)), [catatan, setCatatan] = useState(''), perhatian = usePerhatian().length
  const arsip = useCol('arsip'), absensi = useCol('absensi'), nilai = useCol('nilai'), bayar = useCol('pembayaran')
  const x = useMemo(() => dataRapat(bln, today()), [bln, arsip, absensi, nilai, bayar]) // eslint-disable-line react-hooks/exhaustive-deps
  const kurang = x.dokumen.reduce((a, b) => a + b.dokumen - b.dokAda, 0)
  return <Card title={`Ringkasan rapat ${namaPeriode(bln)}`} actions={<div className="filters"><input aria-label="Bulan ringkasan" type="month" max={today().slice(0, 7)} value={bln} onChange={(e) => e.target.value && setBln(e.target.value)} /><Btn icon="print" kind="primary" onClick={() => printDoc(<Lembar x={x} bln={bln} perhatian={perhatian} catatan={catatan} />)}>Buat ringkasan</Btn></div>}>
    <Ringkas butir={[
      { l: 'Kehadiran siswa', v: p(x.d.persenSiswa), ket: x.sebelumnya !== undefined ? `bulan lalu ${p(x.sebelumnya)}` : undefined, icon: 'absensi' }, { l: 'Perlu perhatian', v: perhatian, ket: 'siswa', icon: 'anak', nada: perhatian ? 'warn' : 'ok' },
      ...(boleh('keuangan') ? [{ l: 'Tunggakan', v: rp(x.d.tunggak.total), ket: `${x.d.tunggak.siswa} siswa`, icon: 'uang' }] : []), { l: 'Dokumen belum ada', v: kurang, ket: 'dari daftar dokumen wajib', icon: 'administrasi', nada: kurang ? 'warn' : 'ok' },
    ]} />
    <div className="rk-layar"><section><h4 className="sec">Tren kehadiran 6 bulan</h4>{x.tren.length > 1 ? <LineChart points={x.tren} max={100} suffix="%" /> : <p className="muted small">Belum cukup data untuk tren.</p>}</section>
      <Field label="Catatan rapat" hint="Dicetak di bagian bawah. Bila kosong, dicetak garis untuk ditulis tangan."><textarea rows={7} value={catatan} onChange={(e) => setCatatan(e.target.value)} /></Field></div>
  </Card>
}
