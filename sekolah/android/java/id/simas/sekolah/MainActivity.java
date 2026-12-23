package id.simas.sekolah;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.nfc.NfcAdapter;
import android.nfc.Tag;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONObject;

/** Jejak Tumbuh untuk Android: seluruh aplikasi ada di dalam APK (assets), data bersama lewat tautan Google Script sekolah. */
public class MainActivity extends Activity {
  // Domain khusus Android untuk isi lokal; tidak pernah diakses ke internet karena dicegat di bawah.
  private static final String ASAL = "https://appassets.androidplatform.net/";
  private static final int PILIH_BERKAS = 1, SIMPAN_BERKAS = 2, IZIN_KAMERA = 3, IZIN_NOTIF = 4;

  private WebView web;
  private SharedPreferences setelan;
  private ValueCallback<Uri[]> berkas;
  private PermissionRequest kamera;
  private OutputStream tulis;
  private NfcAdapter nfc;
  private boolean nfcNyala;

  @Override protected void onCreate(Bundle lama) {
    super.onCreate(lama);
    setelan = getSharedPreferences("simas", MODE_PRIVATE);
    nfc = NfcAdapter.getDefaultAdapter(this);
    web = new WebView(this);
    web.setBackgroundColor(Color.rgb(244, 247, 243));
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setJavaScriptCanOpenWindowsAutomatically(true); // tautan WhatsApp dibuka lewat window.open
    s.setTextZoom(100);
    web.addJavascriptInterface(new Jembatan(), "SimasHp");
    web.setWebViewClient(new Klien());
    web.setWebChromeClient(new Krom());
    setContentView(web);
    web.loadUrl(ASAL + "index.html");
  }

  private void buka(Intent i) {
    try { startActivity(i); } catch (ActivityNotFoundException e) { pesan("Tidak ada aplikasi untuk membuka tautan ini."); }
  }

  private void pesan(String t) { Toast.makeText(this, t, Toast.LENGTH_LONG).show(); }

  private boolean diizinkan(String izin) { return checkSelfPermission(izin) == PackageManager.PERMISSION_GRANTED; }

