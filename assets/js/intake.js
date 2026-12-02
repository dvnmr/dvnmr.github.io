// Moore Electric intake form — /intake (EN/ES/VI).
// Posts multipart/form-data to the Cloudflare Worker, which emails
// 228mooreelectric@gmail.com via MailChannels and logs to D1.
// Town is pre-filled from ?town= (map dots + town pages link here).
(function () {
  "use strict";

  var ENDPOINT = "https://moore-electric-intake.dvnmr7.workers.dev/submit";

  var STRINGS = {
    en: {
      sending: "Sending…",
      send: "Send my request →",
      photoTooBig: "That photo is over 10 MB — please pick a smaller one.",
      photoNotImage: "That file isn't an image — please pick a photo.",
      failed: "Couldn't send that — please call (228) 224-9150 and we'll take it down over the phone.",
      successTitle: "Got it — we'll call you.",
      successBody: "Your request is on its way to Devin. If it's an emergency (power out, sparking, burning smell), don't wait on the form — call (228) 224-9150 now.",
    },
    es: {
      sending: "Enviando…",
      send: "Enviar mi solicitud →",
      photoTooBig: "Esa foto pesa más de 10 MB — elija una más pequeña.",
      photoNotImage: "Ese archivo no es una imagen — elija una foto.",
      failed: "No se pudo enviar — llame al (228) 224-9150 y lo anotamos por teléfono.",
      successTitle: "Recibido — le llamaremos.",
      successBody: "Su solicitud va en camino a Devin. Si es una emergencia (sin electricidad, chispas, olor a quemado), no espere al formulario — llame al (228) 224-9150 ahora.",
    },
    vi: {
      sending: "Đang gửi…",
      send: "Gửi yêu cầu →",
      photoTooBig: "Ảnh đó nặng hơn 10 MB — vui lòng chọn ảnh nhỏ hơn.",
      photoNotImage: "Tệp đó không phải là ảnh — vui lòng chọn một bức ảnh.",
      failed: "Không gửi được — vui lòng gọi (228) 224-9150, chúng tôi sẽ ghi lại qua điện thoại.",
      successTitle: "Đã nhận — chúng tôi sẽ gọi lại.",
      successBody: "Yêu cầu của quý khách đang được gửi tới Devin. Nếu là trường hợp khẩn cấp (mất điện, tia lửa, mùi khét), đừng chờ form — hãy gọi (228) 224-9150 ngay.",
    },
  };

  var lang = (document.documentElement.lang || "en").slice(0, 2);
  var T = STRINGS[lang] || STRINGS.en;

  var form = document.getElementById("intakeForm");
  if (!form) return;

  var townSelect = document.getElementById("town");
  var photoInput = document.getElementById("photo");
  var photoPreview = document.getElementById("photoPreview");
  var photoName = document.getElementById("photoName");
  var submitBtn = document.getElementById("intakeSubmit");
  var statusBox = document.getElementById("intakeStatus");
  var emergencyNote = document.getElementById("emergencyNote");

  // ---- Town pre-fill from ?town= (map dots + town pages) ----
  try {
    var params = new URLSearchParams(window.location.search);
    var town = (params.get("town") || "").toLowerCase().replace(/[^a-z-]/g, "");
    if (town && townSelect) {
      var found = false;
      for (var i = 0; i < townSelect.options.length; i++) {
        if (townSelect.options[i].value === town) { found = true; break; }
      }
      townSelect.value = found ? town : "other";
    }
  } catch (e) { /* pre-fill is a convenience, never a blocker */ }

  // ---- Emergency toggle: show the call-now note, default best time ASAP ----
  var urgencyRadios = form.querySelectorAll('input[name="urgency"]');
  var bestTime = document.getElementById("best_time");
  function syncUrgency() {
    var checked = form.querySelector('input[name="urgency"]:checked');
    var isEmergency = checked && checked.value === "emergency";
    if (emergencyNote) emergencyNote.hidden = !isEmergency;
    if (bestTime && isEmergency) bestTime.value = "asap";
  }
  for (var r = 0; r < urgencyRadios.length; r++) {
    urgencyRadios[r].addEventListener("change", syncUrgency);
  }
  syncUrgency();

  // ---- Photo: type + size check, thumbnail preview ----
  if (photoInput) {
    photoInput.addEventListener("change", function () {
      var file = photoInput.files && photoInput.files[0];
      if (photoPreview) photoPreview.hidden = true;
      if (photoName) photoName.textContent = "";
      if (!file) return;
      if (file.type.indexOf("image/") !== 0) {
        setStatus(T.photoNotImage, true);
        photoInput.value = "";
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setStatus(T.photoTooBig, true);
        photoInput.value = "";
        return;
      }
      setStatus("", false);
      if (photoName) photoName.textContent = file.name;
      if (photoPreview) {
        photoPreview.src = URL.createObjectURL(file);
        photoPreview.hidden = false;
      }
    });
  }

  function setStatus(msg, isError) {
    if (!statusBox) return;
    statusBox.textContent = msg;
    statusBox.hidden = !msg;
    statusBox.classList.toggle("is-error", !!isError);
  }

  // ---- Submit ----
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    setStatus("", false);
    submitBtn.disabled = true;
    submitBtn.textContent = T.sending;

    var data = new FormData(form);
    data.set("lang", lang);

    fetch(ENDPOINT, { method: "POST", body: data })
      .then(function (res) { return res.json().then(function (body) { return { res: res, body: body }; }); })
      .then(function (out) {
        if (!out.res.ok || !out.body.ok) throw new Error(out.body && out.body.error ? out.body.error : "send failed");
        form.hidden = true;
        var done = document.getElementById("intakeDone");
        if (done) {
          var title = done.querySelector("[data-success-title]");
          var body = done.querySelector("[data-success-body]");
          if (title) title.textContent = T.successTitle;
          if (body) body.textContent = T.successBody;
          done.hidden = false;
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
      })
      .catch(function () {
        setStatus(T.failed, true);
        submitBtn.disabled = false;
        submitBtn.textContent = T.send;
      });
  });
})();

