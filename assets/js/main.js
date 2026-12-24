/* Los datos vienen de contenido.json (los carga motor.js en window.INVITACION) */
const DATOS = window.INVITACION;
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const music = document.getElementById("music");

/* 1. Estuche: se desata el listón, se levanta la tapa y aparece la portada */
document.getElementById("abrir").addEventListener(
  "click",
  () => {
    const estuche = document.getElementById("estuche");
    estuche.classList.add("abierto");
    document.body.classList.remove("cerrado");
    document.body.classList.add("listo");
    if (music) music.play().catch(() => {});
    setTimeout(() => estuche.remove(), quieto ? 400 : 1600);
  },
  { once: true }
);

/* Cuenta regresiva: la fecha se cambia en evento.inicio */
const inicio = new Date(DATOS.evento.inicio);
if (document.getElementById("dias")) {
  const ids = ["dias", "horas", "minutos", "segundos"];
  const contar = () => {
    const d = Math.max(0, inicio - Date.now());
    [Math.floor(d / 864e5), Math.floor((d % 864e5) / 36e5), Math.floor((d % 36e5) / 6e4), Math.floor((d % 6e4) / 1e3)].forEach(
      (v, i) => (document.getElementById(ids[i]).textContent = i ? String(v).padStart(2, "0") : v)
    );
    if (!d) clearInterval(reloj);
  };
  const reloj = setInterval(contar, 1000);
  contar();
}

/* Música: el sello de la obertura y el botón flotante */
if (music) {
  const seccion = document.getElementById("seccionMusica");
  const boton = document.getElementById("playPauseBtn");
  const flotante = document.getElementById("musicFloat");
  const barra = document.getElementById("progressBar");
  const alternar = () => (music.paused ? music.play().catch(() => {}) : music.pause());
  music.volume = 0.6;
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
    if (music.duration) barra.style.transform = `scaleX(${music.currentTime / music.duration})`;
  });
  new IntersectionObserver(([e]) => flotante.classList.toggle("visible", !e.isIntersecting && !document.body.classList.contains("cerrado"))).observe(seccion);
}

/* Cada parte del programa aparece al llegar a ella */
const vigia = new IntersectionObserver(
  (entradas) => entradas.forEach((e) => e.isIntersecting && (e.target.classList.add("visible"), vigia.unobserve(e.target))),
  { threshold: 0.15 }
);
document.querySelectorAll(".bloque").forEach((el) => vigia.observe(el));

/* Calendario del mes, con el día encerrado a pluma, y botones de Google y .ics */
const calendario = document.getElementById("calendario");
if (calendario) {
  const fin = new Date(inicio.getTime() + (DATOS.evento.duracionHoras || 6) * 36e5);
  const primerDia = new Date(inicio.getFullYear(), inicio.getMonth(), 1).getDay();
  const diasMes = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0).getDate();
  const circulo = '<svg class="cal-circulo" viewBox="0 0 46 40" aria-hidden="true"><path d="M30 5C18 1 4 8 4 20s12 17 22 16 17-8 16-17C41 10 33 4 22 6" /></svg>';
  let celdas = ["D", "L", "M", "M", "J", "V", "S"].map((d) => `<span class="cal-dia-semana">${d}</span>`).join("");
  celdas += "<span></span>".repeat(primerDia);
  for (let d = 1; d <= diasMes; d++) celdas += d === inicio.getDate() ? `<span class="cal-evento">${d}${circulo}</span>` : `<span>${d}</span>`;
  const mes = inicio.toLocaleDateString("es-MX", { month: "long" });
  calendario.innerHTML = `<div class="cal-mes"><span>${mes}</span><span>${inicio.getFullYear()}</span></div><div class="cal-grid">${celdas}</div>`;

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

/* Ensayo fotográfico: cada foto pasa de una tinta a color al tocarla */
document.querySelectorAll(".ensayo-foto").forEach((foto) =>
  foto.addEventListener("click", () => foto.setAttribute("aria-pressed", foto.getAttribute("aria-pressed") !== "true"))
);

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
