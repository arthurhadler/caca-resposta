// Caça-Resposta: arte (pixel art em matrizes) e sons (Web Audio, sem arquivos).
//
// Pixel art: cada desenho é uma lista de linhas; cada letra é uma cor e "." é transparente.
// As letras das cores estão no jogo.js (COR_ICONE e COR_SPRITE).
//
// Paleta fixa do jogo (seção 13 do roteiro):
//   azul-marinho #0b1026 (fundo) · azul médio #2c3a78 / #4a7bd6 · terra #8a5a34 / #b07a4a / #5c3a20
//   cinza #7a7f8f (paredes) · amarelo #ffd23f (pistas) · vermelho #e63946 (perigo)
//   verde-água #2ec4b6 (bonequinho) · laranja #ff9a3c (destaque e bomba)
//   branco #f4f4f4 · preto #05070f · rosa claro #f2a6c8 · roxo #9b5de5 (itens especiais, fases futuras)

window.ARTE = {
  // ---------- Ícones 7x7 dos rótulos (plaquinhas dos blocos) ----------
  icones: {
    mochila: ["..kkk..", ".mmmmm.", "mmmmmmm", "mmyyymm", "mmmmmmm", "mmmmmmm", ".mmmmm."],
    nota: ["wwwwww.", "wkkkkww", "wwwwwkw", "wkkkkww", "wwwwwww", "wkkkwww", "wwwwwww"],
    resumir: ["r.....r", ".r...r.", "..r.r..", "...w...", "..y.y..", ".y...y.", ".yy.yy."],
    dado: [".wwwww.", "wwwwwww", "wkwwwkw", "wwwkwww", "wkwwwkw", "wwwwwww", ".wwwww."],
    bandeira: [".wwwww.", ".wwwwww", ".wwwww.", ".w.....", ".w.....", ".w.....", "www...."],
    alerta: ["...r...", "..rrr..", "..rwr..", ".rrwrr.", ".rrrrr.", "rrrwrrr", "rrrrrrr"],
    medalha: [".bb.bb.", "..bbb..", "..yyy..", ".yywyy.", ".ywywy.", ".yyyyy.", "..yyy.."],
    ampulheta: ["wwwwwww", ".wyyyw.", "..wyw..", "...w...", "..wyw..", ".wyyyw.", "wwwwwww"],
    globo: ["..bbb..", ".bwbbw.", "bbwbbwb", "bbbbbbb", "bwbbwbb", ".wbbwb.", "..bbb.."],
    calculadora: [".wwwww.", ".wbbbw.", ".wwwww.", ".wkwkw.", ".wwwww.", ".wkwkw.", ".wwwww."],
    memoria: [".wwwww.", "wwpppww", "wppkppw", "wwpppww", ".wwwww.", "..ww...", ".ww...."],
    lupa: [".www...", "ww.ww..", "w...w..", "ww.ww..", ".wwwk..", "....kk.", ".....kk"],
    cadeado: ["..yyy..", ".y...y.", ".y...y.", ".yyyyy.", ".yykyy.", ".yykyy.", ".yyyyy."],
    relogio: [
      ".wwwww.",
      "wwwkwww",
      "wwwkwww",
      "wwwkkww",
      "wwwwwww",
      "wwwwwww",
      ".wwwww.",
    ],
    alfinete: [
      "..rrr..",
      ".rrrrr.",
      ".rrwrr.",
      ".rrrrr.",
      "..rrr..",
      "...r...",
      "...r...",
    ],
    pao: [
      ".......",
      "..ooo..",
      ".oyoyo.",
      "ooyoyoo",
      "ooooooo",
      ".ooooo.",
      ".......",
    ],
    cifrao: [
      "...y...",
      ".yyyyy.",
      "yy.y...",
      ".yyyyy.",
      "...y.yy",
      ".yyyyy.",
      "...y...",
    ],
    camera: [
      "..ww...",
      "wwwwwww",
      "ww.b.ww",
      "w.bbb.w",
      "ww.b.ww",
      "wwwwwww",
      ".......",
    ],
    estrela: [
      "...y...",
      "..yyy..",
      "yyyyyyy",
      ".yyyyy.",
      "..yyy..",
      ".yy.yy.",
      ".y...y.",
    ],
    livro: [
      ".......",
      "ww.k.ww",
      "wwwkwww",
      "wwwkwww",
      "wwwkwww",
      "pppkppp",
      ".......",
    ],
    porta: [
      ".ooooo.",
      "ommommo",
      "ommommo",
      "ooooyoo",
      "ommommo",
      "ommommo",
      "ooooooo",
    ],
  },

  // ---------- O bonequinho (16x16) ----------
  // Personagem original: redondinho, verde-água, antena com lampadinha e pezinhos laranja.
  // Os olhos e as expressões são desenhados por cima, no jogo.js.
  // k contorno · t corpo · l brilho · d sombra · y lâmpada · o pés
  bonequinho: {
    // parado ou com o pé esquerdo à frente
    passoA: [
      "................",
      ".......kk.......",
      "......kyyk......",
      ".......kk.......",
      ".....kkkkkk.....",
      "...kkllttttkk...",
      "..kllttttttttk..",
      ".klttttttttttdk.",
      ".ktttttttttttdk.",
      ".ktttttttttttdk.",
      ".ktttttttttttdk.",
      ".kttttttttttddk.",
      "..ktttttttttdk..",
      "...kkddddddkk...",
      "....koo....ook..",
      "....kkk....kkk..",
    ],
    // pé direito à frente (alterna com o passoA ao andar)
    passoB: [
      "................",
      ".......kk.......",
      "......kyyk......",
      ".......kk.......",
      ".....kkkkkk.....",
      "...kkllttttkk...",
      "..kllttttttttk..",
      ".klttttttttttdk.",
      ".ktttttttttttdk.",
      ".ktttttttttttdk.",
      ".ktttttttttttdk.",
      ".kttttttttttddk.",
      "..ktttttttttdk..",
      "...kkddddddkk...",
      "..kook....koo...",
      "..kkk.....kkk...",
    ],
  },
};

