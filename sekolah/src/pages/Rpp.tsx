// RPP / Modul Ajar: daftar, penyusunan bertahap, persetujuan, pemantauan, dan panduan regulasi.
import { useMemo, useState, type ReactNode } from 'react'
import { aiSiap, panggilAi } from '../ai'
import { BANK_RPP, jadikanRpp, kelasCocok, namaMapelDraf, type DrafRpp } from '../bankRpp'
import { RppDoc } from '../cetakRpp'
import { Icon } from '../icons'
import { fase } from '../rapor'
import { anakUsiaDini, bagiWaktu, DIMENSI, ELEMEN_FONDASI, KOLOM, kolomUntuk, labelKolom, LABEL_STATUS, langkahModel, MENIT_JP, modelUntuk, periksaRpp, pertemuanKosong, promptRpp, REGULASI, susunOtomatis, TAHAP, terapkanAi, totalMenit, type KonteksRpp } from '../rpp'
import { useCakupan } from '../security/cakupan'
import { useSesi } from '../security/sesi'
import { put, remove, useCol, useSekolah } from '../store'
import type { Rombel, Rpp, RppPertemuan, RppRubrik, StatusRpp } from '../types'
import { Btn, Card, Empty, Field, Modal, PageHead, printDoc, Ringkas, Tabs, tanya, toast } from '../ui'
import { fmtTanggal, namaPegawai, today, uid } from '../util'

type Tab = 'daftar' | 'bank' | 'pantau' | 'panduan'
const Status = ({ s }: { s: StatusRpp }) => <span className={`pill ${LABEL_STATUS[s][1]}`}>{LABEL_STATUS[s][0]}</span>
const Persen = ({ n }: { n: number }) => <span className="rpp-persen" title={`Kelengkapan ${n}%`}><i><b style={{ width: `${n}%` }} className={n >= 90 ? 'ok' : n >= 50 ? 'warn' : 'bad'} /></i>{n}%</span>

/** Pembelajaran kelas rangkap hanya diisi pada rombel induk. */
const ajar = (r: Rombel, semua: Rombel[]) => (r.indukId ? semua.find((x) => x.id === r.indukId) ?? r : r).pembelajaran ?? []
const pengampu = (r: Rombel, semua: Rombel[], mapelId?: string) => (mapelId && ajar(r, semua).find((x) => x.mapelId === mapelId)?.guruId) || r.waliKelasId

