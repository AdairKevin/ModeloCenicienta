/* Los datos vienen de contenido.json (los carga motor.js en window.INVITACION) */
const DATOS = window.INVITACION;
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Cuenta regresiva: la fecha se cambia en evento.inicio */
const inicio = new Date(DATOS.evento.inicio);
const ids = ["dias", "horas", "minutos", "segundos"];
if (document.getElementById("dias")) {
  const contar = () => {
    const d = Math.max(0, inicio.getTime() - Date.now());
    [Math.floor(d / 86400000), Math.floor((d % 86400000) / 3600000), Math.floor((d % 3600000) / 60000), Math.floor((d % 60000) / 1000)]
      .forEach((v, i) => (document.getElementById(ids[i]).textContent = v));
    if (d === 0) clearInterval(reloj);
  };
  const reloj = setInterval(contar, 1000);
  contar();
}

/* Música: botón de la sección y botón flotante */
const music = document.getElementById("music");
if (music) {
  const seccion = document.getElementById("seccionMusica");
  const boton = document.getElementById("playPauseBtn");
  const flotante = document.getElementById("musicFloat");
  const alternar = () => (music.paused ? music.play() : music.pause());
  music.volume = 0.55;
  boton.addEventListener("click", alternar);
  flotante.addEventListener("click", alternar);
  const cambiar = (sonando) => {
    seccion.classList.toggle("sonando", sonando);
    flotante.classList.toggle("sonando", sonando);
    boton.setAttribute("aria-pressed", sonando);
  };
  music.addEventListener("play", () => cambiar(true));
  music.addEventListener("pause", () => cambiar(false));
  music.addEventListener("timeupdate", () => {
    document.getElementById("progressBar").style.width = (music.currentTime / music.duration) * 100 + "%";
  });
  new IntersectionObserver(([e]) => flotante.classList.toggle("visible", !e.isIntersecting)).observe(seccion);
}

/* Apertura: las agujas llegan a las doce, suenan las campanadas y se cruza el reloj */
document.getElementById("abrirReloj").addEventListener(
  "click",
  () => {
    const reloj = document.getElementById("abrirReloj");
    const pausa = quieto ? 0 : 1;
    reloj.classList.add("medianoche");
    if (music) music.play().catch(() => {});
    setTimeout(() => reloj.classList.add("cruzar"), 3000 * pausa);
    setTimeout(() => {
      document.getElementById("invitationContent").classList.remove("hidden");
      const apertura = document.getElementById("apertura");
      apertura.classList.add("fuera");
      setTimeout(() => apertura.remove(), 1500); // el reloj agrandado ensancharía la página en el celular
      window.scrollTo(0, 0);
      for (let i = 0; i < 30; i++) setTimeout(destello, i * 60);
    }, 3300 * pausa + 50);
  },
  { once: true }
);

/* Destellos plateados que caen despacio */
const capa = document.getElementById("destellos");
function destello() {
  if (quieto) return;
  const d = document.createElement("span");
  d.className = "destello";
  d.style.left = Math.random() * 100 + "vw";
  d.style.setProperty("--t", 2 + Math.random() * 3 + "px");
  d.style.setProperty("--dx", (Math.random() - 0.5) * 80 + "px");
  d.style.setProperty("--d", 6 + Math.random() * 6 + "s");
  capa.appendChild(d);
  d.addEventListener("animationend", () => d.remove());
}
if (!quieto) setInterval(destello, 900);

/* Cada sección aparece al bajar */
const vigia = new IntersectionObserver(
  (entradas) => entradas.forEach((e) => e.isIntersecting && (e.target.classList.add("visible"), vigia.unobserve(e.target))),
  { threshold: 0.12 }
);
document.querySelectorAll(".revelar").forEach((el) => vigia.observe(el));

/* Calendario del mes del evento y botones de Google y .ics */
const calendario = document.getElementById("calendario");
if (calendario) {
  const fin = new Date(inicio.getTime() + (DATOS.evento.duracionHoras || 6) * 3600000);
  const primerDia = new Date(inicio.getFullYear(), inicio.getMonth(), 1).getDay();
  const diasMes = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0).getDate();
  let celdas = ["D", "L", "M", "M", "J", "V", "S"].map((d) => `<span class="cal-dia-semana">${d}</span>`).join("");
  celdas += "<span></span>".repeat(primerDia);
  for (let d = 1; d <= diasMes; d++) celdas += `<span${d === inicio.getDate() ? ' class="cal-evento"' : ""}>${d}</span>`;
  const mes = inicio.toLocaleDateString("es-MX", { month: "long", year: "numeric" });
  calendario.innerHTML = `<div class="cal-mes">${mes}</div><div class="cal-grid">${celdas}</div>`;

  const pad = (n) => String(n).padStart(2, "0");
  const fmt = (f) => f.getFullYear() + pad(f.getMonth() + 1) + pad(f.getDate()) + "T" + pad(f.getHours()) + pad(f.getMinutes()) + "00";
  const { tituloCalendario: titulo, lugarCalendario: lugar } = DATOS.evento;
  document.getElementById("btnGoogleCal").href =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    `&text=${encodeURIComponent(titulo)}&dates=${fmt(inicio)}/${fmt(fin)}&location=${encodeURIComponent(lugar)}`;
  const limpio = (t) => t.replace(/[\\;,]/g, "\\$&");
  document.getElementById("btnIcs").addEventListener("click", () => {
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mirai//Invitacion//ES", "BEGIN:VEVENT",
      `UID:${Date.now()}@mirai`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`,
      `DTSTART:${fmt(inicio)}`, `DTEND:${fmt(fin)}`, `SUMMARY:${limpio(titulo)}`, `LOCATION:${limpio(lugar)}`,
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${limpio(titulo)}`, "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "evento.ics";
    a.click();
  });
}

/* Galería: una foto se funde en la siguiente cada 4 s */
const galeria = document.getElementById("galeria");
if (galeria && galeria.children.length) {
  const fotos = [...galeria.children];
  let actual = 0;
  fotos[0].classList.add("activa");
  if (fotos.length > 1)
    setInterval(() => {
      fotos[actual].classList.remove("activa");
      actual = (actual + 1) % fotos.length;
      fotos[actual].classList.add("activa");
    }, 4000);
}

/* Confirmación por WhatsApp: el número va en confirmacion.whatsapp (ej. 5215512345678) */
document.querySelectorAll(".rsvp-form").forEach((form) => {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const { whatsapp, mensajeWhatsapp: t } = DATOS.confirmacion;
    const datos = new FormData(form);
    let texto = `${t.saludo}\n${t.nombre}: ${datos.get("nombre").trim()}\n${t.asistentes}: ${datos.get("personas")}`;
    const mensaje = (datos.get("mensaje") || "").trim();
    if (mensaje) texto += `\n${t.mensaje}: ${mensaje}`;
    window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(texto)}`, "_blank");
  });
});
