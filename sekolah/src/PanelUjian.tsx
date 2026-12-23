// Ujian digital: membuat berkas ujian dari naskah, menerima kode jawaban, memeriksa, dan mengirim nilai ke Penilaian.
import { useRef, useState } from 'react'
import { BENTUK, soalNaskah, type BankSoal, type Naskah } from './bankSoal'
import { getKurikulum } from './curricula'
import { bandingNilai, buatRiwayat } from './legerNilai'
import { terapkanRemedial } from './PanelLeger'
import { KopSurat, TandaTangan, pejabat } from './print'
import { getSesi } from './security/sesi'
import { byId, getState, put, remove, useCol, useSekolah } from './store'
import type { Arsip, LembarNilai } from './types'
import { Btn, Card, Field, Modal, Ringkas, printDoc, tanya, toast } from './ui'
import { REG_UJIAN, bacaKode, dariArsipUjian, halamanUjian, periksaUjian, type HasilUjian, type Jawab, type Ujian } from './ujianDigital'
import { download, fmtTanggal, namaPegawai, today, uid } from './util'

const angka = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 2 })
const menit = (h: HasilUjian) => { const n = Math.round((Date.parse(h.k) - Date.parse(h.m)) / 60000); return Number.isFinite(n) && n >= 0 ? `${n} menit` : '-' }
const teksJawab = (j: Jawab | undefined, q: Ujian['soal'][number]) => (j === null || j === undefined || j === '' ? 'Tidak dijawab' : q.bentuk === 'jodoh' && Array.isArray(j) ? q.pasangan.map(([k], i) => `${k}: ${j[i] || '-'}`).join('; ') : Array.isArray(j) ? j.join(', ') : j)
const simpanHasil = async (id: string, ubah: Record<string, HasilUjian | undefined>) => {
  const a = byId('arsip', id) as Arsip | undefined
  if (!a) return
  const data = { ...a.data }
  for (const [s, h] of Object.entries(ubah)) if (h) data[`h:${s}`] = JSON.stringify(h); else delete data[`h:${s}`]
  await put('arsip', { ...a, data, diubah: new Date().toISOString() })
}

function Buat({ n, bank, jadi, batal }: { n: Naskah; bank: BankSoal; jadi: (id: string) => void; batal?: () => void }) {
  const sekolah = useSekolah(), kelas = bank.kelas.filter((r) => r.jenjang === n.jenjang && r.tingkat === n.tingkat), soal = soalNaskah(n, bank.soal)
  const [d, setD] = useState({ rombel: kelas.find((r) => n.kelas.split(',').map((x) => x.trim()).includes(r.nama))?.id ?? kelas[0]?.id ?? '', waktu: n.waktu || 60, acak: true, wa: '' })
  const buat = async () => {
    const id = `${REG_UJIAN}|${uid()}`
    await put('arsip', { id, register: REG_UJIAN, dibuat: new Date().toISOString(), oleh: getSesi()?.akun.username, data: { naskah: n.id, judul: n.judul, mapel: n.mapelId, rombel: d.rombel, ta: sekolah.tahunAjaranAktif, semester: sekolah.semesterAktif, waktu: d.waktu, acak: d.acak ? 'Ya' : 'Tidak', wa: d.wa, soal: JSON.stringify(soal.map(({ id: i, bentuk, teks, opsi, pasangan, kunci, skor }) => ({ id: i, bentuk, teks, opsi, pasangan, kunci, skor }))) } })
    jadi(id)
  }
  return <Card title="Buat ujian digital" actions={batal && <Btn onClick={batal}>Batal</Btn>}>
    <div className="form-grid four">
      <Field label="Kelas"><select value={d.rombel} onChange={(e) => setD({ ...d, rombel: e.target.value })}>{kelas.map((r) => <option key={r.id} value={r.id}>{r.nama}</option>)}</select></Field>
      <Field label="Waktu (menit)" hint="0 = tanpa batas waktu"><input type="number" min={0} max={600} value={d.waktu} onChange={(e) => setD({ ...d, waktu: Math.min(600, Math.max(0, Number(e.target.value) || 0)) })} /></Field>
      <Field label="Nomor WhatsApp guru" hint="Tujuan pengiriman jawaban, boleh kosong"><input inputMode="tel" placeholder="08…" value={d.wa} onChange={(e) => setD({ ...d, wa: e.target.value })} /></Field>
      <Field label="Urutan"><select value={d.acak ? 'y' : 't'} onChange={(e) => setD({ ...d, acak: e.target.value === 'y' })}><option value="y">Acak soal dan pilihan tiap siswa</option><option value="t">Sama untuk semua siswa</option></select></Field>
    </div>
    <div className="al-aksi"><Btn kind="primary" disabled={!d.rombel || !soal.length} onClick={buat}>Buat ujian ({soal.length} soal)</Btn></div>
  </Card>
}

