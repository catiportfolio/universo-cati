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
    if (p.frasesPersonaje && p.frasesPersonaje.length) FRASES = p.frasesPersonaje.filter(Boolean);

    renderTape(p.temas && p.temas.length ? p.temas : ["cine", "moda", "fotografía"]);

    var bio = document.getElementById("bio");
    bio.textContent = "";
    if (p.documento && p.documento.length) bio.append(carnet(p));
    else String(p.bio || "").split(/\n\s*\n/).forEach(function (par) { if (par.trim()) bio.append(h("p", { text: par.trim() })); });

    var facts = document.getElementById("facts");
    facts.textContent = "";
    var PLANETAS = ["gigante-rosa", "lila", "celeste", "dorado", "luna"];
    (p.datos || []).filter(function (d) { return d.titulo || d.dato; }).forEach(function (d, i) {
      var bola = h("span", { class: "bola", "aria-hidden": "true" },
        h("img", { src: "/images/planetas/" + PLANETAS[i % PLANETAS.length] + ".webp", alt: "", loading: "lazy" }));
      bola.style.setProperty("--i", i);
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
  /* ---------- documento intergaláctico ---------- */
  function carnet(p) {
    var nombre = ((p.documento.filter(function (d) { return d.titulo === "Nombre"; })[0] || {}).dato || "Cati").toUpperCase();
    var filas = h("dl", { class: "doc-datos" });
    p.documento.forEach(function (d) {
      if (!(d.titulo || d.dato)) return;
      var tapa = h("button", { class: "tapa", type: "button", "aria-pressed": "false", "aria-label": "Destapar " + d.titulo },
        h("span", { class: "cara frente", "aria-hidden": "true" }, h("span", { text: "✦ tocá ✦" })),
        h("span", { class: "cara dorso", text: d.dato }));
      tapa.addEventListener("click", function (e) {
        var on = tapa.classList.toggle("abierta"); tapa.setAttribute("aria-pressed", on ? "true" : "false");
        tapa.setAttribute("aria-label", (on ? "" : "Destapar ") + d.titulo + (on ? ": " + d.dato : ""));
        if (on && e.clientX) estallido(e.clientX, e.clientY, 10);
      });
      filas.append(h("div", { class: "doc-fila" + (d.dato && d.dato.length > 40 ? " ancha" : "") }, h("dt", { text: d.titulo }), h("dd", {}, tapa)));
    });
    var todo = h("button", { class: "doc-todo", type: "button", text: "destapar todo" });
    todo.addEventListener("click", function () {
      var tapas = filas.querySelectorAll(".tapa"), abrir = Array.prototype.some.call(tapas, function (t) { return !t.classList.contains("abierta"); });
      tapas.forEach(function (t, i) { setTimeout(function () { if (t.classList.contains("abierta") !== abrir) t.click(); }, calma ? 0 : i * 110); });
      todo.textContent = abrir ? "volver a tapar" : "destapar todo";
    });
    var mrz = ("CAT<<" + nombre.replace(/[^A-Z]+/g, "<") + "<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<").slice(0, 44);
    var doc = h("div", { class: "carnet", tabindex: "0", "aria-label": "Documento intergaláctico de " + nombre },
      h("div", { class: "doc-cabeza" }, h("span", { class: "doc-escudo", "aria-hidden": "true", text: "✦" }),
        h("div", {}, h("b", { text: "Documento intergaláctico" }), h("small", { text: "Universo Cati · Confederación de planetas rosas" })),
        h("span", { class: "doc-num", text: "N.º 23-PD-2026" })),
      h("div", { class: "doc-cuerpo" },
        h("div", { class: "doc-foto-col" }, h("div", { class: "doc-foto" }, h("img", { src: "/images/personaje/cati-alien-cabeza.webp", alt: "Foto carnet de Cati extraterrestre" })), todo),
        filas),
      h("div", { class: "doc-pie" }, h("span", { class: "doc-sello", text: "Visa terrícola aprobada ✦" }), h("span", { class: "doc-firma", text: "Cati" })),
      h("p", { class: "doc-mrz", "aria-hidden": "true", text: mrz }),
      h("span", { class: "holo", "aria-hidden": "true" }));
    if (!calma && mouse) {
      doc.addEventListener("pointermove", function (e) {
        var r = doc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        doc.style.setProperty("--rx", ((.5 - y) * 10).toFixed(1) + "deg"); doc.style.setProperty("--ry", ((x - .5) * 12).toFixed(1) + "deg");
        doc.style.setProperty("--gx", (x * 100).toFixed(0) + "%"); doc.style.setProperty("--gy", (y * 100).toFixed(0) + "%");
      });
      doc.addEventListener("pointerleave", function () { doc.style.setProperty("--rx", "0deg"); doc.style.setProperty("--ry", "0deg"); });
    }
    return doc;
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
  /* ---------- trabajos: sistema solar y burbujas ---------- */
  var IMG_PLANETAS = ["gigante-rosa", "lila", "celeste", "dorado", "luna"];
  // dónde va cada planeta en la escena (en % del ancho y alto) y su tamaño
  var LUGARES = [[20, 26, 1.15], [80, 22, .95], [27, 80, .9], [74, 78, 1.05], [52, 8, .8], [92, 52, .8], [7, 56, .85]];
  var SECCIONES = [];
  function tapa(t) {
    if (safeUrl(t.imagen)) return safeUrl(t.imagen);
    var g = (t.galeria || []).map(function (f) { return safeUrl(typeof f === "string" ? f : f && f.foto); }).filter(Boolean);
    return g[0] || "";
  }
  function renderSecciones(secciones) {
    var cont = document.getElementById("trabajos");
    var escena = document.getElementById("sistema-solar");
    escena.querySelectorAll(".mundo-btn").forEach(function (n) { n.remove(); });
    SECCIONES = secciones.map(function (s) {
      return { titulo: s.titulo, bajada: s.bajada, estilo: s.estilo, items: (s.trabajos || []).filter(function (t) { return t && t.titulo; }) };
    }).filter(function (s) { return s.items.length; });
    if (!SECCIONES.length) { cont.hidden = true; return; }
    SECCIONES.forEach(function (s, i) {
      var lugar = LUGARES[i % LUGARES.length];
      s.img = "/images/planetas/" + IMG_PLANETAS[i % IMG_PLANETAS.length] + ".webp";
      var btn = h("button", { class: "mundo-btn", type: "button", "aria-label": "Viajar al planeta " + s.titulo + ", " + s.items.length + (s.items.length === 1 ? " trabajo" : " trabajos") },
        h("img", { src: s.img, alt: "", loading: "lazy" }),
        h("span", { class: "mundo-nombre" + (s.titulo.length <= 16 ? " corto" : ""), text: s.titulo }),
        h("span", { class: "mundo-cuenta", text: s.items.length === 1 ? "1 trabajo" : s.items.length + " trabajos" }));
      btn.style.setProperty("--x", lugar[0] + "%"); btn.style.setProperty("--y", lugar[1] + "%");
      btn.style.setProperty("--t", lugar[2]); btn.style.setProperty("--i", i);
      btn.addEventListener("click", function () { irAlMundo(s); });
      escena.append(btn);
    });
  }

  var mundoDlg = document.getElementById("mundo");
  function irAlMundo(s) {
    document.getElementById("mundo-titulo").textContent = s.titulo;
    var baj = document.getElementById("mundo-bajada");
    baj.textContent = s.bajada || ""; baj.hidden = !s.bajada;
    document.getElementById("mundo-planeta").src = s.img;
    var esMuro = s.estilo === "muro";
    document.getElementById("constelacion").hidden = esMuro; muro.hidden = !esMuro;
    document.getElementById("mundo-lluvia").hidden = !esMuro;
    document.getElementById("mundo-pista").textContent = esMuro ? "Pasá el mouse por las fotos y tocá una para verla grande." : "Tocá una estrella de la constelación para abrir el trabajo.";
    mundoDlg.classList.toggle("es-muro", esMuro);
    if (esMuro) { muro.textContent = ""; } else constelacion(s);
    mundoDlg.classList.remove("viajando"); void mundoDlg.offsetWidth;
    if (typeof mundoDlg.showModal === "function") mundoDlg.showModal(); else mundoDlg.setAttribute("open", "");
    mundoDlg.scrollTop = 0;
    if (!calma) mundoDlg.classList.add("viajando");
    if (esMuro) setTimeout(function () { armarMuro(s); }, calma ? 0 : 500); else requestAnimationFrame(trazarLineas);
  }
  document.getElementById("mundo-volver").addEventListener("click", function () { mundoDlg.close(); });
  mundoDlg.addEventListener("close", function () { mundoDlg.classList.remove("viajando"); });

  /* ---------- constelación de trabajos ---------- */
  var COLORES_ESTRELLA = [["#fff6c0", "#ffd84d", "#e0a400"], ["#e6f8ff", "#8fdcff", "#2f9fd4"], ["#ffb3da", "#ff1f8e", "#b0005f"], ["#fff0f8", "#ffc0df", "#f37ab7"]];
  var FORMA = "0,-44 10.6,-14.6 41.8,-13.6 17.1,5.6 25.9,35.6 0,18 -25.9,35.6 -17.1,5.6 -41.8,-13.6 -10.6,-14.6";
  var constEl = document.getElementById("constelacion");
  var COLUMNAS = 4;
  function posicion(i, n) {
    var angosto = window.innerWidth < 700;
    if (angosto) return { x: i % 2 ? 68 : 22, y: 80 + i * 170, lado: i % 2 ? "izq" : "der" };
    var fila = Math.floor(i / COLUMNAS), col = i % COLUMNAS, enFila = Math.min(COLUMNAS, n - fila * COLUMNAS);
    var x = enFila === 1 ? 40 : 8 + col * (72 / Math.max(1, enFila - 1));
    var y = 90 + fila * 280 + (col % 2 ? -40 : 90);
    return { x: x, y: y, lado: "der" };
  }
  function constelacion(s) {
    constEl.textContent = "";
    var n = s.items.length;
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "lineas"); svg.setAttribute("aria-hidden", "true");
    constEl.append(svg);
    s.items.forEach(function (t, i) {
      var pos = posicion(i, n), c = COLORES_ESTRELLA[i % COLORES_ESTRELLA.length];
      var meta = [t.tipo, t.anio].filter(Boolean).join(" · ");
      var btn = h("button", { class: "estrella-trabajo lado-" + pos.lado, type: "button", "aria-label": "Abrir " + t.titulo });
      btn.innerHTML = '<svg class="forma" viewBox="-50 -50 100 100" aria-hidden="true"><defs><radialGradient id="ge' + i + '" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".5" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></radialGradient></defs><circle r="40" fill="' + c[1] + '" opacity=".35" class="halo"/><polygon points="' + FORMA + '" fill="url(#ge' + i + ')" stroke="#3b0b3f" stroke-width="3" stroke-linejoin="round"/><path d="M-6 -22 Q-3 -31 2 -36" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/></svg>';
      btn.append(h("span", { class: "nombre-estrella" },
        t.etiqueta ? h("span", { class: "label", text: t.etiqueta }) : null,
        h("b", { text: t.titulo }), meta ? h("span", { class: "m", text: meta }) : null));
      btn.style.left = pos.x + "%"; btn.style.top = pos.y + "px";
      btn.style.setProperty("--i", i); btn.dataset.i = i; btn.dataset.color = c[1];
      btn.addEventListener("mouseenter", function () { constEl.querySelectorAll(".ln").forEach(function (l) { l.classList.toggle("activa", l.dataset.a == i || l.dataset.b == i); }); });
      btn.addEventListener("mouseleave", function () { constEl.querySelectorAll(".ln.activa").forEach(function (l) { l.classList.remove("activa"); }); });
      btn.addEventListener("click", function () {
        var r = btn.querySelector(".forma").getBoundingClientRect();
        supernova(r.left + r.width / 2, r.top + r.height / 2, c[1]);
        btn.classList.add("explota");
        setTimeout(function () { openFicha(t, s.titulo); }, calma ? 0 : 1150);
        setTimeout(function () { btn.classList.remove("explota"); }, calma ? 0 : 1700);
      });
      constEl.append(btn);
    });
    var ultimo = posicion(n - 1, n);
    constEl.style.height = (ultimo.y + 150) + "px";
    constEl.append(h("p", { class: "nombre-const", text: "✦ constelación «" + s.titulo.toLowerCase() + "» ✦" }));
  }
  function trazarLineas() {
    var svg = constEl.querySelector(".lineas"); if (!svg) return;
    var caja = constEl.getBoundingClientRect();
    svg.setAttribute("viewBox", "0 0 " + caja.width + " " + caja.height);
    svg.innerHTML = "";
    var ptos = Array.prototype.map.call(constEl.querySelectorAll(".estrella-trabajo"), function (b) {
      var r = b.querySelector(".forma").getBoundingClientRect();
      return [r.left + r.width / 2 - caja.left, r.top + r.height / 2 - caja.top];
    });
    var ns = "http://www.w3.org/2000/svg";
    function linea(a, b, clase, ia, ib, k) {
      var l = document.createElementNS(ns, "line");
      l.setAttribute("x1", a[0]); l.setAttribute("y1", a[1]); l.setAttribute("x2", b[0]); l.setAttribute("y2", b[1]);
      l.setAttribute("class", "ln " + (clase || "")); l.dataset.a = ia; l.dataset.b = ib;
      l.style.setProperty("--k", k || 0);
      svg.append(l);
    }
    for (var i = 1; i < ptos.length; i++) linea(ptos[i - 1], ptos[i], "", i - 1, i, i);
    // estrellitas y líneas sueltas que completan el dibujo
    var semilla = ptos.length * 7;
    function azar() { semilla = (semilla * 9301 + 49297) % 233280; return semilla / 233280; }
    ptos.forEach(function (p, i) {
      var q = [p[0] + (azar() - .5) * 240, p[1] + (azar() - .5) * 200];
      if (i === 0 || i === ptos.length - 1) linea(p, q, "tenue", -1, -1, i + 1);
      for (var k = 0; k < 3; k++) {
        var c = document.createElementNS(ns, "circle");
        c.setAttribute("cx", p[0] + (azar() - .5) * 320); c.setAttribute("cy", p[1] + (azar() - .5) * 220);
        c.setAttribute("r", 1.5 + azar() * 2); c.setAttribute("class", "mini"); c.style.setProperty("--k", azar() * 3);
        svg.append(c);
      }
    });
  }
  window.addEventListener("resize", function () { if (mundoDlg.open) requestAnimationFrame(trazarLineas); });

  /* ---------- la gran explosión ---------- */
  var COLORES_EXPLOSION = ["#ffd84d", "#fff27a", "#8fdcff", "#ff1f8e", "#ffc0df", "#ffffff", "#b56cff"];
  function supernova(x, y, color) {
    if (calma) return;
    var capa = mundoDlg.open ? mundoDlg : document.body;
    function pieza(clase, estilo) { var e = document.createElement("span"); e.className = clase; Object.assign(e.style, estilo); capa.append(e); return e; }
    var flash = pieza("sn-flash", { left: x + "px", top: y + "px", background: "radial-gradient(circle, #fff 0%, " + color + " 30%, rgba(255,255,255,0) 70%)" });
    flash.animate([{ transform: "translate(-50%,-50%) scale(.1)", opacity: 1 }, { transform: "translate(-50%,-50%) scale(7)", opacity: 0 }], { duration: 700, easing: "cubic-bezier(.1,.8,.3,1)" }).onfinish = function () { flash.remove(); };
    [0, 120, 260].forEach(function (d, k) {
      var anillo = pieza("sn-anillo", { left: x + "px", top: y + "px", borderColor: k === 1 ? color : "#fff" });
      anillo.animate([{ transform: "translate(-50%,-50%) scale(.1)", opacity: 1 }, { transform: "translate(-50%,-50%) scale(" + (9 + k * 3) + ")", opacity: 0 }], { duration: 900, delay: d, easing: "cubic-bezier(.1,.7,.3,1)", fill: "backwards" }).onfinish = function () { anillo.remove(); };
    });
    var tipos = ["sn-estrella", "sn-chispa", "sn-punto"];
    for (var i = 0; i < 70; i++) {
      var tipo = tipos[i % 3], tam = tipo === "sn-punto" ? 4 + Math.random() * 6 : 10 + Math.random() * 22;
      var c = COLORES_EXPLOSION[Math.floor(Math.random() * COLORES_EXPLOSION.length)];
      var e = pieza(tipo, { left: x + "px", top: y + "px", width: tam + "px", height: tam + "px", background: c, boxShadow: "0 0 10px " + c });
      var ang = Math.random() * Math.PI * 2, dist = 120 + Math.random() * 380;
      var dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist, giro = (Math.random() - .5) * 900;
      var dur = 1000 + Math.random() * 900;
      e.animate([
        { transform: "translate(-50%,-50%) scale(.2) rotate(0deg)", opacity: 1 },
        { transform: "translate(calc(-50% + " + dx * .8 + "px), calc(-50% + " + dy * .8 + "px)) scale(1.1) rotate(" + giro * .6 + "deg)", opacity: 1, offset: .45 },
        { transform: "translate(calc(-50% + " + dx + "px), calc(-50% + " + (dy + 90) + "px)) scale(.3) rotate(" + giro + "deg)", opacity: 0 }
      ], { duration: dur, delay: Math.random() * 120, easing: "cubic-bezier(.12,.75,.35,1)", fill: "backwards" }).onfinish = (function (el) { return function () { el.remove(); }; })(e);
    }
    var contenido = mundoDlg.querySelector(".mundo-inner");
    if (contenido) contenido.animate([{ transform: "translate(0,0)" }, { transform: "translate(-6px,4px)" }, { transform: "translate(5px,-5px)" }, { transform: "translate(-3px,2px)" }, { transform: "translate(0,0)" }], { duration: 380 });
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
    if (t.especial === "abuelo") return abrirAbuelo(t);
    if (t.especial === "cronica") return abrirCronica(t);
    if (t.referencias && t.referencias.length) return abrirCampana(t);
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
      (t.marca || t.rol) ? h("p", { class: "fichas-datos" },
        t.marca ? h("span", {}, h("small", { text: "Marca" }), t.marca) : null,
        t.rol ? h("span", {}, h("small", { text: "Mi rol" }), t.rol) : null) : null,
      t.concepto ? h("div", { class: "concepto" }, h("small", { text: "Concepto" }), h("p", { text: t.concepto })) : null,
      (t.detalles && t.detalles.length) ? h("div", { class: "detalles" }, t.detalles.filter(function (x) { return x && (x.titulo || x.texto); }).map(function (x) {
        return h("div", { class: "detalle" }, h("small", { text: x.titulo }), h("p", { text: x.texto }));
      })) : null,
      t.descripcion ? h("p", { text: t.descripcion }) : null,
      link ? h("p", {}, h("a", { class: "btn", href: link, target: "_blank", rel: "noopener" }, (t.textoLink || "Ver") + " →")) : null));
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }

  /* ---------- vistas en crema: campañas, muro de fotos, abuelo y Crónica ---------- */
  var COLORES_LLUVIA = ["#f39cc6", "#ff7cc0", "#a9bdf5", "#8fd3ec", "#d2a8f2", "#ffc0df", "#f5b800", "#7dd8b4"];
  // ovnis que llegan, prenden la luz y dejan caer las fotos
  var OVNI_SVG = '<svg viewBox="0 0 160 70" aria-hidden="true"><path d="M42 34 C 44 -6, 116 -6, 118 34" fill="rgba(200,240,255,.6)" stroke="#3b0b3f" stroke-width="3"/><ellipse cx="80" cy="40" rx="76" ry="17" fill="#f6efe4" stroke="#3b0b3f" stroke-width="3"/><circle class="luz" cx="36" cy="43" r="5"/><circle class="luz l2" cx="80" cy="49" r="5"/><circle class="luz l3" cx="124" cy="43" r="5"/></svg>';
  var ovnisActivos = [];
  function ovnisSobre(el, cuantos) {
    ovnisActivos.forEach(function (o) { o.remove(); }); ovnisActivos = [];
    var mr = el.getBoundingClientRect(), capa = el.closest("dialog") || document.body;
    var arriba = Math.max(mr.top, 70) + 10, abajo = Math.min(mr.bottom, innerHeight), puntos = [];
    var ancho = Math.min(150, mr.width / 4);
    for (var i = 0; i < cuantos; i++) {
      var cx = mr.left + mr.width * (i + .5) / cuantos;
      var o = h("div", { class: "ovni-reparto", "aria-hidden": "true" });
      o.innerHTML = '<div class="haz"></div>' + OVNI_SVG;
      o.style.left = (cx - ancho / 2) + "px"; o.style.top = (arriba - ancho * .22) + "px"; o.style.width = ancho + "px";
      o.firstChild.style.height = Math.max(120, abajo - arriba) + "px";
      capa.append(o); ovnisActivos.push(o);
      puntos.push({ x: cx, y: arriba + ancho * .2 });
      if (calma) { o.classList.add("luz-on"); continue; }
      var lado = i % 2 ? 1 : -1;
      o.animate([{ transform: "translate(" + (lado * 70) + "vw,-30px) rotate(" + (lado * 18) + "deg)" }, { transform: "translate(0,6px) rotate(" + (-lado * 4) + "deg)", offset: .8 }, { transform: "none" }],
        { duration: 700, delay: i * 120, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" });
      (function (o, i) {
        setTimeout(function () { o.classList.add("luz-on"); }, 650 + i * 120);
        setTimeout(function () { o.classList.remove("luz-on"); }, 3200 + i * 120);
        setTimeout(function () {
          o.animate([{ transform: "none", opacity: 1 }, { transform: "translate(0,-40vh) scale(.5)", opacity: 0 }], { duration: 600, easing: "cubic-bezier(.6,0,.8,.4)", fill: "forwards" }).onfinish = function () { o.remove(); };
        }, 3500 + i * 120);
      })(o, i);
    }
    return puntos;
  }
  // cada foto baja desde el ovni más cercano, por el rayo de luz
  function caerDesde(d, i, r, puntos) {
    if (calma || !puntos || !puntos.length) return;
    var rc = d.getBoundingClientRect(), cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2, o = puntos[0];
    puntos.forEach(function (p) { if (Math.abs(p.x - cx) < Math.abs(o.x - cx)) o = p; });
    var dx = o.x - cx, dy = o.y - cy;
    d.animate([{ transform: "translate(" + dx + "px," + dy + "px) scale(.12) rotate(0deg)", opacity: 0, filter: "brightness(2.4)" },
      { transform: "translate(" + dx * .6 + "px," + dy * .55 + "px) scale(.45) rotate(" + (r / 2) + "deg)", opacity: 1, filter: "brightness(1.8)", offset: .35 },
      { transform: "translate(0,6px) rotate(" + r + "deg) scale(1.04)", filter: "brightness(1.1)", offset: .85 },
      { transform: "rotate(" + r + "deg)", opacity: 1, filter: "brightness(1)" }],
      { duration: 1100, delay: 750 + i * 140, easing: "cubic-bezier(.3,.6,.3,1)", fill: "backwards" });
  }
  function abrirDialogo(d) { if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", ""); d.scrollTop = 0; }
  document.querySelectorAll("[data-cerrar]").forEach(function (b) { b.addEventListener("click", function () { b.closest("dialog").close(); }); });
  ["campana", "mundo"].forEach(function (id) { document.getElementById(id).addEventListener("close", function () { ovnisActivos.forEach(function (o) { o.remove(); }); ovnisActivos = []; }); });

  // visor de fotos grande
  var visor = document.getElementById("visor"), vimg = document.getElementById("visor-img"), vlista = [], vpos = 0, vantes = null;
  function verFoto(k) { vpos = (k + vlista.length) % vlista.length; vimg.src = vlista[vpos].src; vimg.alt = vlista[vpos].alt || ""; document.getElementById("visor-cuenta").textContent = (vpos + 1) + " / " + vlista.length; }
  function abrirVisor(lista, k) { vlista = lista; vantes = document.activeElement; verFoto(k); visor.hidden = false; (visor.closest("dialog") || visor).querySelector(".v-cerrar").focus(); }
  function cerrarVisor() { visor.hidden = true; if (vantes && vantes.focus) vantes.focus(); }
  visor.querySelector(".v-cerrar").addEventListener("click", cerrarVisor);
  visor.querySelector(".v-ant").addEventListener("click", function () { verFoto(vpos - 1); });
  visor.querySelector(".v-sig").addEventListener("click", function () { verFoto(vpos + 1); });
  visor.addEventListener("click", function (e) { if (e.target === visor) cerrarVisor(); });
  document.addEventListener("keydown", function (e) {
    if (visor.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cerrarVisor(); }
    if (e.key === "ArrowRight") verFoto(vpos + 1); if (e.key === "ArrowLeft") verFoto(vpos - 1);
  }, true);
  var vx0 = null;
  visor.addEventListener("touchstart", function (e) { vx0 = e.touches[0].clientX; }, { passive: true });
  visor.addEventListener("touchend", function (e) { if (vx0 === null) return; var dx = e.changedTouches[0].clientX - vx0; if (Math.abs(dx) > 40) verFoto(vpos + (dx < 0 ? 1 : -1)); vx0 = null; });
  // el visor tiene que quedar arriba del diálogo abierto
  function visorEn(dialogo) { if (visor.parentElement !== dialogo) dialogo.append(visor); }

  // ----- campaña con referencias -----
  var campDlg = document.getElementById("campana"), campMesa = document.getElementById("campana-mesa"), campT = null, campG = null;
  var LUG_REF = [[4, 4, 30, -5], [38, 0, 32, 4], [72, 6, 26, -3], [10, 38, 28, 5], [44, 36, 31, -4], [76, 42, 24, 6], [24, 70, 26, -2], [58, 68, 28, 3]];
  function abrirCampana(t) {
    campT = t; campG = null;
    document.getElementById("campana-eti").textContent = t.etiquetaCampana || t.tipo || "";
    var ti = document.getElementById("campana-titulo"); ti.textContent = t.titulo.split(" · ")[0]; ti.classList.toggle("largo", ti.textContent.length > 12);
    document.getElementById("campana-lema").textContent = t.lema || (t.titulo.split(" · ")[1] || "");
    var con = document.getElementById("campana-concepto"); con.textContent = "";
    String(t.concepto || "").split(/(\[[^\]]+\])/).forEach(function (parte) {
      var m = parte.match(/^\[([^|]+)\|([^\]]+)\]$/);
      if (!m) { con.append(parte); return; }
      var p = h("span", { class: "pal", tabindex: "0", "data-g": m[2], text: m[1] }); engancharRef(p); con.append(p);
    });
    var ch = document.getElementById("campana-chips"); ch.textContent = "";
    (t.referencias || []).forEach(function (g) { var b = h("button", { class: "chip", type: "button", "data-g": g.id, text: g.nombre }); engancharRef(b); ch.append(b); });
    var da = document.getElementById("campana-datos"); da.textContent = "";
    (t.datos || []).forEach(function (d) { da.append(h("div", {}, h("small", { text: d.titulo }), h("span", { text: d.dato }))); });
    var pres = document.getElementById("campana-pres"); pres.textContent = "";
    var diap = (t.galeria || []).map(function (f) { return safeUrl(typeof f === "string" ? f : f && f.foto); }).filter(Boolean);
    if (diap.length > 1) pres.append(h("button", { class: "btn", type: "button", onclick: function () { visorEn(campDlg); abrirVisor(diap.map(function (s, i) { return { src: s, alt: t.titulo + ", diapositiva " + (i + 1) }; }), 0); } }, "ver la presentación completa · " + diap.length + " →"));
    campMesa.textContent = "";
    abrirDialogo(campDlg);
    if (t.referencias && t.referencias[0]) setTimeout(function () { mostrarRef(t.referencias[0].id); }, 80);
  }
  function engancharRef(e) { ["mouseenter", "click", "focus"].forEach(function (ev) { e.addEventListener(ev, function () { mostrarRef(e.dataset.g); }); }); }
  function mostrarRef(id) {
    if (!campT || id === campG) return;
    var g = (campT.referencias || []).filter(function (x) { return x.id === id; })[0]; if (!g) return;
    campG = id;
    campDlg.querySelectorAll(".chip,.pal").forEach(function (e) { e.classList.toggle("on", e.dataset.g === id); });
    document.getElementById("campana-grupo").textContent = "✦ " + g.nombre + " ✦";
    var puntos = ovnisSobre(campMesa, 3);
    Array.prototype.slice.call(campMesa.children).forEach(function (c) { var a = c.animate([{ opacity: 1 }, { opacity: 0, transform: c.style.transform + " translateY(-60px) scale(.6)" }], { duration: 280, easing: "ease-in" }); a.onfinish = function () { c.remove(); }; });
    var fotos = g.fotos || [], notas = g.notas || [], pocas = fotos.length <= 2;
    var lista = fotos.map(function (f, i) { return { src: f, alt: notas[i] || g.nombre }; });
    fotos.forEach(function (f, i) {
      var L = LUG_REF[i % LUG_REF.length];
      var d = h("div", { class: "ref", role: "button", tabindex: "0", "aria-label": "Ampliar " + (notas[i] || g.nombre) },
        h("div", { class: "flota" }, h("img", { src: f, alt: notas[i] || g.nombre }), notas[i] ? h("span", { class: "nota", text: notas[i] }) : null));
      d.firstChild.style.animationDelay = (-i * .7) + "s";
      d.style.width = (pocas ? 46 : L[2]) + "%"; d.style.left = (pocas ? [6, 50][i] : L[0]) + "%"; d.style.top = (pocas ? [8, 26][i] : L[1]) + "%";
      d.style.zIndex = 10 + i; d.style.transform = "rotate(" + L[3] + "deg)";
      d.addEventListener("click", function () { visorEn(campDlg); abrirVisor(lista, i); });
      d.addEventListener("keydown", function (e) { if (e.key === "Enter") { visorEn(campDlg); abrirVisor(lista, i); } });
      campMesa.append(d); caerDesde(d, i, L[3], puntos);
    });
  }

  // ----- muro de fotos (Fotografía, Yo como modelo) -----
  var muro = document.getElementById("muro"), muroS = null;
  function mezclar(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function armarMuro(s) {
    muroS = s; muro.textContent = "";
    var fotos = [];
    s.items.forEach(function (t) { [t.imagen].concat(t.galeria || []).forEach(function (f) { f = safeUrl(typeof f === "string" ? f : f && f.foto); if (f && fotos.indexOf(f) < 0) fotos.push(f); }); });
    fotos = mezclar(fotos);
    var puntos = ovnisSobre(muro, window.innerWidth < 700 ? 2 : 4);
    var lista = fotos.map(function (f, i) { return { src: f, alt: s.titulo + ", foto " + (i + 1) }; });
    var cols = fotos.length <= 4 ? 4 : 5, filas = Math.ceil(fotos.length / cols);
    muro.style.setProperty("--filas", filas);
    fotos.forEach(function (f, k) {
      var col = k % cols, fila = Math.floor(k / cols), ancho = fotos.length <= 4 ? 21 : 15;
      var x = Math.min(col * (100 / cols) + Math.random() * 4 + (fila % 2 ? 3 : 0), 100 - ancho), y = fila * (100 / filas) + Math.random() * 3;
      var r = (Math.random() - .5) * 12;
      var d = h("div", { class: "ref foto-muro", role: "button", tabindex: "0", "aria-label": "Ver foto " + (k + 1) + " grande" },
        h("div", { class: "flota" }, h("img", { src: f, alt: s.titulo + ", foto " + (k + 1), loading: k < 10 ? "eager" : "lazy" })));
      d.firstChild.style.animationDelay = (-k * .6) + "s";
      d.style.left = x + "%"; d.style.top = y + "%"; d.style.width = ancho + "%"; d.style.zIndex = 10 + k; d.style.transform = "rotate(" + r.toFixed(1) + "deg)";
      d.addEventListener("click", function () { visorEn(mundoDlg); abrirVisor(lista, k); });
      d.addEventListener("keydown", function (e) { if (e.key === "Enter") { visorEn(mundoDlg); abrirVisor(lista, k); } });
      muro.append(d); caerDesde(d, k, r, puntos);
    });
  }
  document.getElementById("mundo-lluvia").addEventListener("click", function () { if (muroS) armarMuro(muroS); });

  // ----- vistas especiales: el abuelo y Crónica -----
  var espDlg = document.getElementById("especial"), espBody = document.getElementById("especial-body"), espTimers = [];
  function limpiarEspecial() { espTimers.forEach(clearInterval); espTimers.forEach(clearTimeout); espTimers = []; }
  espDlg.addEventListener("close", limpiarEspecial);
  function pal(texto, clave) { return h("span", { class: "pal", tabindex: "0", "data-c": clave, text: texto }); }
  function abrirAbuelo(t) {
    limpiarEspecial(); espBody.textContent = "";
    var link = safeUrl(t.link);
    var relato = h("p", { class: "relato" }, "Mi abuelo cuenta a cámara la noche en que ", pal("vio un ovni", "ovni"), " en nuestro pueblo, ", pal("Puerto Deseado", "pueblo"),
      ", Santa Cruz. Él ", pal("me pidió que lo filme", "rec"), " para contar su historia, y yo con gusto lo hice. Hoy tiene ", pal("134 mil vistas", "vistas"), ".");
    var cielo = h("div", { class: "cielo-noche" });
    var est = h("div", { class: "estrellas-noche", "aria-hidden": "true" });
    for (var i = 0; i < 60; i++) { var s = h("i"); s.style.left = Math.random() * 100 + "%"; s.style.top = Math.random() * 60 + "%"; s.style.animationDelay = Math.random() * 3 + "s"; est.append(s); }
    var pueblo = h("div", { class: "pueblo", "aria-hidden": "true" });
    [[4, 12, 60], [20, 9, 90], [34, 14, 50], [56, 10, 75], [72, 16, 55]].forEach(function (c) { var sp = h("span"); sp.style.left = c[0] + "%"; sp.style.width = c[1] + "%"; sp.style.height = c[2] + "%"; pueblo.append(sp); });
    var ovniImg = "/images/uploads/ovni-transparente.png";
    cielo.append(est, h("div", { class: "suelo" }), pueblo,
      h("div", { class: "capa", "data-c": "ovni" }, h("div", { class: "rayo-noche" }), h("img", { class: "ovni-noche", src: ovniImg, alt: "Ilustración del ovni" })),
      h("div", { class: "capa", "data-c": "pueblo" }, h("div", { class: "ruta" }, h("span", { class: "flecha", text: "↑" }), h("b", { text: "Puerto Deseado" }), h("small", { text: "Santa Cruz · Patagonia" }), h("span", { class: "km", text: "Buenos Aires 1.900 km" }))),
      h("div", { class: "capa", "data-c": "rec" }, h("img", { class: "ovni-noche ovni-rec", src: ovniImg, alt: "" }), h("div", { class: "rec" }, h("span", { class: "tc", text: "00:00:00" }))),
      h("div", { class: "capa", "data-c": "vistas" }, h("div", { class: "contador" }, h("b", { class: "cuenta", text: "0" }), h("span", { text: "vistas en youtube" }))));
    espBody.append(h("div", { class: "abuelo" },
      h("div", {}, h("p", { class: "etiqueta", text: "originales · documental corto" }), h("h2", { class: "campana-titulo", text: t.titulo }), relato,
        h("p", { class: "works-pista" }, "Pasá el mouse (o tocá) las palabras con ", h("b", { text: "✦" }), "."),
        link ? h("a", { class: "btn", href: link, target: "_blank", rel: "noopener" }, (t.textoLink || "Ver en YouTube") + " →") : null),
      cielo));
    function mostrar(c) {
      espBody.querySelectorAll(".pal").forEach(function (p) { p.classList.toggle("on", p.dataset.c === c); });
      cielo.querySelectorAll(".capa").forEach(function (k) { k.classList.toggle("on", k.dataset.c === c); });
      limpiarEspecial();
      if (c === "rec") { var seg = 0, tc = cielo.querySelector(".tc"); espTimers.push(setInterval(function () { seg++; tc.textContent = "00:" + String(Math.floor(seg / 60)).padStart(2, "0") + ":" + String(seg % 60).padStart(2, "0"); }, 1000)); }
      if (c === "vistas") { var n = 0, el = cielo.querySelector(".cuenta"); var iv = setInterval(function () { n = Math.min(134000, n + 2900); el.textContent = n.toLocaleString("es-AR"); if (n >= 134000) clearInterval(iv); }, calma ? 1 : 20); espTimers.push(iv); }
    }
    espBody.querySelectorAll(".pal").forEach(function (p) { ["mouseenter", "click", "focus"].forEach(function (ev) { p.addEventListener(ev, function () { mostrar(p.dataset.c); }); }); });
    abrirDialogo(espDlg); mostrar("ovni");
  }
  function abrirCronica(t) {
    limpiarEspecial(); espBody.textContent = "";
    var FR = ["¡Hola! Sí, soy de Puerto Deseado.", "Mi abuelo vio un ovni y me pidió que lo filmara.", "Lo subí a YouTube… ¡y ya tiene 134 mil vistas!", "Ahora estoy escribiendo una peli sobre eso. Es una comedia, obvio."];
    var src = safeUrl(t.imagen) || "/images/uploads/cronica-cati-alien.jpg", link = safeUrl(t.link);
    var globo = h("p", { class: "globo-tv", role: "status", "aria-live": "polite" }), ap = h("span", { class: "aplauso", text: "APLAUSOS" }), flash = h("div", { class: "flash-tv" });
    var tele = h("div", { class: "tele" }, h("img", { src: src, alt: "Cati extraterrestre en un programa de televisión" }), h("div", { class: "foco", "aria-hidden": "true" }),
      h("span", { class: "vivo", text: "EN VIVO" }), ap, globo,
      h("div", { class: "zocalo" }, h("span", { class: "marca", text: "TV" }), h("span", { class: "texto" }, h("small", { text: "Exclusivo" }), "Joven de Puerto Deseado filmó a su abuelo: “vi un ovni”")), flash);
    var estudio = h("div", { class: "estudio" }, tele);
    function decir(txt, listo) {
      limpiarEspecial(); globo.textContent = ""; globo.classList.add("on"); tele.classList.add("habla"); var k = 0;
      var iv = setInterval(function () { k += 2; globo.textContent = txt.slice(0, k); if (k >= txt.length) { clearInterval(iv); tele.classList.remove("habla"); if (listo) espTimers.push(setTimeout(listo, 1100)); } }, calma ? 1 : 35);
      espTimers.push(iv);
    }
    function guion(i) { if (i < FR.length) decir(FR[i], function () { guion(i + 1); }); else aplaudir(); }
    function aplaudir() {
      ap.classList.add("on"); espTimers.push(setTimeout(function () { ap.classList.remove("on"); }, 2200)); if (calma) return;
      var cols = ["#ff1f8e", "#ffd84d", "#8fdcff", "#ffc0df", "#fff"];
      for (var i = 0; i < 60; i++) { var c = h("span", { class: "confeti" }); c.style.background = cols[i % cols.length]; c.style.left = Math.random() * 100 + "%"; tele.append(c);
        c.animate([{ transform: "translateY(0) rotate(0)" }, { transform: "translateY(" + (tele.clientHeight + 40) + "px) rotate(" + (Math.random() * 720 - 360) + "deg)" }], { duration: 1600 + Math.random() * 1400, delay: Math.random() * 500 }).onfinish = (function (x) { return function () { x.remove(); }; })(c); }
    }
    var fr = 0;
    espBody.append(h("div", { class: "cronica" }, h("p", { class: "etiqueta", text: "originales · entrevista en tv" }), h("h2", { class: "campana-titulo", text: t.titulo }), estudio,
      h("div", { class: "controles" },
        h("button", { type: "button", onclick: function () { estudio.classList.add("on"); decir(FR[fr++ % FR.length]); } }, "🎤 Que hable"),
        h("button", { type: "button", onclick: aplaudir }, "👏 Aplausos"),
        h("button", { type: "button", onclick: function () { flash.animate([{ opacity: .95 }, { opacity: 0 }], { duration: 500 }); } }, "📸 Flash"),
        link ? h("a", { class: "btn", href: link, target: "_blank", rel: "noopener" }, (t.textoLink || "Ver la entrevista") + " →") : null)));
    abrirDialogo(espDlg);
    espTimers.push(setTimeout(function () { estudio.classList.add("on"); guion(0); }, 700));
  }

  /* ---------- tres naves que pasan con las frases de la portada ---------- */
  (function () {
    var heroN = document.querySelector(".hero"), convoy = document.getElementById("convoy"), pista = document.getElementById("pista-naves");
    if (!heroN || !convoy || !pista || calma) return;
    heroN.classList.add("con-naves");
    var FUENTES = ["frase", "roles", "cita"], COL = ["#f39cc6", "#a9bdf5", "#8fd3ec"];
    var NAVE = '<svg viewBox="0 0 120 60" aria-hidden="true"><path d="M34 30 C 36 6, 84 6, 86 30" fill="rgba(200,240,255,.6)" stroke="#3b0b3f" stroke-width="3"/><ellipse cx="60" cy="34" rx="56" ry="13" fill="#f6efe4" stroke="#3b0b3f" stroke-width="3"/><circle cx="28" cy="36" r="4" fill="#ff1f8e"/><circle cx="60" cy="41" r="4" fill="#a9bdf5"/><circle cx="92" cy="36" r="4" fill="#ff1f8e"/></svg>';
    var naves = FUENTES.map(function (f, i) {
      var cartel = h("span", { class: "cartel-nave c" + i }), el = h("div", { class: "nave-cartel" }, cartel, h("span", { class: "soga" }));
      el.insertAdjacentHTML("beforeend", NAVE); cartel.style.setProperty("--c", COL[i]);
      convoy.append(el);
      return { el: el, cartel: cartel, fuente: f, x: -300 - i * 420, vel: 165 + i * 18, amp: 16 + i * 6, frec: .006 + i * .0015, fase: i * 2, banda: i };
    });
    function texto(n) { var src = document.querySelector("[data-bind='" + n.fuente + "']"); n.cartel.textContent = src && !src.hidden ? src.textContent : ""; n.el.hidden = !n.cartel.textContent; }
    naves.forEach(texto);
    var W = 0, top0 = 0, alto = 0;
    function medir() {
      var rh = heroN.getBoundingClientRect(), rp = pista.getBoundingClientRect();
      W = rh.width; top0 = rp.top - rh.top; alto = rp.height;
      convoy.style.top = top0 + "px"; convoy.style.height = alto + "px";
    }
    medir(); window.addEventListener("resize", medir);
    var antes = null;
    function vuelo(ts) {
      var dt = antes === null ? 0 : Math.min(.05, (ts - antes) / 1000); antes = ts;
      if (!document.hidden) naves.forEach(function (n) {
        n.x += n.vel * dt;
        var ancho = n.el.offsetWidth;
        if (n.x > W + 40) { n.x = -ancho - 40 - Math.random() * 160; texto(n); }
        var y = (alto / 3) * n.banda + 8 + n.amp * Math.sin(n.x * n.frec + n.fase);
        var incl = Math.cos(n.x * n.frec + n.fase) * n.amp * n.frec * 40;
        n.el.style.transform = "translate(" + n.x.toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + incl.toFixed(1) + "deg)";
      });
      requestAnimationFrame(vuelo);
    }
    requestAnimationFrame(vuelo);
    // por si los textos llegan después del primer vuelo
    setTimeout(function () { naves.forEach(texto); medir(); }, 1200);
  })();

  /* ---------- estallido de estrellitas ---------- */
  var calma = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var ROSAS = ["#f39cc6", "#a9bdf5", "#8fd3ec", "#d2a8f2", "#ff7cc0"];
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
      document.querySelectorAll(".mundo-btn, .feature-title, .mundo, .contact-title, .section-title").forEach(function (el, i) {
        if (!el.dataset.pop) { el.dataset.pop = "1"; el.style.setProperty("--d", (i % 4) * 0.08 + "s"); io.observe(el); }
      });
    };
    observar();
    new MutationObserver(observar).observe(document.getElementById("sistema-solar"), { childList: true });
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
  var COLOR_ESTRELLA = ["#f39cc6", "#a9bdf5", "#8fd3ec", "#d2a8f2", "#ffb3d4"];
  // dibujos ya hechos de cada destello (más liviano que dibujarlos cada vez)
  var sprites = COLOR_ESTRELLA.map(function (c) {
    var cv = document.createElement("canvas"), n = 64; cv.width = cv.height = n;
    var g = cv.getContext("2d"), m = n / 2;
    var rad = g.createRadialGradient(m, m, 0, m, m, m);
    rad.addColorStop(0, c); rad.addColorStop(.18, c); rad.addColorStop(.35, "rgba(255,255,255,.25)"); rad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = rad; g.beginPath(); g.arc(m, m, m, 0, Math.PI * 2); g.fill();
    g.fillStyle = c; g.beginPath();
    g.moveTo(m, 0); g.quadraticCurveTo(m + 3, m - 3, n, m); g.quadraticCurveTo(m + 3, m + 3, m, n);
    g.quadraticCurveTo(m - 3, m + 3, 0, m); g.quadraticCurveTo(m - 3, m - 3, m, 0); g.fill();
    return cv;
  });
  var via = null;
  function crearCielo() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cielo.width = W * dpr; cielo.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(W * H / 2600);
    estrellas = [];
    for (var i = 0; i < n; i++) {
      var destello = Math.random() < .16;
      estrellas.push({ x: Math.random() * W, y: Math.random() * H,
        r: destello ? Math.random() * 9 + 6 : Math.random() * 1.6 + .5,
        destello: destello, c: Math.floor(Math.random() * COLOR_ESTRELLA.length),
        prof: Math.random() * .6 + .1, fase: Math.random() * Math.PI * 2, vel: Math.random() * 1.6 + .5, giro: Math.random() * Math.PI });
    }
    // vía láctea: una franja de polvo de estrellas en diagonal
    via = document.createElement("canvas"); via.width = W; via.height = H;
    var g = via.getContext("2d");
    g.translate(W / 2, H / 2); g.rotate(-0.42);
    var largo = Math.hypot(W, H);
    var banda = g.createLinearGradient(0, -H * .22, 0, H * .22);
    banda.addColorStop(0, "rgba(255,255,255,0)"); banda.addColorStop(.5, "rgba(214,200,255,.35)"); banda.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = banda; g.fillRect(-largo / 2, -H * .22, largo, H * .44);
    for (var k = 0; k < W * 1.4; k++) {
      var gy = (Math.random() + Math.random() + Math.random() - 1.5) * H * .13;
      g.globalAlpha = Math.random() * .8 + .2;
      g.fillStyle = Math.random() < .5 ? "#f6a9cc" : "#a8c3f2";
      g.fillRect(Math.random() * largo - largo / 2, gy, Math.random() * 1.6 + .4, Math.random() * 1.6 + .4);
    }
  }
  function dibujarCielo(t) {
    ctx.clearRect(0, 0, W, H);
    var sc = window.scrollY;
    if (via) { ctx.globalAlpha = .9; ctx.drawImage(via, 0, -((sc * .05) % H)); ctx.drawImage(via, 0, H - ((sc * .05) % H)); }
    for (var i = 0; i < estrellas.length; i++) {
      var e = estrellas[i];
      var y = ((e.y - sc * e.prof) % H + H) % H;
      var brillo = calma ? .85 : .5 + .5 * Math.sin(t / 1000 * e.vel + e.fase);
      var dx = e.x - raton.x, dy = y - raton.y, cerca = dx * dx + dy * dy < 16000;
      ctx.globalAlpha = Math.max(.2, cerca ? 1 : brillo);
      if (e.destello) {
        var tam = e.r * (.55 + .6 * brillo) * (cerca ? 1.6 : 1);
        ctx.save(); ctx.translate(e.x, y); ctx.rotate(e.giro + (calma ? 0 : t / 4000 * e.vel));
        ctx.drawImage(sprites[e.c], -tam, -tam, tam * 2, tam * 2); ctx.restore();
      } else {
        var r = e.r * (cerca ? 2.4 : 1);
        ctx.drawImage(sprites[e.c], e.x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
      }
    }
    for (var j = fugaces.length - 1; j >= 0; j--) {
      var f = fugaces[j]; f.x += f.vx; f.y += f.vy; f.vida -= 1;
      var gr = ctx.createLinearGradient(f.x, f.y, f.x - f.vx * 16, f.y - f.vy * 16);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.3, "rgba(255,242,122,.8)"); gr.addColorStop(1, "rgba(255,31,142,0)");
      ctx.globalAlpha = Math.min(1, f.vida / 20);
      ctx.strokeStyle = gr; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * 16, f.y - f.vy * 16); ctx.stroke();
      ctx.drawImage(sprites[0], f.x - 10, f.y - 10, 20, 20);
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
        setTimeout(lanzar, 1800 + Math.random() * 3200);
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

  /* ---------- Cati extraterrestre ---------- */
  var FRASES = ["¡Hola, terrícola! Te presento mi portfolio."];
  var alien = document.getElementById("alien");
  var cuerpo = alien && alien.querySelector(".alien-cuerpo");
  var globo = document.getElementById("globo");
  var fraseN = 0, globoT = null, ocupada = false;
  function decir(texto, ms) {
    if (!globo || !texto) return;
    globo.textContent = texto;
    globo.classList.add("ver");
    clearTimeout(globoT);
    globoT = setTimeout(function () { globo.classList.remove("ver"); }, ms || 4200);
  }
  var ACCIONES = ["saluda", "pirueta", "saluda", "salto", "baile", "saluda", "abducida"];
  function hacer(acc) {
    if (!cuerpo || calma || ocupada) return;
    ocupada = true;
    cuerpo.classList.add(acc);
    setTimeout(function () { cuerpo.classList.remove(acc); ocupada = false; }, acc === "saluda" ? 2300 : 1700);
  }
  if (alien) {
    var nave = document.getElementById("nave-llegada");
    var saludar = function () { decir(FRASES[0], 5200); hacer("saluda"); };
    if (calma || !nave) setTimeout(saludar, 300);
    else {
      // llega la nave, prende el rayo, baja Cati, la nave sigue viaje y ella saluda
      alien.classList.add("esperando");
      nave.classList.add("entra");
      setTimeout(function () { nave.classList.add("rayo-on"); }, 1500);
      setTimeout(function () { alien.classList.add("baja"); alien.classList.remove("esperando"); }, 1800);
      setTimeout(function () { nave.classList.remove("rayo-on"); }, 3100);
      setTimeout(function () { nave.classList.remove("entra"); nave.classList.add("sale"); }, 3400);
      setTimeout(function () { saludar(); alien.classList.remove("baja"); }, 3600);
      setTimeout(function () { nave.classList.remove("sale"); nave.style.display = "none"; }, 5000);
    }
    fraseN = 1;
    alien.addEventListener("click", function (e) {
      if (e.clientX) estallido(e.clientX, e.clientY, 16);
      hacer(ACCIONES[Math.floor(Math.random() * ACCIONES.length)]);
      decir(FRASES[fraseN % FRASES.length]); fraseN++;
    });
    if (!calma) {
      (function solita() {
        setTimeout(function () {
          if (!document.hidden && alien.getBoundingClientRect().bottom > 0) {
            hacer(ACCIONES[Math.floor(Math.random() * ACCIONES.length)]);
            if (Math.random() < .4) { decir(FRASES[fraseN % FRASES.length], 3800); fraseN++; }
          }
          solita();
        }, 8000 + Math.random() * 6000);
      })();
      if (mouse) {
        var heroEl = document.querySelector(".hero");
        heroEl.addEventListener("pointermove", function (e) {
          var r = alien.getBoundingClientRect();
          var dx = e.clientX - (r.left + r.width / 2);
          cuerpo.style.setProperty("--lean", Math.max(-10, Math.min(10, dx / 40)).toFixed(1) + "deg");
        });
        heroEl.addEventListener("pointerleave", function () { cuerpo.style.setProperty("--lean", "0deg"); });
      }
    }
  }
  // se asoma en contacto
  var asomada = document.querySelector(".asomada");
  if (asomada && "IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { asomada.classList.toggle("ver", en[0].isIntersecting); }, { threshold: .4 }).observe(asomada.parentElement);
  } else if (asomada) asomada.classList.add("ver");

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