// ---------- Sons chiptune (Web Audio) ----------
// Nada de arquivo de áudio: cada som é montado com osciladores e ruído.
// O navegador só libera o som depois do primeiro toque/tecla do jogador (destravar).
window.Som = (function () {
  let ctx = null;
  let mudo = false;
  try { mudo = localStorage.getItem("cacaResposta.mudo") === "1"; } catch (e) { /* sem memória: tudo bem */ }

  function contexto() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return null;
      ctx = new Audio();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // Uma nota: frequência (Hz), quando começa (s), duração (s), tipo de onda, volume, frequência final (opcional).
  // "quando" (opcional) = momento exato no relógio do áudio; "destino" (opcional) = para onde vai o som.
  function nota(freq, inicio, duracao, tipo, volume, freqFinal, quando, destino) {
    const c = contexto();
    if (!c) return;
    const t0 = quando !== undefined ? quando : c.currentTime + inicio;
    const osc = c.createOscillator();
    const ganho = c.createGain();
    osc.type = tipo || "square";
    osc.frequency.setValueAtTime(freq, t0);
    if (freqFinal) osc.frequency.exponentialRampToValueAtTime(freqFinal, t0 + duracao);
    ganho.gain.setValueAtTime(volume || 0.07, t0);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
    osc.connect(ganho);
    ganho.connect(destino || c.destination);
    osc.start(t0);
    osc.stop(t0 + duracao + 0.02);
  }

  // Chiado de explosão: ruído que vai ficando grave.
  function ruido(inicio, duracao, volume) {
    const c = contexto();
    if (!c) return;
    const t0 = c.currentTime + inicio;
    const tamanho = Math.floor(c.sampleRate * duracao);
    const buffer = c.createBuffer(1, tamanho, c.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < tamanho; i++) dados[i] = Math.random() * 2 - 1;
    const fonte = c.createBufferSource();
    fonte.buffer = buffer;
    const filtro = c.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(2400, t0);
    filtro.frequency.exponentialRampToValueAtTime(120, t0 + duracao);
    const ganho = c.createGain();
    ganho.gain.setValueAtTime(volume, t0);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
    fonte.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(c.destination);
    fonte.start(t0);
    fonte.stop(t0 + duracao);
  }

  const SONS = {
    medalha: function () {
      [660, 880, 1320, 1760].forEach(function (f, i) { nota(f, i * 0.06, 0.10, "square", 0.06); });
    },
    // Dois pulsos curtos de confirmação ao escolher uma ferramenta.
    ferramenta: function () { nota(440, 0, 0.06, "square", 0.05); nota(880, 0.06, 0.1, "triangle", 0.06); },
    // soltar a bomba: "blip" curtinho
    colocar: function () { nota(520, 0, 0.07, "square", 0.05, 260); },
    // explosão: chiado + "bum" grave
    explosao: function () { ruido(0, 0.45, 0.3); nota(110, 0, 0.3, "triangle", 0.15, 40); },
    // pegar pista: três notinhas subindo
    pista: function () { nota(660, 0, 0.07); nota(880, 0.07, 0.07); nota(1320, 0.14, 0.12); },
    // erro: "uá-uá" descendo
    erro: function () {
      nota(330, 0, 0.16, "triangle", 0.12, 300);
      nota(250, 0.17, 0.32, "triangle", 0.12, 170);
    },
    // ligar o console Cuca-8: "plin" grave subindo em lá menor e um acorde final
    ligar: function () {
      [45, 52, 57, 64].forEach(function (m, i) {
        nota(440 * Math.pow(2, (m - 69) / 12), i * 0.07, 0.12, "square", 0.05);
      });
      [69, 72, 76].forEach(function (m) {
        nota(440 * Math.pow(2, (m - 69) / 12), 0.3, 0.5, "triangle", 0.06);
      });
    },
    // lampadinha carregando antes de ligar: zumbido subindo
    carregar: function () { nota(80, 0, 0.45, "sawtooth", 0.03, 320); },
    // CLUNK de ligar: pancada grave + estalo de circuito
    clunk: function () {
      nota(70, 0, 0.35, "sine", 0.35, 38);
      nota(140, 0, 0.08, "square", 0.08, 60);
      ruido(0, 0.12, 0.18);
    },
    // blip de cada ladrilho da ponte aparecendo
    blip: function () { nota(880, 0, 0.05, "square", 0.04); },
    // mergulho na tela do console: "fuuum" subindo
    mergulho: function () {
      nota(110, 0, 0.7, "triangle", 0.08, 660);
      nota(220, 0.05, 0.6, "square", 0.025, 1320);
    },
    // porta: arpejo rápido de arcade subindo, com brilho no fim (entrar na porta com pistas)
    porta: function () {
      [392, 523, 659, 784, 1047].forEach(function (f, i) { nota(f, i * 0.055, 0.07, "square", 0.05); });
      nota(1568, 0.3, 0.09, "triangle", 0.05);
      nota(2093, 0.38, 0.14, "triangle", 0.04);
    },
    // vitória: fanfarra curtinha
    vitoria: function () {
      [523, 659, 784].forEach(function (f, i) { nota(f, i * 0.1, 0.1, "square", 0.06); });
      nota(1047, 0.3, 0.4, "square", 0.06);
    },
  };

  // ---------- Trilha sonora (chiptune em partes) ----------
  // Clima "detetive curioso", em lá menor, 104 bpm. Versão 8c (pedido do Arthur em 29/11):
  // mais grave, menos agudo (melodia uma oitava abaixo e filtrada), mais groove (bumbo, caixa,
  // baixo sincopado, leve swing) e dinâmica entre frases: a música é uma sequência de PARTES de
  // 8 compassos, com virada de bateria no fim de cada parte, para não cansar.
  // Cada parte: acordes (fundamental do baixo por compasso), melodia (64 colcheias, 0 = pausa),
  // estilo do baixo, bateria ("cheia" ou "leve") e duração das notas da melodia (em colcheias).
  const COLCHEIA_BASE = 60 / 104 / 2;                      // referência (tema base)
  const ACORDES = [45, 45, 41, 40, 45, 45, 38, 40];       // A A F E A A D E
  const ACORDES_PONTE = [38, 38, 45, 45, 41, 41, 40, 40]; // D D A A F F E E
  const BAIXO_GROOVE = [0, null, 0, 12, null, 0, 7, 10];  // sincopado: notas e respiros
  const BAIXO_LONGO = [0, null, null, null, 7, null, null, null];

  const TEMA = [
    57, 0, 0, 60, 0, 64, 0, 0,   62, 0, 60, 0, 59, 0, 57, 0,
    0, 0, 60, 0, 65, 0, 64, 0,   59, 0, 56, 0, 52, 0, 0, 0,
    57, 0, 0, 60, 0, 64, 0, 69,  67, 0, 64, 0, 62, 0, 60, 0,
    62, 0, 65, 0, 69, 0, 65, 0,  64, 0, 0, 0, 68, 0, 59, 0,
  ];
  const RESPOSTA = [
    64, 0, 64, 67, 0, 69, 0, 67,  64, 0, 62, 0, 60, 62, 0, 0,
    65, 0, 65, 69, 0, 72, 0, 69,  68, 0, 71, 0, 68, 0, 64, 0,
    64, 0, 64, 67, 0, 69, 0, 72,  71, 0, 69, 0, 67, 0, 64, 0,
    65, 0, 69, 0, 74, 0, 72, 69,  71, 0, 0, 68, 0, 0, 0, 0,
  ];
  const PONTE = [
    65, 0, 0, 0, 69, 0, 0, 0,   67, 0, 0, 0, 65, 0, 0, 0,
    64, 0, 0, 0, 60, 0, 0, 0,   64, 0, 0, 0, 67, 0, 0, 0,
    69, 0, 0, 0, 65, 0, 0, 0,   72, 0, 0, 0, 69, 0, 0, 0,
    68, 0, 0, 0, 71, 0, 0, 0,   68, 0, 0, 0, 0, 0, 0, 0,
  ];

  const PARTES = {
    groove:   { acordes: ACORDES, melodia: null, baixo: BAIXO_GROOVE, bateria: "cheia", duracao: 0.9 },
    tema:     { acordes: ACORDES, melodia: TEMA, baixo: BAIXO_GROOVE, bateria: "cheia", duracao: 0.9 },
    resposta: { acordes: ACORDES, melodia: RESPOSTA, baixo: BAIXO_GROOVE, bateria: "cheia", duracao: 0.8 },
    ponte:    { acordes: ACORDES_PONTE, melodia: PONTE, baixo: BAIXO_LONGO, bateria: "leve", duracao: 3.5 },
  };
  // Ordem: entra só o groove, vem o tema, a resposta, respira na ponte, volta. ~1min50 por volta.
  const ORDEM = ["groove", "tema", "resposta", "ponte", "tema", "resposta"];

  // Temas da trilha: a mesma música em outro clima, para não enjoar (pedido do Arthur, 03/12).
  // Fases 1 a 3 = "base". Mochila (Fase 4) e Equipe (Fase 5) ficam mais rápidas e em outro tom;
  // o chefe tem um tema próprio, mais pesado. bpm = andamento, transpor = semitons.
  const TEMAS = {
    base:    { bpm: 104, transpor: 0,  swing: 0.16, onda: "square",   corte: 1800, pesada: false,
               ordem: ORDEM },
    mochila: { bpm: 116, transpor: 2,  swing: 0.10, onda: "square",   corte: 2200, pesada: false,
               ordem: ["groove", "tema", "resposta", "tema", "ponte", "resposta"] },
    equipe:  { bpm: 126, transpor: 5,  swing: 0.06, onda: "square",   corte: 2600, pesada: true,
               ordem: ["tema", "resposta", "groove", "resposta", "ponte", "tema"] },
    // Fase 6 "Quem assina?": mais animada que a base (o Arthur achou "devagarzinha"), clima de equipe.
    humano:  { bpm: 122, transpor: 3,  swing: 0.08, onda: "square",   corte: 2400, pesada: false,
               ordem: ["tema", "groove", "resposta", "tema", "ponte", "resposta"] },
    chefe:   { bpm: 142, transpor: -2, swing: 0.0,  onda: "sawtooth", corte: 2400, pesada: true,
               ordem: ["tema", "resposta", "resposta", "tema", "groove", "resposta"] },
  };
  let tema = TEMAS.base;
  const PASSOS_POR_PARTE = 64;

  // Uma nota da trilha: onda + filtro passa-baixa (tira o chiado agudo), ataque suave (sem estalo).
  function notaTrilha(freq, quando, duracao, tipo, volume, corte, destino) {
    const c = contexto();
    if (!c) return;
    const osc = c.createOscillator();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, quando);
    const filtro = c.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = corte;
    const ganho = c.createGain();
    ganho.gain.setValueAtTime(0.0001, quando);
    ganho.gain.exponentialRampToValueAtTime(volume, quando + 0.012);
    ganho.gain.exponentialRampToValueAtTime(0.0001, quando + duracao);
    osc.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(destino);
    osc.start(quando);
    osc.stop(quando + duracao + 0.02);
  }

  // Ruído curto filtrado: chimbal (agudo, bem baixo) e caixa (médio).
  function ruidoTrilha(quando, duracao, tipoFiltro, freq, volume, destino) {
    const c = contexto();
    if (!c) return;
    const tamanho = Math.floor(c.sampleRate * duracao);
    const buffer = c.createBuffer(1, tamanho, c.sampleRate);
    const dados = buffer.getChannelData(0);
    for (let i = 0; i < tamanho; i++) dados[i] = Math.random() * 2 - 1;
    const fonte = c.createBufferSource();
    fonte.buffer = buffer;
    const filtro = c.createBiquadFilter();
    filtro.type = tipoFiltro;
    filtro.frequency.value = freq;
    const ganho = c.createGain();
    ganho.gain.setValueAtTime(0.0001, quando);
    ganho.gain.linearRampToValueAtTime(volume, quando + 0.002);
    ganho.gain.exponentialRampToValueAtTime(0.0001, quando + duracao);
    fonte.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(destino);
    fonte.start(quando);
    fonte.stop(quando + duracao + 0.01);
  }

  // Bumbo: senoide que cai de 150 para 45 Hz bem rápido.
  function bumbo(quando, volume, destino) {
    const c = contexto();
    if (!c) return;
    const osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, quando);
    osc.frequency.exponentialRampToValueAtTime(45, quando + 0.12);
    const ganho = c.createGain();
    ganho.gain.setValueAtTime(0.0001, quando);
    ganho.gain.linearRampToValueAtTime(volume, quando + 0.004); // sem estalo na entrada
    ganho.gain.exponentialRampToValueAtTime(0.0001, quando + 0.18);
    osc.connect(ganho);
    ganho.connect(destino);
    osc.start(quando);
    osc.stop(quando + 0.2);
  }

  let musicaLigada = true;
  try { musicaLigada = localStorage.getItem("cacaResposta.musica") !== "0"; } catch (e) { /* ok */ }
  let tocando = false, passo = 0, proximoTempo = 0, relogio = null, volumeMusica = null;

  function hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  // Toca uma colcheia da trilha (p = posição desde o começo; t = momento no relógio do áudio).
  function tocarPasso(p, t) {
    const COLCHEIA = 60 / tema.bpm / 2;
    const parte = PARTES[tema.ordem[Math.floor(p / PASSOS_POR_PARTE) % tema.ordem.length]];
    const i = p % PASSOS_POR_PARTE;           // colcheia dentro da parte
    const compasso = Math.floor(i / 8);
    const k = i % 8;                           // colcheia dentro do compasso
    const quando = t + (k % 2 === 1 ? tema.swing * COLCHEIA : 0);
    const ultimoCompasso = compasso === 7;
    const destino = volumeMusica;

    // melodia: uma oitava mais grave que antes, onda quadrada filtrada
    if (parte.melodia && parte.melodia[i]) {
      notaTrilha(hz(parte.melodia[i] + tema.transpor), quando, COLCHEIA * parte.duracao, tema.onda, tema.onda === "square" ? 0.045 : 0.03, tema.corte, destino);
    }
    // baixo: quadrada bem filtrada (corpo) + triangular (peso)
    const desenho = parte.baixo[k];
    if (desenho !== null) {
      const f = hz(parte.acordes[compasso] + tema.transpor + desenho);
      const dur = parte.baixo === BAIXO_LONGO ? COLCHEIA * 3.5 : COLCHEIA * 0.8;
      notaTrilha(f, quando, dur, "square", 0.05, 600, destino);
      notaTrilha(f, quando, dur, "triangle", 0.06, 2000, destino);
    }
    // bateria
    if (parte.bateria === "cheia" || tema.pesada) {
      if (k === 0 || k === 3 || k === 4 || (tema.pesada && k === 6)) bumbo(quando, 0.35, destino);
      if (k === 2 || k === 6) ruidoTrilha(quando, 0.12, "bandpass", 1800, 0.12, destino);
      if (ultimoCompasso && (k === 5 || k === 7)) ruidoTrilha(quando, 0.08, "bandpass", 1500, 0.09, destino); // virada
      if (k % 2 === 1) ruidoTrilha(quando, 0.03, "highpass", 7000, 0.025, destino);
    } else {
      if (k === 0) bumbo(quando, 0.25, destino);
      if (k === 4 || k === 6) ruidoTrilha(quando, 0.03, "highpass", 7000, 0.018, destino);
      if (ultimoCompasso && k >= 4) ruidoTrilha(quando, 0.08, "bandpass", 1500, 0.04 + 0.02 * (k - 4), destino); // sobe para voltar
    }
  }

  // Agenda as notas do próximo pedacinho (olha 0,3 s à frente) para não engasgar.
  function agendar() {
    const c = contexto();
    if (!c || !tocando) return;
    while (proximoTempo < c.currentTime + 0.3) {
      tocarPasso(passo, proximoTempo);
      passo++;
      proximoTempo += 60 / tema.bpm / 2;
    }
  }

  function iniciarMusica() {
    if (document.hidden || tocando || mudo || !musicaLigada) return;
    const c = contexto();
    if (!c) return;
    volumeMusica = c.createGain();
    volumeMusica.gain.value = tema === TEMAS.chefe ? 0.72 : tema.pesada ? 0.5 : 0.6; // chefe estava baixo (teste de 04/12) // trilha sempre abaixo dos efeitos (bomba, pista)
    // limitador: quando muita coisa toca junto, segura o pico em vez de estourar (clip)
    const limitador = c.createDynamicsCompressor();
    limitador.threshold.value = -16; limitador.knee.value = 8; limitador.ratio.value = 14;
    limitador.attack.value = 0.003; limitador.release.value = 0.12;
    volumeMusica.connect(limitador);
    limitador.connect(c.destination);
    tocando = true;
    passo = 0;
    proximoTempo = c.currentTime + 0.1;
    agendar();
    relogio = setInterval(agendar, 100);
  }

  function pararMusica() {
    if (!tocando) return;
    tocando = false;
    clearInterval(relogio);
    const g = volumeMusica;
    volumeMusica = null;
    try {
      // abaixa rapidinho e desliga, para não estalar
      g.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      setTimeout(function () { g.disconnect(); }, 400);
    } catch (e) { /* ok */ }
  }

  return {
    tocar: function (nome) {
      if (mudo || !SONS[nome]) return;
      try { SONS[nome](); } catch (e) { /* som nunca pode travar o jogo */ }
    },
    estaMudo: function () { return mudo; },
    alternarMudo: function () {
      mudo = !mudo;
      try { localStorage.setItem("cacaResposta.mudo", mudo ? "1" : "0"); } catch (e) { /* ok */ }
      if (mudo) pararMusica(); else iniciarMusica();
      return mudo;
    },
    // O navegador só libera áudio depois de uma tecla ou clique: aproveita para começar a música.
    destravar: function () {
      if (mudo) return;
      contexto();
      try { iniciarMusica(); } catch (e) { /* música nunca trava o jogo */ }
    },
    musicaLigada: function () { return musicaLigada; },
    alternarMusica: function () {
      musicaLigada = !musicaLigada;
      try { localStorage.setItem("cacaResposta.musica", musicaLigada ? "1" : "0"); } catch (e) { /* ok */ }
      if (musicaLigada) iniciarMusica(); else pararMusica();
      return musicaLigada;
    },
    pararMusica: pararMusica,
    // Troca o clima da trilha ("base", "mochila", "equipe", "chefe"); recomeça do início do tema.
    definirTema: function (nome) {
      const novo = TEMAS[nome] || TEMAS.base;
      if (novo === tema) return;
      tema = novo;
      if (tocando) { pararMusica(); iniciarMusica(); }
    },
    temaAtual: function () { return tema === TEMAS.base ? "base" : Object.keys(TEMAS).filter(function (n) { return TEMAS[n] === tema; })[0]; },
  };
})();