function Detail({ u, sid, nama, tutup }: { u: Ujian; sid: string; nama: string; tutup: () => void }) {
  const h = u.hasil[sid], [manual, setManual] = useState<Record<number, number>>(h.n ?? {}), p = periksaUjian(u, { ...h, n: manual })
  return <Modal title={`Jawaban ${nama}`} onClose={tutup} wide footer={<><span className="uj-total">Nilai <b>{p.nilai}</b> ({angka(p.skor)} dari {p.maks}){p.perlu > 0 && `, ${p.perlu} belum dinilai`}</span><Btn onClick={tutup}>Batal</Btn><Btn kind="primary" onClick={async () => { await simpanHasil(u.id, { [sid]: { ...h, n: manual } }); toast('Penilaian disimpan'); tutup() }}>Simpan</Btn></>}>
    <ol className="uj-jawab">{u.soal.map((q, i) => <li key={q.id}><div><div className="uj-teks" dir="auto">{q.teks}</div><p dir="auto"><b>{teksJawab(h.j[i], q)}</b></p>{q.bentuk !== 'jodoh' && q.kunci && <p className="muted small" dir="auto">Kunci: {q.kunci}</p>}</div>
      <label className="small">Skor (maks {q.skor})<input type="number" min={0} max={q.skor} step="0.5" value={manual[i] ?? p.butir[i] ?? ''} placeholder="Nilai" onChange={(e) => { const v = { ...manual }; if (e.target.value === '') delete v[i]; else v[i] = Math.min(q.skor, Math.max(0, Number(e.target.value) || 0)); setManual(v) }} /></label></li>)}</ol>
  </Modal>
}

