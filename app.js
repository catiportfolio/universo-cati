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
    String(p.bio || "").split(/\n\s*\n/).forEach(function (par) { if (par.trim()) bio.append(h("p", { text: par.trim() })); });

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
      return { titulo: s.titulo, bajada: s.bajada, items: (s.trabajos || []).filter(function (t) { return t && t.titulo; }) };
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
    constelacion(s);
    mundoDlg.classList.remove("viajando"); void mundoDlg.offsetWidth;
    if (typeof mundoDlg.showModal === "function") mundoDlg.showModal(); else mundoDlg.setAttribute("open", "");
    mundoDlg.scrollTop = 0;
    if (!calma) mundoDlg.classList.add("viajando");
    requestAnimationFrame(trazarLineas);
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
  var COLOR_ESTRELLA = ["#ffffff", "#ffffff", "#fff27a", "#ffe0f0", "#ffd84d"];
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
    banda.addColorStop(0, "rgba(255,255,255,0)"); banda.addColorStop(.5, "rgba(255,246,214,.38)"); banda.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = banda; g.fillRect(-largo / 2, -H * .22, largo, H * .44);
    for (var k = 0; k < W * 1.4; k++) {
      var gy = (Math.random() + Math.random() + Math.random() - 1.5) * H * .13;
      g.globalAlpha = Math.random() * .8 + .2;
      g.fillStyle = Math.random() < .3 ? "#fff27a" : "#ffffff";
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
