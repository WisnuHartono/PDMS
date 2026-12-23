// Penghubung SIMAS: aplikasi Android/Windows menyimpan data bersama ke folder "SIMAS Cadangan" di Drive pemilik skrip ini,
// tanpa login Google. Setiap permintaan wajib membawa kode rahasia, dan isi berkas sudah dienkripsi SIMAS sebelum dikirim.
// Jangan gabungkan ke proyek SIMAS Sekolah: proyek itu menampilkan halaman, sehingga fungsinya bisa dipanggil tanpa kode.
var FOLDER = 'SIMAS Cadangan';
var FOLDER_ID = ''; // isi hanya bila ada lebih dari satu folder "SIMAS Cadangan" di Drive Anda
var NAMA_OK = /^[\w .()\-]+\.(simas\.json|xlsx|zip|json)$/i;

/** Jalankan dari editor untuk melihat kode sambungan. */
function lihatKode() {
  var p = PropertiesService.getScriptProperties(), k = p.getProperty('KODE');
  if (!k) { k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); p.setProperty('KODE', k); }
  folder_();
  Logger.log('Kode sambungan = tautan .../exec dari Kelola deployment, langsung diikuti:\n#' + k);
}
/** Jalankan bila kode bocor atau ada guru yang keluar. Semua perangkat harus memakai kode baru. */
function gantiKode() { PropertiesService.getScriptProperties().deleteProperty('KODE'); lihatKode(); }

function doGet() { return ContentService.createTextOutput('Penghubung SIMAS aktif.'); }
function doPost(e) {
  var r;
  try {
    var m = JSON.parse(e.postData.contents), k = PropertiesService.getScriptProperties().getProperty('KODE');
    if (!k || m.kode !== k) throw new Error('Kode sambungan salah atau sudah diganti. Minta kode terbaru ke admin sekolah.');
    if (!Object.prototype.hasOwnProperty.call(AKSI, m.fn)) throw new Error('Permintaan tidak dikenal.');
    r = { hasil: AKSI[m.fn].apply(null, m.args || []) };
  } catch (x) { r = { galat: x.message || String(x) }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function folder_() {
  if (FOLDER_ID) return DriveApp.getFolderById(FOLDER_ID);
  var it = DriveApp.getFoldersByName(FOLDER);
  if (!it.hasNext()) return DriveApp.createFolder(FOLDER);
  var f = it.next();
  if (it.hasNext()) throw new Error('Ada lebih dari satu folder "' + FOLDER + '" di Drive. Isi FOLDER_ID di Penghubung.gs.');
  return f;
}
function nama_(n) {
  n = String(n || '');
  if (!NAMA_OK.test(n)) throw new Error('Nama berkas tidak valid.');
  return n;
}
function info_(f) { return { id: f.getId(), nama: f.getName(), ukuran: f.getSize(), waktu: f.getLastUpdated().toISOString() }; }
function cari_(n) { var it = folder_().getFilesByName(nama_(n)); return it.hasNext() ? it.next() : null; }

var AKSI = {
  simasUnggah: function (n, b64, mime) { folder_().createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, nama_(n))); return true; },
  simasTimpa: function (n, b64, mime) {
    var kunci = LockService.getScriptLock(); kunci.waitLock(20000);
    try {
      var b = Utilities.base64Decode(b64), f = cari_(n);
      if (f && /json|text/i.test(mime)) { f.setContent(Utilities.newBlob(b).getDataAsString('UTF-8')); return true; }
      folder_().createFile(Utilities.newBlob(b, mime, nama_(n)));
      if (f) f.setTrashed(true);
      return true;
    } finally { kunci.releaseLock(); }
  },
  simasCari: function (n) { var f = cari_(n); return f ? info_(f) : null; },
  simasDaftar: function () {
    var out = [], it = folder_().getFiles();
    while (it.hasNext()) out.push(info_(it.next()));
    return out.sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; }).slice(0, 50);
  },
  simasUnduh: function (id) {
    var f = DriveApp.getFileById(String(id)), p = f.getParents(), fid = folder_().getId();
    while (p.hasNext()) if (p.next().getId() === fid) return f.getBlob().getDataAsString('UTF-8');
    throw new Error('Berkas bukan bagian dari folder ' + FOLDER + '.');
  }
};
