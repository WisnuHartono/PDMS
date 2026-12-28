// Tugas tambahan guru: beberapa tugas sekaligus, boleh diketik sendiri, dan daftar pilihannya bisa diatur sekolah.
import { useId, useState } from 'react'
import { Kombo } from './FormBagian'
import { Icon } from './icons'
import { TUGAS_TAMBAHAN, pilihanTugas, pisahTugas } from './isian'
import { boleh } from './security/sesi'
import { put, useCol, useSekolah } from './store'
import { Btn, LabelIsian, toast } from './ui'

export function IsianTugas({ nilai, set }: { nilai?: string; set: (v?: string) => void }) {
  const id = useId()
  const sekolah = useSekolah(), pegawai = useCol('pegawai')
  const [draf, setDraf] = useState('')
  const [atur, setAtur] = useState<string[] | null>(null)
  // Ketikan yang belum ditambahkan ikut tersimpan sebagai tugas terakhir.
  const semua = pisahTugas(nilai), dipilih = draf.trim() ? semua.filter((x) => x !== draf.trim()) : semua
  const tulis = (tugas: string[], d = '') => { setDraf(d); set([...new Set([...tugas, d.trim()])].filter(Boolean).join(', ') || undefined) }
  const tambah = (v: string) => tulis([...dipilih, ...pisahTugas(v)])
  const simpanDaftar = async () => {
    const isi = [...new Set((atur ?? []).flatMap(pisahTugas))]
    await put('sekolah', { ...sekolah, tugasTambahan: isi.join() === TUGAS_TAMBAHAN.join() ? undefined : isi })
    setAtur(null); toast('Daftar tugas tambahan disimpan')
  }
  return (
    <div className="field span-6 it">
      <label htmlFor={id}><LabelIsian label="Tugas tambahan" /></label>
      {dipilih.length > 0 && <div className="it-pilih">{dipilih.map((x) => <span key={x} className="it-tugas">{x}<button type="button" aria-label={`Hapus tugas ${x}`} onClick={() => tulis(dipilih.filter((y) => y !== x), draf)}><Icon name="close" size={13} /></button></span>)}</div>}
      <div className="it-baris" onKeyDown={(e) => { if (e.key === 'Enter' && !e.defaultPrevented && draf.trim()) { e.preventDefault(); tambah(draf) } }}>
        <Kombo id={id} value={draf} saran={pilihanTugas(sekolah.tugasTambahan, pegawai.map((p) => p.tugasTambahan)).filter((x) => !dipilih.includes(x) && x !== draf)} placeholder="Pilih, atau ketik tugas lain" onPilih={tambah} onChange={(v) => (v.includes(',') ? tambah(v) : tulis(dipilih, v))} />
        <Btn type="button" icon="plus" disabled={!draf.trim()} onClick={() => tambah(draf)}>Tambah</Btn>
        {boleh('pengaturan') && <Btn type="button" kind="ghost" icon="pengaturan" aria-expanded={!!atur} onClick={() => setAtur(atur ? null : [...(sekolah.tugasTambahan ?? TUGAS_TAMBAHAN)])}>Atur daftar</Btn>}
      </div>
      {atur && <div className="it-atur">
        <b>Daftar pilihan tugas tambahan</b>
        <div className="it-daftar">{atur.map((x, i) => <span key={i}><input aria-label={`Tugas ${i + 1}`} value={x} placeholder="Nama tugas" autoFocus={!x} onChange={(e) => setAtur(atur.map((y, j) => (j === i ? e.target.value : y)))} /><button type="button" aria-label={`Hapus ${x || 'baris'} dari daftar`} onClick={() => setAtur(atur.filter((_, j) => j !== i))}><Icon name="trash" size={15} /></button></span>)}</div>
        <div className="it-aksi"><Btn type="button" icon="plus" onClick={() => setAtur([...atur, ''])}>Tugas baru</Btn><Btn type="button" kind="ghost" onClick={() => setAtur([...TUGAS_TAMBAHAN])}>Kembali ke bawaan</Btn><Btn type="button" kind="primary" onClick={() => void simpanDaftar()}>Simpan daftar</Btn></div>
        <small className="muted">Daftar ini berlaku untuk semua guru. Tugas yang sudah tercatat pada guru tidak berubah.</small>
      </div>}
    </div>
  )
}
