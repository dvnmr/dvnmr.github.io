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
