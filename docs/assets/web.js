/* Zaba — interacción: menú, cabecera, aparición, visor de fotos y formulario */
(function () {
  document.documentElement.classList.add("js");
  var body = document.body;

  /* Páginas ocultas: con ?ver=<clave> (comprobada en base.html), la clave pasa a todos los enlaces internos */
  var ver = document.documentElement.getAttribute("data-ver");
  if (ver) {
    document.querySelectorAll("a[href]").forEach(function (a) {
      var h = a.getAttribute("href");
      if (/^(#|[a-z][a-z0-9+.-]*:|\/\/)/i.test(h)) return;   // anclas y enlaces externos (https:, mailto:, tel:…)
      var u = new URL(h, location.href);
      if (u.origin !== location.origin) return;
      u.searchParams.set("ver", ver);
      a.setAttribute("href", u.href);
    });
  }

  /* Menú móvil */
  var boton = document.querySelector("[data-hamburguesa]");
  if (boton) {
    boton.addEventListener("click", function () {
      var abierto = body.classList.toggle("menu-abierto");
      boton.setAttribute("aria-expanded", abierto);
    });
    document.querySelectorAll(".menu a").forEach(function (a) {
      a.addEventListener("click", function () { body.classList.remove("menu-abierto"); boton.setAttribute("aria-expanded", false); });
    });
  }

  /* Menú «Más»: se abre y cierra al tocarlo (en ordenador también con el ratón, por CSS) */
  var mas = document.querySelector("[data-mas]");
  if (mas) {
    var masBoton = mas.querySelector("[data-mas-boton]");
    masBoton.addEventListener("click", function (e) {
      e.stopPropagation();
      var abierto = mas.classList.toggle("abierto");
      masBoton.setAttribute("aria-expanded", abierto);
    });
    document.addEventListener("click", function (e) {
      if (!mas.contains(e.target)) { mas.classList.remove("abierto"); masBoton.setAttribute("aria-expanded", false); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { mas.classList.remove("abierto"); masBoton.setAttribute("aria-expanded", false); }
    });
  }

  /* Cabecera: fondo al hacer scroll */
  var cab = document.querySelector("[data-cabecera]");
  function alScroll() { if (cab) cab.classList.toggle("con-sombra", window.scrollY > 40); }
  window.addEventListener("scroll", alScroll, { passive: true });
  alScroll();

  /* Aparición suave */
  var elementos = document.querySelectorAll(".aparece");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    elementos.forEach(function (el) { io.observe(el); });
  } else {
    elementos.forEach(function (el) { el.classList.add("visible"); });
  }

  /* Galerías: «Ver más» enseña el resto de fotos del grupo */
  document.querySelectorAll("[data-ver-todas]").forEach(function (b) {
    b.addEventListener("click", function () { b.closest("[data-grupo-fotos]").classList.add("abierto"); });
  });

  /* «Mi propósito»: al abrir el «Más» de un punto se cierra el que estuviera abierto */
  document.querySelectorAll("[data-acordeon]").forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (!d.open) return;
      document.querySelectorAll("[data-acordeon]").forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* Visor de fotos */
  var galerias = document.querySelectorAll("[data-galeria]");
  if (galerias.length) {
    var visor = document.createElement("div");
    visor.className = "visor";
    visor.setAttribute("role", "dialog");
    visor.setAttribute("aria-modal", "true");
    visor.innerHTML = '<img alt=""><button class="visor__cerrar" aria-label="Close">×</button>' +
      '<button class="visor__ant" aria-label="Previous">‹</button><button class="visor__sig" aria-label="Next">›</button>' +
      '<div class="visor__contador"></div>';
    body.appendChild(visor);
    var img = visor.querySelector("img"), contador = visor.querySelector(".visor__contador");
    var lista = [], actual = 0, ultimoFoco = null;

    function mostrar(i) {
      actual = (i + lista.length) % lista.length;
      var a = lista[actual];
      img.style.opacity = 0;
      var nueva = new Image();
      nueva.onload = function () { img.src = a.href; img.alt = a.querySelector("img").alt; img.style.opacity = 1; };
      nueva.src = a.href;
      contador.textContent = (actual + 1) + " / " + lista.length;
      // precarga la siguiente
      var sig = lista[(actual + 1) % lista.length]; if (sig) (new Image()).src = sig.href;
    }
    function abrir(gal, i) {
      lista = Array.prototype.slice.call(gal.querySelectorAll("a:not([data-copia])"));
      i = i % lista.length;                 // las copias de la tira abren la foto original
      ultimoFoco = document.activeElement;
      visor.classList.add("abierto"); body.style.overflow = "hidden";
      mostrar(i);
      visor.querySelector(".visor__cerrar").focus();
    }
    function cerrar() {
      visor.classList.remove("abierto"); body.style.overflow = ""; img.src = "";
      if (ultimoFoco) ultimoFoco.focus();
    }
    galerias.forEach(function (gal) {
      gal.querySelectorAll("a").forEach(function (a, i) {
        a.addEventListener("click", function (e) { e.preventDefault(); abrir(gal, i); });
      });
    });
    visor.querySelector(".visor__cerrar").onclick = cerrar;
    visor.querySelector(".visor__ant").onclick = function () { mostrar(actual - 1); };
    visor.querySelector(".visor__sig").onclick = function () { mostrar(actual + 1); };
    visor.addEventListener("click", function (e) { if (e.target === visor) cerrar(); });
    document.addEventListener("keydown", function (e) {
      if (!visor.classList.contains("abierto")) return;
      if (e.key === "Escape") cerrar();
      if (e.key === "ArrowLeft") mostrar(actual - 1);
      if (e.key === "ArrowRight") mostrar(actual + 1);
    });
    /* deslizar con el dedo */
    var x0 = null, y0 = null;
    visor.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    visor.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) mostrar(actual + (dx < 0 ? 1 : -1));
      else if (dy > 90) cerrar();
      x0 = null;
    });
  }

  /* Tira de fotos de la portada: avanza sola, se para al tocarla o pasar el ratón y se puede deslizar */
  document.querySelectorAll("[data-tira]").forEach(function (visorTira) {
    var pista = visorTira.firstElementChild;
    var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var pausa = false, reanudar = null, pos = 0, ultimo = null, VEL = 28;   // píxeles por segundo
    function mitad() { return pista.scrollWidth / 2; }
    function parar() { pausa = true; clearTimeout(reanudar); }
    function seguir(ms) { clearTimeout(reanudar); reanudar = setTimeout(function () { pausa = false; pos = visorTira.scrollLeft; }, ms); }
    visorTira.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") parar(); });
    visorTira.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") seguir(300); });
    visorTira.addEventListener("touchstart", parar, { passive: true });
    visorTira.addEventListener("touchend", function () { seguir(2500); }, { passive: true });
    visorTira.addEventListener("focusin", parar);
    visorTira.addEventListener("focusout", function () { seguir(1000); });
    visorTira.addEventListener("scroll", function () {
      var m = mitad();                      // bucle infinito: al pasar la mitad vuelve al principio
      if (visorTira.scrollLeft >= m) { visorTira.scrollLeft -= m; pos = visorTira.scrollLeft; }
      else if (visorTira.scrollLeft <= 0 && pausa) { visorTira.scrollLeft += m; pos = visorTira.scrollLeft; }
    }, { passive: true });
    var visible = true;
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(visorTira);
    function paso(t) {
      if (ultimo !== null && !pausa && visible && !quieto) {
        pos += VEL * Math.min(t - ultimo, 64) / 1000;
        if (pos >= mitad()) pos -= mitad();
        visorTira.scrollLeft = pos;
      }
      ultimo = t; requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);
  });

  /* Encuentra tus fotos: fichas por playa y buscador por texto (playa, pueblo, fecha) sobre las tarjetas de sesión */
  var buscador = document.querySelector("[data-buscador]");
  if (buscador) {
    var campo = buscador.querySelector("[data-buscar]") || document.createElement("input");   // sin galerías públicas no hay buscador
    var fichas = buscador.querySelectorAll("[data-playa]");
    var playaActiva = "";
    // sin acentos ni mayúsculas, y 2/12, 02.12 o 02-12 valen igual para las fechas
    var normal = function (t) { return (t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[\/.\-]+/g, " ").replace(/\s+/g, " "); };
    var esperaCodigo = null;
    function filtrar() {
      var q = normal(campo.value.trim()), alguna = false;
      buscador.querySelectorAll("[data-tarjeta]").forEach(function (t) {
        var ok = (!playaActiva || t.dataset.playaDe === playaActiva) && (!q || normal(t.dataset.texto).indexOf(q) > -1);
        t.hidden = !ok; if (ok) alguna = true;
      });
      buscador.querySelector("[data-nada]").hidden = alguna;
      // si no coincide ninguna galería, puede ser un código: si lo es, abre su galería
      clearTimeout(esperaCodigo);
      var texto = campo.value.trim();
      if (!alguna && texto.replace(/[\s-]/g, "").length >= 6 && window.zabaAbrirCodigo) {
        esperaCodigo = setTimeout(function () { window.zabaAbrirCodigo(texto); }, 450);
      }
    }
    campo.addEventListener("input", filtrar);
    var formBuscar = buscador.querySelector("[data-buscar-form]");
    if (formBuscar) formBuscar.addEventListener("submit", function (e) {
      e.preventDefault();
      if (window.zabaAbrirCodigo && campo.value.trim()) window.zabaAbrirCodigo(campo.value.trim());
    });
    fichas.forEach(function (f) {
      f.addEventListener("click", function () {
        playaActiva = f.dataset.playa;
        fichas.forEach(function (o) { o.setAttribute("aria-pressed", o === f); });
        filtrar();
      });
    });
  }

  /* Galerías con apartados (buceo): pestañas */
  document.querySelectorAll("[data-pestanas]").forEach(function (caja) {
    var botones = caja.querySelectorAll("[data-pestana]");
    if (!botones.length) return;
    function ver(id) {
      botones.forEach(function (b) { b.setAttribute("aria-selected", b.dataset.pestana === id); });
      caja.querySelectorAll("[data-panel]").forEach(function (p) { p.hidden = p.dataset.panel !== id; });
    }
    botones.forEach(function (b) { b.addEventListener("click", function () { ver(b.dataset.pestana); }); });
    ver(botones[0].dataset.pestana);
  });

  /* Tienda: pestañas por categoría, elegir foto (se apunta en el pedido) y pedido por WhatsApp */
  var elige = document.querySelector("[data-elige]");
  var pedido = document.querySelector("[data-pedido]");
  if (elige) {
    var pestanas = elige.querySelectorAll("[data-pestana]");
    function verGrupo(id) {
      pestanas.forEach(function (p) { p.setAttribute("aria-selected", p.dataset.pestana === id); });
      elige.querySelectorAll("[data-grupo]").forEach(function (gr) { gr.hidden = gr.dataset.grupo !== id; });
    }
    if (pestanas.length) {
      pestanas.forEach(function (p) { p.addEventListener("click", function () { verGrupo(p.dataset.pestana); }); });
      verGrupo(pestanas[0].dataset.pestana);
    }
    elige.querySelectorAll("[data-ver-mas]").forEach(function (b) {
      b.addEventListener("click", function () { b.closest("[data-grupo]").classList.add("abierto"); });
    });
    var campoFoto = pedido && pedido.querySelector("[data-foto-elegida]");
    elige.querySelectorAll("[data-codigo-foto]").forEach(function (b) {
      b.addEventListener("click", function () {
        var quitar = b.getAttribute("aria-pressed") === "true";   // tocar otra vez la foto elegida la quita
        elige.querySelectorAll("[data-codigo-foto]").forEach(function (o) { o.setAttribute("aria-pressed", !quitar && o === b); });
        if (campoFoto) {
          campoFoto.value = quitar ? "" : b.dataset.codigoFoto;
          campoFoto.classList.add("recien-elegida");
          setTimeout(function () { campoFoto.classList.remove("recien-elegida"); }, 1600);
        }
      });
    });
    if (campoFoto) {   // si borran o cambian el código a mano, la foto deja de estar marcada
      campoFoto.addEventListener("input", function () {
        elige.querySelectorAll("[data-codigo-foto]").forEach(function (o) {
          o.setAttribute("aria-pressed", o.dataset.codigoFoto === campoFoto.value.trim());
        });
      });
    }
  }
  if (pedido) {
    pedido.addEventListener("submit", function (e) {
      e.preventDefault();
      var lineas = [pedido.dataset.saludo];
      pedido.querySelectorAll("[data-etiqueta]").forEach(function (c) {
        var v = (c.tagName === "SELECT" ? (c.value ? c.options[c.selectedIndex].text : "") : c.value).trim();
        if (v) lineas.push(c.dataset.etiqueta + ": " + v);
      });
      window.open("https://wa.me/" + pedido.dataset.whatsapp + "?text=" + encodeURIComponent(lineas.join("\n")), "_blank", "noopener");
    });
  }

  /* Encuentra tus fotos (página de sesión): el cliente toca las fotos que quiere, el pack se elige solo
     (el más pequeño en el que caben; si no caben en ninguno, la galería completa) y lo pide por WhatsApp */
  var montarSesion = function (sesion) {
    var botones = Array.prototype.slice.call(sesion.querySelectorAll("[data-elegir]"));
    var tamanos = JSON.parse(sesion.dataset.packs || "[1]");
    var packsEl = sesion.querySelectorAll("[data-pack]");
    var estado = sesion.querySelector("[data-estado]"), pedir = sesion.querySelector("[data-pedir]");
    var btnTodas = sesion.querySelector("[data-todas]"), btnNinguna = sesion.querySelector("[data-ninguna]");
    var total = botones.length;
    var elegirPack = function (n) {
      if (!n) return -1;
      var mejor = -1;
      tamanos.forEach(function (t, i) {
        if (t > 0 && t >= n && (mejor < 0 || t < tamanos[mejor])) mejor = i;
      });
      if (mejor < 0) mejor = tamanos.indexOf(0);
      if (mejor < 0) tamanos.forEach(function (t, i) { if (mejor < 0 || t > tamanos[mejor]) mejor = i; });
      return mejor;
    };
    var actualizar = function () {
      var codigos = botones.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })
                           .map(function (b) { return b.dataset.elegir; });
      var n = codigos.length, i = elegirPack(n);
      packsEl.forEach(function (p, k) { p.classList.toggle("activo", k === i); });
      btnNinguna.disabled = n === 0; btnTodas.disabled = n === total;
      sesion.classList.toggle("con-pedido", n > 0);
      if (!n) {
        estado.textContent = estado.dataset.vacio;
        if (pedir) pedir.setAttribute("aria-disabled", "true");
        return;
      }
      var pk = packsEl[i], galeria = tamanos[i] === 0;
      // con la galería completa no se dice cuántas fotos son (nunca se muestra el total)
      var linea = (galeria ? "" : n + " " + estado.dataset.elegidas + " · ") + pk.dataset.nombre + " · " + pk.dataset.precio;
      var caben = galeria ? 0 : tamanos[i] - n;
      if (caben > 0) linea += " — " + sesion.dataset.quedan.replace("{n}", caben);
      estado.textContent = linea;
      if (pedir) {
        var precio = pk.dataset.precio;
        var texto = sesion.dataset.saludo.replace("{pack}", pk.dataset.nombre.toLowerCase()).replace("{precio}", precio) + "\n" +
                    (galeria ? "" : codigos.join("\n") + "\n") + sesion.dataset.pago.replace("{precio}", precio);
        pedir.href = "https://wa.me/" + sesion.dataset.whatsapp + "?text=" + encodeURIComponent(texto);
        pedir.removeAttribute("aria-disabled");
      }
    };
    var marcar = function (b, si) {
      b.setAttribute("aria-pressed", si ? "true" : "false");
      b.closest("li").classList.toggle("elegida", si);
      var e = b.closest("li").querySelector(".foto-venta__estado");
      if (e) e.textContent = si ? e.dataset.si : e.dataset.no;
    };
    botones.forEach(function (b) {
      b.addEventListener("click", function () { marcar(b, b.getAttribute("aria-pressed") !== "true"); actualizar(); });
    });
    btnTodas.addEventListener("click", function () { botones.forEach(function (b) { marcar(b, true); }); actualizar(); });
    btnNinguna.addEventListener("click", function () { botones.forEach(function (b) { marcar(b, false); }); actualizar(); });
    if (pedir) pedir.addEventListener("click", function (e) { if (pedir.getAttribute("aria-disabled")) e.preventDefault(); });
    actualizar();
  };

  /* Galerías con código: las fotos van cifradas en la página y se descifran en el navegador con el código */
  var normalizar = function (c) { return String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); };
  var deB64 = function (t) { var b = atob(t), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  var derivar = function (codigo, sal, iter, bits) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey("raw", enc.encode(normalizar(codigo)), "PBKDF2", false, ["deriveBits"])
      .then(function (k) { return crypto.subtle.deriveBits({ name: "PBKDF2", salt: sal, iterations: iter, hash: "SHA-256" }, k, bits); });
  };
  var aHex = function (buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); };
  var guardarCodigo = function (c) { try { sessionStorage.setItem("zaba-codigo", c); } catch (e) {} };
  var leerCodigo = function () { try { return sessionStorage.getItem("zaba-codigo") || ""; } catch (e) { return ""; } };
  var codigoEnlace = function () { var m = /[?&#](?:codigo|code)=([^&#]+)/i.exec(location.href); return m ? decodeURIComponent(m[1]) : ""; };
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  // Página «Encuentra tus fotos»: el código se escribe sobre la foto de la tarjeta y lleva a su galería
  var formsCodigo = document.querySelectorAll("[data-codigo-galerias]");
  if (formsCodigo.length) {
    var galeriasCodigo = JSON.parse(formsCodigo[0].getAttribute("data-codigo-galerias") || "{}");
    var ir = function (codigo, form) {
      if (!window.crypto || !crypto.subtle) return;
      derivar(codigo, new TextEncoder().encode("zaba-encuentra"), 150000, 256).then(function (bits) {
        var destino = galeriasCodigo[aHex(bits).slice(0, 24)];
        if (destino) { guardarCodigo(codigo); location.href = destino; }
        else if (form) { var er = form.querySelector("[data-codigo-error]"); er.textContent = form.dataset.error; er.hidden = false; }
      });
    };
    window.zabaAbrirCodigo = function (codigo) { ir(codigo, null); };   // el buscador también abre una galería por su código
    Array.prototype.forEach.call(formsCodigo, function (f) {
      f.addEventListener("submit", function (e) { e.preventDefault(); f.querySelector("[data-codigo-error]").hidden = true; ir(f.codigo.value, f); });
    });
    // en móvil (sin ratón) la tarjeta se abre al tocarla
    document.querySelectorAll("[data-tarjeta-codigo]").forEach(function (t) {
      t.addEventListener("click", function () {
        if (t.classList.contains("abierta")) return;
        t.classList.add("abierta");
        var c = t.querySelector(".codigo__campo"); if (c) c.focus();
      });
      t.addEventListener("focusout", function () {
        setTimeout(function () { if (!t.contains(document.activeElement)) t.classList.remove("abierta"); }, 0);
      });
    });
    var deEnlace = codigoEnlace();
    if (deEnlace) ir(deEnlace, null);
  }

  // Página de una galería con código
  var sesion = document.querySelector("[data-sesion]");
  if (sesion && sesion.hasAttribute("data-cifrada")) {
    var formG = sesion.querySelector("[data-abrir-galeria]");
    var errorG = sesion.querySelector("[data-codigo-error]");
    var paquete = JSON.parse(sesion.querySelector("[data-galeria]").textContent);
    var abrir = function (codigo, silencioso) {
      if (!window.crypto || !crypto.subtle) return;
      derivar(codigo, deB64(paquete.sal), paquete.iter, 256)
        .then(function (bits) { return crypto.subtle.importKey("raw", bits, "AES-GCM", false, ["decrypt"]); })
        .then(function (llave) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(paquete.iv) }, llave, deB64(paquete.datos)); })
        .then(function (plano) {
          var d = JSON.parse(new TextDecoder().decode(plano));
          guardarCodigo(codigo);
          sesion.querySelector("[data-titulo]").textContent = d.nombre + " · " + d.dia_mes;
          sesion.querySelector("[data-datos]").textContent = (d.lugar ? d.lugar + " · " : "") + d.fecha_corta;
          sesion.dataset.saludo = sesion.dataset.saludo.replace("{playa}", d.nombre).replace("{fecha}", d.fecha_corta);
          sesion.querySelector("[data-fotos]").innerHTML = d.fotos.map(function (f, i) {
            return '<li class="foto-venta" data-codigo="' + esc(f.codigo) + '">' +
              '<button type="button" class="foto-venta__elegir" data-elegir="' + esc(f.codigo) + '" aria-pressed="false" aria-label="' + esc(sesion.dataset.txtElegir + " " + f.codigo) + '">' +
              '<img src="' + f.src + '" width="' + (+f.ancho) + '" height="' + (+f.alto) + '" decoding="async" alt="' + esc(d.nombre + " — " + f.codigo) + '">' +
              '<span class="foto-venta__marca" aria-hidden="true">✓</span></button>' +
              '<div class="foto-venta__pie"><span class="foto-venta__codigo">' + esc(f.codigo) + '</span>' +
              '<span class="foto-venta__estado" data-si="' + esc(sesion.dataset.txtElegida) + '" data-no="' + esc(sesion.dataset.txtElegir) + '">' + esc(sesion.dataset.txtElegir) + '</span></div></li>';
          }).join("");
          formG.hidden = true;
          sesion.classList.remove("sesion-pagina--cerrada");
          sesion.querySelector("[data-contenido]").hidden = false;
          sesion.querySelector("[data-barra]").hidden = false;
          montarSesion(sesion);
        })
        .catch(function () { if (!silencioso) { errorG.textContent = sesion.dataset.error; errorG.hidden = false; } });
    };
    formG.addEventListener("submit", function (e) { e.preventDefault(); errorG.hidden = true; abrir(formG.codigo.value, false); });
    var previo = codigoEnlace() || leerCodigo();
    if (previo) { formG.codigo.value = previo; abrir(previo, true); }
  } else if (sesion) {
    montarSesion(sesion);
  }

  /* Icono de correo: la dirección va codificada (base64 al revés) para que no la lean los robots */
  document.querySelectorAll("[data-correo]").forEach(function (a) {
    try { a.href = "mailto:" + atob(a.dataset.correo.split("").reverse().join("")); } catch (err) {}
  });

  /* Formulario de contacto */
  var form = document.querySelector("[data-formulario]");
  if (form) {
    var param = new URLSearchParams(location.search).get("s");
    var sel = form.querySelector("[data-servicio]");
    if (param && sel && !sel.value) {
      try { var asuntos = JSON.parse(sel.dataset.asuntos || "{}"); if (asuntos[param]) sel.value = asuntos[param]; } catch (err) {}
    }
    var estado = form.querySelector(".formulario__estado");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var clave = form.dataset.clave, datos = new FormData(form);
      if (clave) {
        datos.append("access_key", clave);
        var btn = form.querySelector("button"); btn.disabled = true;
        fetch("https://api.web3forms.com/submit", { method: "POST", body: datos })
          .then(function (r) { return r.json(); })
          .then(function (r) { if (!r.success) throw 0; estado.textContent = form.dataset.gracias; form.reset(); })
          .catch(function () { estado.textContent = form.dataset.error; })
          .finally(function () { btn.disabled = false; });
      } else {
        // Sin clave: abre el correo del visitante con el mensaje ya escrito
        var interes = sel ? sel.value.trim() : "";
        var nombre = [datos.get("name"), datos.get("surname")].filter(Boolean).join(" ");
        var texto = datos.get("message") + "\n\n— " + nombre;
        var destino = form.dataset.destino ? atob(form.dataset.destino.split("").reverse().join("")) : "";
        location.href = "mailto:" + destino + "?subject=" + encodeURIComponent(datos.get("subject") + (interes ? " · " + interes : "")) +
          "&body=" + encodeURIComponent(texto);
      }
    });
  }

  // Viajes: al tocar un viaje o al llegar a él con el scroll, se resalta su zona en el mapa
  var mapa = document.querySelector("[data-mapa]");
  if (mapa) {
    var viajes = document.querySelectorAll("[data-viaje]");
    var activar = function (id) {
      mapa.setAttribute("data-activo", id);
      mapa.querySelectorAll("[data-viajes]").forEach(function (e) {
        e.classList.toggle("activo", (" " + e.getAttribute("data-viajes") + " ").indexOf(" " + id + " ") > -1);
      });
      viajes.forEach(function (v) { v.classList.toggle("activo", v.getAttribute("data-viaje") === id); });
    };
    viajes.forEach(function (v) {
      var id = v.getAttribute("data-viaje");
      v.addEventListener("mouseenter", function () { activar(id); });
      v.addEventListener("click", function () { activar(id); });
      v.addEventListener("focusin", function () { activar(id); });
    });
    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) activar(e.target.getAttribute("data-viaje")); });
      }, { rootMargin: "-55% 0px -40% 0px" });
      viajes.forEach(function (v) { obs.observe(v); });
    }
  }
})();