  @Override public void onBackPressed() {
    web.evaluateJavascript("window.simasKembali ? window.simasKembali() : false", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (!"true".equals(v)) tanyaKeluar(); }
    });
  }

  private void tanyaKeluar() {
    if (isFinishing()) return;
    new AlertDialog.Builder(this).setTitle("Tutup Jejak Tumbuh?")
      .setPositiveButton("Tutup", new DialogInterface.OnClickListener() { @Override public void onClick(DialogInterface d, int w) { finish(); } })
      .setNegativeButton("Batal", null).show();
  }

  @Override protected void onActivityResult(int minta, int hasil, Intent data) {
    if (minta == PILIH_BERKAS && berkas != null) {
      berkas.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(hasil, data));
      berkas = null;
    }
    if (minta == SIMPAN_BERKAS && hasil == RESULT_OK && data != null && data.getData() != null) {
      try (InputStream in = new FileInputStream(sementara()); OutputStream out = getContentResolver().openOutputStream(data.getData(), "wt")) {
        byte[] b = new byte[65536];
        for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
        pesan("Berkas tersimpan.");
      } catch (IOException | RuntimeException e) { pesan("Berkas gagal disimpan: " + e.getMessage()); }
    }
    if (minta == SIMPAN_BERKAS) sementara().delete();
  }

  private File sementara() { return new File(getCacheDir(), "unduhan.tmp"); }

  @Override public void onRequestPermissionsResult(int minta, String[] izin, int[] hasil) {
    boolean ya = hasil.length > 0 && hasil[0] == PackageManager.PERMISSION_GRANTED;
    if (minta == IZIN_KAMERA && kamera != null) {
      if (ya) kamera.grant(new String[] { PermissionRequest.RESOURCE_VIDEO_CAPTURE }); else kamera.deny();
      kamera = null;
    }
    if (minta == IZIN_NOTIF) web.evaluateJavascript("window.__simasIzinNotif && window.__simasIzinNotif('" + (ya ? "granted" : "denied") + "')", null);
  }

  @Override protected void onResume() { super.onResume(); web.onResume(); if (nfcNyala) nyalakanNfc(); }
  @Override protected void onPause() { if (nfc != null && nfcNyala) nfc.disableReaderMode(this); web.onPause(); super.onPause(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  private void nyalakanNfc() {
    nfc.enableReaderMode(this, new NfcAdapter.ReaderCallback() {
      @Override public void onTagDiscovered(Tag t) {
        StringBuilder h = new StringBuilder();
        for (byte b : t.getId()) h.append(h.length() > 0 ? ":" : "").append(String.format("%02x", b & 255));
        final String nomor = h.toString();
        runOnUiThread(new Runnable() { @Override public void run() { web.evaluateJavascript("window.__simasNfc && window.__simasNfc('" + nomor + "')", null); } });
      }
    }, NfcAdapter.FLAG_READER_NFC_A | NfcAdapter.FLAG_READER_NFC_B | NfcAdapter.FLAG_READER_NFC_F | NfcAdapter.FLAG_READER_NFC_V | NfcAdapter.FLAG_READER_SKIP_NDEF_CHECK, null);
  }

  private class Klien extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      if (!r.getUrl().toString().startsWith(ASAL)) return null;
      String p = r.getUrl().getPath().substring(1);
      try { return new WebResourceResponse(p.endsWith(".js") ? "text/javascript" : "text/html", "utf-8", getAssets().open(p)); }
      catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0])); }
    }
    /** Hanya isi lokal yang boleh tampil di sini, karena halaman di jendela ini memegang jembatan SimasHp. */
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
      if (r.getUrl().toString().startsWith(ASAL)) return false;
      if (!r.isForMainFrame()) return false;
      String skema = r.getUrl().getScheme();
      if ("https".equals(skema) || "http".equals(skema) || "mailto".equals(skema) || "tel".equals(skema)) buka(new Intent(Intent.ACTION_VIEW, r.getUrl()));
      return true;
    }
  }

  private class Krom extends WebChromeClient {
    @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
      if (berkas != null) berkas.onReceiveValue(null);
      berkas = cb;
      Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
      String[] jenis = p.getAcceptTypes();
      // Ekstensi (.json, .xlsx) tidak dikenal pemilih berkas Android, jadi hanya jenis gambar yang dipersempit.
      if (jenis != null && jenis.length == 1 && jenis[0].startsWith("image/")) i.setType("image/*");
      if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
      try { startActivityForResult(Intent.createChooser(i, "Pilih berkas"), PILIH_BERKAS); }
      catch (ActivityNotFoundException e) { berkas = null; return false; }
      return true;
    }
    @Override public void onPermissionRequest(PermissionRequest r) {
      boolean video = false;
      for (String x : r.getResources()) if (x.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) video = true;
      if (!video || !Uri.parse(ASAL).getHost().equals(r.getOrigin().getHost())) { r.deny(); return; }
      if (diizinkan(Manifest.permission.CAMERA)) { r.grant(new String[] { PermissionRequest.RESOURCE_VIDEO_CAPTURE }); return; }
      kamera = r;
      requestPermissions(new String[] { Manifest.permission.CAMERA }, IZIN_KAMERA);
    }
  }

  /** Dipanggil dari src/hp.ts, di luar utas tampilan. */
  private class Jembatan {
    @JavascriptInterface public synchronized boolean simpanMulai() {
      try { if (tulis != null) tulis.close(); tulis = new FileOutputStream(sementara()); return true; } catch (IOException e) { return false; }
    }
    @JavascriptInterface public synchronized boolean simpanIsi(String b64) {
      try { tulis.write(Base64.decode(b64, Base64.DEFAULT)); return true; } catch (IOException | RuntimeException e) { return false; }
    }
    @JavascriptInterface public synchronized void simpanSelesai(final String nama, final String mime) {
      try { tulis.close(); tulis = null; } catch (IOException e) { return; }
      runOnUiThread(new Runnable() { @Override public void run() {
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime.isEmpty() ? "application/octet-stream" : mime).putExtra(Intent.EXTRA_TITLE, nama);
        try { startActivityForResult(i, SIMPAN_BERKAS); } catch (ActivityNotFoundException e) { pesan("HP ini tidak punya pengelola berkas."); }
      } });
    }

    /** POST ke Google Script; jawabannya berupa pengalihan ke googleusercontent.com. */
    @JavascriptInterface public void kirim(final String id, final String url, final String isi) {
      new Thread(new Runnable() { @Override public void run() {
        int status = 0; String teks;
        try {
          if (!url.startsWith("https://script.google.com/")) throw new IOException("alamat tidak diizinkan");
          HttpURLConnection k = (HttpURLConnection) new URL(url).openConnection();
          k.setConnectTimeout(20000); k.setReadTimeout(60000);
          k.setInstanceFollowRedirects(false); k.setRequestMethod("POST"); k.setDoOutput(true); k.setRequestProperty("Content-Type", "text/plain;charset=utf-8");
          byte[] b = isi.getBytes("UTF-8");
          k.setFixedLengthStreamingMode(b.length);
          try (OutputStream o = k.getOutputStream()) { o.write(b); }
          status = k.getResponseCode();
          // Badan permintaan yang dialirkan tidak bisa diulang, jadi pengalihan jawaban diambil sendiri dengan GET.
          for (int n = 0; n < 5 && status / 100 == 3; n++) {
            URL baru = new URL(k.getURL(), k.getHeaderField("Location"));
            if (!"https".equals(baru.getProtocol())) throw new IOException("pengalihan tidak aman");
            k.disconnect();
            k = (HttpURLConnection) baru.openConnection();
            k.setConnectTimeout(20000); k.setReadTimeout(60000);
            status = k.getResponseCode();
          }
          InputStream in = status >= 400 ? k.getErrorStream() : k.getInputStream();
          ByteArrayOutputStream o = new ByteArrayOutputStream();
          if (in != null) { byte[] c = new byte[65536]; for (int n; (n = in.read(c)) > 0; ) o.write(c, 0, n); in.close(); }
          teks = o.toString("UTF-8");
        } catch (IOException | RuntimeException e) { status = 0; teks = e.getClass().getSimpleName(); }
        final String js = "window.__simasBalas['" + id.replaceAll("\\W", "") + "'](" + status + "," + JSONObject.quote(teks) + ")";
        runOnUiThread(new Runnable() { @Override public void run() { web.evaluateJavascript(js, null); } });
      } }).start();
    }

    @JavascriptInterface public void cetak(final String judul, final boolean mendatar) {
      runOnUiThread(new Runnable() { @Override public void run() {
        PrintAttributes.MediaSize a4 = PrintAttributes.MediaSize.ISO_A4;
        ((PrintManager) getSystemService(Context.PRINT_SERVICE)).print(judul, web.createPrintDocumentAdapter(judul),
          new PrintAttributes.Builder().setMediaSize(mendatar ? a4.asLandscape() : a4).setMinMargins(PrintAttributes.Margins.NO_MARGINS).build());
      } });
    }

    @JavascriptInterface public String izinNotif() {
      if (getSystemService(NotificationManager.class).areNotificationsEnabled()) return "granted";
      return Build.VERSION.SDK_INT >= 33 && !setelan.getBoolean("notifDitanya", false) ? "default" : "denied";
    }
    @JavascriptInterface public void mintaNotif() {
      setelan.edit().putBoolean("notifDitanya", true).apply();
      runOnUiThread(new Runnable() { @Override public void run() { requestPermissions(new String[] { "android.permission.POST_NOTIFICATIONS" }, IZIN_NOTIF); } });
    }
    @JavascriptInterface public void notif(String judul, String isi) {
      NotificationManager m = getSystemService(NotificationManager.class);
      m.createNotificationChannel(new NotificationChannel("simas", "Pemberitahuan Jejak Tumbuh", NotificationManager.IMPORTANCE_DEFAULT));
      PendingIntent p = PendingIntent.getActivity(MainActivity.this, 0, new Intent(MainActivity.this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
      m.notify(judul.hashCode(), new Notification.Builder(MainActivity.this, "simas").setSmallIcon(R.drawable.ic_notif).setColor(Color.rgb(28, 70, 53))
        .setContentTitle(judul).setContentText(isi).setStyle(new Notification.BigTextStyle().bigText(isi)).setContentIntent(p).setAutoCancel(true).build());
    }

    @JavascriptInterface public boolean nfcAda() { return nfc != null; }
    @JavascriptInterface public boolean nfcMulai() {
      if (nfc == null || !nfc.isEnabled()) return false;
      nfcNyala = true;
      runOnUiThread(new Runnable() { @Override public void run() { nyalakanNfc(); } });
      return true;
    }
    @JavascriptInterface public void nfcHenti() {
      nfcNyala = false;
      runOnUiThread(new Runnable() { @Override public void run() { if (nfc != null) nfc.disableReaderMode(MainActivity.this); } });
    }
  }
}