function KirimNilai({ u, siap, tutup }: { u: Ujian; siap: [string, number][]; tutup: () => void }) {
  const r = getState().rombel.find((x) => x.id === u.rombelId)!, m = getState().mapel.find((x) => x.id === u.mapelId)!, kur = getKurikulum(r.kurikulumId)
  const id = `${u.ta}|${u.semester}|${u.rombelId}|${u.mapelId}`, ada = getState().nilai.find((x) => x.id === id), tujuan = ada?.tujuan ?? []
  const kolom = kur.komponen.filter((k) => k.type === 'number').flatMap((k) => (k.perTujuan ? tujuan.map((t, i) => ({ k: `tp${i}`, l: `TP ${i + 1}: ${t}` })) : [{ k: k.key, l: k.label }]))
  const [pilih, setPilih] = useState(kolom[0]?.k ?? ''), timpa = siap.filter(([s, v]) => { const x = ada?.data[s]?.[pilih]; return x !== undefined && x !== '' && Number(x) !== v }).length
  const kirim = async () => {
    if (timpa && !(await tanya(`${timpa} nilai yang sudah ada di kolom ini akan diganti. Nilai lama tetap tercatat di Riwayat perubahan. Lanjutkan?`, 'Ganti nilai'))) return
    const l: LembarNilai = { id, tahunAjaran: u.ta, semester: u.semester, rombelId: u.rombelId, mapelId: u.mapelId, tujuan, data: { ...ada?.data } }
    for (const [s, v] of siap) l.data[s] = { ...l.data[s], [pilih]: v }
    const ubah = bandingNilai(ada, l)
    await put('nilai', l)
    if (ubah.length) await put('arsip', buatRiwayat(uid(), l, ubah, getSesi()?.akun))
    await terapkanRemedial(l, r, m)
    toast(`${siap.length} nilai masuk ke Penilaian ${m.nama} ${r.nama}`); tutup()
  }
  return <Modal title="Kirim nilai ke Penilaian" onClose={tutup} footer={<><Btn onClick={tutup}>Batal</Btn><Btn kind="primary" disabled={!pilih} onClick={kirim}>Kirim {siap.length} nilai</Btn></>}>
    <Field label={`Kolom nilai ${m.nama} kelas ${r.nama}`}><select value={pilih} onChange={(e) => setPilih(e.target.value)}>{kolom.map((k) => <option key={k.k} value={k.k}>{k.l}</option>)}</select></Field>
    {!tujuan.length && <p className="muted small">Kolom TP muncul setelah tujuan pembelajaran diisi di menu Penilaian.</p>}
  </Modal>
}

