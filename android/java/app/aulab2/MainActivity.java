package app.aulab2;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.json.JSONObject;

/** Muestra la página incluida en assets/www y le presta la voz, el micrófono y los archivos del celular. */
public class MainActivity extends Activity {
  // Dominio reservado por Google para contenido local: nunca sale a internet. No cambiarlo: el avance está guardado bajo esta dirección.
  static final String HOST = "appassets.androidplatform.net";
  static final int SAVE = 1, OPEN = 2, MIC = 3;

  WebView web;
  TextToSpeech tts;
  int pageLosses = 0;
  int ttsState = 0; // 0 cargando, 1 lista, -1 sin voz en inglés
  final List<String[]> waiting = new ArrayList<String[]>();
  SpeechRecognizer ear;
  String earLang = "en-US", backup;
  ValueCallback<Uri[]> chosen;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    openPage(state);
    startVoice();
  }

  void openPage(Bundle state) {
    web = new WebView(this);
    web.setBackgroundColor(getResources().getColor(R.color.fondo));
    if (getResources().getBoolean(R.bool.claro)) {
      int bars = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
      if (Build.VERSION.SDK_INT >= 26) bars |= 0x10; // SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
      web.setSystemUiVisibility(bars);
    }
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    web.setWebViewClient(new Pages());
    web.setWebChromeClient(new Files());
    web.addJavascriptInterface(new Bridge(), "AulaAndroid");
    setContentView(web);
    if (state == null || web.restoreState(state) == null) web.loadUrl("https://" + HOST + "/index.html");
  }

  @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

  @Override protected void onPause() {
    super.onPause();
    synchronized (waiting) { waiting.clear(); }
    if (tts != null) tts.stop();
    if (ear != null) ear.cancel();
  }

  @Override protected void onDestroy() {
    if (tts != null) tts.shutdown();
    if (ear != null) ear.destroy();
    web.destroy();
    super.onDestroy();
  }

  @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

  void js(final String fn, final String... args) {
    runOnUiThread(new Runnable() { @Override public void run() {
      if (isDestroyed()) return;
      StringBuilder b = new StringBuilder("window.AulaPuente&&AulaPuente." + fn + "(");
      for (int i = 0; i < args.length; i++) b.append(i > 0 ? "," : "").append(args[i] == null ? "null" : JSONObject.quote(args[i]));
      web.evaluateJavascript(b.append(")").toString(), null);
    } });
  }

  void say(int text) { Toast.makeText(this, text, Toast.LENGTH_LONG).show(); }

  // ---------- páginas
  class Pages extends WebViewClient {
    // Con poca memoria, Android puede cerrar el proceso que dibuja la página. Se abre otra: el avance ya está guardado.
    // Sin @Override porque el método existe desde Android 8 y se compila con android-23.
    public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
      if (v != web) return true;
      if (++pageLosses > 5) return false;
      if (tts != null) tts.stop();
      openPage(null);
      v.destroy();
      return true;
    }
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (!HOST.equals(u.getHost())) return null;
      String path = u.getPath() == null || u.getPath().equals("/") ? "/index.html" : u.getPath();
      Map<String, String> h = new HashMap<String, String>();
      h.put("Cache-Control", "no-cache");
      try { return new WebResourceResponse(mime(path), "utf-8", 200, "OK", h, getAssets().open("www" + path)); }
      catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0])); }
    }
    @SuppressWarnings("deprecation")
    @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
      if (HOST.equals(Uri.parse(url).getHost())) return false;
      try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (ActivityNotFoundException e) { }
      return true;
    }
  }

  static String mime(String p) {
    if (p.endsWith(".html")) return "text/html";
    if (p.endsWith(".js")) return "text/javascript";
    if (p.endsWith(".png")) return "image/png";
    if (p.endsWith(".woff2")) return "font/woff2";
    return "text/plain";
  }

  // ---------- respaldo: elegir y guardar archivos
  class Files extends WebChromeClient {
    @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
      if (chosen != null) chosen.onReceiveValue(null);
      chosen = cb;
      // Se aceptan todos los tipos: algunos administradores de archivos no reconocen los .txt descargados
      Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
      try { startActivityForResult(i, OPEN); } catch (ActivityNotFoundException e) { chosen = null; say(R.string.sin_archivos); return false; }
      return true;
    }
  }

  @Override protected void onActivityResult(int code, int result, Intent data) {
    Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
    if (code == OPEN && chosen != null) { chosen.onReceiveValue(uri == null ? null : new Uri[] { uri }); chosen = null; }
    if (code == SAVE && uri != null) {
      boolean ok = false;
      if (backup != null) try {
        OutputStream o = getContentResolver().openOutputStream(uri);
        try { o.write(backup.getBytes("UTF-8")); ok = true; } finally { o.close(); }
      } catch (Exception e) { ok = false; }
      backup = null;
      say(ok ? R.string.respaldo_ok : R.string.respaldo_mal);
    }
  }

  // ---------- voz
  void startVoice() {
    // Sin motor de voz, Android avisa antes de que exista el objeto: por eso la respuesta se atiende después.
    final Handler later = new Handler(Looper.getMainLooper());
    tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() { @Override public void onInit(final int status) {
      later.post(new Runnable() { @Override public void run() { voiceReady(status); } });
    } });
  }

  void voiceReady(int status) {
    int state = -1;
    if (status == TextToSpeech.SUCCESS) for (Locale l : new Locale[] { Locale.US, Locale.UK, Locale.ENGLISH }) {
      if (tts.setLanguage(l) >= TextToSpeech.LANG_AVAILABLE) { state = 1; break; }
    }
    tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
      @Override public void onStart(String id) { }
      @Override public void onDone(String id) { js("spoken", id, null); }
      @Override public void onError(String id) { js("spoken", id, "synthesis-failed"); }
    });
    List<String[]> now;
    synchronized (waiting) { ttsState = state; now = new ArrayList<String[]>(waiting); waiting.clear(); }
    for (String[] u : now) speakNow(u);
  }

  void speakNow(String[] u) {
    if (ttsState != 1) { js("spoken", u[3], "voice-unavailable"); return; }
    tts.setSpeechRate(Float.parseFloat(u[1]));
    tts.setPitch(Float.parseFloat(u[2]));
    if (tts.speak(u[0], TextToSpeech.QUEUE_ADD, null, u[3]) != TextToSpeech.SUCCESS) js("spoken", u[3], "synthesis-failed");
  }

  // ---------- micrófono
  void listenNow() {
    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
      requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, MIC);
      return;
    }
    if (ear == null) { ear = SpeechRecognizer.createSpeechRecognizer(this); ear.setRecognitionListener(new Ear()); }
    ear.startListening(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
      .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
      .putExtra(RecognizerIntent.EXTRA_LANGUAGE, earLang)
      .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
      .putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName()));
  }

  @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
    if (code != MIC) return;
    if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) listenNow(); else js("heardEnd", "not-allowed");
  }

  class Ear implements RecognitionListener {
    boolean tell(Bundle b) {
      ArrayList<String> r = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
      if (r == null || r.isEmpty() || r.get(0).isEmpty()) return false;
      js("heard", r.get(0));
      return true;
    }
    @Override public void onPartialResults(Bundle b) { tell(b); }
    @Override public void onResults(Bundle b) { js("heardEnd", tell(b) ? null : "no-speech"); }
    @Override public void onError(int e) {
      js("heardEnd", e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "not-allowed"
        : e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT || e == SpeechRecognizer.ERROR_SERVER ? "network"
        : e == 12 || e == 13 ? "language-not-supported" : "no-speech");
    }
    @Override public void onReadyForSpeech(Bundle b) { }
    @Override public void onBeginningOfSpeech() { }
    @Override public void onRmsChanged(float v) { }
    @Override public void onBufferReceived(byte[] b) { }
    @Override public void onEndOfSpeech() { }
    @Override public void onEvent(int t, Bundle b) { }
  }

  // ---------- lo que la página puede pedir (llega en otro hilo)
  class Bridge {
    @JavascriptInterface public void speak(String text, double rate, double pitch, String id) {
      final String[] u = { text, String.valueOf(rate), String.valueOf(pitch), id };
      synchronized (waiting) { if (ttsState == 0) { waiting.add(u); return; } }
      speakNow(u);
    }
    @JavascriptInterface public void stopSpeaking() { synchronized (waiting) { waiting.clear(); } if (tts != null) tts.stop(); }
    @JavascriptInterface public boolean canListen() { return SpeechRecognizer.isRecognitionAvailable(MainActivity.this); }
    @JavascriptInterface public void listen(final String lang) {
      runOnUiThread(new Runnable() { @Override public void run() { earLang = lang; listenNow(); } });
    }
    @JavascriptInterface public void stopListening() {
      runOnUiThread(new Runnable() { @Override public void run() { if (ear != null) ear.stopListening(); } });
    }
    @JavascriptInterface public void save(final String name, final String text) {
      runOnUiThread(new Runnable() { @Override public void run() {
        backup = text;
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("text/plain").putExtra(Intent.EXTRA_TITLE, name);
        try { startActivityForResult(i, SAVE); } catch (ActivityNotFoundException e) { say(R.string.sin_archivos); }
      } });
    }
  }
}
