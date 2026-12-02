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
    var foto = safeUrl(p.foto);
    var img = document.querySelector("[data-bind-src='foto']");
    if (foto && img) { if (img.tagName.toLowerCase() === "image") img.setAttribute("href", foto); else img.src = foto; }
    if (p.nombre) document.title = "Universo " + p.nombre;

    renderTape(p.temas && p.temas.length ? p.temas : ["cine", "moda", "fotografía"]);

    var bio = document.getElementById("bio");
    bio.textContent = "";
    String(p.bio || "").split(/\n\s*\n/).forEach(function (par) { if (par.trim()) bio.append(h("p", { text: par.trim() })); });

    var facts = document.getElementById("facts");
    facts.textContent = "";
    (p.datos || []).forEach(function (d) {
      if (d.titulo || d.dato) facts.append(h("div", { class: "fact" }, h("dt", { text: d.titulo }), h("dd", { text: d.dato })));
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

    sparkleField();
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
  function sparkleField() {
    var f = document.querySelector(".sparkle-field");
    if (!f || f.children.length) return;
    for (var i = 0; i < 34; i++) {
      var s = h("i");
      s.style.left = ((i * 37) % 100) + "%";
      s.style.top = ((i * 53 + 11) % 100) + "%";
      s.style.animationDelay = ((i % 7) * 0.45) + "s";
      s.style.transform = "scale(" + (0.4 + (i % 4) * 0.25) + ")";
      f.append(s);
    }
  }

  /* ---------- destacado ---------- */
  function renderDestacado(d) {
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
  function picture(t, variant) {
    var src = safeUrl(t.imagen);
    var pic = h("span", { class: "pic" });
    if (src) pic.append(h("img", { src: src, alt: "", loading: "lazy" }));
    else pic.append(h("span", { class: "gen " + BG[variant] }, h("span", { class: "t", text: t.titulo }), use(variant === 1 ? "chispa" : "flor")));
    return pic;
  }
  function card(t, variant, seccion) {
    var meta = [t.tipo, t.anio].filter(Boolean).join(" · ");
    return h("button", { class: "card", type: "button", onclick: function () { openFicha(t, seccion); } },
      h("span", { class: "tape-bit", "aria-hidden": "true" }),
      t.etiqueta ? h("span", { class: "label", text: t.etiqueta }) : null,
      picture(t, variant),
      h("span", { class: "cap" }, h("b", { text: t.titulo }), meta ? h("span", { text: meta }) : null));
  }

  /* ---------- ficha ---------- */
  var dlg = document.getElementById("ficha");
  document.getElementById("ficha-cerrar").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  function openFicha(t, seccion) {
    var body = document.getElementById("ficha-body");
    body.textContent = "";
    var src = safeUrl(t.imagen);
    body.append(src
      ? h("div", { class: "ficha-img" }, h("img", { src: src, alt: t.titulo }))
      : h("div", { class: "ficha-gen" }, h("span", { class: "t", text: t.titulo })));
    var link = safeUrl(t.link);
    body.append(h("div", { class: "ficha-body" },
      h("p", { class: "script", text: seccion.toLowerCase() }),
      h("h3", { id: "ficha-titulo", text: t.titulo }),
      h("span", { class: "meta", text: [t.tipo, t.anio, t.etiqueta].filter(Boolean).join(" · ") }),
      t.descripcion ? h("p", { text: t.descripcion }) : null,
      link ? h("p", {}, h("a", { class: "btn", href: link, target: "_blank", rel: "noopener" }, (t.textoLink || "Ver") + " →")) : null));
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }

  /* ---------- magia con el mouse ---------- */
  var calma = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!calma && mouse) {
    // polvo de hada que sigue al mouse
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

    // la foto y las alas se mueven apenas siguiendo el mouse
    var hada = document.querySelector(".fairy");
    var hero = document.querySelector(".hero");
    if (hada && hero) {
      hero.addEventListener("pointermove", function (e) {
        var r = hero.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        hada.style.transform = "translate(" + (x * 18).toFixed(1) + "px," + (y * 14).toFixed(1) + "px)";
      });
      hero.addEventListener("pointerleave", function () { hada.style.transform = ""; });
    }
  }
})();
