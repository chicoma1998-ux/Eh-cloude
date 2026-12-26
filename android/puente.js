/* Une la página con la voz y el micrófono de Android. WebView no trae las funciones de voz del navegador,
   así que se definen aquí con los mismos nombres y la aplicación no cambia. */
(function () {
  "use strict";
  var A = window.AulaAndroid, n = 0, speaking = {}, rec = null;
  if (!A) return;
  function def(name, value) { Object.defineProperty(window, name, { value: value, configurable: true, writable: true }); }

  def("SpeechSynthesisUtterance", function (text) { this.text = text; this.rate = 1; this.pitch = 1; });
  def("speechSynthesis", {
    getVoices: function () { return []; },
    cancel: function () { speaking = {}; A.stopSpeaking(); },
    speak: function (u) { var id = "u" + (++n); speaking[id] = u; A.speak(u.text, u.rate, u.pitch, id); }
  });
  function Rec() {}
  Rec.prototype.start = function () { rec = this; A.listen(this.lang || "en-US"); };
  Rec.prototype.stop = function () { A.stopListening(); };
  def("SpeechRecognition", A.canListen() ? Rec : undefined);
  def("webkitSpeechRecognition", undefined);

  // Android llama a estas funciones
  window.AulaPuente = {
    spoken: function (id, error) {
      var u = speaking[id]; delete speaking[id]; if (!u) return;
      if (error) { if (u.onerror) u.onerror({ error: error }); } else if (u.onend) u.onend();
    },
    heard: function (text) { if (rec) rec.onresult({ results: [[{ transcript: text }]] }); },
    heardEnd: function (error) { var r = rec; rec = null; if (!r) return; if (error) r.onerror({ error: error }); r.onend(); }
  };
})();
