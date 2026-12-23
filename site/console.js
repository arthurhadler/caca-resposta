// Caça-Resposta · console Cuca-8 (site).
// Liga o console, mostra a abertura e transforma os botões do console em teclas do jogo.
// O jogo em si é o mesmo do caca-resposta (jogo.js); aqui não tem regra de jogo.
// Letreiro decorativo: desenhado uma vez, independente dos estados e do giro.
(function () {
  "use strict";
  const titulo = document.getElementById("arcade-titulo");
  const alternativa = document.getElementById("arcade-titulo-alternativo");
  const fonte = window.FONTE_PIXEL;
  if (!titulo || !alternativa || !fonte) return;
  const contexto = titulo.getContext("2d");
  if (!contexto) return;
  titulo.width = fonte.largura("CAÇA-RESPOSTA", 2);
  titulo.height = fonte.altura * 2;
  contexto.imageSmoothingEnabled = false;
  fonte.desenhar(contexto, "CAÇA-RESPOSTA", 0, 0, "#b4d9e4", 2);
  titulo.style.width = titulo.width + "px";
  titulo.hidden = false;
  alternativa.hidden = true;
})();

(function () {
  "use strict";

  const corpo = document.body;
  const consoleCuca = document.querySelector(".console");
  const energia = document.getElementById("energia");
  const abertura = document.getElementById("abertura");
  const aberturaNome = document.getElementById("abertura-nome");
  const aberturaSub = document.getElementById("abertura-sub");
  const janela = document.getElementById("janela");
  const Som = window.Som;
  const movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)");

  let ligado = false;
  let iniciando = false;      // abertura ou mergulho acontecendo: teclas não vão para o jogo
  let mergulhando = false;
  let jaAbriu = false;        // a abertura completa só aparece na primeira vez
  let temporizadores = new Set();

  function agendar(acao, atraso) {
    const id = setTimeout(function () { temporizadores.delete(id); acao(); }, atraso);
    temporizadores.add(id);
  }
  function limparAgenda() { temporizadores.forEach(clearTimeout); temporizadores.clear(); }

  // ---------- Ligar e desligar ----------
  // Ligar tem peso: a lampadinha carrega (0,45 s), o console comprime, CLUNK, recuo,
  // e começa a cena de abertura "a resposta vira caminho" (só na primeira vez).
  function ligar() {
    if (ligado) return;
    ligado = true;
    iniciando = true;
    corpo.classList.remove("desligado");
    energia.setAttribute("aria-pressed", "true");
    energia.setAttribute("aria-label", "Desligar o console");
    inclinar(0, 0);
    window.FundoPistas.definirLigado(true);

    // Giro de ligar (giro.js): o console gira até mostrar a chave, liga e volta à frente.
    const giro = window.GiroConsole;
    if (!movimentoReduzido.matches && giro && giro.ativo()) {
      if (Som && !jaAbriu) Som.tocar("carregar");
      giro.ligar(function () {
        if (!ligado) return;
        consoleCuca.classList.add("ligado", "iniciando");
        if (Som) Som.tocar("clunk");
        if (jaAbriu) { agendar(terminarAbertura, 450); return; }
        consoleCuca.classList.add("impacto");
        comecarCena(true);
        agendar(function () { consoleCuca.classList.remove("impacto"); }, 450);
      });
      return;
    }

    if (movimentoReduzido.matches) {
      consoleCuca.classList.add("ligado");
      terminarAbertura();
      return;
    }
    if (jaAbriu) {
      consoleCuca.classList.add("ligado", "iniciando");
      if (Som) Som.tocar("clunk");
      agendar(terminarAbertura, 450);
      return;
    }
    consoleCuca.classList.add("carregando");
    if (Som) Som.tocar("carregar");
    agendar(function () {
      consoleCuca.classList.remove("carregando");
      consoleCuca.classList.add("ligado", "impacto", "iniciando");
      if (Som) Som.tocar("clunk");
      comecarCena(true);
    }, 450);
    agendar(function () { consoleCuca.classList.remove("impacto"); }, 900);
  }

  // ---------- Cena de abertura: "a resposta vira caminho" ----------
  // O bonequinho chuta uma resposta, a ponte de números desaba; ele procura uma pista,
  // e a pista vira um caminho firme. Tudo calculado pelo tempo t (dá para pular a qualquer hora).
  const DURACAO_CENA = 8600;   // em "tempo de cena" (ms); o relógio real é mais lento (VEL)
  const VEL = 0.7;             // 0,7 = a cena roda 30% mais devagar que o roteiro (pedido do Arthur)
  const PAUSA_START = 4500;    // quanto tempo o "APERTE START" fica antes da cena repetir (ms reais)
  function em(ms) { return ms / VEL; }
  let cenaRodando = false;     // evita dois desenhos ao mesmo tempo quando a cena repete
  const aberturaPular = document.getElementById("abertura-pular");
  const creditos = document.getElementById("abertura-creditos");
  const DURACAO_CREDITOS = 16000;
  const arte = document.getElementById("abertura-arte");
  const g = arte.getContext("2d");
  const mascote = document.createElement("canvas"); // bonequinho 16x16, ampliado sem borrar
  mascote.width = 16; mascote.height = 16;
  const gm = mascote.getContext("2d");
  const estrelasTela = Array.from({ length: 26 }, function () {
    return { x: Math.floor(Math.random() * 208), y: 26 + Math.floor(Math.random() * 80), f: Math.random() * 6 };
  });
  let inicioCena = 0;

  // Cenário (em pixels da tela de 208 x 176)
  const CHAO = 128;                 // altura do chão
  const VAO_INI = 72, VAO_FIM = 136; // o buraco entre as duas plataformas
  const BLOCO = { x: 146, y: CHAO - 16 };
  const CHUTE = ["R", "$", "5", "0"];
  const PISTA = ["G", "R", "Á", "T", "I", "S"];

  function entre(t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }
  function suave(u) { return u * u * (3 - 2 * u); }

  // primeira = true na primeira vez (com efeitos sonoros); depois ela repete em silêncio
  // (só a música de título), como a demonstração dos jogos antigos.
  function comecarCena(primeira) {
    creditos.hidden = true;
    aberturaPular.textContent = "qualquer tecla pula ▸";
    aberturaPular.classList.remove("start");
    aberturaNome.className = "abertura-pedido";
    aberturaSub.className = "abertura-legenda";
    aberturaNome.textContent = "";
    aberturaSub.textContent = "";
    abertura.classList.add("visivel");
    inicioCena = performance.now();

    const pedido = "Quanto custa entrar no Museu da Lua?";
    [...pedido].forEach(function (letra, i) {
      agendar(function () { aberturaNome.textContent += letra; }, em(400 + i * 28));
    });
    falaCena = "";
    // a fala sai num balão ao lado do mascote, desenhado no canvas (como no jogo)
    const legenda = function (texto, ms) { agendar(function () { falaCena = texto; }, em(ms)); };
    const som = function (nome, ms) { if (primeira) agendar(function () { if (Som && !document.hidden) Som.tocar(nome); }, em(ms)); };
    legenda("Fácil! Deve ser R$ 50.", 1600);
    CHUTE.forEach(function (_, i) { som("blip", 1900 + i * 150); });
    legenda("Opa... eu inventei esse número!", 3250);
    som("erro", 3300);
    legenda("Melhor procurar uma pista...", 4200);
    som("colocar", 5000);
    som("explosao", 5600);
    legenda("Pista: entrada GRÁTIS!", 5900);
    som("pista", 5900);
    legenda("Com pista, a resposta aguenta o peso.", 6800);
    agendar(function () {
      falaCena = "";
      aberturaNome.textContent = "Caça-Resposta";
      aberturaNome.className = "abertura-pedido titulo-final";
      aberturaSub.textContent = "COMO A IA PENSA?";
      aberturaSub.className = "abertura-legenda titulo-final";
      if (Som && primeira) Som.tocar("ligar");
    }, em(7600));
    // fim da cena: "APERTE START" piscando + música de título; se ninguém apertar, repete
    agendar(function () {
      aberturaPular.textContent = "APERTE START";
      aberturaPular.classList.add("start");
      if (Som && !document.hidden) Som.destravar();
    }, em(DURACAO_CENA));
    // depois do START: os créditos sobem na tela; depois a cena repete
    agendar(function () {
      creditos.style.setProperty("--altura-tela", visor.clientHeight + "px");
      creditos.hidden = false;
      const rolo = creditos.querySelector(".rolo");
      rolo.style.animation = "none"; void rolo.offsetWidth; rolo.style.animation = ""; // reinicia a rolagem
    }, em(DURACAO_CENA) + PAUSA_START);
    agendar(function () { comecarCena(false); }, em(DURACAO_CENA) + PAUSA_START + DURACAO_CREDITOS);
    if (!cenaRodando) { cenaRodando = true; desenharCena(); }
  }

  // Escolhe a maior escala inteira que cabe, preservando palavras inteiras.
  function textoPixel(texto, x, y, largura, altura, escalaMaxima, cor) {
    const fonte = window.FONTE_PIXEL;
    const palavras = texto.split(/\s+/);
    for (let escala = escalaMaxima; escala >= 1; escala--) {
      if (palavras.some(function (palavra) { return fonte.largura(palavra, escala) > largura; })) continue;
      const linhas = fonte.quebrar(texto, largura, escala).split("\n");
      const passo = fonte.altura * escala + escala;
      if (linhas.length * passo - escala > altura) continue;
      linhas.forEach(function (linha, i) {
        fonte.desenhar(g, linha, Math.round(x + (largura - fonte.largura(linha, escala)) / 2),
          Math.round(y + i * passo), cor, escala);
      });
      return;
    }
  }

  // Ladrilho com letra bitmap e limites inteiros, inclusive durante o voo.
  function ladrilho(x, y, w, letra, fundo, cor) {
    x = Math.round(x); y = Math.round(y);
    g.fillStyle = "#081723"; g.fillRect(x, y, w, 12);
    g.fillStyle = fundo; g.fillRect(x + 1, y + 1, w - 2, 10);
    textoPixel(letra, x + 1, y + 2, w - 2, 8, 1, cor);
  }

  function desenharMascote(x, y, expressao, lampada) {
    gm.clearRect(0, 0, 16, 16);
    if (window.desenharMascote) window.desenharMascote(gm, 0, 0, expressao, lampada);
    g.drawImage(mascote, Math.round(x), Math.round(y), 32, 32);
  }

  // Balão de fala em HTML (texto nítido, como no jogo), colocado sobre a cabeça do mascote.
  let falaCena = "";
  const balaoFala = document.createElement("div");
  balaoFala.className = "fala-mascote";
  abertura.appendChild(balaoFala);
  let falaMostrada = null;
  function balaoDeFala(texto, mx, my) {
    if (!texto) { if (falaMostrada !== "") { balaoFala.style.display = "none"; falaMostrada = ""; } return; }
    if (falaMostrada !== texto) { balaoFala.textContent = texto; balaoFala.style.display = "block"; falaMostrada = texto; }
    const largTela = abertura.clientWidth, altTela = abertura.clientHeight;
    const cx = (mx + 16) / 208 * largTela;
    const w = balaoFala.offsetWidth;
    const esq = Math.max(4, Math.min(largTela - w - 4, cx - w / 2));
    balaoFala.style.left = esq + "px";
    balaoFala.style.top = Math.max(altTela * 0.3, (my - 7) / 176 * altTela) + "px";
    balaoFala.style.setProperty("--ponta", Math.max(10, Math.min(w - 10, cx - esq)) + "px");
  }

  // A Bia faz o pedido no canto da tela e reage ao que acontece (retratos de js/bia.js).
  const retratosBia = {};
  function retratoBiaCanvas(nome) {
    const bia = window.BIA;
    if (!bia || !bia.expressoes) return null;
    if (!retratosBia[nome]) {
      const c = document.createElement("canvas");
      c.width = c.height = 16;
      const cx = c.getContext("2d");
      (bia.expressoes[nome] || bia.expressoes.normal).forEach(function (linha, y) {
        Array.from(linha).forEach(function (cor, x) {
          if (bia.paleta[cor]) { cx.fillStyle = bia.paleta[cor]; cx.fillRect(x, y, 1, 1); }
        });
      });
      retratosBia[nome] = c;
    }
    return retratosBia[nome];
  }

  function desenharBiaAbertura(t) {
    const nome = t < 3.25 ? "normal" : t < 4.2 ? "surpresa" : t < 5.9 ? "relogio" : "feliz";
    const img = retratoBiaCanvas(nome);
    if (!img || t < 0.2) return;
    g.fillStyle = "#102335"; g.fillRect(5, 5, 36, 36);
    g.fillStyle = "#ffd23f";
    g.fillRect(4, 4, 38, 1); g.fillRect(4, 41, 38, 1); g.fillRect(4, 4, 1, 38); g.fillRect(41, 4, 1, 38);
    g.drawImage(img, 7, 7, 32, 32);
  }

  function desenharCena() {
    if (!iniciando || mergulhando) { cenaRodando = false; return; }
    const t = (performance.now() - inicioCena) / 1000 * VEL;
    g.imageSmoothingEnabled = false;

    // 0 a 0,3 s: estática de TV ligando
    if (t < 0.3) {
      for (let y = 0; y < 176; y += 2) {
        for (let x = 0; x < 208; x += 2) {
          const v = Math.random() * 255 | 0;
          g.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
          g.fillRect(x, y, 2, 2);
        }
      }
      requestAnimationFrame(desenharCena);
      return;
    }

    // céu e estrelas
    g.fillStyle = "#071a2a"; g.fillRect(0, 0, 208, 176);
    estrelasTela.forEach(function (s) {
      g.fillStyle = Math.sin(t * 4 + s.f) > 0.2 ? "#b4d9e4" : "#2b4a5e";
      g.fillRect(s.x, s.y, 1, 1);
    });
    // lua e museu (lá na direita)
    g.fillStyle = "#e8e2c4"; g.beginPath(); g.arc(184, 40, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#071a2a"; g.beginPath(); g.arc(188, 37, 6, 0, Math.PI * 2); g.fill(); // lua crescente
    g.fillStyle = "#3a5a73"; g.fillRect(176, 98, 30, 30);
    g.fillStyle = "#4f7896"; g.fillRect(174, 94, 34, 5);
    g.fillStyle = "#ffd23f"; g.fillRect(187, 110, 8, 18);

    // plataformas
    g.fillStyle = "#1e4a63"; g.fillRect(0, CHAO, VAO_INI, 48); g.fillRect(VAO_FIM, CHAO, 208 - VAO_FIM, 48);
    g.fillStyle = "#3fe0c5"; g.fillRect(0, CHAO, VAO_INI, 2); g.fillRect(VAO_FIM, CHAO, 208 - VAO_FIM, 2);
    g.fillStyle = "#020a12"; g.fillRect(VAO_INI, CHAO, VAO_FIM - VAO_INI, 48);

    // bloco "Preços" (até a explosão em 5,6 s)
    if (t < 5.6) {
      g.fillStyle = "#8a5a32"; g.fillRect(BLOCO.x, BLOCO.y, 16, 16);
      g.fillStyle = "#5e3c20"; g.fillRect(BLOCO.x, BLOCO.y + 7, 16, 2);
      g.fillStyle = "#081d31"; g.fillRect(BLOCO.x + 3, BLOCO.y + 3, 10, 10);
      textoPixel("$", BLOCO.x + 3, BLOCO.y + 3, 10, 10, 1, "#ffd23f");
    }

    // ponte do chute: aparece (1,9 s), vira "?" (3,2 s) e cai (3,6 s)
    const wChute = (VAO_FIM - VAO_INI) / CHUTE.length;
    CHUTE.forEach(function (letra, i) {
      const surge = 1.9 + i * 0.15;
      if (t < surge) return;
      const virou = t > 3.2 + i * 0.08;
      let y = CHAO;
      if (t > 3.6) { const q = t - 3.6 - i * 0.05; if (q > 0) y += 120 * q * q; }
      if (y > 176) return;
      ladrilho(VAO_INI + i * wChute, y, wChute, virou ? "?" : letra, virou ? "#7a2e3a" : "#ffd23f", virou ? "#ffb3b3" : "#081d31");
    });

    // ponte da pista: letras voam do bilhete (6,1 s) para o vão e viram chão firme
    const limitePista = function (i) { return VAO_INI + Math.floor(i * (VAO_FIM - VAO_INI) / PISTA.length); };
    if (t > 5.9 && t < 6.3) {
      g.fillStyle = "#f4ecd6"; g.fillRect(BLOCO.x - 10, BLOCO.y - 4, 38, 12);
      textoPixel("GRÁTIS", BLOCO.x - 9, BLOCO.y - 2, 36, 8, 1, "#081723");
    }
    PISTA.forEach(function (letra, i) {
      const u = suave(entre(t, 6.1 + i * 0.07, 6.6 + i * 0.07));
      if (u <= 0) return;
      const x0 = BLOCO.x - 4 + i * 4, y0 = BLOCO.y - 4;
      const x1 = limitePista(i), y1 = CHAO;
      const x = x0 + (x1 - x0) * u;
      const y = y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 24;
      ladrilho(x, y, limitePista(i + 1) - limitePista(i), letra, "#3fe0c5", "#081d31");
    });

    // explosão no bloco (5,6 s a 5,9 s)
    if (t > 5.6 && t < 5.9) {
      const r = 4 + (t - 5.6) * 50;
      g.fillStyle = "#ff9a3c"; g.fillRect(BLOCO.x + 8 - r, BLOCO.y + 6, r * 2, 4); g.fillRect(BLOCO.x + 6, BLOCO.y + 8 - r, 4, r * 2);
      g.fillStyle = "#ffd23f"; g.fillRect(BLOCO.x + 4, BLOCO.y + 4, 8, 8);
    }

    // bomba em arco (5,0 s a 5,6 s)
    if (t > 5.0 && t < 5.6) {
      const u = entre(t, 5.0, 5.6);
      const bx = 52 + (BLOCO.x + 4 - 52) * u, by = 100 - Math.sin(u * Math.PI) * 50 + (BLOCO.y + 4 - 100) * u;
      g.fillStyle = "#10161f"; g.fillRect(bx, by, 8, 8);
      g.fillStyle = "#ff9a3c"; g.fillRect(bx + 6, by - 2, 2, 2);
    }

    // o bonequinho
    let mx = 20, my = CHAO - 32, expr = "normal", lamp = false;
    if (t < 0.8) { my = -32 + (CHAO - 32 + 32) * suave(entre(t, 0.3, 0.8)); }
    else if (t < 2.6) { lamp = t > 1.6 && Math.floor(t * 8) % 2 === 0; expr = t > 1.6 ? "feliz" : "normal"; }
    else if (t < 3.6) { mx = 20 + 52 * suave(entre(t, 2.6, 3.2)); my -= Math.abs(Math.sin(t * 14)) * 2 * (t < 3.2 ? 1 : 0); }
    else if (t < 4.6) {
      // cai e fica pendurado pela antena na beirada
      const u = entre(t, 3.6, 3.85);
      mx = 72 - 16 * u; my = (CHAO - 32) + (30) * u;
      mx += Math.sin(t * 30) * (t < 4.1 ? 1 : 0);
      lamp = Math.floor(t * 12) % 3 === 0;
    } else if (t < 5.0) {
      const u = suave(entre(t, 4.6, 5.0));
      mx = 56 - 20 * u; my = (CHAO - 2) - 30 * u;
      lamp = true;
    } else if (t < 6.8) { mx = 36; lamp = true; expr = t > 5.9 ? "feliz" : "normal"; }
    else { mx = 36 + 120 * suave(entre(t, 6.8, 7.6)); my -= Math.abs(Math.sin(t * 14)) * 2; expr = "feliz"; lamp = true; }

    // facho de luz da lampadinha até o bloco (4,2 s a 5,0 s)
    if (t > 4.2 && t < 5.0) {
      g.fillStyle = "rgba(255, 230, 120, 0.22)";
      g.beginPath();
      g.moveTo(mx + 16, my + 4);
      g.lineTo(BLOCO.x - 2, BLOCO.y - 4);
      g.lineTo(BLOCO.x - 2, BLOCO.y + 20);
      g.closePath();
      g.fill();
    }

    desenharMascote(mx, my, expr, lamp);
    balaoDeFala(t < 7.6 ? falaCena : "", mx, my);

    if (t < 7.6) desenharBiaAbertura(t);

    if (t >= 7.6) {
      textoPixel("Caça-Resposta", 8, 48, 192, 36, 2, "#f4f4f4");
      textoPixel("COMO A IA PENSA?", 8, 94, 192, 20, 1, "#b4d9e4");
    }

    requestAnimationFrame(desenharCena);
  }

  function terminarAbertura() {
    if (mergulhando) return;
    limparAgenda();
    consoleCuca.classList.remove("carregando", "impacto");
    consoleCuca.classList.add("ligado");
    creditos.hidden = true;
    jaAbriu = true;
    inclinar(0, 0);
    consoleCuca.classList.remove("iniciando");
    abertura.classList.remove("visivel");
    mergulhar();
  }

  // ---------- Mergulho: a câmera entra na tela do console e o jogo abre grande ----------
  const visor = document.querySelector(".visor");
  const caixaGrande = document.getElementById("caixa-grande");
  const pecasDaTela = ["tela", "balao", "nuvem"].map(function (id) { return document.getElementById(id); });

  // Os mesmos botões conservam seus ouvintes ao mudar de lugar.
  const gruposControles = [".direcional", ".acoes", ".sistema"].map(function (seletor) {
    const elemento = document.querySelector(seletor);
    const origem = document.createComment("Origem dos controles");
    elemento.before(origem);
    return { elemento: elemento, origem: origem };
  });
  const controlesGrandes = document.createElement("div");
  controlesGrandes.className = "controles-grandes";
  document.getElementById("palco-grande").appendChild(controlesGrandes);

  function moverControles(grande) {
    gruposControles.forEach(function (grupo) {
      if (grande) controlesGrandes.appendChild(grupo.elemento);
      else grupo.origem.after(grupo.elemento);
    });
  }

  function revelarPaineis(visivel) {
    document.querySelectorAll(".revela").forEach(function (painel) {
      painel.inert = !visivel;
      painel.setAttribute("aria-hidden", String(!visivel));
    });
  }
  revelarPaineis(false);

  // Tamanho em que o mapa vai ficar na tela grande (a mesma conta do jogo.js: escala inteira).
  function escalaGrande() {
    const larguraLivre = innerWidth > 1100 ? innerWidth - 250 - 270 - 56 - 32 : innerWidth - 32;
    return Math.max(1, Math.floor(Math.min((larguraLivre - 10) / 208, (innerHeight - 232) / 176)));
  }

  function moverTela(destino, antesDe) {
    pecasDaTela.forEach(function (n) { destino.insertBefore(n, antesDe || null); });
    window.dispatchEvent(new Event("resize")); // o jogo recalcula a escala e os balões
  }

  function mergulhar() {
    if (movimentoReduzido.matches) { abrirTelaGrande(); return; }
    mergulhando = true;
    if (Som) Som.tocar("mergulho");
    const r = consoleCuca.getBoundingClientRect();
    const v = visor.getBoundingClientRect();
    const larguraFinal = 208 * escalaGrande();
    const s = larguraFinal / v.width;
    const alvoX = innerWidth / 2;
    const alvoY = Math.min(innerHeight / 2 + 40, 150 + (176 * escalaGrande()) / 2);
    const dx = alvoX - (v.left + v.width / 2);
    const dy = alvoY - (v.top + v.height / 2);
    consoleCuca.style.transformOrigin = (v.left + v.width / 2 - r.left) + "px " + (v.top + v.height / 2 - r.top) + "px";
    consoleCuca.classList.add("mergulhando");
    consoleCuca.style.transform = "translate(" + dx + "px, " + dy + "px) scale(" + s + ")";
    agendar(abrirTelaGrande, 870);
  }

  function abrirTelaGrande() {
    mergulhando = false;
    iniciando = false;
    consoleCuca.classList.remove("mergulhando");
    consoleCuca.style.transform = "";
    consoleCuca.style.transformOrigin = "";
    corpo.classList.add("tela-grande");
    window.FundoPistas.definirTelaGrande(true);
    moverTela(caixaGrande);
    moverControles(true);
    revelarPaineis(true);
    window.dispatchEvent(new Event("foco-jogo"));
    if (Som) Som.destravar(); // começa a trilha (o navegador já liberou o áudio no clique/tecla)
  }

  // Volta ao console (botão "Console" da barra): a tela encolhe de volta e o console desliga.
  function voltarAoConsole() {
    if (!corpo.classList.contains("tela-grande")) return;
    corpo.classList.remove("tela-grande");
    window.FundoPistas.definirTelaGrande(false);
    energia.focus({ preventScroll: true });
    revelarPaineis(false);
    moverControles(false);
    moverTela(visor, document.getElementById("abertura"));
    desligar();
  }
  document.getElementById("botao-console").addEventListener("click", function () {
    voltarAoConsole();
  });

  function desligar() {
    if (!ligado) return;
    limparAgenda();
    if (corpo.classList.contains("tela-grande")) { voltarAoConsole(); return; }
    ligado = false;
    iniciando = false;
    mergulhando = false;
    consoleCuca.classList.remove("mergulhando");
    consoleCuca.style.transform = "";
    corpo.classList.add("desligado");
    window.FundoPistas.definirLigado(false);
    consoleCuca.classList.remove("ligado", "iniciando");
    abertura.classList.remove("visivel");
    energia.setAttribute("aria-pressed", "false");
    energia.setAttribute("aria-label", "Ligar o console");
    if (Som) Som.pararMusica();
    if (window.GiroConsole) window.GiroConsole.repouso();
  }

  // Clicar/tocar no console (ou no botão "Ligar") liga: a chave some enquanto o console gira.
  document.getElementById("ligar-botao").addEventListener("click", function () { ligar(); });

  energia.addEventListener("click", function () {
    if (ligado) desligar(); else ligar();

  });

  // Desligado ou ligando: qualquer tecla liga (ou pula a abertura) e NÃO chega ao jogo.
  // Fica na fase de captura, então roda antes do teclado do jogo.
  window.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.code === "Tab") return;
    if (!ligado) { e.preventDefault(); e.stopImmediatePropagation(); ligar(); return; }
    if (iniciando) { e.preventDefault(); e.stopImmediatePropagation(); if (!mergulhando && !e.repeat && !giroOcupado()) terminarAbertura(); }
  }, true);

  // Na demonstração, clicar/tocar na tela também é "Start".
  visor.addEventListener("pointerdown", function () {
    if (iniciando && !mergulhando && !giroOcupado()) terminarAbertura();
  });

  // ---------- Botões do console viram teclas do jogo ----------
  function giroOcupado() { return !!(window.GiroConsole && window.GiroConsole.ocupado()); }
  function enviarTecla(codigo, tipo) {
    window.dispatchEvent(new KeyboardEvent(tipo, { code: codigo, key: codigo, bubbles: true }));
  }

  // "A" é bomba durante o jogo e "confirmar" (Enter) quando a janela da porta está aberta.
  function codigoDoBotao(botao) {
    const t = botao.dataset.tecla;
    if (t === "A") return janela.hidden ? "Space" : "Enter";
    return t;
  }

  document.querySelectorAll(".console [data-tecla]").forEach(function (botao) {
    let codigoApertado = null;
    botao.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      if (!ligado) { ligar(); return; }
      if (iniciando) { if (!giroOcupado()) terminarAbertura(); return; }
      try { botao.setPointerCapture(e.pointerId); } catch (erro) { /* sem captura: tudo bem */ }
      botao.classList.add("pressionado");
      codigoApertado = codigoDoBotao(botao);
      enviarTecla(codigoApertado, "keydown");
    });
    function soltar() {
      botao.classList.remove("pressionado");
      if (codigoApertado) enviarTecla(codigoApertado, "keyup");
      codigoApertado = null;
    }
    botao.addEventListener("pointerup", soltar);
    botao.addEventListener("pointercancel", soltar);
    botao.addEventListener("lostpointercapture", soltar);
    // teclado (Tab + Enter) também funciona nos botões do console
    botao.addEventListener("click", function (e) {
      if (e.detail === 0 && ligado && !iniciando) {
        const c = codigoDoBotao(botao);
        enviarTecla(c, "keydown");
        enviarTecla(c, "keyup");
      }
    });
  });

  // Teclas do teclado físico acendem o botão correspondente do console.
  const TECLA_BOTAO = {
    ArrowUp: ".cima", KeyW: ".cima", ArrowDown: ".baixo", KeyS: ".baixo",
    ArrowLeft: ".esquerda", KeyA: ".esquerda", ArrowRight: ".direita", KeyD: ".direita",
    Space: ".acao-a", Enter: ".acao-a", Escape: ".acao-b",
  };
  function acender(e, ligar) {
    if (!e.isTrusted) return; // as teclas "falsas" dos botões já cuidam do próprio brilho
    const seletor = TECLA_BOTAO[e.code];
    const botao = seletor && document.querySelector(seletor);
    if (botao) botao.classList.toggle("pressionado", ligar);
  }
  window.addEventListener("keydown", function (e) { acender(e, true); });
  window.addEventListener("keyup", function (e) { acender(e, false); });
  window.addEventListener("blur", function () {
    document.querySelectorAll("[data-tecla].pressionado").forEach(function (b) { b.classList.remove("pressionado"); });
  });

  // ---------- Inclinação "3D" seguindo o mouse (só com o console desligado ou ligando) ----------
  // Jogando, o console fica reto: inclinado, a tela de pixel art ficaria borrada.
  function inclinar(dx, dy) {
    consoleCuca.style.setProperty("--ry", (dx * 16).toFixed(2) + "deg");
    consoleCuca.style.setProperty("--rx", (-dy * 12).toFixed(2) + "deg");
    consoleCuca.style.setProperty("--bx", (35 + dx * 70).toFixed(1) + "%");
    consoleCuca.style.setProperty("--by", (25 + dy * 60).toFixed(1) + "%");
  }
  const ponteiroFino = matchMedia("(pointer: fine)");
  window.addEventListener("mousemove", function (e) {
    if (movimentoReduzido.matches || !ponteiroFino.matches) return;
    if (window.GiroConsole && window.GiroConsole.ativo()) return; // o giro por imagens (giro.js) assume o mouse
    if (ligado && !iniciando) return;
    const r = consoleCuca.getBoundingClientRect();
    const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (innerWidth / 2)));
    const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (innerHeight / 2)));
    inclinar(dx, dy);
  });
  document.addEventListener("mouseleave", function () { if (!ligado) inclinar(0, 0); });

  // ---------- Constelação de pistas: uma base estática e um único ciclo ----------
  (() => {
    "use strict";

    const canvas = document.getElementById("estrelas");
    const contexto = canvas.getContext("2d", { alpha: false });
    const base = document.createElement("canvas");
    const desenho = base.getContext("2d", { alpha: false });
    const reserva = consoleCuca;
    const reducao = matchMedia("(prefers-reduced-motion: reduce)");
    const celular = matchMedia("(max-width: 600px)");
    const ESCALA = 2;
    const INTERVALO = 84;
    const DURACAO = 6000;
    const cores = {
      noite: "#0a1320", linha: "#1e4a63", estrela: "#b4d9e4",
      no: "#536b7a", verde: "#3fe0c5", contorno: "#05070f"
    };
    // Matrizes próprias de 7 × 7; cada célula ocupa 2 × 2 px CSS.
    const icones = [
      ["0000000", "0110110", "0120210", "0120210", "0120210", "0111110", "0000000"],
      ["0011100", "0122210", "1220221", "1220111", "1222221", "0122210", "0011100"],
      ["0111100", "0122210", "0122210", "0111210", "0122210", "0111110", "0000000"]
    ];
    let ligado = false;
    let telaGrande = false;
    let largura = 0, altura = 0, exclusao;
    let ligacoes = [];
    let temporizador = null;
    let tempo = 0, instanteAnterior = 0;

    function recortar(g) {
      // O recorte vale também para estrelas, ícones e o ponto em movimento.
      g.beginPath();
      g.rect(0, 0, largura, altura);
      g.rect(exclusao.x, exclusao.y, exclusao.w, exclusao.h);
      g.clip("evenodd");
    }

    function linha(g, a, b) {
      // Segmento reto rasterizado sem suavização, em pixels inteiros.
      let x = a.x, y = a.y;
      const dx = Math.abs(b.x - x), dy = -Math.abs(b.y - y);
      const sx = x < b.x ? 1 : -1, sy = y < b.y ? 1 : -1;
      let erro = dx + dy;
      for (;;) {
        g.fillRect(x, y, 1, 1);
        if (x === b.x && y === b.y) break;
        const dobro = 2 * erro;
        if (dobro >= dy) { erro += dy; x += sx; }
        if (dobro <= dx) { erro += dx; y += sy; }
      }
    }

    function icone(matriz, x, y) {
      desenho.globalAlpha = 0.5;
      matriz.forEach((linha, j) => [...linha].forEach((cor, i) => {
        if (cor === "0") return;
        desenho.fillStyle = cor === "1" ? cores.contorno : cores.linha;
        desenho.fillRect(x + i, y + j, 1, 1);
      }));
      desenho.globalAlpha = 1;
    }

    function preparar() {
      largura = Math.ceil(innerWidth / ESCALA);
      altura = Math.ceil(innerHeight / ESCALA);
      canvas.width = base.width = largura;
      canvas.height = base.height = altura;
      canvas.style.width = largura * ESCALA + "px";
      canvas.style.height = altura * ESCALA + "px";
      contexto.imageSmoothingEnabled = desenho.imageSmoothingEnabled = false;
      // Reserva estável do corpo inteiro: inclui render, antena, giro e flutuação.
      // A caixa sem transformação evita encolher o recorte durante a chegada.
      let esquerda = 0, topo = 0;
      for (let elemento = reserva; elemento; elemento = elemento.offsetParent) {
        esquerda += elemento.offsetLeft;
        topo += elemento.offsetTop;
      }
      esquerda -= scrollX; topo -= scrollY;
      const caixa = reserva.getBoundingClientRect();
      const antena = reserva.querySelector(".antena").getBoundingClientRect();
      const margemGiro = reserva.offsetWidth * 0.16;
      const x = Math.min(esquerda - margemGiro, caixa.left, antena.left) - 16;
      const y = Math.min(topo - reserva.offsetHeight * 0.12 - 10, caixa.top, antena.top) - 16;
      const direita = Math.max(esquerda + reserva.offsetWidth + margemGiro, caixa.right, antena.right) + 16;
      const baixo = Math.max(topo + reserva.offsetHeight * 1.04, caixa.bottom, antena.bottom) + 16;
      exclusao = telaGrande ? { x: 0, y: 0, w: 0, h: 0 } : {
        x: Math.floor(x / ESCALA), y: Math.floor(y / ESCALA),
        w: Math.ceil((direita - x) / ESCALA) + 1,
        h: Math.ceil((baixo - y) / ESCALA) + 1
      };
      desenho.fillStyle = cores.noite;
      desenho.fillRect(0, 0, largura, altura);
      desenho.save();
      recortar(desenho);

      // Distribuição fixa: não há cintilação, sorteio por quadro ou partículas.
      const quantidade = celular.matches ? 24 : 56;
      for (let i = 0; i < quantidade; i++) {
        desenho.globalAlpha = [0.12, 0.2, 0.28][i % 3];
        desenho.fillStyle = cores.estrela;
        desenho.fillRect((i * 97 + 19) % largura, (i * 61 + 11) % altura, 1, 1);
      }
      desenho.globalAlpha = 1;
      ligacoes = [];
      if (!telaGrande) {
        // Duas cadeias independentes: nenhuma ligação cruza o centro.
        // Retrato estreito usa faixas acima/abaixo; paisagem usa as laterais.
        const lateral = exclusao.x >= 22;
        const margem = 10;
        const regioes = lateral ? [
          { x: margem, y: margem, w: exclusao.x - margem * 2, h: altura - margem * 2 },
          { x: exclusao.x + exclusao.w + margem, y: margem,
            w: largura - exclusao.x - exclusao.w - margem * 2, h: altura - margem * 2 }
        ] : [
          { x: margem, y: margem, w: largura - margem * 2, h: exclusao.y - margem * 2 },
          { x: margem, y: exclusao.y + exclusao.h + margem,
            w: largura - margem * 2, h: altura - exclusao.y - exclusao.h - margem * 2 }
        ];
        const posicoes = celular.matches ? [[0.1, 0.35], [0.48, 0.6], [0.86, 0.3]] :
          [[0.12, 0.12], [0.65, 0.29], [0.3, 0.47], [0.8, 0.67], [0.4, 0.87]];
        const cantos = [];
        regioes.forEach((r, lado) => {
          if (r.w < 8 || r.h < 8) return; // Em telas mínimas, preservar o vazio.
          const nos = posicoes.map(([x, y]) => ({
            x: Math.round(r.x + x * (r.w - 2)),
            y: Math.round(r.y + (lado ? 1 - y : y) * (r.h - 2))
          }));
          desenho.fillStyle = cores.linha;
          desenho.globalAlpha = 0.25;
          for (let i = 1; i < nos.length; i++) {
            linha(desenho, nos[i - 1], nos[i]);
            ligacoes.push([nos[i - 1], nos[i]]);
          }
          desenho.fillStyle = cores.no;
          desenho.globalAlpha = 0.45;
          nos.forEach(n => desenho.fillRect(n.x, n.y, 1, 1));
          desenho.globalAlpha = 1;
          cantos.push([r.x, r.y], [r.x + r.w - 7, r.y + r.h - 7]);
        });
        icones.forEach((matriz, i) => {
          if (cantos[i]) icone(matriz, ...cantos[i]);
        });
      }
      desenho.restore();
    }

    function podeAnimar() {
      return ligado && !telaGrande && !reducao.matches && !document.hidden && ligacoes.length > 0;
    }

    function desenhar() {
      contexto.drawImage(base, 0, 0);
      if (!ligado || telaGrande || !ligacoes.length) return;
      const [a, b] = ligacoes[0];
      const progresso = reducao.matches ? 0 : (tempo % DURACAO) / DURACAO;
      contexto.save();
      recortar(contexto);
      contexto.fillStyle = cores.verde;
      contexto.globalAlpha = 0.6;
      contexto.fillRect(Math.round(a.x + (b.x - a.x) * progresso),
        Math.round(a.y + (b.y - a.y) * progresso), 1, 1);
      contexto.restore();
    }

    function parar() {
      clearTimeout(temporizador);
      temporizador = null;
      instanteAnterior = 0;
    }

    function quadro() {
      temporizador = null;
      if (!podeAnimar()) return;
      const agora = performance.now();
      tempo += agora - instanteAnterior;
      instanteAnterior = agora;
      desenhar();
      temporizador = setTimeout(quadro, INTERVALO);
    }

    function atualizar(recompor = false) {
      parar();
      if (recompor) preparar();
      desenhar();
      if (podeAnimar()) {
        instanteAnterior = performance.now();
        temporizador = setTimeout(quadro, INTERVALO);
      }
    }

    window.FundoPistas = Object.freeze({
      definirLigado(valor) { ligado = Boolean(valor); tempo = 0; atualizar(true); },
      definirTelaGrande(valor) { telaGrande = Boolean(valor); atualizar(true); }
    });
    addEventListener("resize", () => atualizar(true));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) parar(); else atualizar();
    });
    reducao.addEventListener("change", () => atualizar());
    celular.addEventListener("change", () => atualizar(true));
    // Mudanças de pose e de layout recompõem a mesma base, sem outro ciclo.
    reserva.addEventListener("transitionend", () => atualizar(true));
    reserva.addEventListener("animationend", () => atualizar(true));
    addEventListener("scroll", () => atualizar(true), { passive: true });
    const observador = new ResizeObserver(() => atualizar(true));
    observador.observe(reserva);
    observador.observe(document.querySelector(".cena"));
    atualizar(true);
  })();
})();
