{
  // Demos de Servicios. Las tres comparten las mismas citas: lo que se agenda en la página o con el bot llega al sistema.
  // Todo es de ejemplo: no se envía ni se guarda nada.
  const $ = (id) => document.getElementById(id);
  const services = [
    ["Consulta", "Revisión general"],
    ["Vacunas", "Cartilla al día"],
    ["Estética", "Baño y corte"],
  ];
  const states = ["Nuevas", "En atención", "Listas"];
  const actions = ["Atender", "Terminar"];
  const start = () => ({
    free: ["10:00", "12:30", "16:00", "17:00", "18:30"],
    dates: [
      { id: 1, pet: "Toby", what: "Estética", time: "11:00", from: "Página", state: 0 },
      { id: 2, pet: "Kira", what: "Consulta", time: "9:30", from: "Bot", state: 1 },
      { id: 3, pet: "Milo", what: "Vacunas", time: "9:00", from: "Página", state: 2 },
    ],
  });
  let data = start(),
    fresh = 0,
    tab = "citas",
    what = 0,
    time = "",
    chat = 0,
    playing = false; // true mientras las demos avanzan solas

  const el = (tag, cls, ...kids) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.append(...kids);
    return e;
  };
  const btn = (text, cls, f) => {
    const b = el("button", cls, text);
    b.type = "button";
    b.onclick = f;
    return b;
  };
  // Cuando avanzan solas no se mueve el foco ni se avisa al lector de pantalla: interrumpiría a quien navega
  const focus = (e) => playing || e?.focus({ preventScroll: true });
  const notice = (t) => playing || ($("d-aviso").textContent = t);
  const calm = matchMedia("(prefers-reduced-motion:reduce)");
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

  const book = (service, hour, from) => {
    fresh = data.dates.length + 1;
    data.free = data.free.filter((h) => h !== hour);
    data.dates.push({ id: fresh, pet: "Tu mascota", what: service, time: hour, from, state: 0 });
    tab = "citas";
    system();
    form();
    notice(`Nueva cita en el sistema: ${service}, ${hour}.`);
  };
  const toSystem = () => {
    tab = "citas";
    system();
    $("demo-sistema").scrollIntoView({ block: "center" });
    focus($("demo-sistema"));
  };

  /* ===== Página ===== */
  const page = $("demo-pagina");
  const go = (name) => {
    for (const v of page.querySelectorAll("[data-view]")) v.hidden = v.dataset.view !== name;
    for (const b of page.querySelectorAll(".tabs button")) b.setAttribute("aria-pressed", b.dataset.go === name);
    focus(page.querySelector(`[data-view="${name}"] h4`));
  };
  const chips = (box, list, on, pick) => {
    box.replaceChildren(
      ...list.map((t, n) => {
        const b = btn(t, "", () => {
          pick(t, n);
          form();
          focus(box.children[n]);
        });
        b.setAttribute("aria-pressed", t === on);
        return b;
      }),
    );
  };
  const form = () => {
    if (!data.free.includes(time)) time = data.free[0] || "";
    chips($("d-serv"), services.map((s) => s[0]), services[what][0], (_, n) => (what = n));
    chips($("d-hora"), data.free, time, (t) => (time = t));
    if (!time) $("d-hora").append("Ya se llenó la agenda. Reinicia la demo en el sistema.");
    $("d-ok").disabled = !time;
  };
  for (const b of page.querySelectorAll("[data-go]")) b.onclick = () => go(b.dataset.go);
  for (const b of page.querySelectorAll("[data-sys]")) b.onclick = toSystem;
  $("d-servicios").append(
    ...services.map(([name, note], n) => {
      const b = btn("", "", () => {
        what = n;
        form();
        go("agendar");
      });
      b.append(el("b", "", name), el("span", "", note));
      return b;
    }),
  );
  $("d-ok").onclick = () => {
    const service = services[what][0],
      hour = time;
    $("d-res").textContent = `${service}, mañana a las ${hour}.`;
    book(service, hour, "Página");
    go("listo");
  };

  /* ===== Sistema ===== */
  const views = {
    citas: () =>
      el(
        "div",
        "board",
        ...states.map((name, state) => {
          const list = data.dates.filter((d) => d.state === state).reverse();
          return el(
            "div",
            "col",
            el("h4", "", name, el("span", "", String(list.length))),
            ...list.map((d) => {
              const card = el(
                "div",
                d.id === fresh ? "card new" : "card",
                el("b", "", d.pet),
                el("span", "", `${d.what}, ${d.time}`),
                el("small", "", `Llegó por: ${d.from}`),
              );
              if (actions[state]) {
                const b = btn(actions[state], "", () => {
                  d.state++;
                  fresh = d.id;
                  system();
                  notice(`${d.pet} pasó a ${states[d.state]}.`);
                  focus($("d-work").querySelector(".new button") || $("demo-sistema"));
                });
                b.setAttribute("aria-label", `${actions[state]} a ${d.pet}, ${d.time}`);
                card.append(b);
              }
              return card;
            }),
          );
        }),
      ),
    clientes: () =>
      el(
        "ul",
        "rows",
        ...data.dates.map((d) => el("li", "", el("b", "", d.pet), el("span", "", `${d.what}, ${d.time}`), el("small", "", states[d.state]))),
      ),
    reportes: () => {
      const bar = (name, n) => {
        const fill = el("i", "");
        fill.style.width = (n / data.dates.length) * 100 + "%";
        return el("li", "", el("span", "", name), el("b", "", String(n)), el("div", "bar2", fill));
      };
      const count = (f) => data.dates.filter(f).length;
      return el(
        "ul",
        "stats",
        ...states.map((name, n) => bar(name, count((d) => d.state === n))),
        ...["Página", "Bot"].map((from) => bar(`Llegaron por: ${from}`, count((d) => d.from === from))),
      );
    },
  };
  const tabs = [...document.querySelectorAll("#demo-sistema [data-tab]")];
  const system = () => {
    for (const b of tabs) b.setAttribute("aria-pressed", b.dataset.tab === tab);
    const reset = btn("Reiniciar demo", "reset", () => {
      data = start();
      fresh = 0;
      tab = "citas";
      system();
      form();
      go("inicio");
      hello();
      focus($("demo-sistema"));
    });
    $("d-work").replaceChildren(views[tab](), reset);
  };
  for (const b of tabs)
    b.onclick = () => {
      tab = b.dataset.tab;
      fresh = 0;
      system();
    };

  /* ===== Bot ===== */
  const log = $("d-log"),
    ops = $("d-ops");
  const down = () => (log.scrollTop = log.scrollHeight);
  new ResizeObserver(down).observe(log);
  const say = (text, me) => {
    log.append(el("p", me ? "me" : "", text));
    down();
  };
  // Cada conversación lleva su número: si se reinicia a la mitad, la anterior ya no sigue escribiendo
  const reply = async (text, after) => {
    const mine = chat;
    ops.replaceChildren();
    if (!calm.matches) {
      await wait(250);
      if (mine !== chat) return;
      const dots = el("p", "dots", el("i"), el("i"), el("i"));
      log.append(dots);
      down();
      await wait(800);
      dots.remove();
    }
    if (mine !== chat) return;
    say(text);
    after();
    down();
    focus(ops.querySelector("button"));
  };
  const options = (list) => ops.replaceChildren(...list.map(([text, f]) => btn(text, "", () => (say(text, true), f()))));
  const ask = () =>
    options([
      ["¿Tienen cita mañana?", dates],
      ["¿Atienden gatos?", () => reply("Sí, atendemos perros y gatos. ¿Te agendo una consulta?", ask)],
      ["¿A qué hora abren?", () => reply("Abrimos de 9:00 a 19:00, de lunes a sábado.", ask)],
    ]);
  const dates = () => {
    if (!data.free.length) return reply("Para mañana ya se llenó la agenda. Reinicia la demo en el sistema.", ask);
    reply("Sí. Para consulta tengo estos horarios:", () =>
      options(
        data.free.slice(0, 3).map((hour) => [
          hour,
          () => {
            // Pudo ocuparse desde la página mientras tanto
            if (!data.free.includes(hour)) return reply("Ese horario se acaba de ocupar. Te busco otro.", dates);
            book("Consulta", hour, "Bot");
            reply(`Listo, quedó tu consulta mañana a las ${hour}. El negocio ya la ve en su sistema.`, () => {
              ops.replaceChildren(btn("Verla en el sistema", "", toSystem), btn("Preguntar otra cosa", "", () => (ask(), focus(ops.firstChild))));
            });
          },
        ]),
      ),
    );
  };
  const hello = () => {
    chat++;
    log.replaceChildren();
    say("¡Hola! Soy el asistente de Veterinaria Luna. ¿En qué te ayudo?");
    ask();
  };

  /* ===== Demostración automática ===== */
  const auto = $("d-auto"),
    rest = 25000, // tiempo sin tocar nada para que vuelvan a avanzar solas
    seen = new Set();
  let on = !calm.matches,
    held = false,
    timer;
  const update = () => {
    playing = on && !held;
    auto.textContent = on ? "Pausar demostración" : "Ver demostración automática";
    $("servicios").classList.toggle("playing", playing);
    log.setAttribute("aria-live", playing ? "off" : "polite");
  };
  const release = () => {
    // Si alguien sigue dentro con el teclado, se espera otro rato
    if (document.activeElement?.closest(".demo") && document.activeElement.matches(":focus-visible")) return hold();
    held = false;
    update();
  };
  const hold = () => {
    held = true;
    clearTimeout(timer);
    timer = setTimeout(release, rest);
    update();
  };
  auto.onclick = () => {
    on = !on;
    held = false;
    clearTimeout(timer);
    update();
  };
  const watch = new IntersectionObserver(
    (es) => {
      for (const e of es) seen[e.isIntersecting ? "add" : "delete"](e.target);
    },
    { threshold: 0.5 },
  );
  // Cada demo avanza solo cuando está a la vista. script recibe tap (presionar) y pause (esperar)
  const play = async (demo, script) => {
    const hand = el("i", "hand");
    hand.setAttribute("aria-hidden", "true");
    demo.append(hand);
    watch.observe(demo);
    for (const type of ["pointerdown", "keydown", "click"]) demo.addEventListener(type, (e) => e.isTrusted && hold(), true);
    const live = () => playing && seen.has(demo) && !document.hidden;
    const pause = async (ms) => {
      await wait(ms);
      while (!live()) await wait(400);
    };
    const tap = async (find) => {
      // El botón puede tardar en salir, por ejemplo mientras el bot escribe
      let b;
      for (let n = 0; n < 25 && !(b = find()); n++) await pause(200);
      if (!b) return;
      const box = b.closest(".work, .ops");
      if (box) box.scrollTop += b.getBoundingClientRect().top - box.getBoundingClientRect().top - 60;
      const to = b.getBoundingClientRect(),
        from = demo.getBoundingClientRect();
      hand.style.transform = `translate(${to.left - from.left + to.width * 0.6}px, ${to.top - from.top + to.height * 0.55}px)`;
      await pause(800);
      if (find() !== b) return;
      hand.classList.add("press");
      await wait(180);
      hand.classList.remove("press");
      if (live()) b.click();
    };
    for (;;) {
      await pause(1200);
      await script(tap, pause);
    }
  };
  const clean = () => {
    data = start();
    fresh = 0;
    system();
    form();
  };
  const named = (box, text) => () => [...box.querySelectorAll("button")].find((b) => b.textContent === text && !b.disabled);
  const inView = (view, sel) => () => page.querySelector(`[data-view="${view}"]:not([hidden]) ${sel}`);
  let turn = 0;
  const demoPage = async (tap, pause) => {
    if (data.free.length < 2) clean();
    turn = (turn + 1) % services.length;
    await tap(() => page.querySelector('.tabs [data-go="servicios"]'));
    await pause(1200);
    await tap(inView("servicios", `.list button:nth-child(${turn + 1})`));
    await pause(900);
    await tap(inView("agendar", "#d-hora button:nth-child(2)"));
    await pause(700);
    await tap(inView("agendar", "#d-ok:enabled"));
    await pause(3500);
    await tap(() => page.querySelector('.tabs [data-go="inicio"]'));
    await pause(2500);
  };
  const demoSystem = async (tap, pause) => {
    const work = $("d-work"),
      side = (name) => () => tabs.find((b) => b.dataset.tab === name);
    if (tab !== "citas") await tap(side("citas"));
    if (data.dates.every((d) => d.state === 2)) clean();
    await pause(1500);
    for (const [state, action] of actions.entries()) {
      if (data.dates.some((d) => d.state === state)) await tap(named(work, action));
      await pause(1600);
    }
    await tap(side("clientes"));
    await pause(2200);
    await tap(side("reportes"));
    await pause(2800);
    await tap(side("citas"));
  };
  const demoBot = async (tap, pause) => {
    if (data.free.length < 2) clean();
    if (log.children.length > 1) hello();
    await pause(1200);
    await tap(named(ops, "¿Atienden gatos?"));
    await pause(2400);
    await tap(named(ops, "¿Tienen cita mañana?"));
    await pause(2200);
    await tap(() => [...ops.querySelectorAll("button")].find((b) => /^\d/.test(b.textContent)));
    await pause(5500);
  };

  system();
  form();
  hello();
  update();
  play(page, demoPage);
  play($("demo-sistema"), demoSystem);
  play(log.closest(".demo"), demoBot);
}
