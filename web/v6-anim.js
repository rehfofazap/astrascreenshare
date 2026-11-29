/* Astra v6: animações do app (anime.js, MIT; ideias do UI Moments, MIT, refeitas aqui).
   Leve de propósito: nada roda dentro da sala durante a transmissão. Respeita "reduzir movimento". */
(() => {
  if (!window.anime || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { animate, stagger } = window.anime;
  const mouse = matchMedia("(hover: hover)").matches;
  const CARTOES = ".v5-card, .jogo-cartao, .aposta-card, .musica-cartao";
  const ITENS = ".v5-hero, .v5-bloco, .v5-comunidade, .pagina-cab, .v5-card, .jogo-cartao, .cartao, .aposta-card, .musica-cartao, .pagina-estado";
  const visto = new WeakSet();

  // página aparece em cascata quando abre
  function entrar(pagina) {
    const itens = [...pagina.querySelectorAll(ITENS)].filter((e) => e.offsetParent && !visto.has(e)).slice(0, 40);
    if (!itens.length) return;
    itens.forEach((e) => visto.add(e));
    animate(itens, { opacity: [0, 1], translateY: [14, 0], duration: 520, delay: stagger(35), ease: "outCubic" });
    pagina.querySelectorAll(".pagina-cab").forEach((c) => {
      const h = c.querySelector("h1, h2");
      if (h) animate(h, { opacity: [0, 1], translateX: [-10, 0], filter: ["blur(4px)", "blur(0px)"], duration: 600, ease: "outExpo" });
    });
  }
  function observarPaginas() {
    const paginas = document.querySelectorAll("section.pagina, section.inicio");
    const mo = new MutationObserver((ms) => ms.forEach((m) => {
      const p = m.target;
      if (p.offsetParent && !(m.oldValue || "").includes(p.className)) setTimeout(() => entrar(p), 10);
    }));
    paginas.forEach((p) => {
      mo.observe(p, { attributes: true, attributeFilter: ["class", "hidden", "style"], attributeOldValue: true });
      // cartões que chegam depois (lista de salas, jogos) também entram
      new MutationObserver(() => { if (p.offsetParent) entrar(p); prepararCartoes(p); }).observe(p, { childList: true, subtree: true });
    });
    const atual = [...paginas].find((p) => p.offsetParent);
    if (atual) entrar(atual);
  }

  // cartões inclinam em 3D e ganham luz que segue o mouse
  function cartao3d(c) {
    if (c.dataset.v6) return;
    c.dataset.v6 = 1;
    const luz = document.createElement("span");
    luz.className = "v6-luz";
    c.prepend(luz);
    c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 4}deg) rotateY(${(x - 0.5) * 6}deg) translateY(-2px)`;
      luz.style.background = `radial-gradient(320px circle at ${x * 100}% ${y * 100}%, rgba(255,255,255,.08), transparent 55%)`;
      luz.style.opacity = "1";
    });
    c.addEventListener("pointerleave", () => {
      luz.style.opacity = "0";
      animate(c, { rotateX: 0, rotateY: 0, translateY: 0, duration: 600, ease: "outElastic(1, .6)", onComplete: () => { c.style.transform = ""; } });
    });
  }
  function prepararCartoes(raiz = document) { if (mouse) raiz.querySelectorAll(CARTOES).forEach(cartao3d); }

  // pílula que desliza no menu da esquerda até o item ativo
  function pilulaTrilho() {
    const caixa = document.querySelector(".trilho-itens");
    if (!caixa) return;
    const p = document.createElement("span");
    p.className = "v6-pilula";
    caixa.prepend(p);
    let primeira = true;
    const mover = () => {
      const a = caixa.querySelector(".ativo, .on, [aria-current='page'], [aria-selected='true']");
      if (!a) { animate(p, { opacity: 0, duration: 200 }); return; }
      const y = a.offsetTop + a.offsetHeight / 2 - 19;
      if (primeira) { p.style.transform = `translateY(${y}px)`; p.style.opacity = "1"; primeira = false; return; }
      animate(p, { translateY: y, opacity: 1, duration: 520, ease: "outElastic(1, .8)" });
    };
    new MutationObserver(mover).observe(caixa, { attributes: true, subtree: true, attributeFilter: ["class", "aria-current", "aria-selected"] });
    setTimeout(mover, 300);
  }

  // onda no clique dos botões (Ripple Pad)
  function onda(e, el) {
    const r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2;
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    el.style.overflow = "hidden";
    const o = document.createElement("span");
    Object.assign(o.style, { position: "absolute", left: `${e.clientX - r.left - d / 2}px`, top: `${e.clientY - r.top - d / 2}px`, width: `${d}px`, height: `${d}px`,
      borderRadius: "50%", background: "rgba(255,255,255,.22)", pointerEvents: "none" });
    el.append(o);
    o.animate([{ transform: "scale(0)", opacity: 1 }, { transform: "scale(1)", opacity: 0 }], { duration: 600, easing: "cubic-bezier(.2,.8,.2,1)" }).onfinish = () => o.remove();
  }

  // números de moeda/contadores rolando (odômetro)
  function odometro(el) {
    if (!el || el.dataset.odo) return;
    el.dataset.odo = 1;
    let ultimo = el.textContent;
    new MutationObserver(() => {
      if (el.dataset.rolando || el.textContent === ultimo) return;
      const novo = el.textContent; ultimo = novo;
      el.dataset.rolando = 1;
      el.textContent = "";
      el.style.display = "inline-flex"; el.style.overflow = "hidden";
      [...novo].forEach((ch, i) => {
        const s = document.createElement("span");
        s.textContent = ch; s.style.display = "inline-block";
        el.append(s);
        animate(s, { translateY: ["-100%", "0%"], opacity: [0, 1], duration: 450, delay: i * 45, ease: "outExpo" });
      });
      ultimo = el.textContent;
      setTimeout(() => { delete el.dataset.rolando; }, 30);
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }

  // herói: título letra a letra (Split Text), selos em cascata, luz de vidro seguindo o mouse, foto com paralaxe
  function heroi() {
    const h = document.querySelector(".v5-hero");
    if (!h || h.dataset.v6) return;
    h.dataset.v6 = 1;
    const t = h.querySelector("h1");
    if (t && !t.querySelector("*")) {
      const txt = t.textContent; t.textContent = "";
      [...txt].forEach((ch) => { const s = document.createElement("span"); s.className = "v6-l"; s.textContent = ch; t.append(s); });
      animate(t.children, { opacity: [0, 1], translateY: ["0.5em", 0], rotate: [8, 0], filter: ["blur(6px)", "blur(0px)"], duration: 700, delay: stagger(28, { start: 150 }), ease: "outExpo" });
    }
    animate(h.querySelectorAll(".v5-selo"), { opacity: [0, 1], scale: [0.85, 1], duration: 500, delay: stagger(60, { start: 450 }), ease: "outBack" });
    animate(h.querySelectorAll(".v5-hero-txt button"), { opacity: [0, 1], translateY: [10, 0], duration: 500, delay: stagger(80, { start: 650 }), ease: "outCubic" });
    const foto = h.querySelector(".v5-hero-foto");
    if (foto) { const f = foto.cloneNode(); f.className = "v6-fundo-foto"; f.removeAttribute("id"); f.alt = ""; f.setAttribute("aria-hidden", "true"); h.prepend(f); }
    if (foto) animate(foto, { opacity: [0, 1], scale: [1.12, 1.04], duration: 1400, ease: "outExpo" });
    const neve = document.createElement("div"); neve.className = "v6-neve";
    for (let i = 0; i < 34; i++) {
      const f = document.createElement("i"), t = 1.5 + Math.random() * 3;
      f.style.cssText = `left:${Math.random() * 100}%;--t:${t}px;--o:${0.25 + Math.random() * 0.5};--b:${t > 3.5 ? 1 : 0}px;--d:${9 + Math.random() * 10}s;--a:-${Math.random() * 18}s;--x:${-30 + Math.random() * 60}px`;
      neve.append(f);
    }
    h.append(neve);
    if (!mouse) return;
    const b = document.createElement("span"); b.className = "v6-brilho"; h.append(b);
    h.addEventListener("pointermove", (e) => {
      const r = h.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      b.style.background = `radial-gradient(480px circle at ${x * 100}% ${y * 100}%, rgba(255,255,255,.09), transparent 60%)`;
      if (foto) foto.style.transform = `scale(1.07) translate(${(x - 0.5) * -10}px, ${(y - 0.5) * -8}px)`;
    });
    h.addEventListener("pointerleave", () => { if (foto) foto.style.transform = ""; });
  }

  // botões principais puxam levemente para o mouse (Magnetic Button)
  function magnetico(sel) {
    if (!mouse) return;
    document.querySelectorAll(sel).forEach((b) => {
      if (b.dataset.mag) return; b.dataset.mag = 1;
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`;
      });
      b.addEventListener("pointerleave", () => { b.style.transition = "translate .5s cubic-bezier(.2,1.6,.4,1)"; b.style.translate = ""; setTimeout(() => { b.style.transition = ""; }, 500); });
    });
  }

  // menu da esquerda: ícones entram em cascata e pulam ao passar o mouse
  function trilho() {
    const bts = document.querySelectorAll(".trilho-bt, .trilho-itens > *");
    animate(bts, { opacity: [0, 1], translateX: [-12, 0], duration: 500, delay: stagger(30, { start: 100 }), ease: "outCubic" });
    if (!mouse) return;
    bts.forEach((b) => b.addEventListener("pointerenter", () => { const i = b.querySelector("svg"); if (i) animate(i, { scale: [1, 1.18, 1], rotate: [0, -8, 0], duration: 420, ease: "outQuad" }); }));
  }

  // lista de quem está online entra em cascata e cada nome novo desliza
  function online() {
    const l = document.querySelector("#online-lista, .online-lista, .lista-online, aside ul");
    if (!l) return;
    animate(l.children, { opacity: [0, 1], translateX: [16, 0], duration: 450, delay: stagger(40, { start: 200 }), ease: "outCubic" });
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) animate(n, { opacity: [0, 1], translateX: [16, 0], duration: 420, ease: "outBack" }); }))).observe(l, { childList: true });
  }

  // faixa de membros da comunidade rola com fade nas pontas e pausa no mouse
  function vitrine() {
    const v = document.querySelector("#vitrine");
    if (!v) return;
    animate(v.querySelectorAll("img, [class*=membro], [class*=pessoa]"), { opacity: [0, 1], scale: [0.9, 1], duration: 500, delay: stagger(40, { start: 500 }), ease: "outBack" });
  }

  // carteira: ao abrir, missões entram em cascata e as barras enchem
  function carteira() {
    const bt = document.getElementById("bt-carteira");
    if (!bt) return;
    const abrir = () => {
      const d = bt.querySelector(".carteira-dica");
      animate(d.querySelectorAll("#carteira-grande, .cm-linha, .cm-todas"), { opacity: [0, 1], translateY: [8, 0], duration: 380, delay: stagger(50), ease: "outCubic" });
      d.querySelectorAll(".cm-barra i").forEach((i, n) => { const w = i.style.width; animate(i, { width: ["0%", w], duration: 800, delay: 150 + n * 80, ease: "outExpo" }); });
    };
    bt.addEventListener("mouseenter", abrir);
    bt.addEventListener("focus", abrir);
  }

  // subtítulo do herói digitando (Typewriter)
  function digitar() {
    const p = document.querySelector(".v5-hero-txt p");
    if (!p || p.dataset.dig) return;
    p.dataset.dig = 1;
    const txt = p.textContent; p.textContent = ""; p.classList.add("v6-digitando");
    let i = 0;
    setTimeout(function passo() { p.textContent = txt.slice(0, ++i); if (i < txt.length) setTimeout(passo, 18); else p.classList.remove("v6-digitando"); }, 700);
  }

  // saldo sobe contando quando muda (Count Up)
  function contar() {
    const el = document.getElementById("carteira-grande");
    if (!el) return;
    let antes = parseInt(el.textContent.replace(/\D/g, "")) || 0, rodando = false;
    new MutationObserver(() => {
      if (rodando) return;
      const novo = parseInt(el.textContent.replace(/\D/g, "")) || 0;
      if (novo === antes) return;
      const o = { v: antes }; antes = novo; rodando = true;
      animate(o, { v: novo, duration: 900, ease: "outExpo", onUpdate: () => { el.textContent = `${Math.round(o.v).toLocaleString("pt-BR")} AstraDoll`; },
        onComplete: () => { rodando = false; } });
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }

  // confete discreto ao clicar em "Criar sala" (Confetti Burst, em tons de branco/dourado)
  function confete(e) {
    const cores = ["#ffffff", "#f3d58a", "#d4d4d8", "#c9a24a"];
    for (let i = 0; i < 18; i++) {
      const c = document.createElement("i");
      Object.assign(c.style, { position: "fixed", left: e.clientX + "px", top: e.clientY + "px", width: "6px", height: "6px", borderRadius: i % 2 ? "50%" : "1px",
        background: cores[i % 4], pointerEvents: "none", zIndex: 9999 });
      document.body.append(c);
      const ang = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
      animate(c, { translateX: Math.cos(ang) * d, translateY: [0, Math.sin(ang) * d + 40], rotate: Math.random() * 360, opacity: [1, 0], scale: [1, 0.4],
        duration: 800 + Math.random() * 300, ease: "outCubic", onComplete: () => c.remove() });
    }
  }

  // troca de página: conteúdo some e entra deslizando (Page Transition)
  function transicao() {
    document.querySelectorAll(".trilho-itens button, .trilho-bt").forEach((b) => b.addEventListener("click", () => {
      const vis = [...document.querySelectorAll("section.pagina, section.inicio")].find((p) => p.offsetParent);
      if (vis) animate(vis, { opacity: [1, 0.4], translateX: [0, -8], duration: 120, ease: "inQuad", onComplete: () => { vis.style.opacity = ""; vis.style.transform = ""; } });
    }));
  }

  // rolar revela os blocos de baixo (Scroll Reveal)
  function revelar() {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      animate(e.target, { opacity: [0, 1], translateY: [24, 0], duration: 600, ease: "outCubic" });
    }), { threshold: 0.15 });
    document.querySelectorAll(".v5-comunidade, #v5-recado-casa, .jam-abertas").forEach((x) => { if (x.getBoundingClientRect().top > innerHeight) io.observe(x); });
  }

  // badge de Novidades pulsa quando tem coisa nova
  function novidades() {
    const n = document.querySelector("#bt-novidades .bolinha, #bt-novidades [class*=conta], .bt-novidades span:last-child");
    if (n && /\d/.test(n.textContent)) animate(n, { scale: [1, 1.25, 1], duration: 900, loop: 3, delay: 1500, ease: "inOutQuad" });
  }

  function iniciar() {
    heroi();
    digitar();
    contar();
    transicao();
    revelar();
    novidades();
    document.addEventListener("click", (e) => { if (e.target.closest?.(".v5-hero-txt button:first-of-type, .pagina-cab button")) confete(e); });
    carteira();
    trilho();
    online();
    vitrine();
    magnetico(".v5-hero-txt button, .pagina-cab button, .v5-card-bt");
    observarPaginas();
    prepararCartoes();
    document.querySelectorAll("#saldo, .saldo, [data-saldo], #moedas").forEach(odometro);
    document.addEventListener("pointerdown", (e) => {
      const b = e.target.closest?.("button, .bt");
      if (!b || b.closest("#sala, .sala, .palco, video")) return;
      onda(e, b);
      animate(b, { scale: [0.96, 1], duration: 260, ease: "outBack" });
    });
    // avisos e janelas surgindo com mola
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
      if (n.nodeType !== 1) return;
      if (/toast|aviso|notif/i.test(n.className)) animate(n, { opacity: [0, 1], translateY: [12, 0], scale: [0.96, 1], duration: 420, ease: "outBack" });
      const caixa = n.matches?.("dialog, .modal, [role='dialog']") ? n : n.querySelector?.("dialog[open], .modal, [role='dialog']");
      if (caixa) animate(caixa, { opacity: [0, 1], scale: [0.95, 1], duration: 380, ease: "outBack" });
    }))).observe(document.body, { childList: true });
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
