import { Fragment } from 'react'
import { adaAppsScript, adaPilihFolder, rapikanTautan, tautanSah, KOSONG, pilihFolder } from './cloud'
import { adaHp } from './hp'
import type { CloudSetting, TujuanCadangan } from './types'
import { Btn, Field, toast } from './ui'

export const TUJUAN: [TujuanCadangan, string][] = [
  ['lokal', 'Unduhan browser (tanpa cloud)'],
  ['folder', 'Folder di perangkat (pilih lokasi)'],
  ['gdrive', 'Google Drive (versi web)'],
  ['webdav', 'WebDAV (Nextcloud, dll.)'],
  ['appsscript', 'Google Drive (Apps Script)'],
  ['hub', 'Tautan SIMAS sekolah'],
]
/** Tujuan yang bisa dipakai di sini. WebView Android tidak punya pemilih folder, dan Google menolak login di dalamnya. */
export const tujuanTersedia = () => TUJUAN.filter(([id]) => (id === 'appsscript' ? adaAppsScript() : id === 'hub' ? !adaAppsScript() : !adaHp() || (id !== 'folder' && id !== 'gdrive')))
/** Tautan sekolah yang ditanam saat APK dibuat (TAUTAN pada android/buat.sh). */
export const tautanBawaan = () => { const t = adaHp() ? document.querySelector<HTMLMetaElement>('meta[name="simas-tautan"]')?.content : ''; return tautanSah(t) ? t! : '' }
/** Lokasi awal untuk perangkat yang baru bergabung. */
export const lokasiAwal = (): CloudSetting => ({ ...KOSONG, hub: tautanBawaan() || undefined, tujuan: adaAppsScript() ? 'appsscript' : adaHp() ? 'hub' : 'folder' })
export const lokasiLengkap = (c: CloudSetting) => (c.tujuan === 'webdav' ? !!(c.davUrl && c.davUser) : c.tujuan === 'folder' ? !!c.folder : c.tujuan === 'gdrive' ? !!c.gClientId : c.tujuan === 'appsscript' ? adaAppsScript() : c.tujuan === 'hub' ? tautanSah(c.hub) : false)

/** Yang masih kurang sebelum menyambung; kosong bila siap. Ditampilkan saat tombol ditekan, supaya tombolnya tidak diam. */
export const kekurangan = (c: CloudSetting) => {
  if (!lokasiLengkap(c)) return c.tujuan !== 'hub' ? 'Lengkapi lokasi data bersama dulu.' : !c.hub ? 'Tempel tautan SIMAS sekolah dulu.' : /\/dev$/.test(c.hub) ? 'Tautan /dev hanya untuk pemilik skrip. Pakai tautan yang berakhiran /exec.' : 'Tautan belum benar. Salin lengkap dari https://script.google.com sampai /exec.'
  if ((c.tujuan === 'hub' || c.tujuan === 'appsscript') && (c.sandiOto ?? '').length < 12) return 'Kata sandi enkripsi minimal 12 karakter. Samakan dengan yang ada di perangkat utama.'
  return ''
}

/** Pilihan lokasi data bersama beserta isiannya, untuk perangkat yang belum tersambung. */
export function LokasiBersama({ c, ubah }: { c: CloudSetting; ubah: (p: Partial<CloudSetting>) => void }) {
  return <>
    <label className="field"><span className="field-l">Lokasi data bersama</span>
      <select value={c.tujuan} onChange={(e) => ubah({ tujuan: e.target.value as TujuanCadangan })}>{tujuanTersedia().filter(([id]) => id !== 'lokal').map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
    </label>
    <div className="lg-lokasi"><IsianLokasi c={c} ubah={ubah} /></div>
  </>
}

/** Isian lokasi penyimpanan cloud menurut tujuan yang dipilih. */
export function IsianLokasi({ c, ubah, onFolder }: { c: CloudSetting; ubah: (p: Partial<CloudSetting>) => void; onFolder?: () => void }) {
  return (
    <Fragment>
          {c.tujuan === 'webdav' && <>
            <Field label="Alamat WebDAV (https)" span={2}><input value={c.davUrl ?? ''} onChange={(e) => ubah({ davUrl: e.target.value })} placeholder="https://cloud.contoh.sch.id/remote.php/dav/files/admin/" /></Field>
            <Field label="Pengguna" span={1}><input value={c.davUser ?? ''} onChange={(e) => ubah({ davUser: e.target.value })} autoComplete="off" /></Field>
            <Field label="Kata sandi aplikasi" span={1}><input type="password" value={c.davSandi ?? ''} onChange={(e) => ubah({ davSandi: e.target.value })} autoComplete="new-password" /></Field>
          </>}
          {c.tujuan === 'hub' && <Field label="Tautan SIMAS sekolah" span={3}><input value={c.hub ?? ''} onChange={(e) => ubah({ hub: rapikanTautan(e.target.value) })} type="url" placeholder="https://script.google.com/…/exec" autoComplete="off" autoCapitalize="off" spellCheck={false} /></Field>}
          {c.tujuan === 'gdrive' && <Field label="OAuth Client ID Google" span={3}><input value={c.gClientId ?? ''} onChange={(e) => ubah({ gClientId: e.target.value })} placeholder="1234567890-abc.apps.googleusercontent.com" /></Field>}
          {c.tujuan === 'folder' && <>
            <Field label="Folder penyimpanan lokal" span={2}>
              {adaPilihFolder()
                ? <div className="filters"><Btn onClick={async () => { try { const p = await pilihFolder(); if (p) { ubah({ folder: p }); onFolder?.() } } catch (e) { toast((e as Error).message) } }}>Pilih folder…</Btn><code className="small dc-path" title={c.folder}>{c.folder || 'belum dipilih'}</code></div>
                : <span className="small bad-t">Browser ini belum mendukung pilih folder (pakai Chrome/Edge atau aplikasi Windows).</span>}
            </Field>
            <Field label="Subfolder (opsional)" span={1}><input value={c.subfolder ?? ''} onChange={(e) => ubah({ subfolder: e.target.value })} placeholder="mis. SIMAS 2026" /></Field>
            <Field label="Awalan nama berkas" span={1}><input value={c.awalan ?? ''} onChange={(e) => ubah({ awalan: e.target.value.replace(/[^\w-]+/g, '') })} placeholder="simas" /></Field>
          </>}
    </Fragment>
  )
}
