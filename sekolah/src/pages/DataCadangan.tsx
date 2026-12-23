import { useEffect, useRef, useState, type ReactNode } from 'react'
import { adaDesktop, aktifkanAkses, awalanBerkas, daftar, folderSiap, gantiAkses, izinkanFolder, googleTerhubung, hubungkanGoogle, jatuhTempo, KOSONG, putusGoogle, unduh, unggah, uji, type BerkasCloud } from '../cloud'
import { MIME_XLSX, NAMA_KOLEKSI, buatXlsx, buatZip, csvDari, susunLembar } from '../ekspor'
import { ambilDariCloud, gabungCloud, lupakanCloud, sinkronSekarang, timpaCloud, useStatusSinkron } from '../sinkron'
import { LampuKoneksi } from '../koneksi'
import { IsianLokasi, TUJUAN, tujuanTersedia, lokasiLengkap } from '../lokasiCloud'
import { TempatSampah } from '../TempatSampah'
import { BukaSalinan, CadanganHarian, type Salinan } from '../CadanganHarian'
import { seedDemo } from '../seed'
import { DEFAULT_SEKOLAH, bukaPaket, cadanganTerenkripsi, kunciCadangan, exportTerenkripsi, getSekolah, getState, importJson, put, resetAll, ujiCadangan, useSekolah, type HasilUji } from '../store'
import type { CloudSetting, TujuanCadangan } from '../types'
import { Btn, Card, Field, toast, tanya } from '../ui'
import { download, fmtTanggal, readFileAsText, today } from '../util'

function KonfirmasiBtn({ label, tanya: q, onYa, danger }: { label: ReactNode; tanya: string; onYa: () => Promise<void>; danger?: boolean }) {
  const [siap, setSiap] = useState(false)
  useEffect(() => { if (!siap) return; const t = setTimeout(() => setSiap(false), 5000); return () => clearTimeout(t) }, [siap])
  return <Btn kind={danger || siap ? 'danger' : 'default'} onClick={async () => { if (!siap) return setSiap(true); setSiap(false); await onYa() }}>{siap ? q : label}</Btn>
}

