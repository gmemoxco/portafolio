{
  // Al actualizar, la página empieza siempre desde arriba, aunque la dirección termine en #proyectos
  const top = () => scrollTo({ top: 0, behavior: "instant" });
  const reloaded = performance.getEntriesByType("navigation")[0]?.type === "reload";
  if (reloaded) {
    history.scrollRestoration = "manual";
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    top();
  }
  addEventListener("pagehide", () => (history.scrollRestoration = "manual"));
  addEventListener("pageshow", (e) => {
    if (reloaded && !e.persisted) top();
    // Se devuelve a "auto" para que el botón Atrás siga funcionando entre secciones
    setTimeout(() => (history.scrollRestoration = "auto"), 300);
  });
}
{
  // Menú flotante: aparece al bajar y marca la sección que se está viendo
  const menu = document.getElementById("menu"),
    mark = menu.querySelector(".mark"),
    links = [...menu.querySelectorAll("nav div a:not(.up)")],
    parts = [...document.querySelectorAll("section[id], footer[id]")];
  let now;
  const place = () => {
    if (!now) return mark.classList.remove("show");
    const gap = links[1].offsetLeft - links[0].offsetLeft - links[0].offsetWidth,
      pad = Math.min(14, gap * 0.45),
      fresh = !mark.classList.contains("show");
    // Si estaba oculta, aparece ya en su lugar en vez de cruzar todo el menú
    if (fresh) mark.style.transition = "none";
    mark.style.width = now.offsetWidth + pad * 2 + "px";
    mark.style.transform = `translateX(${now.offsetLeft - pad}px)`;
    if (fresh) {
      void mark.offsetWidth;
      mark.style.transition = "";
      mark.classList.add("show");
    }
  };
  const track = () => {
    menu.classList.toggle("on", scrollY > 8);
    const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    const part = end ? parts.at(-1) : parts.findLast((e) => e.getBoundingClientRect().top <= innerHeight * 0.4);
    const link = links.find((a) => a.hash === "#" + part?.id);
    if (link === now) return;
    now?.removeAttribute("aria-current");
    now = link;
    now?.setAttribute("aria-current", "true");
    place();
  };
  addEventListener("scroll", track, { passive: true });
  addEventListener("resize", () => (track(), place()));
  document.fonts?.ready.then(place);
  track();
}
{
  const log = document.getElementById("log"),
    ops = document.getElementById("ops");
  // Preguntas con opciones. o: opciones. r: lo que contesta el bot a cada una. m: cómo se cuenta en el mensaje.
  // Preguntas para escribir. id: nombre del dato. ph: ejemplo dentro del campo. r: respuesta del bot. skip: botón para omitir.
  const steps = [
    {
      id: "name",
      q: "Para empezar, ¿cómo te llamas?",
      ph: "Tu nombre",
      max: 40,
      auto: "given-name",
      only: /^[\p{L}\p{M} .'’-]+$/u,
      bad: "Para tu nombre usa solo letras, por favor.",
      clean: (t) => t.replace(/^(hola,?\s+)?(me llamo|mi nombre es|soy)\s+/i, "") || t,
      r: (t) => `¡Mucho gusto, ${t}!`,
    },
    {
      id: "area",
      q: "¿A qué te dedicas o de qué es tu negocio?",
      ph: "Ej. panadería, consultorio",
      max: 80,
      r: () => "¡Qué bien! Eso ayuda mucho a Guillermo.",
    },
    {
      id: "need",
      q: "¿Qué te gustaría hacer?",
      o: ["Página web", "Sistema web", "Bot de WhatsApp", "Bot de Telegram", "Aún no sé"],
      r: [
        "¡Va! Una página web, me gusta.",
        "¡Órale! Un sistema web, suena interesante.",
        "¡Buena idea! Un bot de WhatsApp ayuda un montón.",
        "¡Va! Telegram se presta para muchas cosas.",
        "No te preocupes, para eso está Guillermo.",
      ],
      m: [
        "Me interesa una página web",
        "Me interesa un sistema web",
        "Me interesa un bot de WhatsApp",
        "Me interesa un bot de Telegram",
        "Todavía no sé bien qué necesito",
      ],
    },
    {
      id: "goal",
      q: "Cuéntame, ¿para qué lo usarías?",
      o: ["Vender más", "Atender clientes", "Ordenar mi trabajo", "Otra cosa"],
      r: [
        "Claro, que más gente te encuentre y te compre.",
        "Te entiendo, contestar todo a mano cansa.",
        "Uf, sí. Tener todo en orden quita mucho estrés.",
        "Perfecto, eso se lo platicas a él con calma.",
      ],
      m: ["vender más", "atender mejor a mis clientes", "ordenar mi trabajo", ""],
    },
    {
      id: "start",
      q: "¿Ya tienes algo o empezamos de cero?",
      o: ["Desde cero", "Ya tengo algo"],
      r: ["¡Me encanta! Empezar de cero también tiene lo suyo.", "Qué bien, ya llevas camino avanzado."],
      m: ["Empezaría desde cero.", "Ya tengo algo hecho y quiero mejorarlo."],
    },
    {
      id: "more",
      q: "Por último, cuéntame con tus palabras qué tienes en mente.",
      ph: "Ej. quiero recibir pedidos en línea",
      max: 300,
      skip: "Mejor se lo cuento a él",
      r: (t) => (t ? "Me gusta, ya me lo voy imaginando." : "Claro, así lo platican con calma."),
    },
  ];
  // ans guarda, en orden, la posición de la opción elegida o el texto escrito
  let ans = [];
  // Mantiene a la vista el último mensaje, también cuando los botones cambian el alto del chat
  const down = () => (log.scrollTop = log.scrollHeight);
  new ResizeObserver(down).observe(log);
  const say = (t, me) => {
    const p = document.createElement("p");
    p.textContent = t;
    if (me) p.className = "me";
    log.append(p);
    down();
    return p;
  };
  const button = (t, f) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = t;
    b.onclick = f;
    ops.append(b);
    return b;
  };
  const answer = (v, t) => {
    ans.push(v);
    say(t, true);
    next();
  };
  // Seguridad de lo que se escribe: quita caracteres invisibles y solo deja pasar texto normal
  const tidy = (t) => t.normalize("NFC").replace(/\s+/g, " ").replace(/\p{C}/gu, "").trim();
  const plain = /^[\p{L}\p{M}\p{N}\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F .,;:¡!¿?()'"‘’“”…–—\-/&+%$#@°]+$/u;
  const links = /:\/\/|\bwww\.|\b(javascript|vbscript|data):\S/i;
  const code =
    /\b(union (all )?select|select .+ from|insert into|delete from|(drop|alter|truncate) (table|database)|update \S+ set)\b|\b(eval|alert|prompt|confirm|exec|system|sleep) ?\(|\.\.\/|['"] ?(or|and) ['"\d]|['"] ?;|; ?--/i;
  // Devuelve el aviso para la persona, o nada si el texto está bien
  const problem = (t, step) => {
    if (!t) return "Escribe algo para poder seguir.";
    if (t.length > step.max) return `Hazlo un poco más corto, máximo ${step.max} caracteres.`;
    if (links.test(t)) return "Aquí no puedo recibir enlaces. Compártelo con Guillermo por WhatsApp.";
    if (step.only && !step.only.test(t)) return step.bad;
    if (!plain.test(t) || code.test(t)) return "Escríbelo con palabras normales, sin código ni símbolos raros.";
    if ((t.match(/\p{L}/gu) || []).length < 2) return "No te entendí bien, ¿me lo escribes otra vez?";
  };
  // Detecta cuando escriben de broma: "asdfgh", "biubiubiu", "jajaja", groserías o nombres inventados
  const keys = /asdf|sdfg|dfgh|fghj|ghjk|hjkl|qwer|zxcv|xcvb|cvbn|poiu|lkjh|fdsa|rewq/;
  const rude = /\b(put[ao]s?|pendej[ao]s?|vergas?|ching(a|ar|ada|uen)|mierdas?|culer[ao]s?|cabron(es)?|caca)\b/;
  const fake = /^(nadie|ninguno|test|prueba|anonimo|batman|superman|hola|no se|no|si|que te importa|x+)$/;
  // Parejas de consonantes que sí existen en palabras y nombres. Las demás delatan teclas al azar.
  const pairs = new Set(
    (
      "bb bd bj bl br bs bt bv cc cd ch ck cl cn cq cr cs ct cz dd dg dh dj dl dm dn dr ds dt dv dw ff fl fr ft gd gg gh gl gm " +
      "gn gr gs gt hl hm hn hr ht jr kh kl kn kr ks kt kw lb lc ld lf lg lh lj lk ll lm ln lp lq lr ls lt lv lw lz mb mc md ml " +
      "mm mn mp mr ms nb nc nd nf ng nh nj nk nl nm nn np nq nr ns nt nv nw nx nz ph pl pn pp pr ps pt rb rc rd rf rg rh rj rk " +
      "vl tc hw rl rm rn rp rq rr rs rt rv rw rz sb sc sd sf sg sh sj sk sl sm sn sp sq sr ss st sv sw td th tl tm tn tr ts tt tz wh wl " +
      "wn wr ws xc xh xl xm xp xq xt zb zc zg zh zk zl zm zn zq zt zz"
    ).split(" "),
  );
  // 2: seguro son teclas al azar. 1: parece, pero podría ser un nombre poco común. 0: normal
  const mash = (w, max) => {
    let odd = 0;
    for (let n = 0; n < w.length - 1; n++) {
      const two = w.slice(n, n + 2);
      if (/^[^aeiouy]{2}$/.test(two) && !pairs.has(two)) odd++;
    }
    if (
      odd > 1 ||
      w.length > max ||
      keys.test(w) ||
      /(.)\1{3}/.test(w) ||
      /(.{2,4})\1{2}/.test(w) ||
      /[aeiou]{5}/.test(w) ||
      (w.length > 8 && new Set(w).size < 4)
    )
      return 2;
    return odd || /[^aeiouy]{5}/.test(w) || /w.*w/.test(w) || (max < 20 && /^[^aeiouy]{3,}$/.test(w)) ? 1 : 0;
  };
  const joke = (t, step) => {
    const low = t.toLowerCase().normalize("NFD").replace(/\p{M}/gu, ""),
      words = low.match(/\p{L}+/gu) || [],
      name = step.id === "name",
      marks = words.map((w) => mash(w, name ? 18 : 25)),
      many = (min) => {
        const n = marks.filter((m) => m >= min).length;
        return name ? n > 0 : n > 0 && n * 2 >= words.length;
      };
    if (rude.test(low)) return "rude";
    if (name && fake.test(low)) return "fake";
    if (many(2)) return "mash";
    if (many(1)) return "maybe";
  };
  const tease = {
    rude: ["¡Órale, qué carácter! 😅 Va de nuevo, con cariño."],
    fake: ["Jaja, buen intento 😄 ¿Y tu nombre de verdad?", "Prometo no reírme 🤞 ¿Cómo te llamas?"],
    name: [
      "Jaja, ese nombre no me lo sabía 😄 ¿Cómo te dicen tus amigos?",
      "Creo que se te atoró el teclado 🙈 Va de nuevo, ¿cómo te llamas?",
      "Ándale, que Guillermo sí quiere saber con quién habla 😊",
    ],
    text: [
      "Eso me sonó a gato caminando en el teclado 🐱 ¿Me lo dices con palabras?",
      "Sigo sin descifrarlo 🙈 Con una frase cortita me basta.",
      "Cuéntamelo como se lo dirías a un amigo 😊",
    ],
  };
  const field = (step) => {
    let tries = 0,
      busy = false,
      sure = false,
      quip,
      yes;
    const f = document.createElement("form"),
      i = document.createElement("input"),
      b = document.createElement("button"),
      note = document.createElement("small");
    note.id = "note";
    note.setAttribute("role", "alert");
    i.setAttribute("aria-describedby", "note");
    i.type = "text";
    i.placeholder = step.ph;
    i.maxLength = step.max;
    i.autocomplete = step.auto || "off";
    i.enterKeyHint = "send";
    i.setAttribute("aria-label", step.q);
    b.type = "submit";
    b.textContent = "Enviar";
    const laugh = async (kind) => {
      busy = true;
      f.classList.remove("shake");
      void f.offsetWidth;
      f.classList.add("shake");
      quip?.remove();
      yes?.remove();
      const lines = tease[kind === "mash" || kind === "maybe" ? (step.id === "name" ? "name" : "text") : kind];
      quip = await type(lines[Math.min(tries++, lines.length - 1)]);
      quip.classList.add("quip");
      // Si solo parece raro, al segundo intento puede confirmar que así se escribe
      if (kind === "maybe" && tries > 1) {
        yes = button(step.id === "name" ? "Sí me llamo así" : "Así está bien", () => {
          sure = true;
          f.requestSubmit();
          sure = false;
        });
        down();
      }
      busy = false;
      i.focus({ preventScroll: true });
      i.select();
    };
    f.onsubmit = (e) => {
      e.preventDefault();
      if (busy) return;
      const t = tidy(i.value),
        v = step.clean ? step.clean(t) : t,
        oops = problem(t, step) || problem(v, step);
      if (oops) {
        note.textContent = oops;
        i.setAttribute("aria-invalid", "true");
        down();
        return i.focus({ preventScroll: true });
      }
      const kind = !sure && joke(v, step);
      if (kind) return laugh(kind);
      answer(v, t);
    };
    i.oninput = () => {
      yes?.remove();
      i.removeAttribute("aria-invalid");
      note.textContent = i.value.length >= step.max ? `Llegaste al máximo de ${step.max} caracteres.` : "";
    };
    f.append(i, b, note);
    ops.append(f);
    if (step.skip) button(step.skip, () => busy || answer("", step.skip));
  };
  const focus = () => ops.querySelector("input,button,a").focus({ preventScroll: true });
  const show = () => {
    ops.replaceChildren();
    const step = steps[ans.length];
    if (step) {
      if (step.o) step.o.forEach((t, i) => button(t, () => answer(i, t)));
      else field(step);
      return;
    }
    const a = document.createElement("a");
    a.href = link();
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = "Sí, ir a WhatsApp";
    a.onclick = () => {
      if (!going) say(`¡Listo, ${ans[0]}! Te abrí WhatsApp aparte. Dale enviar y Guillermo te contesta por ahí.`);
      going = true;
    };
    ops.append(a);
    button("Empezar de nuevo", () => {
      clearTimeout(back);
      going = false;
      ans = [];
      log.replaceChildren();
      say("¡Va, otra vez! ¿Cómo te llamas?");
      show();
      focus();
    });
  };
  // Al irse a WhatsApp, el portafolio se queda en su pestaña y a los 15 segundos vuelve al inicio
  const hello = [...log.children].map((p) => p.cloneNode(true));
  let going = false,
    back;
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden || !going) return;
    clearTimeout(back);
    back = setTimeout(() => {
      going = false;
      ans = [];
      log.replaceChildren(...hello.map((p) => p.cloneNode(true)));
      show();
      scrollTo({ top: 0, behavior: "instant" });
    }, 15000);
  });
  const link = () => {
    const d = Object.fromEntries(steps.map((s, n) => [s.id, s.o ? s.m[ans[n]] : ans[n]]));
    const unsure = ans[2] === steps[2].o.length - 1;
    const why = d.goal && (unsure ? ", pero quiero " : " para ") + d.goal;
    const msg = [
      `¡Hola, Guillermo! Soy ${d.name} y vi tu portafolio.`,
      `${d.need}${why}. ${d.start}`,
      `Mi área o negocio: ${d.area}`,
      d.more && `Lo que tengo en mente: ${d.more}`,
      "¿Lo platicamos?",
    ];
    return "https://wa.me/522206431086?text=" + encodeURIComponent(msg.filter(Boolean).join("\n\n"));
  };
  const calm = matchMedia("(prefers-reduced-motion:reduce)");
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  // Escribe como persona: los mensajes largos tardan un poco más
  const type = async (t) => {
    if (!calm.matches) {
      const d = document.createElement("p");
      d.className = "dots";
      d.append(...[1, 2, 3].map(() => document.createElement("i")));
      await wait(250);
      log.append(d);
      down();
      await wait(Math.min(400 + t.length * 14, 1200));
      d.remove();
    }
    return say(t);
  };
  const next = async () => {
    ops.replaceChildren();
    const n = ans.length - 1;
    const { r } = steps[n];
    await type(typeof r === "function" ? r(ans[n]) : r[ans[n]]);
    if (ans.length < steps.length) await type(steps[ans.length].q);
    else {
      await type(`Gracias por contarme, ${ans[0]}. Con esto Guillermo ya se da una buena idea.`);
      await type("¿Te paso a su WhatsApp para que lo platiquen?");
    }
    show();
    down();
    focus();
  };
  const turn = (es) => {
    for (const e of es) e.target.classList.toggle("in", e.isIntersecting);
  };
  const seen = new IntersectionObserver(turn),
    late = new IntersectionObserver(turn, { rootMargin: "0px 0px -30% 0px" });
  for (const e of document.querySelectorAll(".anim")) (e.matches(".how,.bot") ? late : seen).observe(e);
  show();
  document.getElementById("year").textContent = new Date().getFullYear();
  const c = document.getElementById("copy");
  c.onclick = async () => {
    try {
      await navigator.clipboard.writeText("2206431086");
      c.textContent = "Número copiado";
    } catch {
      c.textContent = "Cópialo de la pantalla";
    }
    setTimeout(() => (c.textContent = "Copiar número"), 2500);
  };
}
