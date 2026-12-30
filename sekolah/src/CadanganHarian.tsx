// Kartu cadangan otomatis harian: jadwal, daftar salinan per hari, dan membuka isinya untuk mengambil data yang terhapus.
import { useEffect, useMemo, useState } from 'react'
import { JAM_BAWAAN, SEBELUM_PULIH, SIMPAN_HARIAN, bukaHarian, daftarHarian, gantiDenganSalinan, hapusHarian, kembalikan, simpanHarian, yangHilang, type InfoHarian } from './salinanHarian'
import { KOSONG } from './cloud'
import { NAMA_KOLEKSI } from './ekspor'
import type { Data } from './gabung'
import { getSekolah, put, useSekolah } from './store'
import { jenisSampah, namaSampah } from './TempatSampah'
import type { CloudSetting, CollectionName, Sampah } from './types'
import { Btn, Card, Empty, Field, Modal, tanya, toast } from './ui'
import { fmtTanggalHari, isoDate, today } from './util'

const jamMenit = (w: string) => new Date(w).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
const ukuran = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)
const judul = (x: InfoHarian) => (x.tgl === SEBELUM_PULIH ? 'Sebelum pemulihan terakhir' : fmtTanggalHari(x.tgl))
export interface Salinan { nama: string; data: Partial<Data> }

export function CadanganHarian({ onBuka }: { onBuka: (s: Salinan) => void }) {
  const c: CloudSetting = { ...KOSONG, ...useSekolah().cloud }
  const [list, setList] = useState<InfoHarian[]>([]), [sibuk, setSibuk] = useState('')
  const segar = () => daftarHarian().then(setList).catch(() => setList([]))
  useEffect(() => { void segar(); const t = setInterval(segar, 15000); return () => clearInterval(t) }, [])
  const atur = (p: Partial<CloudSetting>) => { const s = getSekolah(); return put('sekolah', { ...s, cloud: { ...KOSONG, ...s.cloud, ...p } }) }
  const kerja = async (n: string, f: () => Promise<void>) => { setSibuk(n); try { await f() } catch (e) { toast(`Gagal: ${(e as Error).message}`) } finally { setSibuk(''); void segar() } }
  const mati = !!c.harianMati
  return <Card title="Cadangan otomatis harian" className="mb" actions={<Btn icon="download" disabled={!!sibuk} onClick={() => kerja('buat', async () => { toast(await simpanHarian(today(), c.simpanHarian) ? 'Salinan hari ini disimpan' : 'Belum ada data untuk disalin') })}>{sibuk === 'buat' ? 'Menyimpan…' : 'Cadangkan sekarang'}</Btn>}>
    <p className="muted small">Setiap hari seluruh data disalin di perangkat ini dalam keadaan terkunci. Jika ada data yang terhapus, buka salinan hari sebelumnya lalu ambil data itu kembali.</p>
    <div className="form-grid four dc-form">
      <Field label="Cadangan harian"><select value={mati ? 'mati' : 'aktif'} onChange={(e) => atur({ harianMati: e.target.value === 'mati' })}><option value="aktif">Aktif</option><option value="mati">Mati</option></select></Field>
      <Field label="Jam cadangan"><input type="time" value={c.jamCadangan ?? JAM_BAWAAN} disabled={mati && (c.otomatis ?? 'mati') === 'mati'} onChange={(e) => { if (e.target.value) void atur({ jamCadangan: e.target.value }) }} /></Field>
      <Field label="Lama disimpan"><select value={c.simpanHarian ?? SIMPAN_HARIAN} disabled={mati} onChange={(e) => atur({ simpanHarian: Number(e.target.value) })}>{[7, 14, 30, 60].map((n) => <option key={n} value={n}>{n} hari</option>)}</select></Field>
    </div>
    <p className="small muted">Jika aplikasi tertutup pada jam itu, salinan dibuat saat aplikasi dibuka berikutnya. Salinan ini hilang bila aplikasi dihapus atau data browser dibersihkan, jadi aktifkan juga cadangan berkala ke cloud di bawah.</p>
    {!list.length ? <Empty>Belum ada salinan. Salinan pertama dibuat otomatis beberapa detik setelah aplikasi berisi data.</Empty> : <ul className="ch-daftar">{list.map((x) => <li key={x.tgl}>
      <span><b>{judul(x)}</b><small>Disimpan {isoDate(new Date(x.waktu)) === x.tgl ? '' : `${new Date(x.waktu).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} `}pukul {jamMenit(x.waktu)} · {x.jumlah.toLocaleString('id-ID')} catatan · {ukuran(x.ukuran)}</small></span>
      <Btn disabled={!!sibuk} onClick={() => kerja(x.tgl, async () => onBuka({ nama: `Salinan ${judul(x)}`, data: await bukaHarian(x.tgl) }))}>{sibuk === x.tgl ? 'Membuka…' : 'Buka'}</Btn>
      <Btn icon="trash" kind="ghost" title={`Hapus salinan ${judul(x)}`} onClick={async () => { if (await tanya(`Hapus salinan ${judul(x)}?`, 'Hapus')) await kerja('hapus', async () => { await hapusHarian(x.tgl) }) }} />
    </li>)}</ul>}
  </Card>
}