// Apúntate (/sign-up/): el formulario abre WhatsApp con los datos en el orden de las columnas
// de la hoja de clientes (Escuela, Cliente, Idioma, Días de surf, Teléfono, Email, permisos,
// tutor y pago preferido). Las etiquetas van en español: el mensaje es para Rosa.
(function () {
  var f = document.querySelector("[data-apuntate]");
  if (!f) return;
  // Menor de 18: aparece «menos de 14» y el nombre del tutor (obligatorio con menos de 14)
  var menor = f.querySelector("[data-menor]"), tutor = f.querySelector("[data-tutor]"), menor14 = f.querySelector("[data-menor14]");
  function tutorObligatorio() { tutor.querySelector("input[name=tutor]").required = menor.checked && menor14.checked; }
  menor.addEventListener("change", function () { tutor.hidden = !menor.checked; if (!menor.checked) menor14.checked = false; tutorObligatorio(); });
  menor14.addEventListener("change", tutorObligatorio);
  // Primera pregunta, el idioma: si tiene versión de la web, la página pasa a ese idioma (?idioma= lo deja elegido)
  var idioma = f.elements.idioma, CODIGO = {"Inglés": "en", "Español": "es", "Francés": "fr", "Alemán": "de"};
  var elegido = new URLSearchParams(location.search).get("idioma");
  // ¿Cuántos sois?: sin contestar, no sale ningún precio; 1 → individuales; 2 → Pack amigos; 3 o 4 → Pack grupo.
  // ?personas= la deja elegida (al cambiar de idioma)
  var personas = f.elements.personas, param = new URLSearchParams(location.search);
  if (param.get("personas") && [].some.call(personas.options, function (o) { return o.value === param.get("personas"); })) personas.value = param.get("personas");
  function verPersonas() {
    var n = parseInt(personas.value, 10);
    var tipo = n ? (n > 1 ? "grupo" : "individual") : "";
    f.querySelector("[data-opciones]").hidden = !n;
    f.querySelector("[data-antes]").hidden = !!n;
    f.querySelector('input[name=interes][value="Se lo piensa"]').required = n < 5;   // obligatorio elegir una; con 5 o más no hay packs entre los que elegir
    [].forEach.call(f.querySelectorAll("[data-solo]"), function (b) { b.hidden = b.getAttribute("data-solo") !== tipo; });
    [].forEach.call(f.querySelectorAll("[data-para]"), function (r) {
      r.closest("label").hidden = !!n && r.getAttribute("data-para").split(" ").indexOf(String(n)) < 0;
    });
    // total del grupo según cuántos son (el primero si no lo han dicho)
    [].forEach.call(f.querySelectorAll(".precio-tarjeta__detalle"), function (d) {
      var t = d.querySelectorAll("[data-total]"), hay = d.querySelector('[data-total="' + n + '"]') || t[0];
      [].forEach.call(t, function (x) { x.hidden = x !== hay; });
    });
    [].forEach.call(f.querySelectorAll("[data-packs-grupo]"), function (b) { b.hidden = n >= 5; });
    var gg = f.querySelector("[data-grupo-grande]");
    if (gg) gg.hidden = !(n >= 5);
    // un solo campo para el nombre: con 2 o más pide los de todo el grupo
    var nom = f.elements.nombre;
    f.querySelector("[data-nombre-uno]").hidden = n > 1;
    f.querySelector("[data-nombre-grupo]").hidden = !(n > 1);
    nom.placeholder = n > 1 ? nom.dataset.ejemplo : "";
    nom.setAttribute("autocomplete", n > 1 ? "off" : "name");
    // una opción que ya no se ve no se queda elegida
    [].forEach.call(f.querySelectorAll("input[name=interes]:checked"), function (r) {
      if (r.closest("[hidden]")) { r.checked = false; r.dispatchEvent(new Event("change", { bubbles: true })); }
    });
  }
  personas.addEventListener("change", verPersonas);
  // Sin haber dicho cuántos son, el apartado de opciones sube a esa pregunta y la marca en rojo
  f.querySelector("[data-antes]").addEventListener("click", function () {
    var l = personas.closest("label");
    l.classList.add("falta");
    l.scrollIntoView({ behavior: "smooth", block: "center" });
    personas.focus({ preventScroll: true });
  });
  personas.addEventListener("change", function () { if (personas.value) personas.closest("label").classList.remove("falta"); });
  verPersonas();
  if (elegido && [].some.call(idioma.options, function (o) { return o.value === elegido; })) idioma.value = elegido;
  // Si el idioma elegido (también uno que el navegador recuerda al volver atrás) tiene su versión, la página pasa a ella
  function irAlIdioma() {
    var c = CODIGO[idioma.value], destino = c && idioma.getAttribute("data-url-" + c);
    if (c && c !== document.documentElement.lang && destino) location.href = destino + "?idioma=" + encodeURIComponent(idioma.value) + (personas.value ? "&personas=" + personas.value : "");
  }
  idioma.addEventListener("change", irAlIdioma);
  window.addEventListener("pageshow", irAlIdioma);
  // Prefijo del móvil → bandera al lado
  var PREFIJOS = {"34":"ES","44":"GB","353":"IE","61":"AU","64":"NZ","1":"US","49":"DE","43":"AT","33":"FR","39":"IT","351":"PT","55":"BR",
    "52":"MX","54":"AR","56":"CL","57":"CO","58":"VE","51":"PE","598":"UY","41":"CH","32":"BE","352":"LU","31":"NL","45":"DK","46":"SE",
    "47":"NO","358":"FI","48":"PL","420":"CZ","7":"RU","27":"ZA","972":"IL"};
  var tel = f.elements.telefono, bandera = f.querySelector("[data-bandera]");
  tel.addEventListener("input", function () {
    var n = tel.value.replace(/[^\d+]/g, ""), p = null;
    if (n.indexOf("00") === 0) n = "+" + n.slice(2);
    if (n.charAt(0) === "+") for (var i = 4; i > 0 && !p; i--) p = PREFIJOS[n.slice(1, 1 + i)] || null;
    bandera.textContent = p ? String.fromCodePoint.apply(null, p.split("").map(function (c) { return 127397 + c.charCodeAt(0); })) : "";
  });
  // Prefijo según el idioma elegido (se puede cambiar): solo si el teléfono está vacío o solo tiene un prefijo
  var PREFIJO_IDIOMA = {"Español": "+34", "Inglés": "+44", "Francés": "+33", "Alemán": "+49", "Italiano": "+39", "Portugués": "+351"};
  function ponerPrefijo() {
    var p = PREFIJO_IDIOMA[idioma.value];
    if (p && /^\s*(\+\d{0,4})?\s*$/.test(tel.value)) { tel.value = p + " "; tel.dispatchEvent(new Event("input")); }
  }
  ponerPrefijo();
  idioma.addEventListener("change", ponerPrefijo);
  // Días de surf: calendario de dos meses (lunes primero); cada toque elige o quita un día. Se guardan en «dias» como «28/12, 30/12, 31/12»
  var cajaDias = f.querySelector("[data-dias]");
  if (cajaDias) {
    var campoDias = f.elements.dias, rejilla = cajaDias.querySelector("[data-calendario]"), listaDias = cajaDias.querySelector("[data-dias-lista]");
    var lang = document.documentElement.lang || "en", hoy = new Date(), elegidos = {};
    var mesVisto = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    var nombreMes = new Intl.DateTimeFormat(lang, { month: "long", year: "numeric" });
    var nombreDia = new Intl.DateTimeFormat(lang, { weekday: "narrow" });
    var clave = function (d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
    var corto = function (k) { var p = k.split("-"); return p[2] + "/" + p[1]; };
    function guardar() {
      var dias = Object.keys(elegidos).sort();
      campoDias.value = dias.map(corto).join(", ");
      listaDias.textContent = dias.length ? cajaDias.dataset.elegidos + " " + campoDias.value : cajaDias.dataset.ninguno;
      f.dispatchEvent(new Event("change"));
    }
    function mes(inicio) {
      var m = document.createElement("div"); m.className = "calendario__mes";
      var t = document.createElement("p"); t.className = "calendario__titulo"; var nm = nombreMes.format(inicio); t.textContent = nm.charAt(0).toUpperCase() + nm.slice(1); m.appendChild(t);
      var g = document.createElement("div"); g.className = "calendario__dias";
      for (var i = 0; i < 7; i++) {   // cabecera L M X J V S D
        var c = document.createElement("span"); c.className = "calendario__sem"; c.setAttribute("aria-hidden", "true");
        c.textContent = nombreDia.format(new Date(2024, 0, 1 + i)); g.appendChild(c);
      }
      for (var h = (inicio.getDay() + 6) % 7; h > 0; h--) g.appendChild(document.createElement("span"));
      var ultimo = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0).getDate();
      for (var n = 1; n <= ultimo; n++) {
        var d = new Date(inicio.getFullYear(), inicio.getMonth(), n), k = clave(d);
        var b = document.createElement("button"); b.type = "button"; b.className = "calendario__dia"; b.textContent = n;
        b.setAttribute("data-dia", k); b.setAttribute("aria-pressed", elegidos[k] ? "true" : "false");
        b.setAttribute("aria-label", d.toLocaleDateString(lang, { weekday: "long", day: "numeric", month: "long" }));
        if (k === clave(hoy)) b.classList.add("calendario__dia--hoy");
        if (k < clave(hoy)) b.disabled = true;   // un día que ya ha pasado no se puede elegir
        g.appendChild(b);
      }
      m.appendChild(g); return m;
    }
    function dibujar() {
      rejilla.innerHTML = "";
      var nav = document.createElement("div"); nav.className = "calendario__nav";
      [["‹", -1], ["›", 1]].forEach(function (x) {
        var b = document.createElement("button"); b.type = "button"; b.className = "calendario__flecha"; b.textContent = x[0];
        b.setAttribute("aria-label", x[1] < 0 ? "−1" : "+1"); b.setAttribute("data-mover", x[1]); nav.appendChild(b);
        if (x[1] < 0) b.disabled = mesVisto <= new Date(hoy.getFullYear(), hoy.getMonth(), 1);   // ni volver a meses pasados
      });
      rejilla.appendChild(nav);
      var meses = document.createElement("div"); meses.className = "calendario__meses";
      meses.appendChild(mes(mesVisto));
      meses.appendChild(mes(new Date(mesVisto.getFullYear(), mesVisto.getMonth() + 1, 1)));
      rejilla.appendChild(meses);
    }
    // Página abierta desde otro día: se quitan los días que ya han pasado y se vuelve a dibujar
    function alDia() {
      if (clave(new Date()) === clave(hoy)) return;
      hoy = new Date();
      Object.keys(elegidos).forEach(function (k) { if (k < clave(hoy)) delete elegidos[k]; });
      var mesHoy = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      if (mesVisto < mesHoy) mesVisto = mesHoy;
      dibujar(); guardar();
    }
    document.addEventListener("visibilitychange", alDia);
    window.addEventListener("pageshow", alDia);
    f.addEventListener("submit", alDia);   // antes de comprobar lo que falta
    rejilla.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b || b.disabled) return;
      if (b.hasAttribute("data-mover")) { mesVisto = new Date(mesVisto.getFullYear(), mesVisto.getMonth() + parseInt(b.getAttribute("data-mover"), 10), 1); dibujar(); return; }
      var k = b.getAttribute("data-dia");
      if (elegidos[k]) delete elegidos[k]; else elegidos[k] = true;
      b.setAttribute("aria-pressed", elegidos[k] ? "true" : "false");
      guardar();
    });
    dibujar(); guardar();
  }
  // «Me lo pienso» o un pack sin reserva (data-sin-efectivo): pagan después de ver la galería, que llega 24-48 h después
  // del último día, y puede que ya se hayan ido, así que no se puede pagar en efectivo
  var pago = f.elements.pago, avisoPago = f.querySelector("[data-aviso-efectivo]");
  var efectivo = pago && pago.querySelector('option[value="Efectivo"]');
  function verPago() {
    var despues = !!f.querySelector("input[name=interes][data-sin-efectivo]:checked");
    if (efectivo) { efectivo.disabled = despues; efectivo.hidden = despues; if (despues && pago.value === "Efectivo") pago.value = ""; }
    if (avisoPago) avisoPago.hidden = !despues;
  }
  [].forEach.call(f.querySelectorAll("input[name=interes]"), function (r) { r.addEventListener("change", verPago); });
  verPago();
  function si(n) { return f.elements[n].checked ? "Sí" : "No"; }
  // Si falta algo obligatorio: se marca en rojo, se dice qué falta y se va al primero
  var aviso = f.querySelector("[data-falta-aviso]");
  function caja(campo) { return campo.closest(campo.type === "radio" ? "[data-campo]" : "label, [data-campo]"); }
  function etiqueta(campo) {
    var l = caja(campo);
    if (!l) return campo.name;
    var e = l.querySelector(".apuntate__etq");
    if (!e) return l.firstChild.textContent.trim();
    return [].filter.call(e.childNodes, function (x) { return !x.hidden; }).map(function (x) { return x.textContent; }).join("").replace("*", "").trim();
  }
  function vacio(campo) {
    if (campo.name === "telefono") return campo.value.replace(/\D/g, "").length < 8;   // el prefijo solo no vale
    if (campo.type === "radio") return !f.querySelector("input[name=" + campo.name + "]:checked");
    return !campo.value.trim();
  }
  function faltan() {
    return [].filter.call(f.querySelectorAll("[required]"), function (c) { return !c.closest("[hidden]") && vacio(c); });
  }
  function marcar(lista) {
    [].forEach.call(f.querySelectorAll(".falta"), function (l) { l.classList.remove("falta"); });
    lista.forEach(function (c) { var l = caja(c); if (l) l.classList.add("falta"); });
    aviso.hidden = !lista.length;
    aviso.textContent = lista.length ? f.dataset.falta + " " + lista.map(etiqueta).join(" · ") : "";
  }
  f.addEventListener("input", function () { if (!aviso.hidden) marcar(faltan()); });
  f.addEventListener("change", function () { if (!aviso.hidden) marcar(faltan()); });
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var lista = faltan();
    marcar(lista);
    if (lista.length) { var ir = (lista[0].type === "hidden" || lista[0].type === "radio") ? lista[0].closest("[data-campo]") : lista[0]; ir.scrollIntoView({ behavior: "smooth", block: "center" }); if (ir === lista[0]) lista[0].focus({ preventScroll: true }); return; }
    var v = function (n) { return f.elements[n].value.trim(); };
    // Saludo y última línea en el idioma elegido en el formulario (no en el de la página); otros idiomas, en inglés
    var ci = CODIGO[v("idioma")] || (v("idioma") ? "en" : document.documentElement.lang);
    var saludo = f.getAttribute("data-saludo-" + ci) || f.dataset.saludo, lineaFoto = f.getAttribute("data-foto-" + ci) || f.dataset.foto;
    var grupo = parseInt(v("personas"), 10) > 1;
    var lineas = [saludo, "",
      "Escuela / lugar: " + f.dataset.escuela,
      "Cliente: " + (grupo ? v("nombre").split(/\s*[,;\/+&\n]\s*|\s+(?:y|e|and|et|und)\s+/i)[0] : v("nombre")),   // en grupo, el primero (quien rellena)
      "Idioma: " + v("idioma"),
      "Días de surf: " + v("dias"),
      "Teléfono: " + v("telefono"),
      "Email: " + v("email"),
      "Permiso galería: Sí",
      "Permiso escuela: " + si("permiso_escuela"),
      "Permiso portafolio: " + si("permiso_portafolio")];
    lineas.push("Tutor (si es menor): " + (menor.checked ? (v("tutor") ? v("tutor") + " · " : "") + (menor14.checked ? "menor de 14" : "14-17 años") : ""));
    lineas.push("Pago preferido: " + v("pago"));
    var interes = f.querySelector("input[name=interes]:checked");
    lineas.push("Interés: " + (interes ? interes.value : ""));
    if (grupo) lineas.push("Participantes: " + v("nombre"));
    lineas.push("Personas: " + v("personas"));
    lineas.push("", lineaFoto);
    // WhatsApp en otra pestaña; si el móvil la bloquea, en esta misma
    var enlace = "https://wa.me/" + f.dataset.whatsapp + "?text=" + encodeURIComponent(lineas.join("\n"));
    var ventana = null;
    try { ventana = window.open(enlace, "_blank"); } catch (err) {}
    if (ventana) { try { ventana.opener = null; } catch (err) {} } else { location.href = enlace; }
    f.querySelector(".formulario__estado").textContent = f.dataset.gracias;
  });
})();
