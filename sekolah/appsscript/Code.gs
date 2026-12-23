// Jejak Tumbuh - backend Google Apps Script. Berkas cadangan/sinkronisasi disimpan di Google Drive
// pemilik skrip (deploy: jalankan sebagai "Saya", akses "Siapa saja"). Web, APK, dan aplikasi Windows memakai tautan .../exec yang sama.
// Fungsi yang bisa dipanggil dari luar hanya simasApi, doPost, dan simasWilayah. simasApi menolak permintaan tanpa kunci
// yang diturunkan dari kata sandi enkripsi, dan isi berkas sudah dienkripsi Jejak Tumbuh sebelum dikirim.
var FOLDER = 'SIMAS Cadangan';
var NAMA_OK = /^[\w .()\-]+\.(simas\.json|xlsx|zip|json)$/i;

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Jejak Tumbuh')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Folder data bersama: id-nya disimpan di Script Properties oleh pemilik skrip (pemasangan lama).
function idBersama_() { return PropertiesService.getScriptProperties().getProperty('FOLDER_ID'); }
function folder_() {
  var id = idBersama_();
  if (id) {
    try { return DriveApp.getFolderById(id); }
    catch (e) { throw new Error('Folder data sekolah tidak dapat dibuka. Pastikan deployment dijalankan sebagai "Saya" (pemilik skrip).'); }
  }
  var it = DriveApp.getFoldersByName(FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER);
}
function nama_(n) {
  n = String(n || '');
  if (!NAMA_OK.test(n)) throw new Error('Nama berkas tidak valid.');
  return n;
}
function info_(f) {
  return { id: f.getId(), nama: f.getName(), ukuran: f.getSize(), waktu: f.getLastUpdated().toISOString() };
}
function cari_(nama) {
  var it = folder_().getFilesByName(nama);
  return it.hasNext() ? it.next() : null;
}

// Kunci pertama didaftarkan oleh perangkat utama (fn "aktifkan"). Yang disimpan hanya sidik jarinya.
function sidik_(k) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(k))); }
function simasApi(m) {
  var p = PropertiesService.getUserProperties(), ada = p.getProperty('KUNCI'), k = String((m && m.kunci) || ''), a = m.args || [];
  if (k.length < 40) throw new Error('Kunci tidak valid.');
  if (!ada && m.fn === 'aktifkan') { p.setProperty('KUNCI', sidik_(k)); return true; }
  if (!ada) throw new Error('Data bersama belum aktif. Buka Jejak Tumbuh di perangkat utama dan tunggu statusnya Tersinkron.');
  if (ada !== sidik_(k)) throw new Error('Kata sandi enkripsi tidak cocok dengan data bersama.');
  switch (m.fn) {
    case 'aktifkan': return true;
    case 'gantiKunci': if (String(a[0]).length < 40) throw new Error('Kunci tidak valid.'); p.setProperty('KUNCI', sidik_(a[0])); return true;
    case 'simasUnggah': return simasUnggah_(a[0], a[1], a[2]);
    case 'simasTimpa': return simasTimpa_(a[0], a[1], a[2]);
    case 'simasCari': return simasCari_(a[0]);
    case 'simasDaftar': return simasDaftar_();
    case 'simasUnduh': return simasUnduh_(a[0]);
    case 'simasPangkas': return simasPangkas_(a[0], a[1]);
  }
  throw new Error('Permintaan tidak dikenal.');
}
// Jalankan dari editor bila kata sandi enkripsi lupa atau salah didaftarkan. Perangkat utama mendaftarkan kunci baru saat sinkron.
function resetKunci_() { PropertiesService.getUserProperties().deleteProperty('KUNCI'); }
function doPost(e) {
  var r;
  try { r = { hasil: simasApi(JSON.parse(e.postData.contents)) }; } catch (x) { r = { galat: x.message || String(x) }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function simasUnggah_(nama, b64, mime) {
  nama = nama_(nama);
  folder_().createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, nama));
  return true;
}
// Ganti isi berkas bernama sama (sinkronisasi); berkas teks diperbarui di tempat, lainnya dibuat ulang.
function simasTimpa_(nama, b64, mime) {
  nama = nama_(nama);
  var bytes = Utilities.base64Decode(b64);
  var f = cari_(nama);
  if (f && /json|text/i.test(mime)) { f.setContent(Utilities.newBlob(bytes).getDataAsString('UTF-8')); return true; }
  if (f) f.setTrashed(true);
  folder_().createFile(Utilities.newBlob(bytes, mime, nama));
  return true;
}
function simasCari_(nama) {
  var f = cari_(nama_(nama));
  return f ? info_(f) : null;
}
function simasDaftar_() {
  var out = [], it = folder_().getFiles();
  while (it.hasNext()) out.push(info_(it.next()));
  out.sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; });
  return out.slice(0, 50);
}
// Cadangan bertanggal yang melewati jumlah simpan dipindah ke Sampah Drive (masih bisa diambil selama 30 hari).
function simasPangkas_(awalan, simpan) {
  awalan = String(awalan || ''); simpan = Math.floor(Number(simpan));
  if (!/^[\w-]+-cadangan-$/.test(awalan) || !(simpan >= 1)) throw new Error('Permintaan tidak valid.');
  var out = [], it = folder_().getFiles();
  while (it.hasNext()) { var f = it.next(); if (f.getName().indexOf(awalan) === 0) out.push(f); }
  out.sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; });
  out.slice(simpan).forEach(function (f) { f.setTrashed(true); });
  return Math.max(0, out.length - simpan);
}
function simasUnduh_(id) {
  var f = DriveApp.getFileById(String(id));
  var ok = false, p = f.getParents(), fid = folder_().getId();
  while (p.hasNext()) if (p.next().getId() === fid) ok = true;
  if (!ok) throw new Error('Berkas bukan bagian dari folder ' + FOLDER + '.');
  return f.getBlob().getDataAsString('UTF-8');
}

// Data wilayah Indonesia untuk isian alamat, diambil hanya saat dibutuhkan supaya aplikasi cepat terbuka.
function simasWilayah() { return HtmlService.createHtmlOutputFromFile('Wilayah').getContent(); }
