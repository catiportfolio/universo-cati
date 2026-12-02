// Universo Cati: arma la página a partir de los archivos de /content (que se editan desde /admin).
(function () {
  "use strict";

  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "text") el.textContent = v;
      else if (k === "class") el.className = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) el.append(x); });
      else el.append(c);
    }
    return el;
  }
  function use(id) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("aria-hidden", "true");
    var u = document.createElementNS("http://www.w3.org/2000/svg", "use");
    u.setAttribute("href", "#" + id);
    s.append(u);
    return s;
  }
  // Solo links seguros: https://… o imágenes propias del sitio.
  function safeUrl(u) {
    u = (u || "").trim();
    if (!u) return "";
    if (/^https:\/\//i.test(u)) return u;
    if (/^\/images\/[\w\-./]+$/i.test(u) && u.indexOf("..") === -1) return u;
    if (/^www\.[\w.-]+\.[a-z]{2,}/i.test(u)) return "https://" + u;
    return "";
  }
  function getJSON(path) {
    return fetch(path, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(path);
      return r.json();
    });
  }

  Promise.all([
    getJSON("/content/perfil.json"),
    getJSON("/content/destacado.json"),
    getJSON("/content/secciones.json")
  ]).then(function (res) {
    renderPerfil(res[0]);
    renderDestacado(res[1]);
    renderSecciones(res[2].secciones || []);
  }).catch(function () {
    renderTape(["cine", "moda", "desfiles", "fotografía", "comerciales", "tele"]);
  });

  /* ---------- perfil ---------- */
  function renderPerfil(p) {
    document.querySelectorAll("[data-bind]").forEach(function (el) {
      var v = p[el.getAttribute("data-bind")];
      if (v) el.textContent = v; else if (el.getAttribute("data-bind") === "cita") el.hidden = true;
    });
    if (p.nombre) document.title = "Universo " + p.nombre;

    renderTape(p.temas && p.temas.length ? p.temas : ["cine", "moda", "fotografía"]);

    var bio = document.getElementById("bio");
    bio.textContent = "";
    String(p.bio || "").split(/\n\s*\n/).forEach(function (par) { if (par.trim()) bio.append(h("p", { text: par.trim() })); });

    var facts = document.getElementById("facts");
    facts.textContent = "";
    var COLORES_PLANETA = [
      ["#ffd1ea", "#ff5fb0", "#8a0f5a", "rgba(255,31,142,.55)", "block"],
      ["#f3dcff", "#b56cff", "#3d1470", "rgba(181,108,255,.55)", "none"],
      ["#fff0f8", "#ff9fd2", "#b0306f", "rgba(255,159,210,.55)", "block"],
      ["#ffe6f3", "#f4bfdc", "#a35a86", "rgba(255,230,243,.5)", "none"]
    ];
    (p.datos || []).filter(function (d) { return d.titulo || d.dato; }).forEach(function (d, i) {
      var c = COLORES_PLANETA[i % COLORES_PLANETA.length];
      var bola = h("span", { class: "bola", "aria-hidden": "true" });
      bola.style.setProperty("--c1", c[0]); bola.style.setProperty("--c2", c[1]); bola.style.setProperty("--c3", c[2]);
      bola.style.setProperty("--glow", c[3]); bola.style.setProperty("--anillo", c[4]); bola.style.setProperty("--i", i);
      var btn = h("button", { class: "mundo", type: "button" }, bola,
        h("span", { class: "titulo-dato", text: d.titulo }), h("span", { class: "dato", text: d.dato }));
      btn.addEventListener("click", function (e) { if (e.clientX) estallido(e.clientX, e.clientY, 14); });
      facts.append(h("li", {}, btn));
    });

    var ul = document.getElementById("contact-list");
    ul.textContent = "";
    function line(lbl, val, isLink) {
      if (!val) return;
      var u = isLink ? safeUrl(val) : "";
      var v = u
        ? h("a", { class: "val", href: u, target: "_blank", rel: "noopener", text: val.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "") })
        : h("span", { class: "val", text: val });
      ul.append(h("li", {}, h("span", { class: "lbl", text: lbl }), v,
        isLink ? null : h("button", { class: "mini", type: "button", onclick: function (e) { copy(val, e.currentTarget); } }, "copiar")));
    }
    line("Mail", p.mail); line("Teléfono", p.telefono); line("Instagram", p.instagram, true);
    line("YouTube", p.youtube, true); line("Mi CV", p.cv, true);
    if (!ul.children.length) ul.append(h("li", { class: "empty", text: "Muy pronto vas a encontrar acá cómo escribirme." }));

  }
  function copy(text, btn) {
    try {
      navigator.clipboard.writeText(text).then(function () { btn.textContent = "¡copiado!"; setTimeout(function () { btn.textContent = "copiar"; }, 1600); });
    } catch (e) { /* el texto igual se puede seleccionar */ }
  }
  function renderTape(words) {
    var track = document.getElementById("tape");
    track.textContent = "";
    for (var r = 0; r < 2; r++) {
      var group = h("span");
      for (var i = 0; i < 3; i++) words.forEach(function (w) { group.append(h("span", { text: w }), use("flor")); });
      track.append(group);
    }
  }
  /* ---------- destacado ---------- */
  var DESTACADO = {};
  function renderDestacado(d) {
    DESTACADO = d || {};
    var sec = document.getElementById("destacado");
    if (!d || d.mostrar === false || !d.titulo) return;
    sec.hidden = false;
    document.getElementById("f-label").textContent = d.etiqueta || "";
    document.getElementById("f-title").textContent = d.titulo;
    var meta = document.getElementById("f-meta");
    meta.textContent = "";
    if (d.estado) meta.append(h("b", { text: d.estado }));
    if (d.tipo) meta.append(d.tipo);
    document.getElementById("f-text").textContent = d.sinopsis || "";
    var link = safeUrl(d.link), lp = document.getElementById("f-link");
    lp.textContent = "";
    if (link) lp.append(h("a", { class: "btn", href: link, target: "_blank", rel: "noopener" }, (d.textoLink || "Ver más") + " →"));
    var img = safeUrl(d.imagen);
    if (img) {
      var art = document.getElementById("f-art");
      var ovni = art.querySelector(".ovni");
      if (ovni) ovni.remove();
      art.prepend(h("img", { src: img, alt: d.titulo, loading: "lazy" }));
    }
  }

  /* ---------- secciones ---------- */
  var BG = ["", "alt", "alt2"];
  function renderSecciones(secciones) {
    var cont = document.getElementById("trabajos");
    cont.textContent = "";
    secciones.forEach(function (s, si) {
      var items = (s.trabajos || []).filter(function (t) { return t && t.titulo; });
      if (!items.length) return;
      var grid = h("div", { class: "grid" });
      items.forEach(function (t, ti) { grid.append(card(t, (si + ti) % 3, s.titulo)); });
      cont.append(h("section", { class: "work-section gutter", "aria-label": s.titulo },
        h("header", {},
          h("div", {}, h("h2", { class: "section-title", text: s.titulo }), s.bajada ? h("p", { class: "bajada", text: s.bajada }) : null),
          h("span", { class: "count", text: items.length === 1 ? "1 trabajo" : items.length + " trabajos" })),
        grid));
    });
    if (!cont.children.length) cont.hidden = true;
  }
  function tapa(t) {
    if (safeUrl(t.imagen)) return safeUrl(t.imagen);
    var g = (t.galeria || []).map(function (f) { return safeUrl(typeof f === "string" ? f : f && f.foto); }).filter(Boolean);
    return g[0] || "";
  }
  function picture(t, variant) {
    var src = tapa(t);
    var pic = h("span", { class: "pic" });
    if (src) pic.append(h("img", { src: src, alt: "", loading: "lazy" }));
    else pic.append(h("span", { class: "gen " + BG[variant] }, h("span", { class: "t", text: t.titulo }), use(variant === 1 ? "chispa" : "flor")));
    return pic;
  }
  function card(t, variant, seccion) {
    var meta = [t.tipo, t.anio].filter(Boolean).join(" · ");
    var n = [t.imagen].concat(t.galeria || []).filter(Boolean).length;
    if (n > 1) meta = (meta ? meta + " · " : "") + n + " fotos";
    var el = h("button", { class: "card", type: "button", onclick: function () { openFicha(t, seccion); } },
      h("span", { class: "tape-bit", "aria-hidden": "true" }),
      t.etiqueta ? h("span", { class: "label", text: t.etiqueta }) : null,
      picture(t, variant),
      h("span", { class: "cap" }, h("b", { text: t.titulo }), meta ? h("span", { text: meta }) : null));
    var pic = el.querySelector(".pic");
    pic.append(h("span", { class: "holo", "aria-hidden": "true" }));
    if (!calma && mouse) {
      el.addEventListener("pointermove", function (e) {
        var r = pic.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        pic.style.setProperty("--rx", ((0.5 - y) * 16).toFixed(1) + "deg");
        pic.style.setProperty("--ry", ((x - 0.5) * 18).toFixed(1) + "deg");
        pic.style.setProperty("--gx", (x * 100).toFixed(0) + "%");
        pic.style.setProperty("--gy", (y * 100).toFixed(0) + "%");
      });
      el.addEventListener("pointerleave", function () { ["--rx", "--ry"].forEach(function (v) { pic.style.setProperty(v, "0deg"); }); });
    }
    return el;
  }

  /* ---------- galería con flechas y deslizar ---------- */
  function galeria(fotos, titulo) {
    var pista = h("div", { class: "gal-pista", tabindex: "0", "aria-label": "Fotos de " + titulo + ". Usá las flechas para pasar." });
    fotos.forEach(function (f, i) { pista.append(h("figure", { class: "gal-foto" }, h("img", { src: f, alt: titulo + ", foto " + (i + 1) + " de " + fotos.length, loading: i ? "lazy" : null }))); });
    var cont = h("span", { class: "gal-cont", text: "1 / " + fotos.length });
    function ir(d) {
      var i = Math.round(pista.scrollLeft / pista.clientWidth) + d;
      i = Math.max(0, Math.min(fotos.length - 1, i));
      pista.scrollTo({ left: i * pista.clientWidth, behavior: calma ? "auto" : "smooth" });
    }
    pista.addEventListener("scroll", function () { cont.textContent = (Math.round(pista.scrollLeft / pista.clientWidth) + 1) + " / " + fotos.length; }, { passive: true });
    pista.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { e.preventDefault(); ir(1); } if (e.key === "ArrowLeft") { e.preventDefault(); ir(-1); } });
    return h("div", { class: "gal" }, pista,
      h("button", { class: "gal-btn prev", type: "button", "aria-label": "Foto anterior", onclick: function () { ir(-1); } }, "←"),
      h("button", { class: "gal-btn next", type: "button", "aria-label": "Foto siguiente", onclick: function () { ir(1); } }, "→"),
      cont);
  }

  /* ---------- ficha ---------- */
  var dlg = document.getElementById("ficha");
  document.getElementById("ficha-cerrar").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  function openFicha(t, seccion) {
    var body = document.getElementById("ficha-body");
    body.textContent = "";
    var fotos = [t.imagen].concat(t.galeria || []).map(function (f) { return safeUrl(typeof f === "string" ? f : f && f.foto); }).filter(Boolean)
      .filter(function (f, i, a) { return a.indexOf(f) === i; });
    if (!fotos.length) body.append(h("div", { class: "ficha-gen" }, h("span", { class: "t", text: t.titulo })));
    else if (fotos.length === 1) body.append(h("div", { class: "ficha-img" }, h("img", { src: fotos[0], alt: t.titulo })));
    else body.append(galeria(fotos, t.titulo));
    var link = safeUrl(t.link);
    body.append(h("div", { class: "ficha-body" },
      h("p", { class: "script", text: seccion.toLowerCase() }),
      h("h3", { id: "ficha-titulo", text: t.titulo }),
      h("span", { class: "meta", text: [t.tipo, t.anio, t.etiqueta].filter(Boolean).join(" · ") }),
      t.descripcion ? h("p", { text: t.descripcion }) : null,
      link ? h("p", {}, h("a", { class: "btn", href: link, target: "_blank", rel: "noopener" }, (t.textoLink || "Ver") + " →")) : null));
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }

  /* ---------- estallido de estrellitas ---------- */
  var calma = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var ROSAS = ["#ff1f8e", "#ff7cc0", "#ffc0df", "#ff4fa8"];
  function estallido(x, y, n) {
    if (calma) return;
    n = n || 12;
    for (var i = 0; i < n; i++) {
      var e = document.createElement("span");
      e.className = "estallido";
      var ang = (Math.PI * 2 * i) / n + Math.random() * 0.5;
      var dist = 40 + Math.random() * 60;
      e.style.left = x + "px"; e.style.top = y + "px";
      e.style.setProperty("--tx", (Math.cos(ang) * dist).toFixed(1) + "px");
      e.style.setProperty("--ty", (Math.sin(ang) * dist).toFixed(1) + "px");
      e.style.setProperty("--c", ROSAS[i % ROSAS.length]);
      e.style.setProperty("--s", (0.6 + Math.random() * 0.9).toFixed(2));
      document.body.appendChild(e);
      setTimeout(function (el) { el.remove(); }.bind(null, e), 800);
    }
  }
  document.addEventListener("pointerdown", function (e) {
    if (e.target.closest("dialog, input, textarea, select")) return;
    estallido(e.clientX, e.clientY, 10);
  });

  /* ---------- la historia del ovni ---------- */
  var hist = document.getElementById("historia");
  var histTexto = document.getElementById("historia-texto");
  var tipeando = null;
  document.getElementById("historia-cerrar").addEventListener("click", function () { hist.close(); });
  hist.addEventListener("click", function (e) { if (e.target === hist) hist.close(); });
  hist.addEventListener("close", function () { if (tipeando) { clearInterval(tipeando); tipeando = null; } });

  function abrirHistoria() {
    var d = DESTACADO;
    var texto = String(d.historia || d.sinopsis || "").trim();
    document.getElementById("historia-titulo").textContent = d.historiaTitulo || "La noche del ovni";
    var acc = document.getElementById("historia-acciones");
    acc.textContent = "";
    var link = safeUrl(d.linkHistoria);
    if (link) acc.append(h("a", { class: "btn", href: link, target: "_blank", rel: "noopener" }, (d.textoLinkHistoria || "Ver el video") + " →"));
    var parrafos = texto.split(/\n\s*\n/);
    histTexto.textContent = "";
    if (typeof hist.showModal === "function") hist.showModal(); else hist.setAttribute("open", "");
    if (calma) { parrafos.forEach(function (p) { histTexto.append(h("p", { text: p })); }); return; }
    // máquina de escribir: letra por letra; un toque en el texto la completa
    var pi = 0, ci = 0, actual = h("p");
    histTexto.append(actual);
    acc.hidden = true;
    function completar() {
      clearInterval(tipeando); tipeando = null;
      histTexto.textContent = "";
      parrafos.forEach(function (p) { histTexto.append(h("p", { text: p })); });
      acc.hidden = false;
    }
    histTexto.onclick = function () { if (tipeando) completar(); };
    tipeando = setInterval(function () {
      if (pi >= parrafos.length) { clearInterval(tipeando); tipeando = null; acc.hidden = false; return; }
      var p = parrafos[pi];
      ci += 2;
      actual.textContent = p.slice(0, ci);
      if (ci >= p.length) { pi++; ci = 0; if (pi < parrafos.length) { actual = h("p"); histTexto.append(actual); } }
    }, 22);
  }

  var ovniBtn = document.getElementById("ovni-btn");
  if (ovniBtn) ovniBtn.addEventListener("click", function () {
    var r = ovniBtn.getBoundingClientRect();
    ovniBtn.classList.remove("abduce"); void ovniBtn.offsetWidth; ovniBtn.classList.add("abduce");
    estallido(r.left + r.width / 2, r.top + r.height * 0.45, 18);
    setTimeout(abrirHistoria, calma ? 0 : 650);
    setTimeout(function () { ovniBtn.classList.remove("abduce"); }, 1400);
  });

  // un ovnicito que cruza la pantalla cada tanto
  var volador = document.getElementById("ovni-volador");
  if (volador && !calma) {
    volador.hidden = false;
    volador.addEventListener("click", function (e) {
      estallido(e.clientX, e.clientY, 16);
      volador.classList.remove("vuela");
      abrirHistoria();
    });
    volador.addEventListener("animationend", function () { volador.classList.remove("vuela"); });
    function volar() {
      if (!document.hidden && !volador.classList.contains("vuela")) {
        volador.style.top = (12 + Math.random() * 55).toFixed(0) + "vh";
        volador.classList.toggle("al-reves", Math.random() < 0.5);
        void volador.offsetWidth;
        volador.classList.add("vuela");
      }
      setTimeout(volar, 16000 + Math.random() * 14000);
    }
    setTimeout(volar, 5000);
  }

  /* ---------- letras de CATI que saltan ---------- */
  var nombre = document.getElementById("hero-nombre");
  function partirLetras() {
    var t = nombre.textContent;
    nombre.textContent = "";
    nombre.setAttribute("aria-label", t);
    Array.from(t).forEach(function (ch, i) {
      var l = h("span", { class: "letra", "aria-hidden": "true", text: ch });
      l.style.setProperty("--i", i);
      l.addEventListener("click", function (e) {
        l.classList.remove("boing"); void l.offsetWidth; l.classList.add("boing");
        setTimeout(function () { l.classList.remove("boing"); }, 650);
        estallido(e.clientX, e.clientY, 14);
      });
      nombre.append(l);
    });
  }
  if (nombre) {
    partirLetras();
    new MutationObserver(function (m, obs) {
      if (!nombre.querySelector(".letra")) { obs.disconnect(); partirLetras(); obs.observe(nombre, { childList: true }); }
    }).observe(nombre, { childList: true });
  }

  /* ---------- aparecen con un pop al bajar ---------- */
  if (!calma && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("pop"); io.unobserve(en.target); }
      });
    }, { threshold: 0.15 });
    var observar = function () {
      document.querySelectorAll(".card, .work-section header, .feature-title, .mundo, .contact-title, .section-title").forEach(function (el, i) {
        if (!el.dataset.pop) { el.dataset.pop = "1"; el.style.setProperty("--d", (i % 4) * 0.08 + "s"); io.observe(el); }
      });
    };
    observar();
    new MutationObserver(observar).observe(document.getElementById("trabajos"), { childList: true });
  }

  /* ---------- el viaje Santa Cruz → Buenos Aires ---------- */
  var viaje = document.querySelector(".viaje");
  var ruta = document.getElementById("ruta"), viajero = document.getElementById("viajero");
  function viajar() {
    if (!ruta || !viajero) return;
    var largo = ruta.getTotalLength(), t0 = null, dur = calma ? 1 : 3600;
    function paso(ts) {
      if (t0 === null) t0 = ts;
      var t = Math.min(1, (ts - t0) / dur), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      var pt = ruta.getPointAtLength(e * largo);
      viajero.setAttribute("transform", "translate(" + pt.x.toFixed(1) + " " + pt.y.toFixed(1) + ") rotate(" + (Math.sin(t * 18) * 8).toFixed(1) + ")");
      if (t < 1) requestAnimationFrame(paso); else viaje.classList.add("llego");
    }
    viaje.classList.remove("llego");
    requestAnimationFrame(paso);
  }
  if (viaje && "IntersectionObserver" in window) {
    var ioV = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { viajar(); ioV.disconnect(); } }, { threshold: 0.5 });
    ioV.observe(viaje);
    viaje.addEventListener("click", viajar);
  }

  /* ---------- el cielo: estrellas que titilan, fugaces y planetas que flotan ---------- */
  var cielo = document.getElementById("cielo");
  var ctx = cielo && cielo.getContext ? cielo.getContext("2d") : null;
  var estrellas = [], fugaces = [], W = 0, H = 0, dpr = 1, raton = { x: -999, y: -999 };
  function crearCielo() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cielo.width = W * dpr; cielo.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(W * H / 4200);
    estrellas = [];
    for (var i = 0; i < n; i++) {
      estrellas.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.8 + .5,
        prof: Math.random() * .6 + .1, fase: Math.random() * Math.PI * 2, vel: Math.random() * 1.5 + .5,
        rosa: Math.random() < .35 });
    }
  }
  function dibujarCielo(t) {
    ctx.clearRect(0, 0, W, H);
    var sc = window.scrollY;
    for (var i = 0; i < estrellas.length; i++) {
      var e = estrellas[i];
      var y = ((e.y - sc * e.prof) % H + H) % H;
      var brillo = calma ? .8 : .45 + .55 * Math.sin(t / 1000 * e.vel + e.fase);
      var dx = e.x - raton.x, dy = y - raton.y, cerca = dx * dx + dy * dy < 14000;
      var r = e.r * (cerca ? 2.2 : 1);
      ctx.globalAlpha = Math.max(.15, cerca ? 1 : brillo);
      ctx.fillStyle = e.rosa ? "#fff27a" : "#ffffff";
      ctx.beginPath(); ctx.arc(e.x, y, r, 0, Math.PI * 2); ctx.fill();
      if (e.r > 1.3 || cerca) { ctx.globalAlpha *= .35; ctx.beginPath(); ctx.arc(e.x, y, r * 3, 0, Math.PI * 2); ctx.fill(); }
    }
    // estrellas fugaces
    for (var j = fugaces.length - 1; j >= 0; j--) {
      var f = fugaces[j]; f.x += f.vx; f.y += f.vy; f.vida -= 1;
      var g = ctx.createLinearGradient(f.x, f.y, f.x - f.vx * 14, f.y - f.vy * 14);
      g.addColorStop(0, "rgba(255,244,250,.95)"); g.addColorStop(1, "rgba(255,31,142,0)");
      ctx.globalAlpha = Math.min(1, f.vida / 20);
      ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * 14, f.y - f.vy * 14); ctx.stroke();
      if (f.vida <= 0) fugaces.splice(j, 1);
    }
    ctx.globalAlpha = 1;
  }
  function animarCielo(t) {
    if (!document.hidden) dibujarCielo(t);
    if (!calma) requestAnimationFrame(animarCielo);
  }
  if (ctx) {
    crearCielo();
    var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { crearCielo(); if (calma) dibujarCielo(0); }, 150); });
    if (calma) { dibujarCielo(0); window.addEventListener("scroll", function () { dibujarCielo(0); }, { passive: true }); }
    else {
      requestAnimationFrame(animarCielo);
      (function lanzar() {
        if (!document.hidden) fugaces.push({ x: Math.random() * W * .8 + W * .2, y: Math.random() * H * .4, vx: -(6 + Math.random() * 5), vy: 2.5 + Math.random() * 2, vida: 50 });
        setTimeout(lanzar, 3500 + Math.random() * 5000);
      })();
      if (mouse) document.addEventListener("pointermove", function (e) { raton.x = e.clientX; raton.y = e.clientY; }, { passive: true });
    }
  }

  // planetas que flotan a distinta velocidad al bajar
  var planetas = Array.prototype.slice.call(document.querySelectorAll(".planeta[data-vel]"));
  var mxp = 0, myp = 0;
  function moverPlanetas() {
    planetas.forEach(function (pl) {
      var sec = pl.parentElement.getBoundingClientRect();
      var v = parseFloat(pl.dataset.vel);
      var y = -sec.top * v * .35, x = mxp * v * 30, yy = myp * v * 22;
      pl.style.transform = "translate(" + x.toFixed(1) + "px," + (y + yy).toFixed(1) + "px)";
    });
  }
  if (planetas.length && !calma) {
    var pend = false;
    var pedir = function () { if (!pend) { pend = true; requestAnimationFrame(function () { pend = false; moverPlanetas(); }); } };
    window.addEventListener("scroll", pedir, { passive: true });
    if (mouse) document.addEventListener("pointermove", function (e) { mxp = e.clientX / window.innerWidth - .5; myp = e.clientY / window.innerHeight - .5; pedir(); }, { passive: true });
    moverPlanetas();
  }

  /* ---------- magia con el mouse ---------- */
  if (!calma && mouse) {
    // polvo de estrellas que sigue al mouse
    var COLORES = ["#ff1f8e", "#ff7cc0", "#ffc0df", "#ff4fa8"];
    var ultimo = 0;
    document.addEventListener("pointermove", function (e) {
      var ahora = performance.now();
      if (ahora - ultimo < 28) return;
      ultimo = ahora;
      var d = document.createElement("span");
      d.className = "polvo";
      d.style.left = e.clientX + "px";
      d.style.top = e.clientY + "px";
      d.style.setProperty("--c", COLORES[Math.floor(Math.random() * COLORES.length)]);
      d.style.setProperty("--dx", (Math.random() * 30 - 15).toFixed(1) + "px");
      d.style.setProperty("--s", (0.5 + Math.random() * 0.9).toFixed(2));
      document.body.appendChild(d);
      setTimeout(function () { d.remove(); }, 900);
    }, { passive: true });
  }
})();