export function PanelUjian({ n, bank, tutup }: { n: Naskah; bank: BankSoal; tutup: () => void }) {
  const arsip = useCol('arsip'), siswa = useCol('siswa'), rombel = useCol('rombel'), sekolah = useSekolah(), berkas = useRef<HTMLInputElement>(null)
  const daftar = arsip.filter((a) => a.register === REG_UJIAN && a.data.naskah === n.id).sort((a, b) => b.dibuat.localeCompare(a.dibuat)), nk = (id: unknown) => rombel.find((r) => r.id === id)?.nama ?? '-'
  const [id, setId] = useState(''), [baru, setBaru] = useState(false), [teks, setTeks] = useState(''), [lihat, setLihat] = useState<string>(), [kirim, setKirim] = useState(false)
  const a = daftar.find((x) => x.id === id) ?? daftar[0]
  const kepala = <div className="uj-kepala"><Btn icon="chevL" onClick={tutup}>Naskah</Btn><h3>{n.judul}</h3></div>
  if (!a || baru) return <>{kepala}<Buat n={n} bank={bank} jadi={(x) => { setId(x); setBaru(false); toast('Ujian dibuat. Unduh berkasnya, lalu bagikan ke siswa.') }} batal={a && (() => setBaru(false))} /></>
  const u = dariArsipUjian(a), r = rombel.find((x) => x.id === u.rombelId), peserta = siswa.filter((s) => r?.siswaIds.includes(s.id) || u.hasil[s.id]).sort((x, y) => x.nama.localeCompare(y.nama, 'id'))
  const hasil = new Map(peserta.flatMap((s) => (u.hasil[s.id] ? [[s.id, periksaUjian(u, u.hasil[s.id])] as const] : []))), nilai = [...hasil.values()], siap = [...hasil].filter(([, p]) => !p.perlu).map(([s, p]): [string, number] => [s, p.nilai]), perlu = nilai.filter((p) => p.perlu).length
  const unduh = () => {
    const asal = new Map(bank.soal.map((q) => [q.id, q]))
    download(`ujian-${u.judul}-${nk(u.rombelId)}.html`.replace(/[^\w.-]+/g, '-').toLowerCase(), halamanUjian({ u, soal: u.soal.map((q) => ({ ...asal.get(q.id)!, ...q })), mapel: bank.namaMapel(u.mapelId), kelas: nk(u.rombelId), sekolah: sekolah.nama, petunjuk: n.petunjuk, seed: n.seed, peserta: peserta.map((s) => ({ id: s.id, nama: s.nama })), warna: getComputedStyle(document.documentElement).getPropertyValue('--accent-2').trim() }), 'text/html')
  }
  const terima = async (t: string) => {
    const { kiriman, rusak } = bacaKode(t), ubah: Record<string, HasilUjian> = {}; let lain = 0, tetap = 0
    for (const k of kiriman) {
      const lama = ubah[k.s] ?? u.hasil[k.s]
      if (k.u !== u.id || !peserta.some((s) => s.id === k.s)) lain++
      else if (lama && lama.k <= k.k) tetap++
      else ubah[k.s] = { j: k.j, m: k.m, k: k.k, p: k.p }
    }
    const masuk = Object.keys(ubah).length
    if (masuk) await simpanHasil(u.id, ubah)
    if (!kiriman.length && !rusak) return toast('Tidak ada kode jawaban di teks itu. Kode diawali SIMAS1.')
    toast([`${masuk} jawaban masuk`, tetap && `${tetap} sudah pernah diterima`, lain && `${lain} milik ujian atau kelas lain`, rusak && `${rusak} kode terpotong, minta siswa mengirim ulang`].filter(Boolean).join(', '))
    if (!rusak) setTeks('')
  }
  const cetak = () => printDoc(<div className="doc"><KopSurat judul="DAFTAR NILAI UJIAN" sub={`${u.judul} · ${bank.namaMapel(u.mapelId)} · Kelas ${nk(u.rombelId)}`} />
    <table className="nilai"><thead><tr><th style={{ width: 30 }}>No</th><th>Nama</th><th>Skor</th><th>Nilai</th><th>Keterangan</th></tr></thead><tbody>{peserta.map((s, i) => { const p = hasil.get(s.id); return <tr key={s.id}><td className="c">{i + 1}</td><td>{s.nama}</td><td className="c">{p ? `${angka(p.skor)}/${p.maks}` : '-'}</td><td className="c">{p ? p.nilai : '-'}</td><td>{!p ? 'Belum mengumpulkan' : p.perlu ? 'Uraian belum dinilai' : ''}</td></tr> })}</tbody></table>
    <TandaTangan kiri={pejabat('kepsek')} kanan={{ jabatan: 'Guru mata pelajaran', nama: namaPegawai(getState().pegawai.find((x) => x.id === getSesi()?.akun.pegawaiId)) }} tanggal={today()} /></div>)
  return <>{kepala}
    <Card title={`Kelas ${nk(u.rombelId)} · ${fmtTanggal(a.dibuat.slice(0, 10))}`} actions={<div className="filters">
      {daftar.length > 1 && <select aria-label="Pilih ujian" value={a.id} onChange={(e) => setId(e.target.value)}>{daftar.map((x) => <option key={x.id} value={x.id}>{nk(x.data.rombel)}, {fmtTanggal(x.dibuat.slice(0, 10))}</option>)}</select>}
      <Btn icon="plus" onClick={() => setBaru(true)}>Ujian kelas lain</Btn><Btn icon="download" kind="primary" onClick={unduh}>Unduh berkas ujian</Btn>
      <Btn icon="trash" kind="ghost" title="Hapus ujian ini" onClick={async () => { if (await tanya(`Hapus ujian kelas ${nk(u.rombelId)} beserta ${hasil.size} jawaban yang sudah masuk?`, 'Hapus')) { await remove('arsip', a.id); setId('') } }} /></div>}>
      <Ringkas butir={[
        { l: 'Sudah mengumpulkan', v: `${hasil.size}/${peserta.length}`, ket: 'siswa', icon: 'siswa' }, { l: 'Rata-rata', v: nilai.length ? angka(Math.round(nilai.reduce((x, p) => x + p.nilai, 0) / nilai.length)) : '-', ket: 'dari 100', icon: 'nilai' },
        { l: 'Perlu dinilai', v: perlu, ket: 'jawaban uraian', icon: 'edit', nada: perlu ? 'warn' : 'ok' }, { l: 'Waktu', v: u.waktu ? `${u.waktu} menit` : 'Bebas', ket: `${u.soal.length} soal, ${[...new Set(u.soal.map((q) => BENTUK[q.bentuk].nama.toLowerCase()))].join(', ')}`, icon: 'absensi' },
      ]} />
      <ol className="uj-langkah"><li>Unduh berkas ujian, lalu bagikan lewat grup kelas atau salin ke komputer lab.</li><li>Siswa membukanya di Chrome atau Edge pada HP Android atau komputer. Internet tidak diperlukan saat mengerjakan.</li><li>Siswa mengirim kode jawaban. Tempel semua kode di bawah ini sekaligus.</li></ol>
      <Field label="Kode jawaban siswa"><textarea rows={4} value={teks} placeholder="Tempel satu atau banyak pesan jawaban yang berisi kode SIMAS1…" onChange={(e) => setTeks(e.target.value)} /></Field>
      <div className="al-aksi"><Btn kind="primary" disabled={!teks.trim()} onClick={() => terima(teks)}>Masukkan jawaban</Btn><Btn icon="upload" onClick={() => berkas.current?.click()}>Dari berkas .txt</Btn>
        <input ref={berkas} type="file" accept=".txt,text/plain" multiple hidden onChange={async (e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) await terima((await Promise.all(f.map((x) => x.text()))).join('\n')) }} />
        <Btn icon="print" disabled={!hasil.size} onClick={cetak}>Cetak nilai</Btn><Btn icon="nilai" disabled={!siap.length || !r} onClick={() => setKirim(true)}>Kirim ke Penilaian ({siap.length})</Btn></div>
      <div className="table-wrap"><table className="tbl"><thead><tr><th>Nama</th><th>Status</th><th className="r">Skor</th><th className="r">Nilai</th><th className="r">Lama</th><th className="r">Keluar layar</th><th /></tr></thead>
        <tbody>{peserta.map((s) => { const p = hasil.get(s.id), h = u.hasil[s.id]; return <tr key={s.id}><td><b>{s.nama}</b></td><td>{!p ? <span className="pill">Belum mengumpulkan</span> : p.perlu ? <span className="pill warn">{p.perlu} uraian perlu dinilai</span> : <span className="pill ok">Selesai</span>}</td><td className="r">{p ? `${angka(p.skor)}/${p.maks}` : '-'}</td><td className="r"><b>{p ? p.nilai : '-'}</b></td><td className="r nowrap">{h ? menit(h) : '-'}</td><td className="r">{h ? `${h.p} kali` : '-'}</td>
          <td className="row-actions nowrap">{p && <><Btn icon="edit" onClick={() => setLihat(s.id)}>{p.perlu ? 'Nilai uraian' : 'Lihat'}</Btn><Btn icon="trash" kind="ghost" title="Hapus jawaban agar siswa bisa mengirim ulang" onClick={async () => { if (await tanya(`Hapus jawaban ${s.nama}?`, 'Hapus')) await simpanHasil(u.id, { [s.id]: undefined }) }} /></>}</td></tr> })}</tbody></table></div>
      <p className="muted small">Pilihan ganda kompleks dan menjodohkan dinilai sebagian sesuai jawaban yang benar. Kunci jawaban tidak ikut di berkas ujian. Berkas ini tidak bisa mencegah siswa membuka catatan, jadi ujian penting tetap perlu diawasi. Di iPhone, buka berkas lewat komputer atau perangkat lain bila tombolnya tidak bereaksi.</p>
    </Card>
    {lihat && u.hasil[lihat] && <Detail key={lihat} u={u} sid={lihat} nama={peserta.find((s) => s.id === lihat)?.nama ?? ''} tutup={() => setLihat(undefined)} />}
    {kirim && <KirimNilai u={u} siap={siap} tutup={() => setKirim(false)} />}
  </>
}