const BATAS = 200
const sebagaiSampah = (col: CollectionName, isi: { id: string }) => ({ id: isi.id, col, isi, grup: '', waktu: '' }) as unknown as Sampah

export function BukaSalinan({ salinan, onTutup, onUnduh }: { salinan: Salinan; onTutup: () => void; onUnduh?: () => void }) {
  const hilang = useMemo(() => yangHilang(salinan.data), [salinan])
  const [pilih, setPilih] = useState<Set<string>>(new Set()), [cari, setCari] = useState(''), [sibuk, setSibuk] = useState(false)
  const kel = useMemo(() => hilang.map(({ col, isi }) => ({ col, isi: isi.map((d) => { const s = sebagaiSampah(col, d); return { d, k: `${col}|${d.id}`, nama: namaSampah(s), jenis: jenisSampah(s) } }).filter((x) => !cari || `${x.nama} ${x.jenis}`.toLowerCase().includes(cari.toLowerCase())) })).filter((x) => x.isi.length), [hilang, cari])
  const total = hilang.reduce((n, x) => n + x.isi.length, 0)
  const ubah = (ks: string[], on: boolean) => setPilih((o) => { const n = new Set(o); for (const k of ks) on ? n.add(k) : n.delete(k); return n })
  const sinkron = !!getSekolah().cloud?.sinkron
  const kerja = async (f: () => Promise<void>) => { setSibuk(true); try { await f(); onTutup() } catch (e) { toast(`Gagal: ${(e as Error).message}`) } finally { setSibuk(false) } }
  return <Modal title={salinan.nama} onClose={onTutup} footer={<>
    {onUnduh && <Btn icon="download" disabled={sibuk} onClick={onUnduh}>Unduh berkas</Btn>}
    <Btn disabled={sibuk} onClick={async () => { if (await tanya(`Ganti SELURUH data sekarang dengan isi salinan ini${sinkron ? ', juga di semua perangkat yang memakai data bersama' : ''}? Data sekarang disimpan dulu sebagai "Sebelum pemulihan terakhir".`, 'Ganti seluruh data')) await kerja(async () => { await gantiDenganSalinan(salinan.data); toast('Seluruh data dipulihkan dari salinan') }) }}>Pulihkan seluruhnya</Btn>
    <Btn kind="primary" disabled={!pilih.size || sibuk} onClick={() => kerja(async () => { const n = await kembalikan(hilang.map(({ col, isi }) => ({ col, isi: isi.filter((d) => pilih.has(`${col}|${d.id}`)) }))); toast(`${n} data dikembalikan`) })}>{sibuk ? 'Mengembalikan…' : `Kembalikan ${pilih.size || ''} data`}</Btn>
  </>}>
    {!total ? <Empty>Semua data dalam salinan ini masih ada. Untuk membatalkan perubahan isian, pakai Pulihkan seluruhnya.</Empty> : <>
      <p className="small">Ada <b>{total.toLocaleString('id-ID')} data</b> di salinan ini yang sekarang sudah tidak ada. Centang yang ingin dikembalikan; data lain tidak berubah.</p>
      <div className="filters"><input aria-label="Cari data yang hilang" placeholder="Cari nama atau jenis data…" value={cari} onChange={(e) => setCari(e.target.value)} /></div>
      {kel.map(({ col, isi }) => { const ks = isi.map((x) => x.k), n = ks.filter((k) => pilih.has(k)).length
        return <details key={col} className="ch-kel" open={kel.length === 1 || !!cari}><summary><input type="checkbox" aria-label={`Pilih semua ${NAMA_KOLEKSI[col]}`} checked={n === ks.length} ref={(e) => { if (e) e.indeterminate = n > 0 && n < ks.length }} onClick={(e) => e.stopPropagation()} onChange={(e) => ubah(ks, e.target.checked)} /><b>{NAMA_KOLEKSI[col]}</b><span className="muted">{isi.length.toLocaleString('id-ID')} data</span></summary>
          <ul>{isi.slice(0, BATAS).map((x) => <li key={x.k}><label><input type="checkbox" checked={pilih.has(x.k)} onChange={(e) => ubah([x.k], e.target.checked)} /><span>{x.nama}{x.jenis !== NAMA_KOLEKSI[col] && <small className="muted"> {x.jenis}</small>}</span></label></li>)}</ul>
          {isi.length > BATAS && <p className="small muted">{(isi.length - BATAS).toLocaleString('id-ID')} lainnya tidak ditampilkan. Pakai pencarian, atau centang nama kelompoknya untuk memilih semuanya.</p>}
        </details> })}
      {!kel.length && <Empty>Tidak ada yang cocok.</Empty>}
    </>}
  </Modal>
}
