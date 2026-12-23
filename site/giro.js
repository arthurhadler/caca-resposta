// Caça-Resposta · giro do console Cuca-8 (site).
// O console INTEIRO gira de verdade, com imagens feitas no Blender (arte-3d/cuca8_giro.py, cuca8_pitch.py,
// cuca8_costas.py). Aqui só se escolhe qual imagem mostrar; nunca se misturam imagens (duplicaria bordas).
//   frente:  21 poses desligadas, giro de -50° a +50° (de 5 em 5)        -> off<g>
//   cima/baixo: 4 inclinações (-16, -8, +8, +16) x giro de 10 em 10        -> offt<p>_<g>
//   costas:  25 poses de 60° a 300° (de 10 em 10), com a marca gravada    -> offc<g>
//   ligado:  11 poses de -50° a 0° (chave ligada e antena acesa)          -> on<g>
// Movimentos: apresentação (volta de costas), balanço, mouse (x = giro, y = inclinação), celular (giroscópio)
// e giro de ligar. A inclinação lateral (roll) é só CSS (--roll), sem imagem.
(function () {
  "use strict";

  const consoleCuca = document.querySelector(".console");
  const corpo = document.body;
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)");
  const ponteiroFino = matchMedia("(pointer: fine)");
  const MIN = -50, MAX = 50;
  const BASE = "arte/giro/";
  const VER_IMG = "?v=d14";   // muda quando as imagens são refeitas (o navegador não usa cópia velha)
  const NIVEIS = [-16, -8, 0, 8, 16];
  // Uma instância por página; os ouvintes e o quadro antigos saem antes de reinicializar.
  if (window.GiroConsole && window.GiroConsole.destruir) window.GiroConsole.destruir();
  let destruido = false;
  const ouvintes = [], agenda = new Set();
  function ouvir(alvo, evento, acao) {
    alvo.addEventListener(evento, acao);
    ouvintes.push(function () { alvo.removeEventListener(evento, acao); });
  }
  function agendar(acao, ms) {
    const id = setTimeout(function () { agenda.delete(id); if (!destruido) acao(); }, ms);
    agenda.add(id);
    return id;
  }
  function cancelar(id) { clearTimeout(id); agenda.delete(id); }
  function limparAgenda() { agenda.forEach(clearTimeout); agenda.clear(); }
  const agendaMov = new Set();
  function agendarMov(acao, ms) {
    const id = agendar(function () { agendaMov.delete(id); acao(); }, ms);
    agendaMov.add(id);
    return id;
  }
  function limparMovimento() { agendaMov.forEach(cancelar); agendaMov.clear(); }

  // Sem movimento (preferência do sistema) ou sem console: nada acontece e o site usa só a frente.
  if (!consoleCuca || reduzido.matches) {
    window.GiroConsole = { ocupado: function () { return false; }, ligar: function (fim) { fim(); }, repouso: function () {}, ativo: function () { return false; } };
    return;
  }

  // ---------- nomes e carregamento das imagens ----------
  function sinal(n) { return (n < 0 ? "m" : "p") + String(Math.abs(n)).padStart(2, "0"); }
  const cache = new Map();
  const fila = [];
  let carregando = 0, bomba = null;
  function carregar(arquivo) {
    if (!cache.has(arquivo)) {
      const im = new Image();
      im.className = "pose-giro";
      im.alt = "";
      im.draggable = false;
      im.setAttribute("aria-hidden", "true");
      cache.set(arquivo, { im: im, estado: "fila", limite: null });
      fila.push(arquivo);
    }
    if (fila.length && bomba === null && !destruido) bomba = agendar(function () { bomba = null; bombear(); }, 0);
    return cache.get(arquivo);
  }
  // Quatro downloads por vez. A distância é recalculada conforme a pessoa gira.
  function prioridade(k) {
    if (k === desejada) return -1000;
    if (modo === "ligando" && k.startsWith("on")) return -500;
    const fina = /^offf([mp]\d+)_([mp]\d+)$/.exec(k);
    const graus = function (s) { return Number(s.slice(1)) * (s[0] === "m" ? -1 : 1); };
    if (fina) return Math.abs(norm(graus(fina[2]) - angulo)) + Math.abs(graus(fina[1]) - inclin) * 2;
    if (k.startsWith("offc")) return Math.abs(norm(Number(k.slice(4)) - angulo)) + 10;
    return Math.abs(norm(graus(k.slice(3)) - angulo)) + 20;
  }
  function bombear() {
    if (destruido) return;
    fila.sort(function (a, b) { return prioridade(a) - prioridade(b); });
    while (carregando < 4 && fila.length) {
      const k = fila.shift(), registro = cache.get(k), im = registro.im;
      registro.estado = "carregando";
      carregando++;
      function terminar(ok) {
        if (registro.estado !== "carregando") return;
        cancelar(registro.limite);
        im.onload = im.onerror = null;
        registro.estado = ok ? "baixada" : "erro";
        carregando--;
        if (!destruido) {
          if (girando) mostrar();
          bombear();
        }
      }
      im.onload = function () { terminar(im.naturalWidth > 0); };
      im.onerror = function () { terminar(false); };
      registro.limite = agendar(function () { terminar(false); }, 8000);
      im.src = BASE + k + ".webp" + VER_IMG;
    }
  }
  // Decodifica sob demanda; baixar o restante não mantém centenas de bitmaps decodificados.
  function pronta(arquivo) {
    const registro = carregar(arquivo), im = registro.im;
    if (registro.estado === "ok") return true;
    if (registro.estado !== "baixada") return false;
    registro.estado = "decodificando";
    function fim(ok) {
      if (destruido || registro.estado !== "decodificando") return;
      cancelar(registro.limite);
      registro.estado = ok ? "ok" : "erro";
      if (girando) agendar(function () { if (girando) mostrar(); }, 0);
    }
    registro.limite = agendar(function () { fim(false); }, 4000);
    if (im.decode) im.decode().then(function () { fim(true); }, function () { fim(false); });
    else { fim(im.complete && im.naturalWidth > 0); return registro.estado === "ok"; }
    return false;
  }

  function norm(a) { return ((a + 180) % 360 + 360) % 360 - 180; }    // -180..180

  // As duas poses vizinhas e a posição entre elas servem para escolher a mais próxima, sem mistura.
  // GRADE_FINA = true quando as 189 poses de 5 em 5 graus (offf<p>_<g>) existem em arte/giro/.
  const GRADE_FINA = true;
  // Entrada leve (celular/toque ou "economizar dados"): só o giro lateral, sem as 189 poses finas (3,9 MB).
  const LEVE = !!((window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || window.innerWidth <= 700 ||
    (navigator.connection && navigator.connection.saveData));
  const USA_FINA = GRADE_FINA && !LEVE;
  let nivelAtual = 0;     // histerese: a inclinação só troca de nível quando passa bem do meio (sem tremer)
  function nivelDe(p) {
    const passo = USA_FINA ? 5 : 8;
    const lim = USA_FINA ? 20 : 16;
    if (Math.abs(p - nivelAtual) <= passo / 2 + 1.5) return nivelAtual;
    nivelAtual = Math.max(-lim, Math.min(lim, Math.round(p / passo) * passo));
    return nivelAtual;
  }
  function entre(n, passo, min, max) {
    const a = Math.max(min, Math.min(max, n));
    const a0 = Math.min(max, Math.floor(a / passo) * passo);
    const a1 = Math.min(max, a0 + passo);
    return { a0: a0, a1: a1, mix: a1 === a0 ? 0 : (a - a0) / passo };
  }
  let prefixo = "off";
  function escolher(giro, inclin) {
    const n = norm(giro);
    if (prefixo === "on") {
      const e = entre(n, 5, MIN, 0);
      return { k0: "on" + sinal(e.a0), k1: "on" + sinal(e.a1), mix: e.mix, passo: 5 };
    }
    if (Math.abs(n) <= 55) {
      let nv = LEVE ? 0 : nivelDe(inclin);
      if (USA_FINA) {
        if (Math.abs(n) >= 45) nv = Math.max(-10, Math.min(10, nv));
        const e = entre(n, 5, MIN, MAX);
        return { k0: "offf" + sinal(nv) + "_" + sinal(e.a0), k1: "offf" + sinal(nv) + "_" + sinal(e.a1), mix: e.mix, passo: 5 };
      }
      if (nv === 0) {
        const e = entre(n, 5, MIN, MAX);
        return { k0: "off" + sinal(e.a0), k1: "off" + sinal(e.a1), mix: e.mix, passo: 5 };
      }
      const e = entre(n, 10, MIN, MAX);
      return { k0: "offt" + sinal(nv) + "_" + sinal(e.a0), k1: "offt" + sinal(nv) + "_" + sinal(e.a1), mix: e.mix, passo: 10 };
    }
    const e = entre(n > 0 ? n : n + 360, 10, 60, 300);
    const c = function (g) { return "offc" + String(g).padStart(3, "0"); };
    return { k0: c(e.a0), k1: c(e.a1), mix: e.mix, passo: 10 };
  }

  // Preparo: as poses da apresentação primeiro, o resto depois (sem travar a página).
  function carregarResto() {
    for (let g = MIN; g <= MAX; g += 5) carregar("off" + sinal(g));
    for (let y = 60; y <= 300; y += 10) carregar("offc" + String(y).padStart(3, "0"));
  }
  let finasPedidas = false;
  function carregarInclinadas() {
    if (LEVE) return;
    if (GRADE_FINA) {
      if (finasPedidas) return;
      finasPedidas = true;
      // 189 poses (3,9 MB): as mais próximas do centro primeiro
      const niveis = [0, 5, -5, 10, -10, 15, -15, 20, -20];
      niveis.forEach(function (nv) {
        for (let g = MIN; g <= MAX; g += 5) carregar("offf" + sinal(nv) + "_" + sinal(g));
      });
      return;
    }
    NIVEIS.forEach(function (nv) {
      if (nv === 0) return;
      for (let g = MIN; g <= MAX; g += 10) carregar("offt" + sinal(nv) + "_" + sinal(g));
    });
  }
  function carregarLigadas() { for (let g = MIN; g <= 0; g += 5) carregar("on" + sinal(g)); }

  // ---------- estado ----------
  let angulo = 0;            // graus de giro (pode passar de 360 durante a volta)
  let inclin = 0;            // graus de inclinação (cima/baixo)
  let sobe = 0;              // deslocamento vertical em px
  let girando = false;       // classe .girando (imagem de pose em vez de frente + HTML)
  let modo = "parado";       // parado | apresentando | interagindo | ligando
  let tween = null;
  let rodando = false;
  let alvo = 0, alvoInclin = 0;
  let temInteracao = false;
  let atualChave = null;
  let classeAplicada = false;   // a classe .girando só entra quando já há uma pose pronta para mostrar
  let token = 0;
  let desejada = null, poseVisivel = null;
  let quadroId = null, ultimoQuadro = null, velocidade = 0;

  function ligadoOuLigando() { return modo === "ligando" || !corpo.classList.contains("desligado"); }

  function aplicarPose(k) {
    const im = cache.get(k).im;
    // Insere o próprio elemento decodificado, sem trocar o src da imagem visível.
    if (poseVisivel) consoleCuca.replaceChild(im, poseVisivel);
    else consoleCuca.insertBefore(im, consoleCuca.firstChild);
    poseVisivel = im;
    atualChave = k;
    if (girando && !classeAplicada) { consoleCuca.classList.add("girando"); classeAplicada = true; }
  }
  function mostrar() {
    const plano = escolher(angulo, inclin);
    desejada = plano.mix < 0.5 ? plano.k0 : plano.k1;
    if (desejada !== atualChave && pronta(desejada)) aplicarPose(desejada);
    // A anterior permanece inteira até a pose pedida estar pronta. Nunca mistura telas ou bordas.
    const n = norm(angulo);
    consoleCuca.style.setProperty("--roll", (Math.abs(n) <= 55 ? -n / 50 * 3 : 0).toFixed(2) + "deg");
    consoleCuca.style.setProperty("--sobe", sobe.toFixed(1) + "px");
  }
  function entrarGiro() {
    if (girando) return;
    girando = true;
    atualChave = null;
    classeAplicada = false;
    mostrar();     // a classe entra em mostrar(), assim que houver pose decodificada
  }
  function sairGiro() {
    if (!girando) return;
    girando = false;
    classeAplicada = false;
    consoleCuca.classList.remove("girando");
    ["--pose", "--sobe", "--roll"].forEach(function (v) { consoleCuca.style.removeProperty(v); });
    atualChave = null; desejada = null;
    if (poseVisivel) { consoleCuca.removeChild(poseVisivel); poseVisivel = null; }
  }

  // ---------- laço único de animação (só roda quando há o que animar) ----------
  const suave = function (u) { return u * u * (3 - 2 * u); };
  const saida = function (u) { return 1 - (1 - u) * (1 - u); };
  const seno = function (u) { return Math.sin(u * Math.PI * 2); };

  function iniciarLaco() {
    if (rodando || destruido || document.hidden) return;
    rodando = true;
    quadroId = requestAnimationFrame(quadro);
  }
  function quadro(agora) {
    quadroId = null;
    if (document.hidden) { rodando = false; return; }
    const dt = ultimoQuadro === null ? 16.67 : Math.min(40, agora - ultimoQuadro);
    ultimoQuadro = agora;
    let continuar = false;
    if (tween) {
      const p = tween.passos[tween.i];
      if (tween.t0 === null) tween.t0 = agora;
      const u = p.ms <= 0 ? 1 : Math.min(1, (agora - tween.t0) / p.ms);
      if (p.pref && p.pref !== prefixo) { prefixo = p.pref; atualChave = null; }
      if (p.balanco) {
        angulo = p.centro + p.amp * seno(u);
        sobe = -2 * Math.abs(seno(u));
      } else if (p.para !== undefined) {
        const e = (p.ease || suave)(u);
        angulo = tween.de + (p.para - tween.de) * e;
        sobe = tween.sobeDe + ((p.sobe || 0) - tween.sobeDe) * e;
      }
      inclin *= 0.8; // durante os movimentos programados a inclinação volta ao nível
      mostrar();
      if (u >= 1) {
        tween.i++;
        tween.t0 = null;
        tween.de = angulo; tween.sobeDe = sobe;
        if (tween.i >= tween.passos.length) {
          const fim = tween.fim;
          tween = null;
          if (fim) fim();
        }
      }
      continuar = !!tween || modo === "interagindo";
    }
    if (!tween && modo === "interagindo") {
      const resposta = 1 - Math.pow(0.72, dt / 16.67);
      angulo += (alvo - angulo) * resposta;
      inclin += (alvoInclin - inclin) * resposta;
      sobe += (0 - sobe) * 0.2;
      mostrar();
      continuar = Math.abs(alvo - angulo) > 0.25 || Math.abs(alvoInclin - inclin) > 0.25 || Math.abs(sobe) > 0.2;
      if (!continuar) { angulo = alvo; inclin = alvoInclin; mostrar(); }
    }
    if (!tween && modo === "inercia") {
      angulo += velocidade * dt;
      velocidade *= Math.pow(0.90, dt / 16.67);
      mostrar();
      continuar = Math.abs(velocidade) > 0.008;
      if (!continuar) voltarFrente();
      continuar = continuar || !!tween;
    }
    if (continuar) quadroId = requestAnimationFrame(quadro);
    else { rodando = false; ultimoQuadro = null; }
  }
  function animar(passos, fim) {
    tween = { passos: passos, i: 0, t0: null, de: angulo, sobeDe: sobe, fim: fim };
    iniciarLaco();
  }
  function pararTudo() {
    tween = null;
    if (quadroId !== null) cancelAnimationFrame(quadroId);
    quadroId = null; rodando = false; ultimoQuadro = null; velocidade = 0;
  }
  ouvir(document, "visibilitychange", function () {
    if (document.hidden) {
      if (quadroId !== null) cancelAnimationFrame(quadroId);
      quadroId = null; rodando = false; ultimoQuadro = null;
      if (arrastando) soltarArrasto();
    } else if (tween || modo === "interagindo" || modo === "inercia") {
      if (tween) tween.t0 = null;
      iniciarLaco();
    }
  });

  // ---------- apresentação: dá a volta, mostra a marca nas costas e balança ----------
  function apresentar(tentativas) {
    if (destruido || modo !== "parado" || ligadoOuLigando() || temInteracao) return;
    const preciso = ["offp00", "offc180", "offc060", "offc300", "offc120", "offc240", "offp50", "offm25"];
    if (!preciso.map(pronta).every(Boolean)) {
      if ((tentativas || 0) < 12) agendarMov(function () { apresentar((tentativas || 0) + 1); }, 400);
      return;
    }
    modo = "apresentando";
    entrarGiro();
    const alto = innerWidth <= 700 ? -3 : -6;
    animar([
      { para: 180, ms: 520, sobe: alto },        // vira de costas
      { para: 180, ms: 800, sobe: alto },        // segura: dá para ler a marca de quem fez
      { para: 360, ms: 520, sobe: 0 },           // termina a volta
    ], function () {
      angulo = 0;
      animar([
        { para: 40, ms: 260, sobe: alto / 2 },
        { para: -25, ms: 380 },
        { para: 0, ms: 260, sobe: 0 },
        { balanco: true, centro: 0, amp: 10, ms: 3500 },
        { balanco: true, centro: 0, amp: 10, ms: 3500 },
      ], function () { angulo = 0; sobe = 0; mostrar(); modo = "parado"; sairGiro(); });
    });
  }
  function interromper() {
    limparMovimento();
    if (modo === "apresentando" || modo === "inercia") { pararTudo(); modo = "parado"; angulo = norm(angulo); }
  }

  // ---------- arrastar para girar (mouse ou dedo): dá a volta completa, inclusive de costas ----------
  let arrastando = null;
  ouvir(consoleCuca, "pointerdown", function (e) {
    if (ligadoOuLigando() || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (e.target.closest && e.target.closest(".energia")) return;   // a chave continua sendo uma chave
    arrastando = { x: e.clientX, y: e.clientY, a0: norm(angulo), i0: inclin, moveu: false, id: e.pointerId,
      ultimoX: e.clientX, ultimoT: performance.now() };
  });
  ouvir(window, "pointermove", function (e) {
    if (!arrastando || e.pointerId !== arrastando.id) return;
    const dx = e.clientX - arrastando.x, dy = e.clientY - arrastando.y;
    if (!arrastando.moveu) {
      if (Math.abs(dx) + Math.abs(dy) < 6) return;
      arrastando.moveu = true;
      interromper(); pararTudo();
      temInteracao = true;
      modo = "arrastando";
      carregarResto(); carregarInclinadas();
      entrarGiro();
      try { consoleCuca.setPointerCapture(e.pointerId); } catch (erro) { /* tudo bem */ }
    }
    const agora = performance.now(), dt = Math.max(8, agora - arrastando.ultimoT);
    velocidade = Math.max(-0.9, Math.min(0.9, (e.clientX - arrastando.ultimoX) * 1.05 / dt));
    arrastando.ultimoX = e.clientX; arrastando.ultimoT = agora;
    angulo = arrastando.a0 + dx * 1.05;                             // cerca de 343 px = 1 volta
    inclin = LEVE ? 0 : Math.max(-20, Math.min(20, arrastando.i0 - dy * 0.14));
    mostrar();
  });
  function soltarArrasto(e) {
    if (!arrastando || (e && e.pointerId !== arrastando.id)) return;
    const moveu = arrastando.moveu;
    const ponto = { x: arrastando.x, y: arrastando.y };
    if (!e || e.type !== "pointerup" || performance.now() - arrastando.ultimoT > 100) velocidade = 0;
    try { consoleCuca.releasePointerCapture(arrastando.id); } catch (erro) { /* captura já liberada */ }
    arrastando = null;
    if (!moveu) {
      // Um toque (sem arrastar) na chave ON/OFF ou na área dos botões liga o console; segurar e arrastar gira.
      if (e && e.type === "pointerup") {
        const r = consoleCuca.getBoundingClientRect();
        const fx = (ponto.x - r.left) / r.width, fy = (ponto.y - r.top) / r.height;
        if (fy > 0.70 || (fy < 0.14 && fx < 0.5)) {
          const botao = document.getElementById("ligar-botao");
          if (botao) botao.click();
        }
      }
      return;
    }
    if (Math.abs(velocidade) > 0.008) { modo = "inercia"; iniciarLaco(); }
    else voltarFrente();
  }
  function voltarFrente() {
    // Após a inércia, volta de frente pelo caminho mais curto.
    modo = "apresentando";
    const frente = Math.round(angulo / 360) * 360;
    animar([{ para: angulo, ms: 350 }, { para: frente, ms: 550 }], function () {
      angulo = 0; inclin = 0; sobe = 0; mostrar(); modo = "parado"; sairGiro();
    });
  }
  ouvir(window, "pointerup", soltarArrasto);
  ouvir(window, "pointercancel", soltarArrasto);
  ouvir(window, "blur", function () { soltarArrasto(); soltar(); });

  // ---------- mouse (só com ponteiro preciso): x = giro, y = inclinação ----------
  function seguir(novoAlvo, novaInclin) {
    if (ligadoOuLigando() || arrastando) return;
    interromper();
    temInteracao = true;
    modo = "interagindo";
    entrarGiro();
    angulo = norm(angulo);
    alvo = Math.max(-50, Math.min(50, novoAlvo));
    alvoInclin = LEVE ? 0 : Math.max(-20, Math.min(20, novaInclin));
    if (alvoInclin !== 0) carregarInclinadas();
    iniciarLaco();
  }
  function soltar() {
    if (modo !== "interagindo") return;
    modo = "apresentando";
    animar([{ para: 0, ms: 280, sobe: 0 }], function () { inclin = 0; modo = "parado"; sairGiro(); });
  }
  ouvir(window, "mousemove", function (e) {
    if (!ponteiroFino.matches || e.pointerType === "touch") return;
    const r = consoleCuca.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / (innerWidth / 2);
    const dy = (e.clientY - (r.top + r.height / 2)) / (innerHeight / 2);
    seguir(dx * 55, -dy * 26);
  });
  ouvir(document, "mouseleave", soltar);

  // ---------- celular: inclinar o aparelho gira o console ----------
  let baseGama = null, baseBeta = null;
  function aoInclinar(e) {
    if (e.gamma === null || e.gamma === undefined || ligadoOuLigando()) return;
    if (baseGama === null) { baseGama = e.gamma; baseBeta = e.beta; }
    const g = e.gamma - baseGama;
    const b = (e.beta || 0) - baseBeta;
    baseGama += g * 0.004; baseBeta += b * 0.004;   // a "posição de descanso" acompanha devagar
    seguir(g * 1.5, LEVE ? 0 : -b * 0.6);
  }
  function ativarGiroscopio() {
    if (destruido || giroscopioAtivo || window.isSecureContext === false) return;
    giroscopioAtivo = true;
    ouvir(window, "deviceorientation", aoInclinar);
  }
  let giroscopioAtivo = false;
  const botaoInclinar = document.getElementById("inclinar-celular");
  const precisaPermissao = typeof DeviceOrientationEvent !== "undefined" &&
    typeof DeviceOrientationEvent.requestPermission === "function";
  if (typeof DeviceOrientationEvent !== "undefined" && !ponteiroFino.matches) {
    if (precisaPermissao) {
      if (botaoInclinar) {           // iPhone: o navegador exige um toque da pessoa
        botaoInclinar.hidden = false;
        ouvir(botaoInclinar, "click", function () {
          DeviceOrientationEvent.requestPermission().then(function (r) {
            if (r === "granted") ativarGiroscopio();
            botaoInclinar.hidden = true;
          }).catch(function () { botaoInclinar.hidden = true; });
        });
      }
    } else {
      ativarGiroscopio();            // Android: já funciona
    }
  }

  // ---------- giro de ligar (rápido) ----------
  function ligar(fim) {
    if (destruido) return;
    const meu = ++token;
    interromper();
    pararTudo();
    cancelarArrasto();
    modo = "ligando";
    prefixo = "off";
    angulo = norm(angulo);
    carregarLigadas();
    let iniciado = false;
    let concluido = false;
    function concluir() {
      if (destruido || concluido || meu !== token) return;
      concluido = true;
      limparMovimento(); pararTudo();
      angulo = 0; sobe = 0; inclin = 0; prefixo = "off";
      modo = "parado"; sairGiro();
      fim();
    }
    function iniciar() {
      if (destruido || concluido || iniciado || meu !== token) return; iniciado = true;
      entrarGiro();
      const dist = Math.abs(angulo - MIN);
      animar([
        { para: MIN, ms: Math.max(100, 300 * dist / 100), sobe: 0 },
        { para: MIN, ms: 100 },                        // mostra a chave
        { para: MIN, ms: 70, pref: "on" },              // chave ligada + antena acesa
        { para: 0, ms: 450, ease: saida },
        { para: 0, ms: 100 },
      ], concluir);
    }
    const esperar = function () {
      if (destruido || concluido || meu !== token || modo !== "ligando") return;
      let todas = true;
      for (let g = MIN; g <= 0; g += 5) if (!pronta("on" + sinal(g))) todas = false;
      if (!todas) { agendarMov(esperar, 60); return; }
      iniciar();
    };
    // rede de segurança: aba escondida ou animação parada -> conclui sozinho (nunca trava o ligar)
    agendarMov(concluir, 2500);
    agendarMov(function () { if (!iniciado) concluir(); }, 1000);
    esperar();
  }

  // Depois de desligar: o console "chega" e faz a apresentação de novo.
  function repouso() {
    if (destruido) return;
    token++;
    limparMovimento(); cancelarArrasto();
    pararTudo(); sairGiro(); modo = "parado"; angulo = 0; inclin = 0; sobe = 0; prefixo = "off"; temInteracao = false;
    nivelAtual = 0;
    agendarMov(apresentar, 1500);
  }
  function cancelarArrasto() {
    if (!arrastando) return;
    try { consoleCuca.releasePointerCapture(arrastando.id); } catch (erro) { /* captura já liberada */ }
    arrastando = null;
  }
  function destruir() {
    destruido = true; token++;
    limparMovimento(); limparAgenda(); cancelarArrasto(); pararTudo(); sairGiro();
    ouvintes.forEach(function (remover) { remover(); });
    ouvintes.length = 0;
    cache.forEach(function (registro) { registro.im.onload = registro.im.onerror = null; });
    cache.clear(); fila.length = 0;
    modo = "parado";
  }

  window.GiroConsole = {
    ocupado: function () { return modo === "ligando"; },
    ligar: ligar,
    repouso: repouso,
    ativo: function () { return !destruido; },
    destruir: destruir,
  };

  ouvir(window, "pagehide", function (e) { if (!e.persisted) destruir(); });
  agendar(function () { carregarResto(); carregarInclinadas(); }, 200);
  agendarMov(apresentar, 1500);
})();
