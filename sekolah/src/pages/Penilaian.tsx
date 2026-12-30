import { KUNCI_FOTO, fotoDari, simpanFoto } from '../fotoKegiatan'
import { cocokAgama } from '../agama'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { getKurikulum, type Baris } from '../curricula'
import { aiSiap, isiNama, variasiHint, jalankanBatch, panggilAi, promptMapel, promptPaud, systemPrompt } from '../ai'
import { tpScores } from '../curricula'
import { NAMA_RUMPUN, rumpunDari } from '../bankMapel'
import { NAMA_TINGKAT, tingkatDari } from '../deskripsiRapor'
import { PilihTemplate } from '../PilihTemplate'
import { isiTemplate } from '../templateRapor'
import { LABEL_BANK, buatNarasi, bintang, elemenDari, kelompokUsia, type Capaian } from '../narasiPaud'
import { NilaiExcel } from '../PanelNilaiExcel'
import { PanelLeger, PanelRemedial, PanelRiwayat, terapkanRemedial } from '../PanelLeger'
import { bandingNilai, buatRiwayat } from '../legerNilai'
import { gabungDraf } from '../gabung'
import { getSesi } from '../security/sesi'
import { put, useCol, useSekolah } from '../store'
import type { LembarNilai } from '../types'
import { useCakupan } from '../security/cakupan'
import { Btn, Card, Empty, PageHead, Tabs, toast } from '../ui'
import { fotoKecil, parseIso, uid } from '../util'