const adaFolderWebOk = !adaDesktop()
const ukuran = (n?: number) => (n === undefined ? '' : n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

export default function DataCadangan() {
  const sekolah = useSekolah()
  const st = useStatusSinkron()
  const tersimpan: CloudSetting = { ...KOSONG, ...sekolah.cloud }
  const [c, setC] = useState<CloudSetting>(tersimpan)
  const [gOk, setGOk] = useState(googleTerhubung())
  const [izinFolder, setIzinFolder] = useState(true)
  useEffect(() => { if (tersimpan.tujuan === 'folder') void folderSiap(tersimpan).then(setIzinFolder) }, [tersimpan.tujuan, tersimpan.folder, st.fase])
  const [sibuk, setSibuk] = useState('')
  const [sandi, setSandi] = useState('')
  const [pilihan, setPilihan] = useState<BerkasCloud[] | null>(null)
  const [lembarDipilih, setLembarDipilih] = useState('')
  const [salinan, setSalinan] = useState<Salinan | null>(null)
  const [pemisah, setPemisah] = useState<';' | ','>(';')
  const fileRef = useRef<HTMLInputElement>(null), ujiRef = useRef<HTMLInputElement>(null)
  const [hasilUji, setHasilUji] = useState<{ sumber: string; h?: HasilUji; galat?: string } | null>(null)
  useEffect(() => { setC({ ...KOSONG, ...sekolah.cloud }) }, [sekolah.cloud])
  const ubah = (p: Partial<CloudSetting>) => setC((o) => ({ ...o, ...p }))
  const berubah = JSON.stringify(c) !== JSON.stringify(tersimpan)
  const simpanC = async (p: Partial<CloudSetting> = {}) => {
    const n = { ...c, ...p }
    // lokasi lain berarti berkas lain: mulai mengenali isinya dari awal
    if ((['tujuan', 'folder', 'subfolder', 'davUrl', 'davUser', 'gClientId', 'hub'] as const).some((k) => (n[k] ?? '') !== (tersimpan[k] ?? ''))) lupakanCloud()
    await gantiAkses(tersimpan, n)
    await put('sekolah', { ...sekolah, cloud: n })
  }
  const jalan = async (nama: string, f: () => Promise<void>) => {
    setSibuk(nama)
    try { await f() } catch (e) { toast(`Gagal: ${(e as Error).message}`) } finally { setSibuk('') }
  }
  const lembar = susunLembar(getState())
  const adaCloud = c.tujuan !== 'lokal'
  const jmlBaris = lembar.reduce((s, l) => s + l.baris.length, 0)

  const kirim = async (nama: string, isi: string | Uint8Array, mime: string) => {
    if (c.tujuan === 'lokal') { download(nama, typeof isi === 'string' ? isi : new Blob([isi as BlobPart], { type: mime }), mime); return 'Berkas diunduh' }
    return unggah(c, nama, isi, mime)
  }

  const kunci = sandi || c.sandiOto || ''
  const tampilFase = { mati: '', siap: 'ok', jalan: 'warn', offline: 'warn', tunda: 'warn', konflik: 'bad', gagal: 'bad' }[st.fase]

  return (
    <div className="dc">
      <CadanganHarian onBuka={setSalinan} />
      {salinan && <BukaSalinan salinan={salinan} onTutup={() => setSalinan(null)} onUnduh={() => jalan('salin', async () => {
        if (kunci.length < 12) throw new Error('isi dulu kata sandi cadangan (min. 12 karakter) pada kartu Cadangan terenkripsi.')
        download(`${awalanBerkas(c)}-${salinan.nama.replace(/[^\w]+/g, '-')}.simas.json`, await kunciCadangan(salinan.data, kunci), 'application/json'); toast('Salinan diunduh, terkunci dengan kata sandi cadangan')
      })} />}
      <Card title="Data bersama & lokasi cloud" className="mb">
        <div className="dc-status">
          <LampuKoneksi />
          <em className={`pill ${tampilFase}`}>{{ mati: 'Mati', siap: 'Tersinkron', jalan: 'Menyinkronkan', offline: 'Offline', tunda: 'Menunggu izin', konflik: 'Bentrok data', gagal: 'Gagal' }[st.fase]}</em>
          <span className="small">{st.pesan}{st.kotor ? ' · ada perubahan belum terunggah' : ''}{st.terakhir ? ` · terakhir ${new Date(st.terakhir).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}</span>
          <span className="dc-sp" />
          {c.sinkron && <Btn disabled={!!sibuk || st.fase === 'jalan'} onClick={() => sinkronSekarang(tersimpan)}>Sinkronkan sekarang</Btn>}
          {c.tujuan === 'folder' && !izinFolder && adaFolderWebOk && <Btn kind="primary" onClick={async () => { if (await izinkanFolder()) { setIzinFolder(true); void sinkronSekarang(tersimpan) } else toast('Izin folder ditolak') }}>Izinkan akses folder</Btn>}
          {c.tujuan === 'gdrive' && gOk === false && c.gClientId && <Btn kind="primary" onClick={() => jalan('g', async () => { await simpanC(); await hubungkanGoogle(c.gClientId!); setGOk(true); void sinkronSekarang(tersimpan) })}>Hubungkan Google Drive</Btn>}
        </div>
        {st.fase === 'konflik' && (
          <div className="notice warn dc-konflik">
            <span>Lokasi ini sudah berisi data. <b>Gabungkan</b> menyatukan keduanya: data yang hanya ada di salah satu sisi tetap ada, isian yang berbeda memakai perubahan terakhir. Jangan digabung bila salah satunya data contoh.</span>
            <Btn kind="primary" disabled={!!sibuk} onClick={() => jalan('gabung', async () => { await gabungCloud(tersimpan); toast('Data digabungkan') })}>{sibuk === 'gabung' ? 'Menggabungkan…' : 'Gabungkan'}</Btn>
            <Btn disabled={!!sibuk} onClick={async () => { if (await tanya('Ganti data di perangkat ini dengan data dari cloud?', 'Ganti')) jalan('ambil', async () => { await ambilDariCloud(tersimpan); toast('Data diperbarui dari cloud') }) }}>Pakai data cloud</Btn>
            <Btn kind="danger" disabled={!!sibuk} onClick={async () => { if (await tanya('Timpa data di cloud dengan data perangkat ini? Semua perangkat lain yang tersambung akan mengikuti, dan data yang hanya ada di cloud terhapus.', 'Timpa')) jalan('timpa', async () => { await timpaCloud(tersimpan); toast('Cloud diperbarui dari perangkat ini') }) }}>Pakai data perangkat ini</Btn>
          </div>
        )}
        <div className="form-grid four dc-form">
          <Field label="Tujuan cloud" span={1}>
            <select value={c.tujuan} onChange={(e) => ubah({ tujuan: e.target.value as TujuanCadangan, ...(e.target.value === 'lokal' ? { sinkron: false } : {}) })}>
              {TUJUAN.filter((t) => tujuanTersedia().includes(t) || c.tujuan === t[0]).map(([id, l]) => <option key={id} value={id}>{l}</option>)}
            </select>
          </Field>
          <IsianLokasi c={c} ubah={ubah} onFolder={() => setIzinFolder(true)} />
          {c.tujuan !== 'lokal' && <>
            <Field label="Kata sandi enkripsi (min. 12 karakter)" span={2}><input type="password" value={c.sandiOto ?? ''} onChange={(e) => ubah({ sandiOto: e.target.value })} autoComplete="new-password" placeholder="Dipakai mengunci data sebelum dikirim" /></Field>
            <Field label="Data bersama" span={1}><label className="dc-cek"><input type="checkbox" checked={!!c.sinkron} disabled={(c.sandiOto?.length ?? 0) < 12 || !lokasiLengkap(c)} onChange={(e) => ubah({ sinkron: e.target.checked })} /> Gabungkan otomatis</label></Field>
          </>}
        </div>
        <div className="filters">
          <Btn kind="primary" disabled={!berubah} onClick={() => jalan('simpan', async () => { await simpanC(); toast('Pengaturan disimpan') })}>Simpan</Btn>
          {(c.tujuan === 'webdav' || c.tujuan === 'folder' || c.tujuan === 'appsscript' || c.tujuan === 'hub' || (c.tujuan === 'gdrive' && gOk)) && <Btn disabled={!!sibuk} onClick={() => jalan('uji', async () => { await simpanC(); await aktifkanAkses(c); toast(await uji(c)) })}>{sibuk === 'uji' ? 'Menguji…' : 'Uji koneksi'}</Btn>}
          {c.tujuan === 'gdrive' && gOk && <><em className="pill ok">Google terhubung</em><Btn kind="ghost" onClick={() => { putusGoogle(); setGOk(false); toast('Izin Google dicabut') }}>Putuskan</Btn></>}
          {c.tujuan === 'gdrive' && !gOk && <Btn disabled={!c.gClientId || !!sibuk} onClick={() => jalan('g', async () => { await simpanC(); await hubungkanGoogle(c.gClientId!); setGOk(true); toast('Google Drive terhubung') })}>Hubungkan Google Drive</Btn>}
        </div>
        <details className="dc-det">
          <summary>Cara kerja &amp; panduan penyambungan</summary>
          <p className="small"><b>Cara kerja.</b> Data tersimpan lebih dulu di perangkat ini, sehingga aplikasi tetap bisa dipakai tanpa internet. Saat online, perubahan digabungkan dengan satu berkas terenkripsi di cloud: dikirim ±10 detik setelah Anda menyimpan, dan perubahan dari perangkat lain diterima sekitar satu menit sekali. Dua orang yang mengisi siswa atau isian berbeda tidak saling menimpa; bila isian yang sama diubah berdua, perubahan terakhir yang dipakai.</p>
          <p className="small"><b>Menambah perangkat atau guru.</b> Buat akunnya di <i>Akun &amp; Keamanan</i>, tunggu status Tersinkron, lalu di perangkat baru pilih <b>Gabung ke data bersama</b> pada halaman pemasangan pertama. Isi lokasi dan kata sandi enkripsi yang sama, kemudian masuk dengan akun tersebut. Setiap perangkat yang bergabung menyimpan salinan seluruh data sekolah (terenkripsi), jadi gabungkan hanya perangkat yang dipercaya. Google Drive (versi web) hanya bisa dipakai bersama dengan akun Google yang sama.</p>
          {c.tujuan === 'lokal' && <p className="small">Pilih tujuan cloud di atas untuk mengaktifkan sinkronisasi. Dengan “Lokal”, cadangan hanya diunduh sebagai berkas.</p>}
          {c.tujuan === 'folder' && <ol className="small"><li>Tekan “Pilih folder…” dan tentukan lokasi bebas: folder biasa, flashdisk/hard disk eksternal, atau folder jaringan. Subfolder dan awalan nama berkas bisa disesuaikan.</li><li>Ingin otomatis naik ke cloud? Pilih folder di dalam <i>Google Drive untuk desktop</i>, OneDrive, atau Dropbox; aplikasi sinkronisasinya yang mengunggah, tanpa Jejak Tumbuh mengetahui sandi akun Anda.</li><li>Di browser (Chrome/Edge) izin akses folder berlaku per sesi dan perlu disetujui lagi saat dibuka ulang (tombol “Izinkan akses folder”). Aplikasi Windows tidak memerlukannya.</li></ol>}
          {(c.tujuan === 'hub' || c.tujuan === 'appsscript') && <p className="small">Web, APK, dan aplikasi Windows memakai tautan <code>…/exec</code> yang sama. Di HP: <b>Gabung ke data bersama</b>, tempel tautan itu, lalu isi kata sandi enkripsi. Data tersimpan di folder “SIMAS Cadangan” pada Google Drive admin, dan guru tidak perlu login Google.</p>}
          {c.tujuan === 'gdrive' && <>
            <ol className="small">
              <li>Buka <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noreferrer">Google Cloud Console</a>, buat proyek (mis. “Jejak Tumbuh”).</li>
              <li><i>APIs &amp; Services › Library</i>: aktifkan <b>Google Drive API</b>.</li>
              <li><i>OAuth consent screen</i>: <b>External</b>, isi nama aplikasi, tambahkan email Anda di <i>Test users</i>.</li>
              <li><i>Credentials › OAuth client ID › Web application</i>; di <i>Authorized JavaScript origins</i> isi <code>{globalThis.location?.origin}</code>.</li>
              <li>Salin <b>Client ID</b> ke kolom di atas, simpan, lalu “Hubungkan Google Drive” dan setujui izin. Di aplikasi Windows izin diminta lewat browser sistem: daftarkan <code>http://localhost:47831</code> pada Authorized JavaScript origins.</li>
            </ol>
            <p className="small">Izin hanya <code>drive.file</code>: Jejak Tumbuh hanya melihat folder “SIMAS Cadangan” buatannya sendiri. Token izin disimpan di memori dan berakhir ±1 jam atau saat aplikasi ditutup; sinkronisasi menunggu sampai Anda menyambungkan ulang. Di aplikasi Windows gunakan “Folder / sinkronisasi desktop”.</p>
          </>}
          {c.tujuan === 'webdav' && <ol className="small">
            <li><b>Nextcloud / ownCloud:</b> alamat <code>https://server-anda/remote.php/dav/files/NAMA-PENGGUNA/</code>; buat <i>kata sandi aplikasi</i> di Pengaturan › Keamanan.</li>
            <li><b>Synology / QNAP / Box / lainnya:</b> aktifkan WebDAV dan salin alamat <code>https://</code>-nya.</li>
            <li>Isi alamat, pengguna, sandi; simpan; “Uji koneksi”. Folder “SIMAS Cadangan” dibuat otomatis. Di versi web server harus mengizinkan CORS (aplikasi Windows tidak memerlukannya).</li>
          </ol>}
        </details>
      </Card>

      <div className="dc-grid">
        <Card title="Ekspor ke Excel / CSV">
          <p className="muted small">{lembar.length} lembar · {jmlBaris.toLocaleString('id-ID')} baris, satu lembar per jenis data/buku administrasi. Foto, logo, kunci API tidak ikut. <b>Tidak terenkripsi</b> — simpan di tempat aman.</p>
          <div className="filters">
            <Btn icon="download" kind="primary" onClick={() => { download(`${awalanBerkas(c)}-database-${today()}.xlsx`, new Blob([buatXlsx(lembar) as BlobPart], { type: MIME_XLSX }), MIME_XLSX); toast('Berkas Excel diunduh') }}>Excel (.xlsx)</Btn>
            <Btn icon="download" onClick={() => { download(`${awalanBerkas(c)}-csv-${today()}.zip`, new Blob([buatZip(lembar.map((l) => ({ nama: `${l.nama}.csv`, isi: csvDari(l, pemisah) }))) as BlobPart], { type: 'application/zip' }), 'application/zip'); toast('ZIP berisi CSV diunduh') }}>Semua CSV (.zip)</Btn>
            {adaCloud && <Btn icon="upload" disabled={!!sibuk} onClick={() => jalan('xlsx', async () => toast(await kirim(`${awalanBerkas(c)}-database-${today()}.xlsx`, buatXlsx(lembar), MIME_XLSX)))}>{sibuk === 'xlsx' ? 'Mengirim…' : 'Kirim Excel ke cloud'}</Btn>}
          </div>
          <div className="filters dc-gap">
            <select value={lembarDipilih} onChange={(e) => setLembarDipilih(e.target.value)} aria-label="Lembar untuk CSV tunggal">
              <option value="">Satu lembar (CSV)…</option>
              {lembar.map((l) => <option key={l.nama} value={l.nama}>{l.nama} ({l.baris.length})</option>)}
            </select>
            <Btn disabled={!lembarDipilih} onClick={() => { const l = lembar.find((x) => x.nama === lembarDipilih); if (l) download(`${l.nama}-${today()}.csv`, csvDari(l, pemisah), 'text/csv;charset=utf-8') }}>CSV</Btn>
            <select value={pemisah} onChange={(e) => setPemisah(e.target.value as ';' | ',')} aria-label="Pemisah kolom CSV"><option value=";">Titik koma (Excel ID)</option><option value=",">Koma</option></select>
          </div>
        </Card>

        <Card title="Cadangan terenkripsi & pemulihan">
          <p className="muted small">Argon2id + AES-256-GCM. Tanpa kata sandi, cadangan tidak dapat dipulihkan{c.sandiOto ? '; kosongkan kolom bila ingin memakai kata sandi enkripsi di atas' : ''}.</p>
          <div className="filters">
            <input type="password" placeholder={c.sandiOto ? 'Kata sandi (kosong = sandi di atas)' : 'Kata sandi cadangan (min. 12)'} value={sandi} onChange={(e) => setSandi(e.target.value)} autoComplete="new-password" aria-label="Kata sandi cadangan" style={{ width: 230 }} />
            <Btn icon="download" kind="primary" disabled={kunci.length < 12 || !!sibuk} onClick={() => jalan('cad', async () => {
              const hasil = await kirim(`${awalanBerkas(c)}-cadangan-${today()}.simas.json`, await exportTerenkripsi(kunci), 'application/json')
              if (c.tujuan !== 'lokal') await put('sekolah', { ...sekolah, cloud: { ...c, terakhir: new Date().toISOString(), hasilTerakhir: 'Manual: berhasil' } })
              toast(`Cadangan dibuat. ${hasil}`)
            })}>{sibuk === 'cad' ? 'Menyimpan…' : c.tujuan === 'lokal' ? 'Unduh cadangan' : 'Simpan ke cloud'}</Btn>
            <Btn icon="upload" onClick={() => fileRef.current?.click()}>Pulihkan dari berkas</Btn>
            {adaCloud && <Btn icon="upload" disabled={!!sibuk} onClick={() => jalan('daftar', async () => setPilihan(await daftar(c)))}>{sibuk === 'daftar' ? 'Membaca…' : 'Pulihkan dari cloud'}</Btn>}
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) await pulihkan(await readFileAsText(f)) }} />
          </div>
          <div className="filters">
            <Btn icon="cek" disabled={!!sibuk || (kunci.length < 12)} title={kunci.length < 12 ? 'Isi kata sandi cadangan terlebih dahulu' : undefined} onClick={() => jalan('ujicad', ujiSekarang)}>{sibuk === 'ujicad' ? 'Menguji…' : 'Uji cadangan'}</Btn>
            <Btn icon="upload" onClick={() => ujiRef.current?.click()}>Uji dari berkas</Btn>
            <input ref={ujiRef} type="file" accept=".json,application/json" hidden aria-label="Berkas cadangan yang diuji" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) await jalanUji(`Berkas ${f.name}`, () => readFileAsText(f)) }} />
            <span className="small muted">{tersimpan.diuji ? `Terakhir berhasil diuji ${fmtTanggal(tersimpan.diuji.slice(0, 10))}` : 'Belum pernah diuji'}. Data tidak berubah saat pengujian.</span>
          </div>
          {hasilUji && <HasilUjiKotak {...hasilUji} onTutup={() => setHasilUji(null)} />}
          {pilihan && (
            <div className="table-wrap dc-gap">
              {pilihan.length === 0 ? <p className="muted small">Belum ada cadangan di cloud.</p> : (
                <table className="tbl"><thead><tr><th>Berkas</th><th>Waktu</th><th>Ukuran</th><th /></tr></thead><tbody>
                  {pilihan.map((b) => (
                    <tr key={b.id}><td>{b.nama}</td><td className="nowrap">{b.waktu ? fmtTanggal(b.waktu.slice(0, 10)) : '-'}</td><td>{ukuran(b.ukuran)}</td>
                      <td className="row-actions"><Btn kind="ghost" disabled={!!sibuk} onClick={() => jalan('buka', async () => { if (!kunci) throw new Error('isi kata sandi cadangan terlebih dahulu.'); setSalinan({ nama: b.nama, data: (await bukaPaket(await unduh(c, b), kunci)).data }) })}>Buka</Btn><Btn kind="ghost" disabled={!!sibuk} onClick={() => jalan('ujicad', () => jalanUji(`Berkas ${b.nama}`, () => unduh(c, b)))}>Uji</Btn><Btn kind="ghost" disabled={!!sibuk} onClick={() => jalan('unduh', async () => { await pulihkan(await unduh(c, b)); setPilihan(null) })}>Pulihkan</Btn></td></tr>
                  ))}
                </tbody></table>
              )}
            </div>
          )}
          <div className="filters dc-gap">
            <label className="small">Cadangan berkala ke cloud:&nbsp;
              <select value={c.otomatis ?? 'mati'} disabled={c.tujuan === 'lokal' || c.tujuan === 'gdrive'} onChange={(e) => ubah({ otomatis: e.target.value as CloudSetting['otomatis'] })}><option value="mati">Mati</option><option value="harian">Harian</option><option value="mingguan">Mingguan</option></select>
            </label>
            {(c.tujuan === 'folder' || c.tujuan === 'hub' || c.tujuan === 'appsscript') && <label className="small">Simpan terbaru&nbsp;<input type="number" min={1} max={100} style={{ width: 60 }} value={c.simpanTerbaru ?? 10} onChange={(e) => ubah({ simpanTerbaru: Math.max(1, Number(e.target.value) || 10) })} /></label>}
            <Btn disabled={!berubah} onClick={async () => { await simpanC(); toast('Disimpan') }}>Simpan</Btn>
          </div>
          <p className="small muted">Cadangan berkala membuat satu berkas bertanggal di lokasi cloud pada jam cadangan harian, dikunci dengan kata sandi enkripsi di atas. Cukup aktifkan di satu perangkat admin. Google Drive dengan Client ID belum didukung. Terakhir: {tersimpan.terakhir ? `${fmtTanggal(tersimpan.terakhir.slice(0, 10))} · ${tersimpan.hasilTerakhir ?? ''}` : 'belum ada'}{jatuhTempo(tersimpan) ? ' · segera dijalankan' : ''}</p>
        </Card>
      </div>

      <TempatSampah />

      <Card title="Data contoh & penghapusan" className="mt">
        <div className="btn-row">
          {tersimpan.sinkron && <span className="small muted">Hanya berlaku di perangkat ini; sambungan ke data bersama ikut dilepas.</span>}
          <KonfirmasiBtn label="Muat data contoh" tanya="Klik lagi: data saat ini diganti data contoh" onYa={async () => { await seedDemo(); lupakanCloud(); toast('Data contoh dimuat') }} />
          <KonfirmasiBtn danger label="Hapus semua data" tanya="Klik lagi untuk menghapus SELURUH data" onYa={async () => { await resetAll(); lupakanCloud(); await put('sekolah', DEFAULT_SEKOLAH); toast('Semua data dihapus') }} />
        </div>
      </Card>
    </div>
  )

  async function jalanUji(sumber: string, ambil: () => Promise<string>) {
    try {
      const teks = await ambil()
      if (cadanganTerenkripsi(teks) && !kunci) throw new Error('Isi kata sandi cadangan terlebih dahulu.')
      const h = await ujiCadangan(teks, kunci)
      setHasilUji({ sumber, h })
      if (h.utuh) { const s = getSekolah(); await put('sekolah', { ...s, cloud: { ...KOSONG, ...s.cloud, diuji: new Date().toISOString() } }) }
    } catch (e) { setHasilUji({ sumber, galat: (e as Error).message }) }
  }
  /** Cadangan terbaru di cloud bila ada; selain itu buat cadangan dari data sekarang dan buka kembali. */
  async function ujiSekarang() {
    const b = adaCloud ? (await daftar(c)).filter((x) => x.nama.includes('-cadangan-')).sort((x, y) => (y.waktu ?? y.nama).localeCompare(x.waktu ?? x.nama))[0] : undefined
    if (b) await jalanUji(`Cadangan terbaru di cloud, ${b.nama}`, () => unduh(c, b))
    else await jalanUji('Cadangan baru dari data saat ini', () => exportTerenkripsi(kunci))
  }

  async function pulihkan(teks: string) {
    if (cadanganTerenkripsi(teks) && !kunci) return toast('Isi kata sandi cadangan terlebih dahulu.')
    if (!await tanya(tersimpan.sinkron ? 'Pulihkan akan MENGGANTI seluruh data saat ini, juga di semua perangkat yang memakai data bersama. Lanjutkan?' : 'Pulihkan akan MENGGANTI seluruh data saat ini. Lanjutkan?')) return
    try { await importJson(teks, kunci); toast('Data berhasil dipulihkan') } catch (err) { toast(`Gagal: ${(err as Error).message}`) }
  }
}

function HasilUjiKotak({ sumber, h, galat, onTutup }: { sumber: string; h?: HasilUji; galat?: string; onTutup: () => void }) {
  const isi = h?.baris.filter((b) => b.berkas || b.kini) ?? [], beda = isi.filter((b) => b.berkas !== b.kini).length
  return (
    <div className={`notice ${h?.utuh ? 'ok' : 'warn'} uc`} role="status">
      <div className="uc-atas"><span><b>{h?.utuh ? 'Cadangan bisa dipulihkan' : 'Cadangan tidak bisa dipulihkan'}</b><br />{sumber}{h?.dibuat ? `, dibuat ${new Date(h.dibuat).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}. {galat ?? (h!.utuh ? `${h!.total.toLocaleString('id-ID')} catatan terbaca.` : 'Isinya kosong atau ada catatan yang rusak.')}{h?.utuh && beda > 0 ? ` ${beda} jenis data jumlahnya berbeda dari data saat ini, jadi buat cadangan baru bila perlu.` : ''}</span><Btn onClick={onTutup}>Tutup</Btn></div>
      {h && isi.length > 0 && <ul className="uc-isi">{isi.map((b) => <li key={b.col} className={b.berkas === b.kini && !b.rusak ? '' : 'beda'}><span>{NAMA_KOLEKSI[b.col]}</span><b>{b.berkas.toLocaleString('id-ID')}</b><small>{b.rusak ? `${b.rusak} rusak` : `kini ${b.kini.toLocaleString('id-ID')}`}</small></li>)}</ul>}
    </div>
  )
}