/* ===== dictation (added Dec 2, 2026) ===== */
/* ---------- dictation (Web Speech API) — fleet pattern, copied from the
   228neuraledge.dev "Let's talk" composer (live since Dec 2, 2026):
   feature-detected — mic buttons are built by this script, so they never
   render at all where speech recognition is unsupported; the browser's own
   mic permission prompt (on tap only, never on page load) is the consent.
   One recognition stream per page; tapping another field's mic retargets
   it, tapping the active mic again stops. Finals insert at the cursor. */
(function(){
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR) return;
  var fields = document.querySelectorAll("textarea[data-dictate], input[data-dictate]");
  if(!fields.length) return;
  var MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 19v3"/></svg>';
  var rec = new SR();
  rec.continuous = true;
  rec.interimResults = true;
  rec.lang = document.documentElement.lang || navigator.language || "en-US";
  var listening = false, wantListen = false, activeField = null, restartGuard = 0;
  var entries = [];
  function paint(){
    for(var i=0;i<entries.length;i++){
      var on = listening && entries[i].field === activeField;
      entries[i].btn.classList.toggle("dict-listening", on);
      entries[i].btn.setAttribute("aria-pressed", on ? "true" : "false");
      entries[i].live.classList.toggle("on", on);
      if(!on) entries[i].live.textContent = "";
    }
  }
  function insertAtCursor(field, text){
    var t = (text || "").replace(/\s+/g, " ").trim();
    if(!t) return;
    var start = (typeof field.selectionStart === "number") ? field.selectionStart : field.value.length;
    var end = (typeof field.selectionEnd === "number") ? field.selectionEnd : field.value.length;
    var before = field.value.slice(0, start), after = field.value.slice(end);
    if(before && !/\s$/.test(before)) t = " " + t;
    if(after && !/^\s/.test(after)) t = t + " ";
    field.value = before + t + after;
    var pos = before.length + t.length;
    try{ field.setSelectionRange(pos, pos); }catch(e){}
    field.dispatchEvent(new Event("input", {bubbles:true}));
    field.dispatchEvent(new Event("change", {bubbles:true}));
  }
  rec.onresult = function(ev){
    var interim = "";
    for(var i=ev.resultIndex;i<ev.results.length;i++){
      var r = ev.results[i];
      if(r.isFinal){ if(activeField) insertAtCursor(activeField, r[0].transcript); }
      else interim += r[0].transcript;
    }
    for(var i=0;i<entries.length;i++){
      if(entries[i].field === activeField) entries[i].live.textContent = interim;
    }
    restartGuard = 0;
  };
  rec.onerror = function(ev){
    if(ev.error === "not-allowed" || ev.error === "service-not-allowed"){
      wantListen = false; listening = false;
      for(var i=0;i<entries.length;i++){
        entries[i].btn.disabled = true;
        if(entries[i].field === activeField){
          entries[i].live.textContent = "The mic is blocked in this browser — typing works just as well.";
          entries[i].live.classList.add("on");
        }
      }
      paint();
    }
  };
  rec.onend = function(){
    listening = false; paint();
    if(wantListen && restartGuard < 3){
      restartGuard++;
      try{ rec.start(); listening = true; paint(); }catch(e){}
    }
  };
  function stopDictation(){
    wantListen = false;
    if(listening){ try{ rec.stop(); }catch(e){} }
    listening = false; paint();
  }
  for(var j=0;j<fields.length;j++){
    (function(field){
      var wrap = document.createElement("span");
      wrap.className = "dict-wrap";
      field.parentNode.insertBefore(wrap, field);
      wrap.appendChild(field);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dict-mic";
      btn.setAttribute("aria-label", "Dictate into this field");
      btn.setAttribute("aria-pressed", "false");
      btn.title = "Dictate";
      btn.innerHTML = MIC;
      wrap.appendChild(btn);
      var live = document.createElement("div");
      live.className = "dict-live";
      live.setAttribute("aria-live", "polite");
      wrap.parentNode.insertBefore(live, wrap.nextSibling);
      entries.push({btn: btn, field: field, live: live});
      btn.addEventListener("click", function(){
        if(listening && activeField === field){ stopDictation(); return; }
        activeField = field;
        field.focus({preventScroll:true});
        if(listening){ paint(); return; } /* stream retargets — no restart seam */
        wantListen = true; restartGuard = 0;
        try{ rec.start(); listening = true; }catch(e){}
        paint();
      });
    })(fields[j]);
  }
})();