export default function RppPage() {
  const sekolah = useSekolah(), rpp = useCol('rpp'), rombel = useCol('rombel'), mapel = useCol('mapel'), pegawai = useCol('pegawai')
  const sesi = useSesi(), cak = useCakupan(), pid = sesi?.akun.pegawaiId
  const [tab, setTab] = useState<Tab>('daftar')
  const [ta, setTa] = useState(sekolah.tahunAjaranAktif), [q, setQ] = useState(''), [fMapel, setFMapel] = useState(''), [fStatus, setFStatus] = useState(''), [fSem, setFSem] = useState(''), [fTingkat, setFTingkat] = useState('')
  const [edit, setEdit] = useState<Rpp | null>(null)
  const pengesah = sesi?.peran.id === 'admin' || sesi?.peran.id === 'kepsek' || (!!pid && pid === sekolah.wakaKurikulumId)
  const bolehUbah = (r: Rpp) => pengesah || !cak.terbatas || (!!pid && r.guruId === pid)
  const kelas = useMemo(() => rombel.filter((r) => r.tahunAjaran === sekolah.tahunAjaranAktif && cak.rombel(r)).sort((a, b) => a.nama.localeCompare(b.nama, 'id', { numeric: true })), [rombel, sekolah.tahunAjaranAktif, cak])
  const milik = rpp.filter((r) => pengesah || !cak.terbatas || r.guruId === pid || r.rombelIds.some((id) => { const x = rombel.find((y) => y.id === id); return !!x && (r.mapelId ? cak.mapel(x, r.mapelId) : cak.rombel(x)) }))
  const setahun = milik.filter((r) => r.tahunAjaran === ta)
  const nm = (id?: string) => mapel.find((m) => m.id === id)?.nama
  const nk = (r: Rpp) => r.rombelIds.map((id) => rombel.find((x) => x.id === id)?.nama).filter(Boolean).join(', ') || r.tingkat
  const ng = (id?: string) => namaPegawai(pegawai.find((p) => p.id === id)) || '-'
  const cari = q.trim().toLowerCase()
  const daftar = setahun.filter((r) => (!fMapel || r.mapelId === fMapel) && (!fStatus || r.status === fStatus) && (!fSem || r.semester === Number(fSem)) && (!fTingkat || `${r.jenjang}|${r.tingkat}` === fTingkat)
    && (!cari || `${r.topik} ${nm(r.mapelId) ?? ''} ${ng(r.guruId)} ${nk(r)}`.toLowerCase().includes(cari)))
    .sort((a, b) => (b.diubah ?? '').localeCompare(a.diubah ?? ''))
  const hitung = (s: StatusRpp) => setahun.filter((r) => r.status === s).length
  const taSemua = [...new Set([sekolah.tahunAjaranAktif, ...milik.map((r) => r.tahunAjaran)])].sort().reverse()

  const baru = (r0?: Rombel, mapelId?: string, guruId?: string) => {
    const r = r0 ?? kelas[0]
    if (!r) return toast(cak.alasan || 'Buat kelas pada tahun ajaran aktif terlebih dahulu di menu Kelas / Rombel.')
    const ud = anakUsiaDini(r.jenjang), jp = ud ? 1 : 2, menitJp = MENIT_JP[r.jenjang]
    const p = ajar(r, rombel).find((x) => (cak.terbatas && pid ? x.guruId === pid : true))
    const mid = mapelId ?? (ud ? undefined : p?.mapelId)
    setEdit({
      id: uid(), tahunAjaran: r.tahunAjaran, semester: sekolah.semesterAktif, jenjang: r.jenjang, tingkat: r.tingkat, fase: fase(r), kurikulumId: r.kurikulumId, rombelIds: [r.id], mapelId: mid,
      guruId: guruId ?? (cak.terbatas ? pid : pengampu(r, rombel, mid) ?? pid), topik: '', jp, menitJp, model: modelUntuk(r.jenjang)[0].id,
      dimensi: [], elemen: ud ? [] : undefined, isi: {}, pertemuan: [pertemuanKosong(jp * menitJp)], rubrik: [], status: 'draf',
    })
  }
  const salin = (r: Rpp) => {
    const cocok = r.tahunAjaran === sekolah.tahunAjaranAktif ? r.rombelIds : kelas.filter((k) => k.jenjang === r.jenjang && k.tingkat === r.tingkat).map((k) => k.id)
    setEdit({ ...structuredClone(r), id: uid(), topik: `${r.topik} (salinan)`, tahunAjaran: sekolah.tahunAjaranAktif, rombelIds: cocok, guruId: cak.terbatas ? pid : r.guruId, tanggal: undefined, status: 'draf', catatan: undefined, pemeriksa: undefined, tanggalStatus: undefined, isi: { ...r.isi, refleksiGuru: '' } })
  }
  const hapus = async (r: Rpp) => { if (await tanya(`Apakah Anda yakin ingin menghapus RPP "${r.topik}"?`, 'Hapus')) { await remove('rpp', r.id); toast('RPP dihapus') } }

  return (
    <div>
      <PageHead title="RPP / Modul Ajar" sub={`Perencanaan pembelajaran mendalam PAUD sampai SMA/SMK dan kesetaraan · TA ${ta}`}>
        <Btn icon="rapor" disabled={!daftar.length || tab !== 'daftar'} onClick={() => printDoc(<>{daftar.map((r) => <RppDoc key={r.id} r={r} />)}</>)}>Cetak semua ({daftar.length})</Btn>
        <Btn kind="primary" icon="plus" onClick={() => baru()}>Buat RPP</Btn>
      </PageHead>
      <Ringkas butir={[
        { l: 'Total RPP', v: setahun.length, ket: `${new Set(setahun.map((r) => r.guruId)).size} penyusun`, icon: 'rpp' },
        { l: 'Draf', v: hitung('draf') + hitung('revisi'), ket: hitung('revisi') ? `${hitung('revisi')} perlu revisi` : 'sedang disusun', icon: 'edit', nada: hitung('revisi') ? 'bad' : undefined },
        { l: 'Menunggu persetujuan', v: hitung('diajukan'), ket: 'kepala sekolah / kurikulum', icon: 'absensi', nada: hitung('diajukan') ? 'warn' : 'ok' },
        { l: 'Disetujui', v: hitung('disetujui'), ket: setahun.length ? `${Math.round((100 * hitung('disetujui')) / setahun.length)}% dari total` : 'belum ada', icon: 'validasi', nada: 'ok' },
      ]} />
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[['daftar', `Daftar RPP (${setahun.length})`], ['bank', `Bank RPP Siap Pakai (${BANK_RPP.length})`], ['pantau', 'Pemantauan per Kelas'], ['panduan', 'Panduan & Regulasi']]} />

      {tab === 'daftar' && (
        <Card title="Daftar RPP" actions={<div className="filters">
          <input type="search" placeholder="Cari topik, mapel, guru…" aria-label="Cari RPP" value={q} onChange={(e) => setQ(e.target.value)} />
          <select aria-label="Tahun ajaran" value={ta} onChange={(e) => setTa(e.target.value)}>{taSemua.map((x) => <option key={x}>{x}</option>)}</select>
          <select aria-label="Semester" value={fSem} onChange={(e) => setFSem(e.target.value)}><option value="">Semua semester</option><option value="1">Semester 1</option><option value="2">Semester 2</option></select>
          <select aria-label="Tingkat" value={fTingkat} onChange={(e) => setFTingkat(e.target.value)}><option value="">Semua tingkat</option>{[...new Set(setahun.map((r) => `${r.jenjang}|${r.tingkat}`))].sort().map((x) => <option key={x} value={x}>{x.replace('|', ' ')}</option>)}</select>
          <select aria-label="Mata pelajaran" value={fMapel} onChange={(e) => setFMapel(e.target.value)}><option value="">Semua mapel</option>{[...new Set(setahun.map((r) => r.mapelId).filter(Boolean))].map((x) => <option key={x} value={x}>{nm(x)}</option>)}</select>
          <select aria-label="Status" value={fStatus} onChange={(e) => setFStatus(e.target.value)}><option value="">Semua status</option>{Object.entries(LABEL_STATUS).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select>
        </div>}>
          {!daftar.length ? <Empty icon="rpp">{setahun.length ? 'Tidak ada RPP yang cocok dengan pencarian.' : <>Belum ada RPP. Buka tab <b>Bank RPP Siap Pakai</b> untuk menambahkan RPP yang sudah lengkap, atau tekan <b>Buat RPP</b>, isi topik, lalu pakai <b>Isi otomatis</b> untuk mendapat rancangan lengkap yang siap disunting.</>}</Empty> : (
            <div className="table-wrap"><table className="tbl">
              <thead><tr><th className="num">No</th><th>Topik</th><th>Kelas</th><th>Penyusun</th><th className="c">Alokasi</th><th>Kelengkapan</th><th className="c">Status</th><th></th></tr></thead>
              <tbody>{daftar.map((r, i) => (
                <tr key={r.id}>
                  <td className="num">{i + 1}</td>
                  <td><b>{r.topik || '(tanpa topik)'}</b><div className="muted small">{nm(r.mapelId) ?? (anakUsiaDini(r.jenjang) ? 'Kegiatan terpadu PAUD' : '-')} · Semester {r.semester}</div></td>
                  <td>{nk(r)}<div className="muted small">{r.jenjang}{r.fase ? ` · Fase ${r.fase}` : ''}</div></td>
                  <td>{ng(r.guruId)}</td>
                  <td className="c nowrap">{r.pertemuan.length} × {totalMenit(r)} mnt</td>
                  <td><Persen n={periksaRpp(r).persen} /></td>
                  <td className="c"><Status s={r.status} /></td>
                  <td className="row-actions">
                    <Btn kind="ghost" icon="edit" onClick={() => setEdit(structuredClone(r))}>{bolehUbah(r) && r.status !== 'disetujui' ? 'Ubah' : 'Buka'}</Btn>
                    <Btn kind="ghost" icon="rapor" title="Cetak / simpan PDF / Word" aria-label={`Cetak ${r.topik}`} onClick={() => printDoc(<RppDoc r={r} />)} />
                    <Btn kind="ghost" icon="plus" title="Salin menjadi RPP baru" aria-label={`Salin ${r.topik}`} onClick={() => salin(r)} />
                    {bolehUbah(r) && (r.status !== 'disetujui' || pengesah) && <Btn kind="ghost" icon="trash" title="Hapus" aria-label={`Hapus ${r.topik}`} onClick={() => hapus(r)} />}
                  </td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </Card>
      )}
      {tab === 'bank' && <Bank kelas={kelas} semua={rombel} rpp={rpp} bolehMapel={cak.mapel} pid={cak.terbatas ? pid : undefined} onBuka={(r) => setEdit(structuredClone(r))} />}
      {tab === 'pantau' && <Pantau kelas={kelas} semua={rombel} rpp={milik.filter((r) => r.tahunAjaran === sekolah.tahunAjaranAktif)} bolehMapel={cak.mapel} nm={nm} ng={ng} onBuat={baru} />}
      {tab === 'panduan' && <Panduan />}
      {edit && <Penyusun key={edit.id} awal={edit} kelas={kelas} bolehUbah={bolehUbah(edit)} pengesah={pengesah} terbatas={cak.terbatas} bolehMapel={cak.mapel} onClose={() => setEdit(null)} />}
    </div>
  )
}

function Bank({ kelas, semua, rpp, bolehMapel, pid, onBuka }: { kelas: Rombel[]; semua: Rombel[]; rpp: Rpp[]; bolehMapel: (r: Rombel, m: string) => boolean; pid?: string; onBuka: (r: Rpp) => void }) {
  const sekolah = useSekolah(), mapel = useCol('mapel')
  const [q, setQ] = useState(''), [fJ, setFJ] = useState(''), [fM, setFM] = useState(''), [cocokSaja, setCocokSaja] = useState(false), [sibuk, setSibuk] = useState(false)
  const ta = sekolah.tahunAjaranAktif
  const semuaDraf = useMemo(() => BANK_RPP.map((d) => {
    const cocok = kelasCocok(d, kelas, mapel, { ajar: (r) => ajar(r, semua), boleh: bolehMapel, pid })
    // Kelas yang sudah memiliki RPP dengan topik sama tidak ditambahkan lagi.
    const baru = cocok.map((g) => ({ ...g, kelas: g.kelas.filter((k) => !rpp.some((r) => r.tahunAjaran === ta && r.topik === d.topik && r.mapelId === g.mapelId && r.rombelIds.includes(k.id))) })).filter((g) => g.kelas.length)
    return { d, cocok, baru }
  }), [kelas, semua, rpp, mapel, bolehMapel, pid, ta])
  const jenjang = [...new Set(BANK_RPP.map((d) => d.jenjang))], cari = q.trim().toLowerCase()
  const tampil = semuaDraf.filter(({ d, cocok }) => (!fJ || `${d.jenjang}|` === fJ || (d.jenjang === fJ.split('|')[0] && d.tingkat.includes(fJ.split('|')[1]))) && (!fM || namaMapelDraf(d) === fM) && (!cocokSaja || cocok.length) && (!cari || `${d.topik} ${namaMapelDraf(d)} ${d.jenjang} ${d.tingkat}`.toLowerCase().includes(cari)))
    .sort((a, b) => Number(!!b.baru.length) - Number(!!a.baru.length))
  const bisa = tampil.filter((x) => x.baru.length)
  const buat = (x: { d: DrafRpp; baru: typeof semuaDraf[number]['baru'] }) => x.baru.map((g): Rpp => ({ ...jadikanRpp(x.d, { tahunAjaran: ta, ...g }), diubah: new Date().toISOString() }))
  const pakai = async (x: typeof semuaDraf[number]) => {
    const r = buat(x); for (const y of r) await put('rpp', y)
    toast(`RPP "${x.d.topik}" ditambahkan ke daftar`); onBuka(r[0])
  }
  const semuanya = async () => {
    if (!(await tanya(`Tambahkan ${bisa.length} RPP siap pakai ke daftar sebagai draf? RPP yang sudah ada tidak diubah.`, 'Tambahkan'))) return
    setSibuk(true); let n = 0
    for (const x of bisa) for (const y of buat(x)) { await put('rpp', y); n++ }
    setSibuk(false); toast(`${n} RPP ditambahkan sebagai draf`)
  }
  return (
    <Card title="Bank RPP siap pakai" actions={<div className="filters">
      <input style={{ width: 160 }} type="search" placeholder="Cari topik atau mapel…" aria-label="Cari di bank RPP" value={q} onChange={(e) => setQ(e.target.value)} />
      <select style={{ width: 150 }} aria-label="Jenjang dan tingkat" value={fJ} onChange={(e) => setFJ(e.target.value)}><option value="">Semua jenjang</option>{jenjang.map((j) => <optgroup key={j} label={j === 'PAUD' ? 'PAUD (KB/TPA)' : j}><option value={`${j}|`}>Semua {j}</option>{[...new Set(BANK_RPP.filter((d) => d.jenjang === j).flatMap((d) => d.tingkat))].map((t) => <option key={t} value={`${j}|${t}`}>{j} {t}</option>)}</optgroup>)}</select>
      <select style={{ width: 150 }} aria-label="Mapel bank RPP" value={fM} onChange={(e) => setFM(e.target.value)}><option value="">Semua mapel</option>{[...new Set(BANK_RPP.map(namaMapelDraf))].map((x) => <option key={x}>{x}</option>)}</select>
      <label className="chk"><input type="checkbox" checked={cocokSaja} onChange={(e) => setCocokSaja(e.target.checked)} /> Hanya yang sesuai kelas</label>
      <Btn kind="primary" icon="plus" disabled={!bisa.length || sibuk} onClick={semuanya}>{sibuk ? 'Menambahkan…' : `Tambahkan yang sesuai (${bisa.length})`}</Btn>
    </div>}>
      <p className="muted small">Setiap RPP sudah memuat tujuan, langkah per pertemuan, asesmen, kriteria ketercapaian, LKPD, bahan bacaan, dan soal beserta kuncinya (kecuali PAUD). Kolom Capaian Pembelajaran sengaja dikosongkan agar disalin dari naskah resmi. Draf Pendidikan Agama tersedia untuk enam agama, dan sebaiknya diperiksa pendidik agama masing-masing sebelum dipakai. Bahasa Daerah belum tersedia karena materinya berbeda di tiap daerah.</p>
      {!tampil.length ? <Empty icon="rpp">Tidak ada RPP siap pakai yang cocok dengan pilihan ini.</Empty> : (
        <div className="rpp-bank">{tampil.map((x) => (
          <article key={x.d.id}>
            <header><span className="pill">{x.d.jenjang} {x.d.tingkat.join(', ')}</span><span className="muted small">Semester {x.d.semester}</span></header>
            <h4>{x.d.topik}</h4>
            <p className="muted small">{namaMapelDraf(x.d)} · {x.d.pertemuan.length} pertemuan · {modelUntuk(x.d.jenjang).find((m) => m.id === x.d.model)?.nama}</p>
            <p className="small">{x.baru.length ? <>Untuk kelas <b>{x.baru.flatMap((g) => g.kelas.map((k) => k.nama)).join(', ')}</b></> : x.cocok.length ? <span className="pill ok">Sudah ada di daftar</span> : <span className="muted">Belum ada kelas yang sesuai</span>}</p>
            <footer><Btn icon="rapor" aria-label={`Lihat ${x.d.topik}`} onClick={() => printDoc(<RppDoc r={jadikanRpp(x.d, { tahunAjaran: ta, ...(x.cocok[0] ?? { kelas: [] }) })} />)}>Lihat</Btn><Btn kind="primary" icon="plus" aria-label={`Pakai ${x.d.topik}`} disabled={!x.baru.length || sibuk} onClick={() => pakai(x)}>Pakai</Btn></footer>
          </article>
        ))}</div>
      )}
    </Card>
  )
}

function Pantau({ kelas, semua, rpp, bolehMapel, nm, ng, onBuat }: { kelas: Rombel[]; semua: Rombel[]; rpp: Rpp[]; bolehMapel: (r: Rombel, m: string) => boolean; nm: (id?: string) => string | undefined; ng: (id?: string) => string; onBuat: (r: Rombel, mapelId?: string, guruId?: string) => void }) {
  const [kurang, setKurang] = useState(false)
  const baris = kelas.flatMap((r): { r: Rombel; mapelId?: string; guruId?: string; x: Rpp[] }[] => anakUsiaDini(r.jenjang)
    ? [{ r, guruId: r.waliKelasId, x: rpp.filter((p) => p.rombelIds.includes(r.id)) }]
    : ajar(r, semua).filter((p) => bolehMapel(r, p.mapelId)).map((p) => ({ r, mapelId: p.mapelId, guruId: p.guruId, x: rpp.filter((y) => y.mapelId === p.mapelId && y.rombelIds.includes(r.id)) })))
  const belum = baris.filter((b) => !b.x.length).length, tanpa = kelas.filter((r) => !anakUsiaDini(r.jenjang) && !ajar(r, semua).length)
  const tampil = kurang ? baris.filter((b) => !b.x.length) : baris
  return (
    <Card title="Ketersediaan RPP per kelas dan mata pelajaran" actions={<label className="chk"><input type="checkbox" checked={kurang} onChange={(e) => setKurang(e.target.checked)} /> Hanya yang belum ada ({belum})</label>}>
      {!!tanpa.length && <p className="muted small">Guru pengampu belum diisi untuk kelas {tanpa.map((r) => r.nama).join(', ')}. Lengkapi di menu Kelas / Rombel → Pembelajaran agar muncul di sini.</p>}
      {!tampil.length ? <Empty icon="rpp">{baris.length ? 'Semua mata pelajaran sudah memiliki RPP.' : 'Belum ada data pembelajaran pada tahun ajaran aktif.'}</Empty> : (
        <div className="table-wrap"><table className="tbl">
          <thead><tr><th>Kelas</th><th>Mata pelajaran</th><th>Guru</th><th className="c">Jumlah RPP</th><th className="c">Disetujui</th><th className="c">Status</th><th></th></tr></thead>
          <tbody>{tampil.map((b) => (
            <tr key={`${b.r.id}|${b.mapelId}`}><td><b>{b.r.nama}</b></td><td>{nm(b.mapelId) ?? 'Kegiatan terpadu PAUD'}</td><td>{ng(b.guruId)}</td><td className="c">{b.x.length}</td><td className="c">{b.x.filter((x) => x.status === 'disetujui').length}</td>
              <td className="c">{b.x.length ? <span className="pill ok">Tersedia</span> : <span className="pill bad">Belum ada</span>}</td>
              <td className="row-actions"><Btn kind="ghost" icon="plus" onClick={() => onBuat(b.r, b.mapelId, b.guruId)}>Buat</Btn></td></tr>
          ))}</tbody>
        </table></div>
      )}
    </Card>
  )
}

function Panduan() {
  return (
    <div className="rpp-panduan">
      <Card title="Dasar peraturan yang dipakai">
        <div className="table-wrap"><table className="tbl"><thead><tr><th>Peraturan / panduan</th><th>Tentang</th><th>Pemakaian di menu ini</th></tr></thead>
          <tbody>{REGULASI.map((x) => <tr key={x.nama}><td><b>{x.nama}</b></td><td>{x.tentang}</td><td>{x.pakai}</td></tr>)}</tbody></table></div>
        <p className="muted small">Yang wajib menurut Standar Proses adalah tujuan, langkah, dan asesmen; komponen lain bersifat anjuran dan boleh disederhanakan. Naskah CP tidak disertakan di aplikasi, jadi salin dari dokumen resmi yang berlaku.</p>
      </Card>
      <Card title="Penyesuaian per jenjang">
        <div className="table-wrap"><table className="tbl"><thead><tr><th>Jenjang</th><th>Fase</th><th className="c">Menit per JP</th><th>Kekhasan RPP</th></tr></thead><tbody>
          <tr><td><b>PAUD / TK</b></td><td>Fondasi</td><td className="c">per hari</td><td>Kegiatan harian terpadu melalui bermain, tiga elemen CP, asesmen observasi, anekdot, dan hasil karya</td></tr>
          <tr><td><b>SD</b></td><td>A (1–2), B (3–4), C (5–6)</td><td className="c">35</td><td>Konkret dan bertahap, lintas disiplin</td></tr>
          <tr><td><b>SMP</b></td><td>D (7–9)</td><td className="c">40</td><td>Per mata pelajaran dengan masalah atau penyelidikan</td></tr>
          <tr><td><b>SMA</b></td><td>E (10), F (11–12)</td><td className="c">45</td><td>Pendalaman konsep, penyelidikan, dan proyek</td></tr>
          <tr><td><b>SMK</b></td><td>E (10), F (11–12)</td><td className="c">45</td><td>Konsentrasi keahlian, K3LH, mitra industri, Teaching Factory, dan penilaian unjuk kerja</td></tr>
          <tr><td><b>PKBM</b></td><td>A–F menurut Paket A/B/C</td><td className="c">40</td><td>Moda tatap muka, tutorial, mandiri, dan SKK; sesuaikan menit JP dengan paketnya</td></tr>
        </tbody></table></div>
      </Card>
      <Card title="Alur kerja">
        <ol className="rpp-alur"><li><b>Susun.</b> Pilih kelas, mapel, topik, dan model.</li><li><b>Lengkapi.</b> Pakai Isi otomatis atau AI, lalu sesuaikan dengan kelas Anda.</li><li><b>Ajukan.</b> Kepala sekolah atau waka kurikulum memeriksa.</li><li><b>Setujui.</b> RPP terkunci dan siap dicetak.</li><li><b>Refleksi.</b> Catat hasil pembelajaran untuk perbaikan.</li></ol>
      </Card>
    </div>
  )
}

type Langkah = 'identitas' | 'identifikasi' | 'desain' | 'pengalaman' | 'asesmen' | 'lanjut' | 'lampiran'
const LANGKAH: [Langkah, string, string][] = [
  ['identitas', 'Identitas', 'Kelas, mapel, topik, waktu'], ['identifikasi', 'Identifikasi', 'Peserta didik, materi, profil lulusan'], ['desain', 'Desain Pembelajaran', 'CP, tujuan, strategi, sumber'],
  ['pengalaman', 'Pengalaman Belajar', 'Memahami, mengaplikasi, merefleksi'], ['asesmen', 'Asesmen', 'Awal, proses, akhir, dan KKTP'], ['lanjut', 'Tindak Lanjut', 'Diferensiasi dan refleksi'], ['lampiran', 'Lampiran', 'LKPD, bacaan, pustaka'],
]

function Penyusun({ awal, kelas, bolehUbah, pengesah, terbatas, bolehMapel, onClose }: { awal: Rpp; kelas: Rombel[]; bolehUbah: boolean; pengesah: boolean; terbatas: boolean; bolehMapel: (r: Rombel, m: string) => boolean; onClose: () => void }) {
  const sekolah = useSekolah(), mapel = useCol('mapel'), pegawai = useCol('pegawai'), rombel = useCol('rombel'), nilai = useCol('nilai'), sesi = useSesi()
  const [r, setR] = useState(awal), [asal, setAsal] = useState(awal), [lk, setLk] = useState<Langkah>('identitas'), [sibuk, setSibuk] = useState(false), [catatan, setCatatan] = useState('')
  const kunci = !bolehUbah || r.status === 'disetujui' || (r.status === 'diajukan' && !pengesah)
  const refleksi = bolehUbah && r.status === 'disetujui' // refleksi pendidik diisi setelah mengajar, saat RPP sudah terkunci
  const kotor = r !== asal, ud = anakUsiaDini(r.jenjang), p = periksaRpp(r)
  const set = (x: Partial<Rpp>) => setR((o) => ({ ...o, ...x }))
  const setIsi = (k: string, v: string) => setR((o) => ({ ...o, isi: { ...o.isi, [k]: v } }))
  const setPt = (i: number, x: Partial<RppPertemuan>) => setR((o) => ({ ...o, pertemuan: o.pertemuan.map((y, j) => (j === i ? { ...y, ...x } : y)) }))
  const setRb = (i: number, x: Partial<RppRubrik>) => setR((o) => ({ ...o, rubrik: o.rubrik.map((y, j) => (j === i ? { ...y, ...x } : y)) }))
  const utama = kelas.find((x) => x.id === r.rombelIds[0]) ?? rombel.find((x) => x.id === r.rombelIds[0])
  const paralel = kelas.filter((x) => x.jenjang === r.jenjang && x.tingkat === r.tingkat && (!r.mapelId || bolehMapel(x, r.mapelId)))
  const pilihanMapel = mapel.filter((m) => m.jenjang.includes(r.jenjang) && (!utama || bolehMapel(utama, m.id))).sort((a, b) => a.urutan - b.urutan)
  const tpNilai = nilai.find((n) => n.tahunAjaran === r.tahunAjaran && n.semester === r.semester && n.mapelId === r.mapelId && r.rombelIds.includes(n.rombelId) && n.tujuan.length)?.tujuan.filter((t) => t.trim()) ?? []
  const konteks: KonteksRpp = { mapel: mapel.find((m) => m.id === r.mapelId)?.nama, tujuan: tpNilai }
  const gantiWaktu = (jp: number, menitJp: number) => { const m = bagiWaktu(totalMenit({ jp, menitJp })); set({ jp, menitJp, pertemuan: r.pertemuan.map((x) => ({ ...x, menit: m })) }) }
  const gantiKelas = (id: string) => {
    const k = kelas.find((x) => x.id === id); if (!k) return
    const beda = k.jenjang !== r.jenjang, menitJp = beda ? MENIT_JP[k.jenjang] : r.menitJp, jp = beda ? (anakUsiaDini(k.jenjang) ? 1 : 2) : r.jp, m = bagiWaktu(totalMenit({ jp, menitJp }))
    const mapelId = r.mapelId && mapel.find((x) => x.id === r.mapelId)?.jenjang.includes(k.jenjang) && bolehMapel(k, r.mapelId) ? r.mapelId : undefined
    set({ rombelIds: [id], jenjang: k.jenjang, tingkat: k.tingkat, fase: fase(k), kurikulumId: k.kurikulumId, mapelId, guruId: terbatas ? r.guruId : pengampu(k, rombel, mapelId) ?? r.guruId, jp, menitJp, model: beda ? modelUntuk(k.jenjang)[0].id : r.model, elemen: anakUsiaDini(k.jenjang) ? r.elemen ?? [] : undefined, pertemuan: beda ? r.pertemuan.map((x) => ({ ...x, menit: m })) : r.pertemuan })
  }
  const jumlahPertemuan = (n: number) => set({ pertemuan: Array.from({ length: Math.min(12, Math.max(1, n || 1)) }, (_, i) => r.pertemuan[i] ?? pertemuanKosong(totalMenit(r))) })
  const kurangiPertemuan = async (n: number) => {
    const buang = r.pertemuan.slice(Math.max(1, n || 1)).some((x) => TAHAP.some((t) => x[t.k].trim()))
    if (buang && !(await tanya('Mengurangi pertemuan akan menghapus langkah yang sudah ditulis. Hapus pertemuan terakhir?', 'Hapus'))) return
    jumlahPertemuan(n)
  }
  const perluTopik = () => { if (r.topik.trim()) return false; setLk('identitas'); toast('Isi topik / materi terlebih dahulu.'); return true }
  const otomatis = () => { if (perluTopik()) return; setR(susunOtomatis(r, konteks)); toast('Kolom kosong diisi. Periksa dan sesuaikan dengan kelas Anda.') }
  const denganAi = async () => {
    if (perluTopik() || !aiSiap(sekolah.ai)) return
    setSibuk(true)
    try { const x = promptRpp(r, konteks), jawab = await panggilAi(sekolah.ai, x.sistem, x.user, Math.min(8000, 3000 + r.pertemuan.length * 700)); setR((o) => terapkanAi(o, jawab)); toast('Rancangan AI mengisi kolom kosong. Wajib diperiksa pendidik.') }
    catch (e) { toast((e as Error).message) } finally { setSibuk(false) }
  }
  const ulangLangkah = async () => {
    if (perluTopik()) return
    if (r.pertemuan.some((x) => TAHAP.some((t) => x[t.k].trim())) && !(await tanya('Ganti semua langkah pembelajaran dengan langkah dari model yang dipilih? Tulisan pada langkah akan hilang.', 'Ganti'))) return
    set({ pertemuan: r.pertemuan.map((x, i) => ({ ...langkahModel(r, i, r.pertemuan.length), menit: x.menit })) })
  }
  const simpan = async (x: Partial<Rpp> = {}, pesan = 'RPP disimpan') => {
    const d: Rpp = { ...r, ...x, diubah: new Date().toISOString() }
    if (!d.topik.trim()) { perluTopik(); return false }
    await put('rpp', d); setR(d); setAsal(d); toast(pesan); return true
  }
  const ajukan = async () => { if (p.pokok.length) return toast(`Lengkapi dulu: ${p.pokok.join(', ')}.`); await simpan({ status: 'diajukan', tanggalStatus: today() }, 'RPP diajukan untuk diperiksa') }
  const putuskan = async (status: StatusRpp) => {
    if (status === 'disetujui' && p.pokok.length) return toast(`Belum dapat disetujui. Lengkapi: ${p.pokok.join(', ')}.`)
    if (status === 'revisi' && !catatan.trim()) return toast('Tulis catatan perbaikan terlebih dahulu.')
    await simpan({ status, catatan: catatan.trim() || (status === 'disetujui' ? undefined : r.catatan), pemeriksa: sesi?.akun.nama, tanggalStatus: today() }, status === 'disetujui' ? 'RPP disetujui dan dikunci' : status === 'revisi' ? 'RPP dikembalikan untuk direvisi' : 'Kunci RPP dibuka')
    setCatatan('')
  }
  const tutup = async () => { if (!kotor || (kunci && !refleksi) || (await tanya('Perubahan belum disimpan. Tutup tanpa menyimpan?', 'Tutup'))) onClose() }
  const kolom = (b: keyof typeof KOLOM): ReactNode => kolomUntuk(b, r.jenjang).map((f) => (
    <Field key={f.k} label={labelKolom(f, r.kurikulumId) + (f.k === 'tujuan' ? '*' : '')} hint={f.ket} span={f.baris > 2 || f.k === 'tujuan' ? 2 : 1}>
      <textarea rows={f.baris + 1} readOnly={kunci && !(refleksi && f.k === 'refleksiGuru')} placeholder={f.ph} value={r.isi[f.k] ?? ''} onChange={(e) => setIsi(f.k, e.target.value)} />
    </Field>
  ))
  const beres: Record<Langkah, boolean> = {
    identitas: !p.pokok.some((x) => ['Topik / materi', 'Kelas', 'Penyusun', 'Mata pelajaran'].includes(x)), identifikasi: !!r.dimensi.length && !!r.isi.kesiapan?.trim() && !!r.isi.materi?.trim(), desain: !!r.isi.tujuan?.trim() && !!r.isi.cp?.trim(),
    pengalaman: !p.pokok.includes('Langkah pembelajaran'), asesmen: !p.pokok.includes('Asesmen'), lanjut: !!r.isi.diferensiasi?.trim(), lampiran: kolomUntuk('lampiran', r.jenjang).some((f) => r.isi[f.k]?.trim()),
  }
  const idx = LANGKAH.findIndex((x) => x[0] === lk)
  const pilih = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
  return (
    <Modal besar title={r.topik.trim() ? `RPP: ${r.topik}` : 'RPP baru'} onClose={tutup} footer={<>
      <span className="muted small rpp-ket">{kunci ? (r.status === 'disetujui' ? `Disetujui ${r.pemeriksa ?? ''}${r.tanggalStatus ? `, ${fmtTanggal(r.tanggalStatus)}` : ''}` : r.status === 'diajukan' ? 'Sedang diperiksa' : 'Hanya dapat dilihat') : kotor ? 'Ada perubahan yang belum disimpan' : ''}</span>
      <Btn icon="rapor" onClick={() => printDoc(<RppDoc r={r} />)}>Pratinjau cetak</Btn>
      {(!kunci || (refleksi && kotor)) && <Btn onClick={() => simpan()}>Simpan</Btn>}
      {!kunci && r.status !== 'diajukan' && <Btn kind="primary" onClick={ajukan}>Ajukan persetujuan</Btn>}
      {pengesah && r.status === 'diajukan' && <><Btn onClick={() => putuskan('revisi')}>Minta revisi</Btn><Btn kind="primary" icon="validasi" onClick={() => putuskan('disetujui')}>Setujui</Btn></>}
      {pengesah && r.status === 'disetujui' && <Btn icon="kunci" onClick={() => putuskan('draf')}>Buka kunci</Btn>}
    </>}>
      <div className="rpp-susun">
        <nav className="rpp-nav" aria-label="Bagian RPP">
          <div className="rpp-maju"><Status s={r.status} /><Persen n={p.persen} /></div>
          {LANGKAH.map(([id, l, k], i) => <button key={id} type="button" className={`${lk === id ? 'on' : ''} ${beres[id] ? 'beres' : ''}`} aria-current={lk === id ? 'step' : undefined} onClick={() => setLk(id)}><i>{beres[id] ? <Icon name="cek" size={14} /> : i + 1}</i><span><b>{l}</b><small>{k}</small></span></button>)}
        </nav>
        <div className="rpp-isi" key={lk}>
          <header className="rpp-judul"><div><h3>{LANGKAH[idx][1]}</h3><p>{LANGKAH[idx][2]}</p></div>
            {!kunci && <div className="rpp-bantu"><Btn icon="cek" onClick={otomatis} title="Mengisi semua kolom yang masih kosong di setiap bagian, tanpa internet">Isi otomatis</Btn>{aiSiap(sekolah.ai) && <Btn icon="ai" disabled={sibuk} onClick={denganAi}>{sibuk ? 'Menyusun…' : 'Susun dengan AI'}</Btn>}</div>}
          </header>
          {r.catatan && r.status !== 'disetujui' && <div className="rpp-catatan"><b>Catatan pemeriksa:</b> {r.catatan}</div>}
          {pengesah && r.status === 'diajukan' && <Field label="Catatan pemeriksaan (wajib bila meminta revisi)"><textarea rows={2} value={catatan} onChange={(e) => setCatatan(e.target.value)} /></Field>}

          {lk === 'identitas' && <fieldset disabled={kunci}>
            <div className="form-grid">
              <Field label={ud ? 'Tema / topik kegiatan*' : 'Topik / materi*'} span={4}><input autoFocus value={r.topik} placeholder={ud ? 'mis. Tanaman di sekitarku' : 'mis. Pecahan senilai'} onChange={(e) => set({ topik: e.target.value })} /></Field>
              <Field label="Kelas*"><select value={r.rombelIds[0] ?? ''} onChange={(e) => gantiKelas(e.target.value)}>{!kelas.some((x) => x.id === r.rombelIds[0]) && <option value={r.rombelIds[0] ?? ''}>{utama?.nama ?? 'Pilih kelas'}</option>}{kelas.map((x) => <option key={x.id} value={x.id}>{x.nama} ({x.jenjang})</option>)}</select></Field>
              {ud ? <Field label="Fase"><input readOnly value="Fondasi" /></Field> : <Field label="Mata pelajaran*"><select value={r.mapelId ?? ''} onChange={(e) => { const mapelId = e.target.value || undefined; set({ mapelId, guruId: terbatas || !utama ? r.guruId : pengampu(utama, rombel, mapelId) ?? r.guruId }) }}><option value="">Pilih mata pelajaran</option>{pilihanMapel.map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}</select></Field>}
              <Field label="Penyusun*"><select disabled={terbatas} value={r.guruId ?? ''} onChange={(e) => set({ guruId: e.target.value || undefined })}><option value="">Pilih guru</option>{pegawai.filter((x) => x.id === r.guruId || /guru|kepala|tutor|pendidik/i.test(`${x.jenis} ${x.jabatan ?? ''}`)).map((x) => <option key={x.id} value={x.id}>{namaPegawai(x)}</option>)}</select></Field>
              <Field label="Semester"><select value={r.semester} onChange={(e) => set({ semester: Number(e.target.value) as 1 | 2 })}><option value={1}>1 (Ganjil)</option><option value={2}>2 (Genap)</option></select></Field>
              <Field label={ud ? 'Jumlah hari' : 'Jumlah pertemuan'}><input type="number" min={1} max={12} value={r.pertemuan.length} onChange={(e) => { const n = Number(e.target.value); if (n) void kurangiPertemuan(n) }} /></Field>
              {!ud && <Field label="JP per pertemuan"><input type="number" min={1} max={12} value={r.jp} onChange={(e) => gantiWaktu(Math.min(12, Math.max(1, Number(e.target.value) || 1)), r.menitJp)} /></Field>}
              <Field label={ud ? 'Menit per hari' : 'Menit per JP'}><input type="number" min={5} max={480} value={r.menitJp || ''} onChange={(e) => gantiWaktu(r.jp, Math.min(480, Number(e.target.value) || 0))} /></Field>
              <Field label="Tanggal pelaksanaan"><input type="date" value={r.tanggal ?? ''} onChange={(e) => set({ tanggal: e.target.value || undefined })} /></Field>
            </div>
            {paralel.length > 1 && <><h4 className="sec">Berlaku juga untuk kelas paralel</h4><div className="chips">{paralel.map((x) => <label key={x.id} className={`chip ${r.rombelIds.includes(x.id) ? 'on' : ''}`}><input type="checkbox" checked={r.rombelIds.includes(x.id)} disabled={x.id === r.rombelIds[0]} onChange={() => set({ rombelIds: pilih(r.rombelIds, x.id) })} />{x.nama}</label>)}</div></>}
            <h4 className="sec">Model pembelajaran</h4>
            <div className="rpp-model">{modelUntuk(r.jenjang).map((m) => <button key={m.id} type="button" aria-pressed={r.model === m.id} className={r.model === m.id ? 'on' : ''} onClick={() => set({ model: m.id })}><b>{m.nama}</b><small>{m.metode}</small></button>)}</div>
          </fieldset>}

          {lk === 'identifikasi' && <fieldset disabled={kunci}>
            <div className="form-grid g2">{kolom('identifikasi')}</div>
            <h4 className="sec">Dimensi profil lulusan</h4>
            <div className="chips">{DIMENSI.map((d) => <label key={d} className={`chip ${r.dimensi.includes(d) ? 'on' : ''}`}><input type="checkbox" checked={r.dimensi.includes(d)} onChange={() => set({ dimensi: DIMENSI.filter((x) => pilih(r.dimensi, d).includes(x)) })} />{d}</label>)}</div>
            {ud && <><h4 className="sec">Elemen Capaian Pembelajaran fase Fondasi</h4><div className="chips">{ELEMEN_FONDASI.map((d) => <label key={d} className={`chip ${r.elemen?.includes(d) ? 'on' : ''}`}><input type="checkbox" checked={!!r.elemen?.includes(d)} onChange={() => set({ elemen: ELEMEN_FONDASI.filter((x) => pilih(r.elemen ?? [], d).includes(x)) })} />{d}</label>)}</div></>}
          </fieldset>}

          {lk === 'desain' && <>
            {!kunci && !!tpNilai.length && <p className="rpp-tip"><span>Ada {tpNilai.length} tujuan pembelajaran di menu Penilaian untuk kelas dan mapel ini.</span><Btn onClick={() => setIsi('tujuan', [...new Set([...(r.isi.tujuan ?? '').split('\n').filter((x) => x.trim()), ...tpNilai])].join('\n'))}>Ambil tujuan</Btn></p>}
            <div className="form-grid g2">{kolom('desain')}</div>
          </>}

          {lk === 'pengalaman' && <>
            {!kunci && <p className="rpp-tip"><span>Model: <b>{modelUntuk(r.jenjang).find((m) => m.id === r.model)?.nama}</b>. Waktu tiap {ud ? 'hari' : 'pertemuan'} {totalMenit(r)} menit.</span><Btn onClick={ulangLangkah}>Susun ulang langkah dari model</Btn></p>}
            {r.pertemuan.map((x, i) => { const jml = x.menit.reduce((a, b) => a + b, 0); return (
              <section key={i} className="rpp-pt">
                <header><b>{ud ? 'Hari' : 'Pertemuan'} {i + 1}</b><input aria-label={`Subtopik pertemuan ${i + 1}`} readOnly={kunci} placeholder="Subtopik (opsional)" value={x.topik} onChange={(e) => setPt(i, { topik: e.target.value })} /><span className={`pill ${jml === totalMenit(r) ? 'ok' : 'warn'}`}>{jml} / {totalMenit(r)} menit</span></header>
                {TAHAP.map((t, j) => (
                  <div key={t.k} className={`rpp-tahap-f ${t.inti ? 'inti' : ''}`}>
                    <div><b>{t.l}</b>{t.inti && <small>Kegiatan inti</small>}<label><input type="number" min={0} max={480} aria-label={`Menit ${t.l} pertemuan ${i + 1}`} readOnly={kunci} value={x.menit[j]} onChange={(e) => setPt(i, { menit: x.menit.map((v, q) => (q === j ? Math.max(0, Number(e.target.value) || 0) : v)) })} /> menit</label></div>
                    <textarea aria-label={`${t.l} pertemuan ${i + 1}`} rows={4} readOnly={kunci} value={x[t.k]} onChange={(e) => setPt(i, { [t.k]: e.target.value })} />
                  </div>
                ))}
              </section>
            ) })}
            {!kunci && r.pertemuan.length < 12 && <Btn icon="plus" onClick={() => jumlahPertemuan(r.pertemuan.length + 1)}>Tambah {ud ? 'hari' : 'pertemuan'}</Btn>}
          </>}

          {lk === 'asesmen' && <>
            <div className="form-grid g2">{kolom('asesmen')}</div>
            <h4 className="sec">Kriteria ketercapaian tujuan pembelajaran (KKTP)</h4>
            {!!r.rubrik.length && <div className="table-wrap"><table className="tbl rpp-rb"><thead><tr><th>Aspek</th>{(ud ? ['Mulai muncul', 'Berkembang', 'Sesuai harapan', 'Sangat berkembang'] : ['Perlu bimbingan', 'Cukup', 'Baik', 'Sangat baik']).map((x) => <th key={x}>{x}</th>)}{!kunci && <th></th>}</tr></thead>
              <tbody>{r.rubrik.map((x, i) => <tr key={i}>{(['aspek', 'a', 'b', 'c', 'd'] as const).map((k) => <td key={k}><textarea rows={3} aria-label={`KKTP ${i + 1} ${k}`} readOnly={kunci} value={x[k]} onChange={(e) => setRb(i, { [k]: e.target.value })} /></td>)}{!kunci && <td><Btn kind="ghost" icon="trash" aria-label={`Hapus aspek ${i + 1}`} onClick={() => set({ rubrik: r.rubrik.filter((_, j) => j !== i) })} /></td>}</tr>)}</tbody></table></div>}
            {!kunci && <Btn icon="plus" onClick={() => set({ rubrik: [...r.rubrik, { aspek: '', a: '', b: '', c: '', d: '' }] })}>Tambah aspek</Btn>}
          </>}
          {lk === 'lanjut' && <div className="form-grid g2">{kolom('lanjut')}</div>}
          {lk === 'lampiran' && <div className="form-grid g2">{kolom('lampiran')}</div>}

          <footer className="rpp-kaki">
            <Btn disabled={!idx} onClick={() => setLk(LANGKAH[idx - 1][0])}>Sebelumnya</Btn>
            {!kunci && !!p.pokok.length && <span className="muted small">Wajib dilengkapi: {p.pokok.join(', ')}</span>}
            <Btn disabled={idx === LANGKAH.length - 1} onClick={() => setLk(LANGKAH[idx + 1][0])}>Berikutnya</Btn>
          </footer>
        </div>
      </div>
    </Modal>
  )
}
