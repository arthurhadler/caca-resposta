// Dias 7 a 9: palco em pixels, independente do giro e do jogo.
(function () {
  "use strict";
  const canvas = document.getElementById("arcade-vida");
  const consoleCuca = document.querySelector(".console");
  if (!canvas || !consoleCuca) return;
  const g = canvas.getContext("2d");
  if (!g) return;
  const reducao = matchMedia("(prefers-reduced-motion: reduce)");
  const celular = matchMedia("(max-width: 700px)");
  const inferior = matchMedia("(max-width: 1000px)");
  const seta = document.querySelector(".arcade-seta");
  const cores = {
    contorno: "#05070f", verde: "#3fe0c5", luz: "#7ff0e4",
    sombra: "#1f8f86", estrela: "#b4d9e4", pista: "#ffd23f",
    faisca: "#ff9a3c", pedra: "#536b7a", papel: "#f4ecd6",
    pedraClara: "#7893a2", pedraEscura: "#314653", ceu: "#071a2a",
    piso: "#142b3d", grao: "#1b3548", painel: "#102335", grade: "#1e4a63"
  };
  let largura = 0, altura = 0, escala = 3, reservas = [], caminho = null;
  let lua = null, planeta = null, horizonte = 0;
  let temporizador = null, tempo = 0, anterior = 0;

  function desligado() { return document.body.classList.contains("desligado"); }
  function podeAnimar() { return desligado() && !document.hidden && !reducao.matches; }
  function bloco(x, y, w, h, cor) {
    g.fillStyle = cor;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function livre(x, y, w, h) {
    return x >= 2 && y >= 2 && x + w <= largura - 2 && y + h <= altura - 2 &&
      !reservas.some(r => x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y);
  }

  function lugarNoCeu(w, h, direita) {
    // Testa a peça inteira, incluindo halo/anel: não corta a lua contra a UI.
    const lados = direita ? [largura - w - 6, 6] : [6, largura - w - 6];
    for (let y = 6; y + h < altura * .48; y += 3) {
      for (const x of lados) {
        if (livre(x, y, w, h) && (!lua ||
          x + w + 8 <= lua.x || x >= lua.x + 48 || y >= lua.y + 48)) return { x, y };
      }
    }
    return null;
  }

  function oval(x, y, w, h, cor) {
    // Ovais rasterizados por linha: apenas retângulos inteiros, nunca curvas suaves.
    for (let linha = 0; linha < h; linha++) {
      const v = (linha + .5 - h / 2) / (h / 2);
      const meio = Math.sqrt(1 - v * v) * w / 2;
      const a = Math.ceil(w / 2 - meio - .5), b = Math.floor(w / 2 + meio - .5) + 1;
      bloco(x + a, y + linha, Math.max(1, b - a), 1, cor);
    }
  }

  function preparar() {
    // Medidas sem transformações: nem chegada nem flutuação deslocam o convite.
    let cx = 0, cy = 0;
    for (let el = consoleCuca; el; el = el.offsetParent) {
      cx += el.offsetLeft; cy += el.offsetTop;
    }
    const cw = consoleCuca.offsetWidth, ch = consoleCuca.offsetHeight;
    const topo = Math.max(8, cy - scrollY - ch * 0.1 - 70);
    const estilo = document.body.style;
    estilo.setProperty("--entrada-top", Math.round(topo) + "px");
    estilo.setProperty("--entrada-largura", Math.round(cw + 320) + "px");
    estilo.setProperty("--entrada-altura", Math.round(cy - scrollY + ch * 1.05 + 48 - topo) + "px");
    estilo.setProperty("--convite-x", Math.round(cx - scrollX + cw * 1.14 + 56) + "px");
    estilo.setProperty("--convite-y", Math.round(cy - scrollY + ch * .91 - 26) + "px");
    const fundo = canvas.parentElement.getBoundingClientRect();
    // Resolução baixa, ampliação inteira; nunca acompanha o DPR do aparelho.
    // Grade única de 3 px CSS, inclusive para o disco lunar de 32 × 32.
    escala = 3;
    largura = canvas.width = Math.ceil(fundo.width / escala);
    altura = canvas.height = Math.ceil(fundo.height / escala);
    canvas.style.width = largura * escala + "px";
    canvas.style.height = altura * escala + "px";
    g.imageSmoothingEnabled = false;
    function reservar(x, y, w, h, margem) {
      reservas.push({ x: Math.floor((x - fundo.left - margem) / escala),
        y: Math.floor((y - fundo.top - margem) / escala),
        w: Math.ceil((w + margem * 2) / escala) + 2,
        h: Math.ceil((h + margem * 2) / escala) + 2 });
    }
    reservas = [];
    // Caixa sem transformação: a chegada pequena não pode liberar o centro.
    let x = 0, y = 0;
    for (let el = consoleCuca; el; el = el.offsetParent) {
      x += el.offsetLeft; y += el.offsetTop;
    }
    const w = consoleCuca.offsetWidth, h = consoleCuca.offsetHeight;
    reservar(x - scrollX - w * 0.22, y - scrollY - h * 0.18,
      w * 1.44, h * 1.32, 12);
    [".arcade-travessa", ".ligar-arcade", ".arcade-arraste", ".arcade-seta"].forEach(seletor => {
      const el = document.querySelector(seletor);
      if (!el) return;
      const r = el.getBoundingClientRect();
      reservar(r.left, r.top, r.width, r.height, 12);
    });
    lua = null;
    lua = lugarNoCeu(40, 40, false);
    planeta = celular.matches ? null : lugarNoCeu(40, 25, true);
    horizonte = Math.floor(altura * .73);
    // Procura uma faixa livre junto ao chão. Em telas baixas, omite o mascote
    // se não houver espaço para o sprite inteiro, em vez de atravessar a UI.
    caminho = null;
    // Sem chão livre, o mascote pode passear num pequeno patamar no céu lateral.
    const obstaculos = [...reservas];
    if (lua) obstaculos.push({ x: lua.x - 4, y: lua.y - 4, w: 48, h: 48 });
    if (planeta) obstaculos.push({ x: planeta.x - 4, y: planeta.y - 4, w: 48, h: 33 });
    for (const proporcao of [0.84, 0.92, 0.76, 0.97, 0.12]) {
      const chao = Math.floor(altura * proporcao);
      let faixas = [[8, largura - 8]];
      obstaculos.filter(r => chao + 4 >= r.y && chao - 32 <= r.y + r.h).forEach(r => {
        faixas = faixas.flatMap(([a, b]) => {
          if (r.x >= b || r.x + r.w <= a) return [[a, b]];
          return [[a, Math.max(a, r.x)], [Math.min(b, r.x + r.w), b]];
        });
      });
      faixas.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
      if (faixas[0] && faixas[0][1] - faixas[0][0] >= 32) {
        if (proporcao === .12) faixas[0][0] = Math.max(faixas[0][0], faixas[0][1] - 40);
        caminho = { a: Math.ceil(faixas[0][0]), b: Math.floor(faixas[0][1]) - 16,
          y: chao - 16, suspenso: proporcao === .12 };
        break;
      }
    }
  }

  function mascote(x, y, passo, aceno, olhando, salto) {
    g.save();
    g.globalAlpha = 0.72;
    bloco(x + 3, y + 16 + salto, 10, 1, cores.contorno);
    if (window.desenharMascote) {
      window.desenharMascote(g, x, y, "normal", false);
    } else {
      // Alternativa 16 × 16 com antena e a mesma família de cores.
      bloco(x + 7, y + 1, 2, 3, cores.sombra);
      bloco(x + 6, y, 4, 2, cores.luz);
      bloco(x + 2, y + 5, 12, 9, cores.contorno);
      bloco(x + 3, y + 4, 10, 9, cores.verde);
      bloco(x + 3, y + 5, 2, 4, cores.luz);
      bloco(x + 5, y + 7, 2, 3, cores.contorno);
      bloco(x + 10, y + 7, 2, 3, cores.contorno);
      bloco(x + 6, y + 12, 5, 2, cores.sombra);
    }
    // Alternância dos pés sem esticar nem suavizar o sprite original.
    bloco(x + 3 + passo, y + 14, 3, 2, cores.faisca);
    bloco(x + 10 - passo, y + 14, 3, 2, cores.faisca);
    if (aceno) {
      // Braço voltado para o centro, com mão alternando dois patamares.
      const lado = x < largura / 2 ? 14 : -2;
      bloco(x + lado, y + 6, 2, 5, cores.verde);
      bloco(x + lado, y + 3 + passo * 2, 2, 3, cores.luz);
    }
    if (olhando) {
      // Olhar e braço apontam para o console durante a pausa.
      const lado = x < largura / 2 ? 1 : -1;
      bloco(x + 5, y + 7, 7, 3, cores.verde);
      bloco(x + 6 + lado, y + 7, 1, 2, cores.contorno);
      bloco(x + 10 + lado, y + 7, 1, 2, cores.contorno);
      bloco(x + (lado > 0 ? 14 : -2), y + 9, 3, 2, cores.luz);
    }
    g.restore();
  }

  function desenharLua() {
    if (!lua) return;
    const x = lua.x + 4, y = lua.y + 4;
    g.globalAlpha = 1;
    // Halo sólido em dois degraus escuros; o disco mantém suas três cores.
    oval(x - 4, y - 4, 40, 40, cores.painel);
    oval(x - 2, y - 2, 36, 36, cores.grao);
    for (let linha = 0; linha < 32; linha++) {
      const v = (linha + .5 - 16) / 16;
      const meio = Math.sqrt(1 - v * v) * 16;
      const a = Math.ceil(16 - meio - .5), b = Math.floor(16 + meio - .5) + 1;
      bloco(x + a, y + linha, b - a, 1, cores.pedra);
      // Terminador em escada, do alto/esquerda para a sombra inferior/direita.
      const limite = Math.min(b, 29 - Math.floor(linha / 3));
      if (limite > a) bloco(x + a, y + linha, limite - a, 1, cores.pedraClara);
      const luz = Math.min(limite, 25 - Math.floor(linha / 2));
      if (luz > a) bloco(x + a, y + linha, luz - a, 1, cores.estrela);
    }
    // Cinco crateras ovais, com borda escura superior e borda clara inferior.
    [[7, 6, 7, 5], [18, 4, 5, 4], [4, 17, 5, 4], [12, 21, 8, 6], [22, 14, 5, 6]]
      .forEach(([cx, cy, w, h]) => {
        oval(x + cx, y + cy + 1, w, h, cores.pedraClara);
        oval(x + cx, y + cy, w, h - 1, cores.pedra);
      });
  }

  function cidade(t) {
    // Duas camadas contínuas. Ao fundo, montanhas mais claras e mais lentas.
    const camadas = celular.matches ? [1] : [0, 1];
    for (const plano of camadas) {
      const base = horizonte + (plano ? 3 : -8);
      const passo = plano ? 20 : 32;
      const deslocamento = celular.matches ? 0 : Math.floor(t / (plano ? 640 : 1920));
      const inicio = Math.floor(deslocamento / passo);
      const resto = deslocamento % passo;
      g.globalAlpha = 1;
      for (let i = -1; i < Math.ceil(largura / passo) + 1; i++) {
        const indice = i + inicio;
        const x = i * passo - resto;
        const alturaPredio = 12 + ((indice * indice + indice * 7 + 17) % 5) * 4;
        if (!plano) {
          for (let degrau = 0; degrau < 8; degrau++) {
            bloco(x + degrau * 2, base - alturaPredio + degrau * 3,
              passo - degrau * 2, alturaPredio - degrau * 3 + 26, cores.grao);
          }
        } else {
          bloco(x, base - alturaPredio, passo - 3, alturaPredio + 14, cores.painel);
          bloco(x + 3, base - alturaPredio - 3, passo - 9, 3, cores.painel);
          if (celular.matches) continue;
          for (let andar = 0; andar < 3; andar++) {
            for (let janela = 0; janela < 2; janela++) {
              const acesa = (Math.floor(t / 1600) + indice * 3 + andar * 5 + janela) % 7 < 2;
              bloco(x + 4 + janela * 7, base - alturaPredio + 5 + andar * 6,
                2, 2, acesa ? cores.pedra : cores.grao);
            }
          }
        }
      }
    }
  }

  function chao(t) {
    if (celular.matches) return;
    const profundidade = altura - horizonte;
    g.globalAlpha = 1;
    bloco(0, horizonte + 7, largura, profundidade, cores.piso);
    // Raios de perspectiva rasterizados em inteiros, sem diagonais suavizadas.
    for (let y = 0; y < profundidade; y++) {
      for (let raio = -6; raio <= 6; raio++) {
        const x = Math.round(largura / 2 + raio * (8 + y * 1.25));
        bloco(x, horizonte + y + 7, 1, 1, cores.grao);
      }
    }
    // Cada travessa avança por transformações inteiras. A distância cresce
    // quadraticamente para acelerar em direção à câmera, em passos de 160 ms.
    const fase = (Math.floor(t / 160) % 24) / 24;
    for (let linha = 0; linha < 8; linha++) {
      const d = (linha + fase) / 8;
      g.save();
      g.translate(0, horizonte + 7 + Math.floor(d * d * profundidade));
      bloco(0, 0, largura, 1, cores.grade);
      g.restore();
    }
  }

  function atmosfera(t) {
    chao(t);
    cidade(t);
    desenharLua();
    if (celular.matches) return;
    g.globalAlpha = 1;
    if (planeta) {
      const { x, y } = planeta;
      // Arco traseiro, esfera e arco dianteiro: anel inclinado em degraus.
      for (let i = 0; i < 34; i++) {
        bloco(x + i, y + 14 - Math.floor(i / 4), 2, 1, cores.pedraEscura);
      }
      oval(x + 10, y + 2, 18, 18, cores.pedraEscura);
      oval(x + 10, y + 2, 14, 15, cores.pedra);
      bloco(x + 14, y + 4, 7, 2, cores.pedraClara);
      for (let i = 0; i < 34; i++) {
        bloco(x + i, y + 18 - Math.floor(i / 4), 2, 1, cores.pedraClara);
      }
    }
    // Nuvens em dois planos lentos, usando apenas as cores escuras do céu.
    for (let n = 0; n < 3; n++) {
      const nx = Math.floor((t / (n ? 1100 : 1700) + largura * (n + 1) / 4) % (largura + 56)) - 40;
      const ny = Math.round(altura * (.29 + n * .12));
      [[0, 6, 12, 4], [6, 2, 10, 8], [14, 0, 8, 10], [22, 4, 12, 6], [4, 10, 25, 2]]
        .forEach(([x, y, w, h]) => bloco(nx + x, ny + y, w, h, n ? cores.painel : cores.grao));
    }
    // Visita de 6 s a cada 31 s, com luz local piscando, sem clarão.
    const visita = t % 31000;
    if (!reducao.matches && visita >= 8000 && visita < 14000) {
      const x = Math.floor((visita - 8000) / 6000 * (largura + 24)) - 24;
      const y = Math.floor(altura * .17) + [0, 1, 2, 1][Math.floor(t / 480) % 4];
      oval(x + 5, y, 10, 5, cores.pedraEscura);
      bloco(x + 7, y + 1, 4, 2, cores.pedraClara);
      bloco(x + 2, y + 5, 16, 2, cores.pedra);
      bloco(x, y + 7, 20, 2, cores.pedraEscura);
      bloco(x + 5, y + 9, 10, 1, cores.contorno);
      bloco(x + 9, y + 7, 2, 1, Math.floor(t / 400) % 2 ? cores.sombra : cores.luz);
    }
    const fase = t % 23000;
    if (!reducao.matches && fase > 19000 && fase < 19720) {
      const s = (fase - 19000) / 720;
      const x = Math.round(largura * (.56 + s * .27));
      const y = Math.round(altura * (.12 + s * .16));
      for (let i = 0; i < 7; i++) {
        bloco(x - i * 2, y - i, i ? 1 : 2, 1, i < 2 ? cores.estrela : cores.pedra);
      }
    }
  }

  function desenhar() {
    g.clearRect(0, 0, largura, altura);
    if (!desligado()) return;
    const t = reducao.matches ? 0 : tempo;
    if (seta) {
      const passo = reducao.matches ? 0 : Math.floor(t / 640) % 2;
      seta.style.opacity = passo ? ".45" : "1";
      seta.style.transform = inferior.matches ? `translateY(${-passo * 4}px) rotate(90deg)` : `translateX(${-passo * 4}px)`;
    }
    g.save();
    // Sem recorte: o cenário passa por trás do console (o canvas fica atrás); só os sprites pequenos evitam as áreas reservadas.
    atmosfera(t);
    // Três planos de estrelas quadradas, também sujeitos às áreas reservadas.
    for (let i = 0; i < (celular.matches ? 16 : 48); i++) {
      const plano = i % 3;
      const deriva = celular.matches ? 0 : Math.floor(t / [2100, 1400, 900][plano]);
      const x = ((i * 97 + 13 + deriva) % largura);
      const y = (i * 53 + 7) % Math.max(1, horizonte - 12);
      if ([lua, planeta].some(p => p && x >= p.x && x < p.x + 40 && y >= p.y && y < p.y + 40)) continue;
      g.globalAlpha = 1;
      bloco(x, y, 1, 1, [cores.grao, cores.pedraEscura, cores.pedra][plano]);
    }
    for (let i = 0; i < 8; i++) {
      const x = Math.round(largura * (i % 2 ? 0.92 : 0.08)) + (i % 3 - 1) * 4;
      const y = Math.round(altura * (0.18 + Math.floor(i / 2) * 0.17));
      const fase = Math.floor(t / 800 + i * 1.7) % 4;
      g.globalAlpha = [0.24, 0.38, 0.55, 0.38][fase];
      bloco(x, y, 1, 1, cores.estrela);
      if (fase === 2) {
        bloco(x - 1, y, 3, 1, cores.estrela);
        bloco(x, y - 1, 1, 3, cores.estrela);
      }
    }
    if (caminho) {
      if (caminho.suspenso) {
        g.globalAlpha = 1;
        bloco(caminho.a, caminho.y + 17, caminho.b - caminho.a + 16, 2, cores.pedraEscura);
        bloco(caminho.a + 3, caminho.y + 19, caminho.b - caminho.a + 10, 2, cores.painel);
      }
      const ciclo = t % 16000;
      // Caminhada, salto, bomba, volta, olhar e aceno: posições contínuas nas pausas.
      const ida = ciclo < 6000 ? ciclo / 6000 : ciclo < 8000 ? 1 :
        ciclo < 12000 ? 1 - (ciclo - 8000) / 6000 : ciclo < 14500 ? 1 / 3 :
        (16000 - ciclo) / 4500;
      const passeio = Math.round(caminho.a + (caminho.b - caminho.a) * ida);
      const aceno = ciclo >= 13000 && ciclo < 14500;
      const olhando = ciclo >= 12000 && ciclo < 13000;
      const salto = ciclo >= 2200 && ciclo < 3000 ? Math.round(Math.sin((ciclo - 2200) / 800 * Math.PI) * 8) : 0;
      mascote(passeio, caminho.y - salto, aceno || (!olhando && (ciclo < 6000 || ciclo >= 8000)) ? Math.floor(t / 400) % 2 : 0,
        aceno, olhando, salto);
      if (!celular.matches && ciclo >= 4200 && ciclo < 6450) {
        const bombaX = Math.round(caminho.a + (caminho.b - caminho.a) * 0.7) + 5;
        g.globalAlpha = 0.65;
        if (ciclo < 6200) {
          bloco(bombaX, caminho.y + 10, 6, 6, cores.contorno);
          bloco(bombaX + 1, caminho.y + 11, 2, 2, cores.pedra);
          bloco(bombaX + 3, caminho.y + 8, 1, 2, cores.papel);
          bloco(bombaX + 4, caminho.y + 7, 1, 1, Math.floor(t / 200) % 2 ? cores.faisca : cores.pista);
        } else {
          // Oito quadradinhos por até 250 ms, sem clarão de tela inteira.
          const raio = 3 + Math.floor((ciclo - 6200) / 50);
          for (let i = 0; i < 8; i++) {
            const angulo = i * Math.PI / 4;
            bloco(bombaX + 3 + Math.cos(angulo) * raio, caminho.y + 12 + Math.sin(angulo) * raio,
              2, 2, i % 2 ? cores.faisca : cores.pista);
          }
        }
      }
    }
    g.restore();
  }

  function parar() {
    clearTimeout(temporizador);
    temporizador = null;
  }
  function quadro() {
    temporizador = null;
    if (!podeAnimar()) return;
    const agora = performance.now();
    tempo += agora - anterior;
    anterior = agora;
    desenhar();
    // Um só laço, no máximo 12,5 quadros/s. Não há requestAnimationFrame.
    temporizador = setTimeout(quadro, 80);
  }
  function atualizar(recompor = false) {
    parar();
    if (document.hidden) return;
    if (recompor) preparar();
    desenhar();
    if (podeAnimar()) {
      anterior = performance.now();
      temporizador = setTimeout(quadro, 80);
    }
  }
  new MutationObserver(() => atualizar(true)).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  const tamanhos = new ResizeObserver(() => atualizar(true));
  [canvas.parentElement, consoleCuca, document.querySelector(".ligar-arcade")].forEach(el => { if (el) tamanhos.observe(el); });
  addEventListener("resize", () => atualizar(true));
  addEventListener("scroll", () => atualizar(true), { passive: true });
  document.addEventListener("visibilitychange", () => atualizar(true));
  reducao.addEventListener("change", () => atualizar());
  celular.addEventListener("change", () => atualizar(true));
  inferior.addEventListener("change", () => atualizar(true));
  atualizar(true);
})();
