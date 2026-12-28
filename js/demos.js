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
    chat = 0;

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
  const focus = (e) => e?.focus({ preventScroll: true });
  const calm = matchMedia("(prefers-reduced-motion:reduce)");
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

  const book = (service, hour, from) => {
    fresh = data.dates.length + 1;
    data.free = data.free.filter((h) => h !== hour);
    data.dates.push({ id: fresh, pet: "Tu mascota", what: service, time: hour, from, state: 0 });
    tab = "citas";
    system();
    form();
    $("d-aviso").textContent = `Nueva cita en el sistema: ${service}, ${hour}.`;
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
                  $("d-aviso").textContent = `${d.pet} pasó a ${states[d.state]}.`;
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

  system();
  form();
  hello();
}