export default function Penilaian() {
  const sekolah = useSekolah()
  const rombel = useCol('rombel')
  const mapel = useCol('mapel')
  const siswa = useCol('siswa')
  const nilai = useCol('nilai')
  const arsip = useCol('arsip')
  const cak = useCakupan()
  const rombelAktif = rombel.filter((r) => r.tahunAjaran === sekolah.tahunAjaranAktif && cak.rombel(r)).sort((a, b) => a.nama.localeCompare(b.nama, 'id', { numeric: true }))
  const [rid, setRid] = useState('')
  const [mid, setMid] = useState('')
  const [sem, setSem] = useState<1 | 2>(sekolah.semesterAktif)
  useEffect(() => setSem(sekolah.semesterAktif), [sekolah.semesterAktif])

  const r = rombelAktif.find((x) => x.id === rid) ?? rombelAktif[0]
  const mapelR = useMemo(() => (r ? mapel.filter((m) => m.jenjang.includes(r.jenjang) && cak.mapel(r, m.id)).sort((a, b) => a.urutan - b.urutan) : []), [mapel, r, cak])
  const m = mapelR.find((x) => x.id === mid) ?? mapelR[0]
  const kur = getKurikulum(r?.kurikulumId)
  const kkm = m?.kkm ?? 70
  const id = r && m ? `${r.tahunAjaran}|${sem}|${r.id}|${m.id}` : ''
  const ada = nilai.find((n) => n.id === id)

  const [tujuan, setTujuan] = useState<string[]>([])
  const [data, setData] = useState<LembarNilai['data']>({})
  const [dirty, setDirty] = useState(false)
  const dasar = useRef<{ id: string; tujuan: string[]; data: LembarNilai['data'] }>({ id: '', tujuan: [], data: {} })
  const [varian, setVarian] = useState<Record<string, number>>({})
  const [sibukAi, setSibukAi] = useState<Record<string, boolean>>({})
  const [excel, setExcel] = useState(false)
  const [tab, setTab] = useState<'isi' | 'leger' | 'remedial' | 'riwayat'>('isi')
  const [progAi, setProgAi] = useState('')
  useEffect(() => {
    // Lembar yang sama diperbarui perangkat lain: isian yang sedang diketik tetap dipertahankan.
    const lama = dasar.current, baru = { id, tujuan: ada?.tujuan ?? [], data: ada?.data ?? {} }
    dasar.current = baru
    if (lama.id === id) { setTujuan((d) => gabungDraf(lama.tujuan, d, baru.tujuan)); setData((d) => gabungDraf(lama.data, d, baru.data)); return }
    setTujuan(baru.tujuan)
    setData(baru.data)
    setDirty(false)
  }, [id, ada])

  if (!rombelAktif.length) return <div><PageHead title="Penilaian" /><Empty>{cak.alasan || 'Belum ada rombel pada tahun ajaran aktif.'}</Empty></div>
  if (!r || !m) return <div><PageHead title="Penilaian" /><Empty>Belum ada mata pelajaran untuk jenjang {r?.jenjang}. Tambahkan di menu Mata Pelajaran.</Empty></div>

  const sekelas = r.siswaIds.map((i) => siswa.find((s) => s.id === i)).filter((s): s is NonNullable<typeof s> => !!s).sort((a, b) => a.nama.localeCompare(b.nama))
  const anggota = sekelas.filter((x) => data[x.id] || cocokAgama(m.nama, x.agama))
  const pakaiTujuan = kur.komponen.some((k) => k.perTujuan) || !!kur.naratif
  const tglRapor = parseIso(sekolah.tanggalRapor ?? new Date().toISOString().slice(0, 10))
  const bank = arsip.filter((a) => a.register === 'bank-narasi')
  const narasiUntuk = (sid: string, variasi = 0) => {
    const sw = siswa.find((x) => x.id === sid)
    const c = data[sid]?.capaian as Capaian | undefined
    if (!sw || !c) return undefined
    return buatNarasi({ nama: sw.namaPanggilan || sw.nama.split(' ')[0], namaMapel: m.nama, capaian: c, tujuan, usia: kelompokUsia(sw.tanggalLahir, tglRapor), bank, variasi, seed: sw.id })
  }
  const narasiSemua = () => {
    let n = 0
    setData((d) => {
      const out = { ...d }
      for (const sw of anggota) {
        if (!out[sw.id]?.capaian || String(out[sw.id]?.deskripsi ?? '').trim()) continue
        const t = narasiUntuk(sw.id)
        if (t) { out[sw.id] = { ...out[sw.id], deskripsi: t }; n++ }
      }
      return out
    })
    setDirty(true)
    setTimeout(() => toast(n ? `${n} narasi dibuat. Periksa dan sunting sebelum disimpan.` : 'Tidak ada baris kosong yang sudah diberi capaian.'), 0)
  }

  const [pilih, setPilih] = useState('')
  /** Jendela template untuk satu murid, disaring menurut capaian atau nilainya. */
  const jendela = (sid: string) => {
    const sw = siswa.find((x) => x.id === sid), row = data[sid], teksKe = kur.komponen.find((k) => k.type === 'text')?.key
    if (!sw || !teksKe) return null
    const tp = tpScores(row ?? {}, tujuan).sort((a, b) => b.v - a.v), n = kur.hitung(row ?? {}, tujuan, kkm).nilai, belum = tp.filter((x) => x.v < kkm).reverse().slice(0, 2)
    const lemah = belum.length ? belum : tp.length > 1 && tp[0].v - tp[tp.length - 1].v >= 3 ? [tp[tp.length - 1]] : [], kuat = tp.filter((x) => x.v >= kkm && !lemah.includes(x)).slice(0, 2)
    const awal: Record<string, string> = kur.naratif ? { elemen: LABEL_BANK[elemenDari(m.nama)], usia: kelompokUsia(sw.tanggalLahir, tglRapor) ?? '', capaian: String(row?.capaian ?? '') }
      : { bagian: 'Paragraf lengkap', jenjang: r.jenjang, rumpun: NAMA_RUMPUN[rumpunDari(m.nama)], tingkat: n === undefined ? '' : NAMA_TINGKAT[tingkatDari(n, kkm)] }
    return <PilihTemplate judul={`Template ${kur.naratif ? 'narasi' : 'deskripsi'}: ${sw.nama}`} register={kur.naratif ? 'bank-narasi' : 'bank-deskripsi'} awal={awal} onClose={() => setPilih('')}
      isi={(t) => isiTemplate(t, { nama: sw.namaPanggilan || sw.nama.split(' ')[0], mapel: m.nama, tp: kuat.map((x) => x.t), tp2: lemah.map((x) => x.t) })}
      onPilih={(t) => { setCell(sid, teksKe, t); if (!kur.naratif) setCell(sid, 'modeDesk', 'manual'); toast('Template dimasukkan. Periksa, lalu simpan nilai.') }} />
  }
  const aiOn = aiSiap(sekolah.ai)
  const kunciTeks = kur.komponen.find((k) => k.type === 'text')?.key
  const CAP: Record<string, string> = { BB: 'Belum Berkembang (BB)', MB: 'Mulai Berkembang (MB)', BSH: 'Berkembang Sesuai Harapan (BSH)', BSB: 'Berkembang Sangat Baik (BSB)' }
  /** Skor siap-kirim untuk satu murid; undefined bila belum ada data nilai/capaian. */
  const promptAi = (sid: string) => {
    const sw = siswa.find((x) => x.id === sid)
    const row = data[sid]
    if (!sw || !row || !kunciTeks) return undefined
    const lama = String(row[kunciTeks] ?? '')
    if (kur.naratif) {
      const c = String(row.capaian ?? '')
      if (!c) return undefined
      return promptPaud({ mapel: m.nama, capaian: CAP[c] ?? c, tujuan, usia: kelompokUsia(sw.tanggalLahir, tglRapor), teksGuru: lama })
    }
    const tp = tpScores(row, tujuan)
    const lain = kur.komponen.filter((k) => k.type === 'number' && !k.perTujuan).map((k) => ({ label: k.label, nilai: row[k.key] })).filter((x): x is { label: string; nilai: number } => typeof x.nilai === 'number')
    if (!tp.length && !lain.length) return undefined
    const h = kur.hitung(row, tujuan, kkm)
    return promptMapel({ mapel: m.nama, kelas: r.nama, jenjang: r.jenjang, kurikulum: kur.nama, kkm, tujuan: tp.map((x) => ({ tp: x.t, nilai: x.v })), komponenLain: lain, nilaiAkhir: h.nilai, predikat: h.predikat, teksGuru: lama })
  }
  const narasiAi = async (sid: string) => {
    const sw = siswa.find((x) => x.id === sid)
    const pr = promptAi(sid)
    if (!sw || !pr || !kunciTeks || !sekolah.ai) throw new Error(kur.naratif ? 'Pilih capaian dulu.' : 'Isi nilai dulu.')
    const t = await panggilAi(sekolah.ai, systemPrompt(sekolah.ai, kur.naratif ? 'paud' : 'mapel', kur.asal === 'Internasional'), pr + (sekolah.ai.humanize === false ? '' : variasiHint(sid)))
    setCell(sid, kunciTeks, isiNama(t, sw.namaPanggilan || sw.nama.split(' ')[0]))
  }
  const narasiAiSatu = async (sid: string) => {
    setSibukAi((x) => ({ ...x, [sid]: true }))
    try { await narasiAi(sid); toast('Narasi AI dibuat. Periksa dan sunting sebelum disimpan.') } catch (e) { toast((e as Error).message) }
    setSibukAi((x) => ({ ...x, [sid]: false }))
  }
  const narasiAiSemua = async () => {
    const target = anggota.filter((sw) => promptAi(sw.id) && !String(data[sw.id]?.[kunciTeks ?? ''] ?? '').trim())
    if (!target.length) return toast('Tidak ada baris kosong yang sudah memiliki nilai/capaian.')
    setProgAi(`0/${target.length}`)
    const { gagal, galat } = await jalankanBatch(target, (sw) => narasiAi(sw.id), 3, (n) => setProgAi(`${n}/${target.length}`))
    setProgAi('')
    toast(gagal ? `${target.length - gagal} narasi dibuat, ${gagal} gagal: ${galat}` : `${target.length} narasi AI dibuat. Periksa dan sunting sebelum disimpan.`)
  }

  const gantiModeDesk = (sid: string, mode: 'otomatis' | 'ai' | 'manual', teksSaatIni?: string) => {
    setData((d) => ({ ...d, [sid]: { ...d[sid], modeDesk: mode } }))
    setDirty(true)
    if (mode === 'ai') void narasiAiSatu(sid)
    if (mode === 'manual' && kunciTeks && !String(data[sid]?.[kunciTeks] ?? '').trim() && teksSaatIni) setCell(sid, kunciTeks, teksSaatIni)
  }
  const setCell = (sid: string, key: string, v: string | number | undefined) => {
    setData((d) => {
      const o = { ...d[sid], [key]: v }
      if (!kur.naratif && key === kunciTeks && typeof v === 'string' && v.trim() && o.modeDesk !== 'ai') o.modeDesk = 'manual'
      return { ...d, [sid]: o }
    })
    setDirty(true)
  }
  const simpan = async () => {
    const l: LembarNilai = { id, tahunAjaran: r.tahunAjaran, semester: sem, rombelId: r.id, mapelId: m.id, tujuan, data }, ubah = bandingNilai(ada, l)
    await put('nilai', l)
    setDirty(false)
    if (ubah.length) await put('arsip', buatRiwayat(uid(), l, ubah, getSesi()?.akun))
    const baru = await terapkanRemedial(l, r, m)
    toast(`Nilai ${m.nama} ${r.nama} disimpan${baru ? `. ${baru} siswa masuk daftar remedial` : ''}`)
  }

  const cols = kur.komponen.flatMap((k) => (k.perTujuan ? tujuan.map((t, i) => ({ ...k, key: `tp${i}`, label: `${k.perTujuan ? 'TP' : ''}${i + 1}`, title: t })) : [{ ...k, title: k.label }]))

  return (
    <div>
      <PageHead title="Penilaian" sub={`${kur.nama}${kur.naratif ? '' : ` · KKM/KKTP ${kkm}`} · TA ${r.tahunAjaran} Semester ${sem}`}>
        {tab === 'isi' && <>{aiOn && kunciTeks && <Btn icon="ai" onClick={narasiAiSemua} disabled={!!progAi} title="Susun narasi dengan AI untuk baris yang masih kosong, berdasarkan nilai/capaian">{progAi ? `Narasi AI ${progAi}` : 'Narasi AI (yang kosong)'}</Btn>}
        {kur.naratif && <Btn icon="edit" onClick={narasiSemua} title="Isi narasi untuk anak yang capaiannya sudah dipilih tetapi narasinya masih kosong">Buat narasi yang kosong</Btn>}
        <Btn icon="upload" onClick={() => setExcel(true)} disabled={!anggota.length}>Excel</Btn>
        <Btn kind="primary" onClick={simpan} disabled={!dirty}>{ada && !dirty ? 'Tersimpan' : 'Simpan nilai'}</Btn></>}
      </PageHead>
      {excel && <NilaiExcel cols={cols} siswa={anggota} data={data} info={{ id, mapel: m.nama, kelas: r.nama, semester: sem, tahunAjaran: r.tahunAjaran }} catatan={pakaiTujuan && !tujuan.length && !kur.naratif ? `Tambahkan ${kur.istilahTujuan.split(' (')[0].toLowerCase()} lebih dahulu agar kolom nilai per tujuan ikut di template.` : ''} onClose={() => setExcel(false)} onTerap={(b) => { for (const x of b) for (const [k, v] of Object.entries(x.ubah)) setCell(x.sid!, k, v) }} />}
      <Tabs tabs={[['isi', 'Isi nilai'], ['leger', 'Leger kelas'], ['remedial', 'Remedial'], ['riwayat', 'Riwayat perubahan']]} value={tab} onChange={setTab} />
      <div className="filters bar">
        <select value={r.id} onChange={(e) => { setRid(e.target.value); setMid('') }} aria-label="Rombel">{rombelAktif.map((x) => <option key={x.id} value={x.id}>{x.nama} ({x.jenjang})</option>)}</select>
        {tab === 'isi' && <select value={m.id} onChange={(e) => setMid(e.target.value)} aria-label="Mata pelajaran">{mapelR.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select>}
        <select value={sem} onChange={(e) => setSem(Number(e.target.value) as 1 | 2)} aria-label="Semester"><option value={1}>Semester 1 (Ganjil)</option><option value={2}>Semester 2 (Genap)</option></select>
      </div>

      {tab !== 'isi' && dirty && <p className="notice">Nilai {m.nama} yang baru diketik belum disimpan, jadi belum masuk ke tab ini.</p>}
      {tab === 'leger' && <PanelLeger r={r} sem={sem} mapel={mapelR} anggota={sekelas} sebagian={cak.terbatas && !cak.wali(r)} />}
      {tab === 'remedial' && <PanelRemedial r={r} sem={sem} mapel={mapelR} anggota={sekelas} />}
      {tab === 'riwayat' && <PanelRiwayat r={r} sem={sem} mapel={mapelR} anggota={sekelas} />}

      {tab === 'isi' && <>{pakaiTujuan && (
        <Card title={kur.istilahTujuan} className="mb">
          <ol className="tp-list">
            {tujuan.map((t, i) => (
              <li key={i}>
                <input aria-label={`Rumusan tujuan ${i + 1}`} value={t} placeholder={`Rumusan ${kur.istilahTujuan.split(' (')[0].toLowerCase()} ${i + 1}`} onChange={(e) => { const n = [...tujuan]; n[i] = e.target.value; setTujuan(n); setDirty(true) }} />
                <Btn icon="trash" kind="ghost" title="Hapus" onClick={() => {
                  // geser nilai tp setelah indeks i agar tetap sejajar
                  const n = tujuan.filter((_, j) => j !== i)
                  setData((d) => Object.fromEntries(Object.entries(d).map(([sid, row]) => {
                    const nr: Baris = { ...row }
                    for (let j = i; j < tujuan.length; j++) nr[`tp${j}`] = row[`tp${j + 1}`]
                    delete nr[`tp${tujuan.length - 1}`]
                    return [sid, nr]
                  })))
                  setTujuan(n); setDirty(true)
                }} />
              </li>
            ))}
          </ol>
          <Btn icon="plus" onClick={() => { setTujuan([...tujuan, '']); setDirty(true) }}>Tambah {kur.istilahTujuan.split(' (')[0].toLowerCase()}</Btn>
          {!tujuan.length && <p className="muted small">Tambahkan minimal satu {kur.istilahTujuan.split(' (')[0].toLowerCase()} agar kolom nilai per tujuan muncul dan deskripsi rapor bisa dibuat otomatis.</p>}
        </Card>
      )}

      <Card title={`${m.nama} · ${r.nama}`}>
        {!anggota.length ? <Empty>{sekelas.length ? `Tidak ada siswa kelas ini yang mengikuti ${m.nama}. Periksa isian agama di data siswa.` : 'Rombel ini belum memiliki anggota.'}</Empty> : (
          <div className="table-wrap">
            <table className="tbl nilai-tbl">
              <thead>
                <tr>
                  <th className="num">No</th><th>Nama</th>
                  {cols.map((c) => <th key={c.key} title={c.title} className="c">{c.label}</th>)}
                  {!kur.naratif && <th className="c">Nilai Akhir</th>}
                  {kur.kolomRapor.some((k) => /^(pred\.?|grade|capaian)$/i.test(k.label)) && <th className="c">Predikat</th>}
                  {!kur.naratif && <th>Deskripsi rapor (otomatis)</th>}
                  {kur.naratif && <th>Bantuan narasi & foto kegiatan</th>}
                </tr>
              </thead>
              <tbody>
                {anggota.map((s, i) => {
                  const row = data[s.id]
                  const h = kur.hitung(row, tujuan, kkm, { nama: s.namaPanggilan || s.nama.split(' ')[0], mapel: m.nama, jenjang: r.jenjang })
                  return (
                    <tr key={s.id}>
                      <td className="num">{i + 1}</td><td className="nowrap"><b>{s.nama}</b></td>
                      {cols.map((c) => (
                        <td key={c.key} className="c">
                          {c.type === 'number' && (
                            <input className={`num-in ${typeof row?.[c.key] === 'number' && (row[c.key] as number) < kkm ? 'below' : ''}`} type="number" min={0} max={100} value={row?.[c.key] ?? ''}
                              onChange={(e) => setCell(s.id, c.key, e.target.value === '' ? undefined : Math.max(0, Math.min(100, Number(e.target.value))))} aria-label={`${s.nama} ${c.title}`} />
                          )}
                          {c.type === 'select' && (
                            <select value={String(row?.[c.key] ?? '')} onChange={(e) => setCell(s.id, c.key, e.target.value || undefined)} aria-label={`${s.nama} ${c.title}`}>
                              <option value="">-</option>{c.options?.map((o) => <option key={o}>{o}</option>)}
                            </select>
                          )}
                          {c.type === 'text' && (
                            <AutoArea rows={kur.naratif ? 2 : 1} lang="id" style={{ width: c.width ?? 240 }} value={String(row?.[c.key] ?? '')} onChange={(e) => setCell(s.id, c.key, e.target.value)} aria-label={`${s.nama} ${c.title}`} />
                          )}
                        </td>
                      ))}
                      {!kur.naratif && <td className={`c strong ${h.nilai !== undefined && h.nilai < kkm ? 'bad-t' : ''}`}>{h.nilai ?? '-'}</td>}
                      {kur.kolomRapor.some((k) => /^(pred\.?|grade|capaian)$/i.test(k.label)) && <td className="c">{h.predikat ?? '-'}{h.extra?.predKet ? ` / ${h.extra.predKet}` : ''}</td>}
                      {!kur.naratif && <td className="small desc">{h.deskripsi || <span className="muted">-</span>}
                        {(
                          <div className="desc-mode">
                            <select value={String(row?.modeDesk ?? 'otomatis')} aria-label={`Mode deskripsi ${s.nama}`} title="Cara mengisi deskripsi rapor"
                              onChange={(e) => gantiModeDesk(s.id, e.target.value as 'otomatis' | 'ai' | 'manual', h.deskripsi)}>
                              <option value="otomatis">Otomatis (bank data)</option>
                              {aiOn && kunciTeks && <option value="ai">Narasi AI</option>}
                              {kunciTeks && <option value="manual">Manual</option>}
                            </select>
                            {(row?.modeDesk ?? 'otomatis') === 'otomatis' && <Btn kind="ghost" icon="refresh" title="Pilih variasi kalimat lain dari bank data" onClick={() => setCell(s.id, 'variasiDesk', (typeof row?.variasiDesk === 'number' ? row.variasiDesk : 0) + 1)}>Variasi</Btn>}
                            {kunciTeks && <Btn kind="ghost" icon="rpp" title="Pilih paragraf siap pakai, lalu sunting bila perlu" onClick={() => setPilih(s.id)}>Template</Btn>}
                            {row?.modeDesk === 'ai' && <Btn kind="ghost" icon="ai" disabled={!promptAi(s.id) || sibukAi[s.id]} title="Susun ulang dengan AI dari nilai per TP" onClick={() => narasiAiSatu(s.id)}>{sibukAi[s.id] ? '…' : 'Ulangi AI'}</Btn>}
                          </div>
                        )}</td>}
                      {kur.naratif && (
                        <td className="small">
                          {typeof row?.capaian === 'string' && <div className="bintang" title={String(row.capaian)}>{bintang(row.capaian)}</div>}
                          <Btn kind="ghost" icon="refresh" disabled={!row?.capaian} title={row?.capaian ? 'Susun narasi dari capaian, tujuan pembelajaran, usia, dan bank narasi' : 'Pilih capaian dulu'}
                            onClick={() => { const v = (varian[s.id] ?? 0) + 1; setVarian((x) => ({ ...x, [s.id]: v })); const t = narasiUntuk(s.id, v); if (t) setCell(s.id, 'deskripsi', t) }}>Narasi</Btn>
                          <Btn kind="ghost" icon="rpp" title="Pilih narasi siap pakai, lalu sunting bila perlu" onClick={() => setPilih(s.id)}>Template</Btn>
                          {aiOn && <Btn kind="ghost" icon="ai" disabled={!row?.capaian || sibukAi[s.id]} title="Susun narasi dengan AI dari capaian dan tujuan" onClick={() => narasiAiSatu(s.id)}>{sibukAi[s.id] ? '…' : 'AI'}</Btn>}
                          {(() => {
                            const foto = fotoDari(row), atur = (xs: string[]) => { for (const [k, v] of Object.entries(simpanFoto(xs))) setCell(s.id, k, v) }
                            return (
                              <div className="paud-foto-isi">
                                {foto.map((f, j) => <span key={j}><img src={f} alt={`Foto kegiatan ${j + 1}`} /><button type="button" aria-label={`Hapus foto ${j + 1} ${s.nama}`} title="Hapus foto" onClick={() => atur(foto.filter((_, x) => x !== j))}>×</button></span>)}
                                {foto.length < KUNCI_FOTO.length && <label title={`Foto kegiatan untuk rapor, paling banyak ${KUNCI_FOTO.length}`}><input type="file" accept="image/*" multiple aria-label={`Tambah foto kegiatan ${s.nama}`} onChange={async (e) => {
                                  const pilih = [...(e.target.files ?? [])], muat = pilih.slice(0, KUNCI_FOTO.length - foto.length); e.target.value = ''
                                  try { atur([...foto, ...await Promise.all(muat.map((f) => fotoKecil(f, 640)))]) } catch { toast('Foto tidak dapat dibaca. Pakai berkas JPG atau PNG.'); return }
                                  if (pilih.length > muat.length) toast(`Paling banyak ${KUNCI_FOTO.length} foto. ${pilih.length - muat.length} foto tidak dimasukkan.`)
                                }} />+ Foto<small>{foto.length}/{KUNCI_FOTO.length}</small></label>}
                              </div>
                            )
                          })()}
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {pilih && jendela(pilih)}</>}
    </div>
  )
}

/** Kotak isian yang tingginya otomatis mengikuti isi (tanpa gulir), paragraf rata kanan-kiri. */
function AutoArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => { const el = ref.current; if (!el) return; el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px` }, [props.value, props.style])
  return <textarea ref={ref} className="auto-area" {...props} />
}
