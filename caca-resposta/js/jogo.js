// Caça-Resposta: motor do jogo
// Etapa 1: mapa na tela, bonequinho andando casa por casa, paredes e blocos.
// Etapa 2: bomba que pisca, explosão em cruz, bloco quebrado, bonequinho tonto.
// Etapa 3: blocos com rótulo guardam pistas; pedido no topo; contador de buscas.
// Etapa 4: porta de saída e "montar a resposta" (quem pediu reage à resposta).
// Etapa 5: painel Pensamentos com o passo a passo, sempre gerado por eventos reais do jogo.
// Etapa 6: Fase 1 completa (treino → vaga → perguntar de volta → clara → tela final).
// Etapa 7: bonequinho em pixel art com expressões, sons, pausa e mudo.
// Regra do motor: a lógica usa sempre a grade (coluna, linha); a animação suave é só desenho.

(function () {
  "use strict";

  const movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- Constantes ----------
  const TAMANHO_CASA = 16;        // cada casa tem 16 x 16 pixels
  const COLUNAS = 13;
  const LINHAS = 11;
  const DURACAO_PASSO = 0.14;     // segundos para andar uma casa
  const TEMPO_BOMBA = 1.0;        // segundos piscando antes de explodir
  const DURACAO_FOGO = 0.45;      // segundos que o fogo fica na tela
  const ALCANCE_FOGO = 2;         // casas para cada lado
  const DURACAO_TONTO = 1.0;      // segundos que o bonequinho fica tonto
  const DURACAO_CACOS = 0.35;     // segundos da animação do bloco quebrando
  const DURACAO_PARTICULAS = 0.5;
  const DURACAO_PULO_PISTA = 0.32;
  const DURACAO_TEXTO_PISTA = 0.8;
  const TEMPO_MEMORIA_TOQUE = 0.3;
  const TOLERANCIA_CURVA = 0.4;   // fração do passo em que ainda dá para virar

  // Paleta (seção 13 do roteiro). Ajustável uma vez só, no começo.
  const COR = {
    // Paleta da bíblia de arte (arte/biblia-de-arte.md, auditoria 1 de 29/11/2026)
    fundo: "#0a1320",
    chao: "#142b3d",
    chaoDetalhe: "#1b3548",
    parede: "#536b7a",
    paredeLuz: "#7893a2",
    paredeSombra: "#314653",
    sombra: "#081723",            // sombra projetada no chão
    bloco: "#8a5a34",
    blocoLuz: "#b07a4a",
    blocoSombra: "#5c3a20",
    placa: "#0e1433",
    contorno: "#05070f",
    jogador: "#3fe0c5",           // verde-água (o mesmo da lampadinha do console)
    jogadorLuz: "#7ff0e4",
    jogadorSombra: "#1f8f86",
    bochecha: "#f2a6c8",          // rosa claro
    branco: "#f4f4f4",
    preto: "#05070f",
    bomba: "#1c1f2e",
    bombaAlerta: "#e63946",       // vermelho (perigo)
    pavio: "#ff9a3c",             // laranja
    fogoFora: "#ff7a1a",
    fogoMeio: "#ffd23f",          // amarelo
    estrela: "#ffd23f",
    papel: "#f4ecd6",
    papelSombra: "#c9bc9a",
    papelLinha: "#8a8170",
    porta: "#c47a3a",
    portaEscura: "#7a4520",
    macaneta: "#ffd23f",
  };

  // Cores usadas nos ícones (uma letra = uma cor; "." = transparente).
  const COR_ICONE = {
    w: COR.branco, k: COR.preto, y: "#ffd23f", o: "#ff9a3c",
    r: "#e63946", b: "#4a7bd6", p: "#f2a6c8", m: "#b07a4a",
  };

  // Desenhos em pixel art (ícones e bonequinho) e sons ficam no js/arte.js.
  const ARTE = window.ARTE;
  const ICONES = ARTE ? ARTE.icones : {};
  if (!ICONES.coracao) ICONES.coracao = [".rr.rr.", "rwrrrrr", "rrrrrrr", "rrrrrrr", ".rrrrr.", "..rrr..", "...r..."];
  const SPRITE = ARTE ? ARTE.bonequinho : null;
  const Som = window.Som || { tocar: function () {}, estaMudo: function () { return true; },
                              alternarMudo: function () { return true; }, destravar: function () {},
                              musicaLigada: function () { return false; }, alternarMusica: function () { return false; },
                              pararMusica: function () {} };

  // Cores do bonequinho (letras usadas em ARTE.bonequinho).
  const COR_SPRITE = {
    k: COR.contorno, t: COR.jogador, l: COR.jogadorLuz, d: COR.jogadorSombra,
    y: COR.estrela, o: COR.pavio, w: COR.branco,
  };

  const CATEGORIAS = window.CATEGORIAS;
  // Mesmas cores dos ícones das categorias, sem acrescentar tons à paleta.
  const COR_CATEGORIA = { H: COR.branco, E: COR.bombaAlerta, P: COR.pavio,
    $: COR.estrela, F: COR_ICONE.b, A: COR.estrela, L: COR.bochecha,
    W: COR_ICONE.b, C: COR.branco, N: COR.branco, K: COR.branco, M: COR.estrela };
  const FASES = window.FASES;

  // ---------- Elementos da página ----------
  const canvas = document.getElementById("tela");
  const ctx = canvas.getContext("2d");
  const el = {
    aviso: document.getElementById("aviso"),
    pedido: document.getElementById("pedido"),
    buscas: document.getElementById("buscas"),
    balao: document.getElementById("balao"),
    balaoTexto: document.getElementById("balao-texto"),
    nuvem: document.getElementById("nuvem"),
    nuvemTexto: document.getElementById("nuvem-texto"),
    botaoMusica: document.getElementById("botao-musica"),
    frente: document.getElementById("frente"),
    legenda: document.getElementById("lista-legenda"),
    pistas: document.getElementById("lista-pistas"),
    pensamentos: document.getElementById("lista-pensamentos"),
    caixaPensamentos: document.getElementById("caixa-pensamentos"),
    botaoPensamentos: document.getElementById("botao-pensamentos"),
    palco: document.querySelector(".palco"),
    janela: document.getElementById("janela"),
    janelaConteudo: document.getElementById("janela-conteudo"),
    botaoPausa: document.getElementById("botao-pausa"),
    botaoSom: document.getElementById("botao-som"),
    etapa: document.getElementById("etapa-missao"),
    dica: document.getElementById("dica"),
  };

  function mostrarErro(mensagem) {
    el.aviso.textContent = mensagem;
  }

  if (!CATEGORIAS || !FASES) {
    mostrarErro("Erro: o arquivo js/fases.js não carregou. Confira se ele está na pasta js.");
    throw new Error("fases.js não carregou");
  }

  // ---------- Leitura do mapa ----------
  // Devolve a grade ("parede", "bloco", "chao"), o início do jogador
  // e o conteúdo dos blocos com rótulo (categoria e pista).
  function lerMapa(missao) {
    const texto = missao.mapa;
    if (texto.length !== LINHAS) {
      throw new Error("O mapa precisa ter " + LINHAS + " linhas, mas tem " + texto.length + ".");
    }
    const grade = [];
    const conteudo = {};          // chave "coluna,linha" -> { categoria, pista }
    const usadas = {};            // quantas pistas de cada categoria já foram distribuídas
    let inicio = null;
    let porta = null;
    let inimigoInicio = null, gulosoInicio = null, biaInicio = null;
    const cartuchos = [];
    texto.forEach(function (linha, l) {
      if (linha.length !== COLUNAS) {
        throw new Error("A linha " + (l + 1) + " do mapa precisa ter " + COLUNAS + " casas, mas tem " + linha.length + ".");
      }
      const fileira = [];
      for (let c = 0; c < COLUNAS; c++) {
        const letra = linha[c];
        if (letra === "#") fileira.push("parede");
        else if (letra === "B") fileira.push("bloco");
        else if (letra === ".") fileira.push("chao");
        else if (letra === "J") { fileira.push("chao"); inicio = { coluna: c, linha: l }; }
        else if (letra === "S") { fileira.push("chao"); porta = { coluna: c, linha: l }; }
        else if (letra === "X") { fileira.push("chao"); inimigoInicio = { coluna: c, linha: l }; }
        else if (letra === "G") { fileira.push("chao"); gulosoInicio = { coluna: c, linha: l }; }
        else if (letra === "V") { fileira.push("chao"); biaInicio = { coluna: c, linha: l }; }
        else if (missao.cartuchos && missao.cartuchos[letra]) { fileira.push("chao"); cartuchos.push({ coluna: c, linha: l, skill: missao.cartuchos[letra] }); }
        else if (CATEGORIAS[letra]) {
          fileira.push("bloco");
          const lista = (missao.pistas && missao.pistas[letra]) || [];
          const i = usadas[letra] || 0;
          usadas[letra] = i + 1;
          conteudo[c + "," + l] = { categoria: letra, pista: lista[i] || null };
        }
        else throw new Error("Letra desconhecida no mapa: \"" + letra + "\" (linha " + (l + 1) + ", coluna " + (c + 1) + ").");
      }
      grade.push(fileira);
    });
    if (!inicio) throw new Error("O mapa não tem a letra J (início do jogador).");
    if (!porta) throw new Error("O mapa não tem a letra S (porta de saída).");
    return { grade: grade, inicio: inicio, porta: porta, conteudo: conteudo, inimigo: inimigoInicio, guloso: gulosoInicio, bia: biaInicio, cartuchos: cartuchos };
  }

  // ---------- Estado da missão ----------
  const DIRECOES = {
    cima:     { dc: 0,  dl: -1 },
    baixo:    { dc: 0,  dl: 1 },
    esquerda: { dc: -1, dl: 0 },
    direita:  { dc: 1,  dl: 0 },
  };

  let missao = null;
  let mapa = null;
  let bomba = null;               // { coluna, linha, tempo }  (só uma por vez)
  let fogo = null;                // { casas: [{coluna, linha, tipo}], tempo, acertou }
  let cacos = [];                 // blocos quebrando: { coluna, linha, tempo }
  let particulas = [];            // quadradinhos de coleta, só para desenho
  let pistasPulando = [];         // cópias visuais; a pista já foi coletada
  let textosPistas = [];          // rótulos visuais, sem atrasar a coleta
  let flashes = [];              // quadros contados no desenho, não no relógio da bomba
  let tremida = null;             // deslocamento inteiro apenas dentro do canvas
  let itens = [];                 // pistas no chão: { coluna, linha, categoria, pista, tempo }
  let coletadas = [];             // pistas que o jogador pegou: { categoria, pista }
  let buscasUsadas = 0;
  let estado = "jogando";         // "jogando" | "porta" (janela aberta) | "fim"
  let respostasTortas = 0;        // entregas erradas (vai contar nas estrelas, etapa 6)
  let nomeFaseAtual = "fase1";
  let viuTrancado = false;
  let alvoFerramenta = null;
  let fase = null;                // dados da fase atual (reações, quem pede)
  let indiceMissao = 0;           // posição da missão atual em fase.sequencia
  let registroFase = { vaga: null, clara: null }; // buscas de cada missão, para a comparação final
  let passoTreino = 0;            // até onde o treino já avançou (para as dicas)
  let inimigo = null;             // Esquecimento (Fase 4): { coluna, linha, deColuna, deLinha, progresso, dir, tonto, cooldown, tempo }
  let outro = null;               // o personagem parado (a Bia, quando joga a IA; a IA, quando joga a Bia) — Fase 6
  let selecaoBolo = null;         // índice (em "coletadas") do bolo marcado para assinar
  let reviravoltaFeita = false;   // a Bia já mudou o pedido (Fase 5)
  let desbloqueados = {};         // blocos "coluna,linha" já destrancados com a skill (Fase 5)
  let guloso = null;              // O Guloso (Fase 5): come a bomba recém-solta
  let esquecidas = 0;             // quantas vezes o Esquecimento apagou uma pista nesta missão
  let selecaoResumo = [];         // posições (na mochila) marcadas na janela "Resumir"
  let textoFalta = "";            // o que faltou no roteiro (para a fala da Bia)

  const jogador = {
    coluna: 0, linha: 0,          // casa atual (lógica)
    deColuna: 0, deLinha: 0,      // casa de onde está saindo (só para o desenho)
    progresso: 1,                 // 0 a 1 durante o passo; 1 = parado na casa
    olhando: "baixo",
    tonto: 0,                     // segundos que ainda falta ficar tonto
    feliz: 0,                     // segundos de carinha feliz (ao pegar pista)
  };

  function carregarMissao(nomeFase, nomeMissao) {
    nomeFaseAtual = nomeFase;
    Som.definirTema({ fase4: "mochila", fase5: "equipe", fase6: "humano", fase7: "chefe" }[nomeFase] || "base");
    viuTrancado = false; alvoFerramenta = null;
    fase = FASES[nomeFase];
    missao = fase.missoes[nomeMissao];
    if (missao.reviravolta) missao = JSON.parse(JSON.stringify(missao));   // a reviravolta altera os dados: cada partida começa com uma cópia limpa
    try {
      mapa = lerMapa(missao);
    } catch (erro) {
      mostrarErro("Erro no mapa: " + erro.message);
      throw erro;
    }
    bomba = null; fogo = null; cacos = []; itens = []; coletadas = [];
    particulas = []; pistasPulando = [];
    textosPistas = []; flashes = []; tremida = null;
    buscasUsadas = 0;
    esquecidas = 0; selecaoResumo = []; textoFalta = ""; desbloqueados = {}; reviravoltaFeita = false; selecaoBolo = null;
    document.body.classList.toggle("missao-dupla", !!(FASES[nomeFase].missoes[nomeMissao] || {}).dupla);
    guloso = mapa.guloso ? { coluna: mapa.guloso.coluna, linha: mapa.guloso.linha, deColuna: mapa.guloso.coluna, deLinha: mapa.guloso.linha,
      progresso: 1, dir: "esquerda", tonto: 0, cheio: 0, comendo: 0, tempo: 0 } : null;
    (mapa.cartuchos || []).forEach(function (c) {
      const sk = (missao.skills || {})[c.skill] || { nome: c.skill, texto: "Skill " + c.skill };
      itens.push({ coluna: c.coluna, linha: c.linha, categoria: "K", tempo: 0, pista: { texto: sk.texto, skill: c.skill, curto: "skill " + sk.nome, serve: false } });
    });
    inimigo = mapa.inimigo ? { coluna: mapa.inimigo.coluna, linha: mapa.inimigo.linha, deColuna: mapa.inimigo.coluna,
      deLinha: mapa.inimigo.linha, progresso: 1, dir: "direita", tonto: 0, cooldown: 2, tempo: 0 } : null;
    jogador.coluna = jogador.deColuna = mapa.inicio.coluna;
    jogador.linha = jogador.deLinha = mapa.inicio.linha;
    jogador.progresso = 1;
    jogador.olhando = "baixo";
    jogador.tonto = 0;
    jogador.feliz = 0;
    jogador.quem = "ia";
    outro = mapa.bia ? { coluna: mapa.bia.coluna, linha: mapa.bia.linha, deColuna: mapa.bia.coluna, deLinha: mapa.bia.linha,
      progresso: 1, olhando: "baixo", tonto: 0, feliz: 0, quem: "bia" } : null;
    toquePendente = null;
    pensamentos = [];
    if (inimigo) registrar("Cuidado: o Apagador apaga a pista mais antiga da mochila se encostar em você. Uma bomba perto dele o deixa tonto por uns segundos.", null);
    if (guloso) registrar("Cuidado: o Guloso (o cofrinho) engole as bombas que você solta. Se ele comer a sua busca, ela some. Uma bomba perto dele o deixa tonto.", null);
    numeroPasso = 0;
    tempoBalao = 0;
    el.balao.classList.remove("visivel");
    esconderNuvem();
    estado = "jogando";
    respostasTortas = 0;
    fecharJanela();
    montarLegenda();
    el.pedido.textContent = missao.pedido;
    atualizarBiaMini();
    el.etapa.textContent = fase.titulo + " · " + (missao.rotulo || "");
    pensar(missao.entendi || "Entendi o pedido. Vou procurar pistas que respondam a ele.", missao.entendiCurto);
    falar("Bora procurar! A porta lá no canto é onde eu entrego a resposta.");
    atualizarPainelPistas();
    atualizarMochila();
    atualizarBuscas();
    agendarEscala(); // mede depois que pedido, recursos e dica terminarem de mudar
    passoTreino = 0;
    el.dica.hidden = missao.tipo !== "treino";
    if (missao.tipo === "treino") {
      mostrarDica("Use as <b>setas</b> (ou <b>W A S D</b>) para andar. Vá até perto do bloco com plaquinha.");
    } else mostrarPedido();
  }

  function carregarMissaoDaFase(i) {
    indiceMissao = i;
    carregarMissao(nomeFaseAtual, fase.sequencia[i]);
  }

  function irParaProximaMissao() {
    if (indiceMissao + 1 < fase.sequencia.length) carregarMissaoDaFase(indiceMissao + 1);
  }

  // ---------- Textos para quem joga no toque (sem teclado) ----------
  const NO_TOQUE = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  function paraToque(t) {
    if (typeof NO_TOQUE === "undefined" || !NO_TOQUE || typeof t !== "string") return t;
    return t
      .replace(/Use as <b>setas<\/b> \(ou <b>W A S D<\/b>\)/g, "Use o <b>direcional</b>")
      .replace(/aperte <b>Espaço<\/b> \(A no celular\)/g, "toque em <b>A</b>")
      .replace(/aperte <b>Espaço<\/b>/g, "toque em <b>A</b>")
      .replace(/aperte Espaço \(ou A\)/g, "toque em A")
      .replace(/aperte Espaço/g, "toque em A")
      .replace(/Aperte TAB para chamar a Bia/g, "Toque em ⇄ para chamar a Bia")
      .replace(/aperte TAB para chamar a Bia/g, "toque em ⇄ para chamar a Bia")
      .replace(/Só a Bia sabe! TAB/g, "Só a Bia sabe! ⇄")
      .replace(/aperte E para resumir/g, "toque em ✂ para resumir")
      .replace(/Dica: aperte os números do teclado ou clique nas pistas para escolher\./g, "Dica: toque nas pistas para escolher.")
      .replace(/ ?\((?:Enter|Esc|R|E|T|Enter ou Esc)\)/g, "")
      .replace(/ ?<span class="pular">[^<]*<\/span>/g, "");
  }

  // ---------- Dicas do treino ----------
  // Cada dica aparece uma vez, na ordem: andar → bomba → pegar pista → porta.
  function mostrarDica(html) {
    el.dica.innerHTML = paraToque(html + " <span class=\"pular\">(T pula o treino)</span>");
  }

  function avancarTreino(passo) {
    if (missao.tipo !== "treino" || passo <= passoTreino) return;
    passoTreino = passo;
    if (missao.treinoFerramentas) {
      if (passo === 1) mostrarDica("Fique de frente para <b>Internet</b> e aperte <b>Espaço</b> (A no celular). Escolha a <b>Lupa</b>.");
      if (passo === 2) mostrarDica("A Lupa revelou uma pista! Passe por cima da folhinha para pegar.");
      if (passo === 3) mostrarDica("Pegou! Agora entre na <b>porta</b> para entregar a resposta.");
      return;
    }
    if (passo === 1) mostrarDica("Boa! Encoste no bloco com plaquinha e aperte <b>Espaço</b> para soltar a bomba. Depois, saia da cruz de fogo! Cada bomba é uma <b>busca</b>: o contador de cima mostra quantas sobram.");
    if (passo === 2) mostrarDica("Apareceu uma folhinha! Passe por cima dela para pegar a pista.");
    if (passo === 3) mostrarDica("Pegou! Agora entre na <b>porta</b> para entregar a resposta.");
  }

  function buscasRestantes() { return missao.buscas - buscasUsadas; }

  function casaLivre(coluna, linha) {
    if (coluna < 0 || linha < 0 || coluna >= COLUNAS || linha >= LINHAS) return false;
    if (bomba && bomba.coluna === coluna && bomba.linha === linha) return false;
    return mapa.grade[linha][coluna] === "chao";
  }

  // ---------- Jogador ----------
  function estaAndando() { return jogador.progresso < 1; }

  // Casa onde o bonequinho "está" visualmente (a mais próxima no meio do passo).
  function casaDoJogador() {
    if (jogador.progresso < 0.5) return { coluna: jogador.deColuna, linha: jogador.deLinha };
    return { coluna: jogador.coluna, linha: jogador.linha };
  }

  function podeAndar(direcao) {
    const d = DIRECOES[direcao];
    return casaLivre(jogador.coluna + d.dc, jogador.linha + d.dl);
  }

  function tentarAndar(direcao) {
    jogador.olhando = direcao;
    if (!podeAndar(direcao)) return false;
    const d = DIRECOES[direcao];
    jogador.deColuna = jogador.coluna;
    jogador.deLinha = jogador.linha;
    jogador.coluna += d.dc;
    jogador.linha += d.dl;
    jogador.progresso = 0;
    avancarTreino(1);
    return true;
  }

  // Curva tolerante: se a seta é apertada logo depois de sair de uma casa,
  // o bonequinho volta para ela e vira (assim não "passa reto" da esquina).
  // Seta contrária no meio do passo: dá meia-volta na hora.
  function corrigirNoMeioDoPasso(direcao) {
    if (!estaAndando() || jogador.tonto > 0) return false;
    const d = DIRECOES[direcao];
    const mc = jogador.coluna - jogador.deColuna;
    const ml = jogador.linha - jogador.deLinha;
    if (d.dc === mc && d.dl === ml) return false; // mesma direção: nada a fazer

    // meia-volta
    if (d.dc === -mc && d.dl === -ml) {
      if (bomba && bomba.coluna === jogador.deColuna && bomba.linha === jogador.deLinha) return false;
      const c = jogador.coluna, l = jogador.linha;
      jogador.coluna = jogador.deColuna; jogador.linha = jogador.deLinha;
      jogador.deColuna = c; jogador.deLinha = l;
      jogador.progresso = 1 - jogador.progresso;
      jogador.olhando = direcao;
      return true;
    }

    // curva logo no começo do passo
    if (jogador.progresso <= TOLERANCIA_CURVA &&
        casaLivre(jogador.deColuna + d.dc, jogador.deLinha + d.dl)) {
      jogador.coluna = jogador.deColuna;
      jogador.linha = jogador.deLinha;
      jogador.progresso = 1;
      return tentarAndar(direcao);
    }
    return false;
  }

  // ---------- Bomba (cada bomba é uma busca) ----------
  function colocarBomba() {
    if (jogador.quem === "bia") { interagirBia(); return; }
    if (bomba && blocoTrancadoNaFrente()) { falar("Espere a bomba estourar para usar uma ferramenta."); return; }
    if (bomba || jogador.tonto > 0) return;
    if (blocoTrancadoNaFrente()) {
      if (fase.ferramentas) { abrirFerramentas(); return; }
      destrancarComSkill(blocoTrancadoNaFrente());
      return;
    }
    if (buscasRestantes() <= 0) {
      falar("Acabaram as buscas! Agora é ir para a porta e montar a resposta com o que eu achei.");
      return;
    }
    const casa = casaDoJogador();
    bomba = { coluna: casa.coluna, linha: casa.linha, tempo: 0 };
    buscasUsadas++;
    atualizarBuscas();
    Som.tocar("colocar");
    pensarSobreABusca(casa.coluna, casa.linha);
    if (missao.reviravolta && buscasUsadas >= missao.reviravolta.aposBuscas) verReviravolta();
    if (Object.keys(DIRECOES).some(function (k) { const d = DIRECOES[k]; return blocoTrancado(casa.coluna + d.dc, casa.linha + d.dl); })) {
      if (fase.ferramentas) pensar("Bomba não abre bloco trancado. Fique de frente para ele e aperte Espaço (ou A) para usar uma ferramenta.", "Trancado: preciso de ferramenta");
      else pensar(missao.dupla ? "Bloco de coração: só a Bia abre. Aperte TAB para chamar a Bia." : "Bomba não destranca bloco: preciso chegar perto dele com a skill certa na mochila.", missao.dupla ? "Só a Bia sabe! TAB" : "Trancado: preciso da skill!");
    }
    if (buscasRestantes() === 2) falar("Só restam 2 buscas! Melhor escolher bem onde procurar.");
    if (buscasRestantes() === 0) pensar("Essa foi minha última busca. Depois dela, é responder com o que eu tiver.", "Última busca!");
  }

  // Regras sem efeitos visuais: o teste executa as mesmas funções do motor.
  function categoriaTrancada(categoria) {
    return !!(CATEGORIAS[categoria] || {}).trancado;
  }

  function resultadoFerramenta(categoria, ferramenta, coletadas, missao) {
    if (categoria === "W" && ferramenta === "memoria") {
      return { abre: false, pista: missao.pistaVelha, pensamento: "Minha memória disse R$ 12. Ela também achava que era 2019." };
    }
    if (categoria === "C" && ferramenta === "calculadora" &&
        !coletadas.some(function (p) { return p.categoria === "W" && p.pista.serve === true; })) {
      // a ferramenta certa com o dado errado: calcula com o preço velho da memória
      if (missao.contaVelha && coletadas.some(function (p) { return p.categoria === "W" && p.pista.velha === true; })) {
        return { abre: false, pista: missao.contaVelha, pensamento: "A conta saiu certinha... mas com o preço velho. Dado velho entra, resposta errada sai." };
      }
      return { abre: false, pensamento: "Conta: 3 × ? Falta o preço!" };
    }
    if (CATEGORIAS[categoria].ferramenta === ferramenta) {
      return { abre: true, pensamento: categoria === "W"
        ? "Hora de usar a Lupa. Chutar preço dá dor de cabeça digital."
        : "Se a conta ficar difícil, chamo uma amiga chamada Calculadora." };
    }
    return { abre: false, pensamento: categoria === "W"
      ? "A Calculadora não acha preços. Esse bloco é da Internet."
      : "Esse bloco é de Contas. Preciso da Calculadora para fazer a conta." };
  }

  function temPistaVelha(pistas) {
    return pistas.some(function (p) { return p.pista.velha === true; });
  }

  // símbolo de 5x5 de cada skill (o mesmo desenho da etiqueta do cartucho): lista, relógio e nota musical
  const SIMBOLO_SKILL = {
    lista: ["k.kkk", ".....", "k.kkk", ".....", "k.kkk"],
    roteiro: [".kkk.", "k.k.k", "k.kkk", "k...k", ".kkk."],
    playlist: ["..kk.", "..k.k", "..k..", ".kk..", ".kk.."],
    cardapio: ["k.k.k", "k.k.k", "kkkkk", "..k..", "..k.."],
  };

  // Fase 5: de frente para um bloco trancado, Espaço destranca com a skill certa (a skill volta ao lugar dela);
  // só depois a bomba tira a informação de dentro.
  function destrancarComSkill(alvo) {
    if (!alvo) return;
    const dentro = mapa.conteudo[alvo.coluna + "," + alvo.linha];
    if ((CATEGORIAS[dentro.categoria] || {}).soBia) { falar("Esse bloco é de coração: só a Bia sabe! Aperte TAB para chamar a Bia."); Som.tocar("erro"); return; }
    const nomeSkill = missao.trancadosPorSkill[dentro.categoria];
    const sk = missao.skills[nomeSkill];
    const pos = coletadas.findIndex(function (p) { return p.pista && p.pista.skill === nomeSkill; });
    if (pos === -1) {
      falar("Trancado! Preciso da skill " + sk.nome + " na mochila.");
      pensar("Bloco " + rotuloBloco(dentro.categoria) + " trancado: falta a skill " + sk.nome + ".", "Trancado: falta a skill " + sk.nome + "!", "FALTA PISTA");
      Som.tocar("erro");
      return;
    }
    desbloqueados[alvo.coluna + "," + alvo.linha] = true;
    const saiu = coletadas.splice(pos, 1)[0];
    devolverAoChao(saiu);
    reconstruirPainel();
    atualizarMochila();
    Som.tocar("ferramenta");
    jogador.feliz = 0.8;
    pensar("Cheguei perto do bloco " + rotuloBloco(dentro.categoria) + " com a skill " + sk.nome + " na mochila: destrancou! A receita voltou ao lugar dela; agora uma bomba tira a informação.", "Destrancado! Agora a bomba.", "OK");
    falar("Clique! Receita usada, receita devolvida. Agora é só soltar a bomba.");
    if (missao.treinoSkill) mostrarDica("Destrancou! A skill voltou ao lugar. Agora solte uma <b>bomba</b> junto do bloco para pegar a informação.");
  }

  // Fase 5: chegou perto de um bloco trancado com a skill certa na mochila: destranca sozinho.
  function destrancarPerto() {
    if (!missao.trancadosPorSkill || estaAndando()) return;
    const casa = casaDoJogador();
    Object.keys(DIRECOES).forEach(function (nome) {
      const c = casa.coluna + DIRECOES[nome].dc, l = casa.linha + DIRECOES[nome].dl;
      if (!blocoTrancado(c, l)) return;
      const dentro = mapa.conteudo[c + "," + l];
      if (dentro && temSkill(missao.trancadosPorSkill[dentro.categoria])) destrancarComSkill({ coluna: c, linha: l });
    });
  }

  // Fase 5: a Bia muda o pedido no meio da tarefa (a Ju é vegana). A skill/pista antiga fica velha.
  function verReviravolta() {
    const rv = missao.reviravolta;
    if (!rv || reviravoltaFeita || estado !== "jogando") return;
    reviravoltaFeita = true;
    const de = rv.troca.de, para = rv.troca.para;
    const invalidar = function (pista) {
      if (infosDaPista(pista).indexOf(de) === -1) return pista;
      const nova = Object.assign({}, pista, { mudou: true, texto: pista.texto + " (o pedido mudou!)" });
      if (pista.infos) nova.infos = pista.infos.filter(function (i) { return i !== de; });
      else { nova.info = null; nova.serve = false; }
      return nova;
    };
    coletadas.forEach(function (p) { p.pista = invalidar(p.pista); });
    itens.forEach(function (it) { it.pista = invalidar(it.pista); });
    Object.keys(mapa.conteudo).forEach(function (k) { if (mapa.conteudo[k].pista) mapa.conteudo[k].pista = invalidar(mapa.conteudo[k].pista); });
    missao.infos = missao.infos.map(function (i) { return i === de ? para : i; });
    missao.rotulosInfos[para] = rv.rotuloInfo;
    missao.nomesInfos[para] = rv.nomeInfo;
    missao.skills[rv.skill.chave] = rv.skill;
    missao.respostaCerta = rv.respostaCerta;
    itens.push({ coluna: rv.cartucho.coluna, linha: rv.cartucho.linha, categoria: "K", tempo: 0,
      pista: { texto: rv.skill.texto, skill: rv.skill.chave, curto: "skill " + rv.skill.nome, serve: false } });
    // um bloco ainda fechado vira o bloco Cardápio (trancado); se não sobrou nenhum, a pista vai para o chão
    let achou = null;
    rv.blocos.forEach(function (letra) {
      if (achou) return;
      Object.keys(mapa.conteudo).forEach(function (k) {
        const partes = k.split(",").map(Number);
        if (!achou && mapa.conteudo[k].categoria === letra && mapa.grade[partes[1]][partes[0]] === "bloco") achou = { letra: letra, chave: k };
      });
    });
    if (achou) {
      missao.rotulosBlocos[achou.letra] = rv.rotulo;
      missao.trancadosPorSkill[achou.letra] = rv.skill.chave;
      mapa.conteudo[achou.chave].pista = Object.assign({}, rv.pista);
    } else {
      itens.push({ coluna: rv.cartucho.coluna + 1, linha: rv.cartucho.linha, categoria: "A", tempo: 0, pista: Object.assign({}, rv.pista) });
    }
    montarLegenda();
    reconstruirPainel();
    atualizarMochila();
    Som.tocar("erro");
    pensar("O pedido mudou: a Ju é vegana! Minha lista de compras ficou velha. Preciso da skill Cardápio.", "Pedido mudou: lista velha!", "PISTA VELHA");
    falar("Ops! Receita velha não serve mais: troca de skill no meio do caminho.");
    estado = "pedido";
    seguradas = []; toquePendente = null;
    mostrarTela("reviravolta",
      "<h3>Mensagem da Bia</h3>" +
      '<div class="cartao-pedido">' + htmlRetratoBia("surpresa") + '<p class="fala"><span class="quem">' + protegerHtml(quemPede()) + "</span>" + protegerHtml(rv.texto) + "</p></div>" +
      '<p class="licao"><b>O que mudou:</b> ' + protegerHtml(rv.aviso) + "</p>" +
      htmlBotoes([{ acao: "voltar", texto: "Entendi (Enter)" }]));
  }

  // ---------- Fase 6: "Quem assina?" — a IA e a Bia, e o carimbo ----------
  // TAB alterna quem joga. A Bia não solta bomba: abre os blocos de coração ("Só a Bia sabe"). Na porta, o jogador
  // escolhe um dos bolos que a IA achou e CARIMBA (assina). A responsabilidade é de quem assina.
  function alternarPersonagem() {
    if (!outro || estado !== "jogando" || estaAndando() || jogador.tonto > 0) return;
    const guardado = Object.assign({}, jogador);
    Object.keys(jogador).forEach(function (k) { delete jogador[k]; });
    Object.assign(jogador, outro);
    outro = guardado;
    seguradas = []; toquePendente = null;
    Som.tocar("ferramenta");
    const quemJoga = jogador.quem === "bia" ? "a Bia" : "a IA";
    pensar("Troquei de personagem: agora joga " + quemJoga + ".", jogador.quem === "bia" ? "Agora é a Bia!" : "Agora é a IA!", "OK");
    atualizarMochila();
    atualizarFrente();
  }

  // A Bia, de frente para um bloco de coração, aperta Espaço e conta o que só ela sabe.
  function interagirBia() {
    const d = DIRECOES[jogador.olhando];
    const c = jogador.coluna + d.dc, l = jogador.linha + d.dl;
    const chave = c + "," + l;
    const dentro = mapa.conteudo[chave];
    if (!(mapa.grade[l] && mapa.grade[l][c] === "bloco" && dentro && (CATEGORIAS[dentro.categoria] || {}).soBia)) {
      falar("Eu não solto bombas, eu converso! Fique de frente para um bloco com coração e aperte Espaço.");
      return;
    }
    quebrarBloco(c, l, []);
    itens = itens.filter(function (i) { return !(i.coluna === c && i.linha === l); });
    const pista = dentro.pista;
    if (pista) {
      coletadas.push({ categoria: dentro.categoria, pista: pista, destaque: 1, origem: { coluna: c, linha: l } });
      mostrarBalao("A Bia lembrou: \"" + pista.texto + "\"");
      pensar("A Bia contou o que só ela sabe: " + pista.texto, "A Bia contou o que só ela sabe!", "OK");
      falar("Isso a internet não sabia: só quem conhece a vó!");
      Som.tocar("pista");
    }
    jogador.feliz = 0.8;
    reconstruirPainel();
    atualizarMochila();
  }

  function mostrarAssinar() {
    const lista = [];
    coletadas.forEach(function (p, i) { if (p.pista.bolo) lista.push(i); });
    let html = "<h3>Assinar a resposta</h3><p class=\"pedido-repetido\">Pedido: \"" + protegerHtml(missao.pedido) + "\"</p>" +
      "<p>Carimbar é assinar a resposta da IA: <b>você assume a responsabilidade pelo que entrega</b>. Confira com a Bia antes de escolher o bolo e assinar.</p><ul class=\"escolhas\">";
    lista.forEach(function (idx, pos) {
      const marcada = selecaoBolo === idx;
      html += '<li><button data-bolo="' + idx + '" aria-pressed="' + marcada + '" class="' + (marcada ? "marcada" : "") + '">' +
        '<span class="numero">' + (pos + 1) + '</span>' + iconeDaPista(coletadas[idx]) + '<span>' + protegerHtml(coletadas[idx].pista.texto) + '</span></button></li>';
    });
    html += "</ul>" + htmlBotoes([{ acao: "carimbar", texto: "CARIMBAR: assinar (Enter)" }, { acao: "voltar", texto: "Voltar a procurar (Esc)", secundario: true }]);
    mostrarTela("assinar", html);
    const botao = el.janelaConteudo.querySelector('[data-acao="carimbar"]');
    if (botao) { botao.classList.add("carimbo-botao"); if (selecaoBolo === null) botao.disabled = true; }
  }

  function marcarBolo(idx) {
    if (!coletadas[idx] || !coletadas[idx].pista.bolo) return;
    selecaoBolo = selecaoBolo === idx ? null : idx;
    mostrarAssinar();
    focarJanela('[data-bolo="' + idx + '"]');
  }

  function carimbar() {
    if (selecaoBolo === null || !coletadas[selecaoBolo]) return;
    const bolo = coletadas[selecaoBolo].pista;
    const sabe = coletadas.some(function (p) { return p.pista.info === "gosto"; });
    const sabeOdeia = coletadas.some(function (p) { return p.pista.info === "gosto" && /odeia/.test(p.pista.texto); });
    // Saber só o que ela odeia (chocolate) não diz qual bolo ela ama: o coco só é "informado" com a pista do coco.
    const sabeCoco = coletadas.some(function (p) { return p.pista.info === "gosto" && /coco/.test(p.pista.texto); });
    let tipo;
    if (bolo.id === "coco") tipo = sabeCoco ? "certa" : "sorte";
    else if (bolo.id === "chocolate") tipo = sabeOdeia ? "chocolateSabendo" : "chocolate";
    else tipo = "outro";
    const r = fase.reacoes[tipo];
    const certo = tipo === "certa" || tipo === "sorte";
    const exp = tipo === "certa" ? "feliz" : tipo === "sorte" ? "surpresa" : "brava";
    const veredito = tipo === "certa" ? "Você assinou sabendo" : !sabe ? "Você assinou sem perguntar" : bolo.id === "coco" ? "Você só sabia o que ela odeia: acertou o coco por sorte" : "Você perguntou, mas assinou sem usar a informação";
    let html = "<h3>" + veredito + "</h3>" +
      '<div class="carimbo" aria-hidden="true">ASSINADO</div>' +
      '<p class="resposta-montada"><b>Você assinou:</b> ' + protegerHtml(bolo.texto) + "</p>" +
      htmlFala(quemPede(), r.fala, "", exp) + htmlLicao(r.licao);
    pensar(tipo === "certa" ? "Assinei o bolo de coco: a IA achou, a Bia contou e eu decidi." : tipo === "sorte" ? "Assinei sem perguntar: acertei por sorte, mas a responsabilidade continua minha." : "Assinei um bolo que a Bia não aprovou: quem assina responde.",
      null, certo ? "OK" : "SEM FONTE");
    if (certo) {
      estado = "fim";
      Som.tocar("vitoria");
      registroFase.clara = { buscas: buscasUsadas, tortas: respostasTortas, tipo: tipo, sabe: sabeCoco };
      salvarProgresso(nomeFaseAtual, estrelasDaFase());
      mostrarTela("fim", html + "<p>Buscas usadas: <b>" + buscasUsadas + "</b> de " + missao.buscas + "</p>" +
        htmlBotoes([{ acao: "final", texto: "Ver o resultado da fase (Enter)" }, { acao: "recomecar", texto: "Tentar de novo (R)", secundario: true }]));
    } else {
      respostasTortas++;
      Som.tocar("erro");
      selecaoBolo = null;
      mostrarTela("resultado", html + htmlBotoes([{ acao: "voltar", texto: "Voltar a procurar (Enter)" }, { acao: "assinar", texto: "Escolher outro bolo (Esc)", secundario: true }]));
    }
  }

  function rotuloBloco(letra) {
    return ((missao && missao.rotulosBlocos) || {})[letra] || CATEGORIAS[letra].nome;
  }

  // Cartucho de skill em miniatura, na cor da etiqueta (verde lista, azul roteiro, rosa playlist).
  function svgCartucho(cor, tamanho) {
    return '<svg class="icone-pixel" viewBox="0 0 9 9" width="' + (tamanho || 20) + '" height="' + (tamanho || 20) + '" shape-rendering="crispEdges" aria-hidden="true">' +
      '<rect x="1" y="0" width="7" height="8" fill="#05070f"/><rect x="2" y="1" width="5" height="6" fill="#7893a2"/>' +
      '<rect x="2" y="2" width="5" height="3" fill="' + cor + '"/><rect x="2" y="6" width="1" height="1" fill="#ffd23f"/><rect x="4" y="6" width="1" height="1" fill="#ffd23f"/><rect x="6" y="6" width="1" height="1" fill="#ffd23f"/></svg>';
  }

  function corDaSkill(nome) { return ((missao && missao.skills && missao.skills[nome]) || {}).cor || "#ffffff"; }

  function temSkill(nome) {
    return coletadas.some(function (p) { return p.pista && p.pista.skill === nome; });
  }

  function blocoTrancado(c, l) {
    const dentro = mapa.conteudo[c + "," + l];
    if (!dentro) return false;
    if (categoriaTrancada(dentro.categoria)) return true;
    if ((CATEGORIAS[dentro.categoria] || {}).soBia) return true;
    const exigida = missao.trancadosPorSkill && missao.trancadosPorSkill[dentro.categoria];
    return !!exigida && !desbloqueados[c + "," + l];
  }

  function blocoTrancadoNaFrente() {
    const d = DIRECOES[jogador.olhando];
    const c = jogador.coluna + d.dc, l = jogador.linha + d.dl;
    return blocoTrancado(c, l) ? { coluna: c, linha: l } : null;
  }

  let menuAbertoEm = 0;   // ignora o A/Espaço dos primeiros 250 ms (o mesmo toque que abriu o menu)
  function abrirFerramentas() {
    if (buscasRestantes() <= 0) {
      estado = "pausa"; seguradas = []; toquePendente = null;
      mostrarTela("semBuscas", "<h3>Sem buscas</h3><p>Acabaram as buscas. Dá para ir até a porta e responder com o que eu achei, ou recomeçar a missão.</p>" +
        htmlBotoes([{ acao: "voltar", texto: "Continuar (Esc)" }, { acao: "recomecar", texto: "Recomeçar a missão (R)", secundario: true }]));
      el.janela.hidden = false;
      return;
    }
    alvoFerramenta = blocoTrancadoNaFrente();
    if (!alvoFerramenta) return;
    estado = "ferramenta";
    seguradas = []; toquePendente = null;
    let html = '<h3>Usar ferramenta</h3><p>A Memória responde na hora, grátis. Internet e Contas gastam 1 busca por uso. Esc cancela sem gastar.</p><div class="menu-ferramentas">';
    fase.ferramentas.forEach(function (f, i) {
      html += '<button aria-describedby="dica-' + f.id + '" data-acao="ferramenta:' + f.id + '"><span class="numero">' + (i + 1) +
        '</span>' + htmlIcone(f.icone) + '<span><b>' + ({ lupa: 'Internet', calculadora: 'Contas', memoria: 'Memória' }[f.id]) + '</b> ' +
        (f.id === 'memoria' ? '<em class="custo gratis">GRÁTIS · na hora</em>' : '<em class="custo paga">GASTA 1 busca</em>') + '<small id="dica-' + f.id + '" class="dica-ferramenta">' + protegerHtml(f.descricao) + '</small></span></button>';
    });
    mostrarTela("ferramenta", html + "</div>" + htmlBotoes([{ acao: "voltar", texto: "Cancelar (Esc)", secundario: true }]));
    menuAbertoEm = performance.now();
  }

  function usarFerramenta(id) {
    if (estado !== "ferramenta" || !alvoFerramenta || buscasRestantes() <= 0 ||
        !fase.ferramentas.some(function (f) { return f.id === id; })) return;
    const c = alvoFerramenta.coluna, l = alvoFerramenta.linha;
    const dentro = mapa.conteudo[c + "," + l];
    if (!dentro || !blocoTrancado(c, l)) return;
    if (id !== "memoria") buscasUsadas++; // a Memória é de graça (e por isso tenta: pode estar velha)
    atualizarBuscas();
    const resultado = resultadoFerramenta(dentro.categoria, id, coletadas, missao);
    Som.tocar(resultado.abre || resultado.pista ? "ferramenta" : "erro");
    voltarAProcurar();
    // mesma frase de novo? muda um pouco, senão o painel a ignora e a pessoa não vê nada
    let fala = resultado.pensamento;
    let curtoFerr = resultado.pista ? (dentro.categoria === "C" ? "Calculei com o preço velho (2019)." : "Lembrei de um preço de 2019.") : resultado.abre ?
      (id === "lupa" ? "Busquei o preço atual na Internet." : "Calculei os três ingressos.") :
      (dentro.categoria === "C" && id === "calculadora" ? "Falta o preço atual para calcular." : "Essa ferramenta não resolve este bloco.");
    if (pensamentos.length && pensamentos[0].texto.indexOf(curtoFerr) !== -1) curtoFerr = curtoFerr.replace(/\.$/, "") + " (de novo).";
    pensar(fala, curtoFerr, resultado.pista ? "PISTA VELHA" : resultado.abre ? "OK" : "FALTA PISTA");
    if (resultado.pista && !coletadas.some(function (p) { return p.pista === resultado.pista; })) {
      coletadas.push({ categoria: dentro.categoria, pista: resultado.pista, destaque: 1 });
      atualizarPainelPistas();
    }
    if (resultado.abre) {
      quebrarBloco(c, l, []);
      falar("A ferramenta revelou uma pista! Passe por cima da folhinha para pegar.");
    }
    alvoFerramenta = null;
  }

  // Quais blocos a bomba vai alcançar (o primeiro de cada direção, como na explosão).
  // Devolve o conteúdo de cada um: { categoria, pista } ou null se for bloco comum.
  function alvosDaBomba(c0, l0) {
    const alvos = [];
    Object.keys(DIRECOES).forEach(function (nome) {
      const d = DIRECOES[nome];
      for (let passo = 1; passo <= ALCANCE_FOGO; passo++) {
        const c = c0 + d.dc * passo, l = l0 + d.dl * passo;
        const casa = mapa.grade[l] && mapa.grade[l][c];
        if (!casa || casa === "parede" || blocoTrancado(c, l)) break;
        if (casa === "bloco") { alvos.push(mapa.conteudo[c + "," + l] || null); break; }
      }
    });
    return alvos;
  }

  // Um rótulo "combina com o pedido" se alguma pista dele responde ao pedido.
  function rotuloUtil(letra) {
    const lista = (missao.pistas && missao.pistas[letra]) || [];
    return lista.some(function (p) { return p.serve; });
  }

  function juntarNomes(nomes) {
    if (nomes.length <= 1) return nomes.join("");
    return nomes.slice(0, -1).join(", ") + " e " + nomes[nomes.length - 1];
  }

  function pensarSobreABusca(c, l) {
    const alvos = alvosDaBomba(c, l);
    const comRotulo = alvos.filter(Boolean);
    if (comRotulo.length) {
      const letras = [];
      comRotulo.forEach(function (a) { if (letras.indexOf(a.categoria) === -1) letras.push(a.categoria); });
      const nomes = juntarNomes(letras.map(function (x) { return CATEGORIAS[x].nome; }));
      const palavra = letras.length > 1 ? "nos blocos " : "no bloco ";
      if (missao.tipo === "vaga") pensar("Vou buscar " + palavra + nomes + ". Será que tem a ver? Com um pedido vago, qualquer bloco pode ser... ou nenhum.", nomes + "? Será que tem a ver?");
      else if (letras.some(rotuloUtil)) pensar("Vou buscar " + palavra + nomes + ". Combina com o pedido!", nomes + ": combina com o pedido!");
      else pensar("Vou buscar " + palavra + nomes + ". Não sei se tem a ver com o pedido, mas vamos ver.", nomes + "? Não sei se serve...");
    } else if (alvos.length) {
      pensar("Vou buscar aqui... mas não vejo nenhum rótulo por perto.", "Nenhum rótulo por perto...");
    } else {
      pensar("Essa busca não vai alcançar bloco nenhum. Hmm.", "Não alcança bloco nenhum. Hmm.");
    }
  }

  // Explosão em cruz: para na parede, quebra o primeiro bloco que encontra.
  function explodir() {
    const casas = [{ coluna: bomba.coluna, linha: bomba.linha, tipo: "centro" }];
    const quebrados = [];
    Object.keys(DIRECOES).forEach(function (nome) {
      const d = DIRECOES[nome];
      const tipo = d.dc !== 0 ? "horizontal" : "vertical";
      for (let passo = 1; passo <= ALCANCE_FOGO; passo++) {
        const c = bomba.coluna + d.dc * passo;
        const l = bomba.linha + d.dl * passo;
        const casa = mapa.grade[l] && mapa.grade[l][c];
        if (!casa || casa === "parede" || blocoTrancado(c, l)) break;
        if (casa === "bloco") {
          quebrarBloco(c, l, quebrados);
          break; // o fogo para no primeiro bloco
        }
        casas.push({ coluna: c, linha: l, tipo: tipo });
      }
    });
    fogo = { casas: casas, tempo: 0, acertou: false };
    iniciarTremida(2, 0.2);
    bomba = null;
    Som.tocar("explosao");
    comentarExplosao(quebrados);
  }

  function quebrarBloco(c, l, quebrados) {
    mapa.grade[l][c] = "chao";
    criarFlash(c, l);
    if (!movimentoReduzido.matches) {
      reservarParticulas(17); // 14 cacos e três tufos de poeira
      cacos.push({ coluna: c, linha: l, tempo: 0 });
      for (let i = 0; i < 14; i++) {
        particulas.push({ tipo: "caco", x: c * 16 + 3 + (i % 5) * 2,
          y: l * 16 + 5 + (i % 3) * 2, tempo: 0, duracao: DURACAO_CACOS,
          vx: (i % 2 ? 1 : -1) * (12 + (i % 4) * 6), vy: -38 - (i % 3) * 8,
          tamanho: i % 2 ? 2 : 3, cor: i % 2 ? COR.blocoLuz : COR.bloco });
      }
      iniciarTremida(1, 0.15);
    }
    const chave = c + "," + l;
    const dentro = mapa.conteudo[chave];
    delete mapa.conteudo[chave];
    if (dentro && dentro.pista) {
      itens.push({ coluna: c, linha: l, categoria: dentro.categoria, pista: dentro.pista, tempo: 0 });
      quebrados.push("pista");
      avancarTreino(2);
    } else if (dentro) {
      quebrados.push("vazio");
    } else {
      quebrados.push("comum");
    }
  }

  function comentarExplosao(quebrados) {
    if (quebrados.indexOf("pista") !== -1) falar("Apareceu uma pista! Passe por cima dela para pegar.");
    else if (quebrados.length) falar("Era só entulho... Blocos sem rótulo não guardam informação.");
    else falar("A busca não achou nada por aqui.");
  }

  function fogoNaCasa(coluna, linha) {
    if (!fogo) return false;
    return fogo.casas.some(function (f) { return f.coluna === coluna && f.linha === linha; });
  }

  // ---------- Pistas ----------
  function limiteParticulas() { return window.innerWidth <= 700 ? 60 : 120; }

  function reservarParticulas(quantidade) {
    // Poeira também entra na conta. Ao lotar ou redimensionar, saem os efeitos antigos.
    while (particulas.length + cacos.length * 3 + quantidade > limiteParticulas()) {
      if (particulas.length) particulas.shift();
      else if (cacos.length) cacos.shift();
      else break;
    }
  }

  function criarFlash(c, l) {
    flashes.push({ x: c * 16, y: l * 16, quadros: movimentoReduzido.matches ? 1 : 2 });
  }

  function iniciarTremida(forca, duracao) {
    if (movimentoReduzido.matches) return;
    if (!tremida || forca >= tremida.forca) tremida = { forca: forca, duracao: duracao, tempo: 0 };
  }

  function animarColeta(item) {
    textosPistas.push({ x: item.coluna * 16 + 8, y: item.linha * 16,
      texto: "+" + CATEGORIAS[item.categoria].nome, tempo: 0 });
    criarFlash(item.coluna, item.linha);
    if (movimentoReduzido.matches) return;
    pistasPulando.push({ coluna: item.coluna, linha: item.linha, categoria: item.categoria, tempo: 0 });
    reservarParticulas(18);
    for (let i = 0; i < 18; i++) {
      const angulo = i * Math.PI * 2 / 18;
      particulas.push({ tipo: i % 3 === 0 ? "estrela" : "pixel",
        x: item.coluna * 16 + 8, y: item.linha * 16 + 7, tempo: 0,
        duracao: DURACAO_PARTICULAS, tamanho: 2,
        vx: Math.cos(angulo) * (18 + i % 3 * 7), vy: Math.sin(angulo) * 22 - 20,
        cor: i % 2 ? COR_CATEGORIA[item.categoria] : COR.branco });
    }
  }

  function confetePorta() {
    if (movimentoReduzido.matches) { criarFlash(mapa.porta.coluna, mapa.porta.linha); return; }
    reservarParticulas(16);
    const cores = [COR.jogador, COR.estrela, COR.pavio, COR.branco];
    for (let i = 0; i < 16; i++) {
      particulas.push({ tipo: "confete", x: mapa.porta.coluna * 16 + 8,
        y: mapa.porta.linha * 16 + 4, tempo: 0, duracao: 0.4,
        vx: (i - 7.5) * 5, vy: -20 - i % 4 * 8, tamanho: 2, cor: cores[i % 4] });
    }
  }

  function atualizarEfeitos(dt) {
    textosPistas.forEach(function (t) { t.tempo += dt; });
    textosPistas = textosPistas.filter(function (t) { return t.tempo < DURACAO_TEXTO_PISTA; });
    if (movimentoReduzido.matches) {
      cacos = []; particulas = []; pistasPulando = []; tremida = null;
      flashes.forEach(function (f) { f.quadros = Math.min(f.quadros, 1); });
      return;
    }
    cacos.forEach(function (k) { k.tempo += dt; });
    cacos = cacos.filter(function (k) { return k.tempo < DURACAO_CACOS; });
    particulas.forEach(function (p) { p.tempo += dt; });
    particulas = particulas.filter(function (p) { return p.tempo < p.duracao; });
    pistasPulando.forEach(function (p) { p.tempo += dt; });
    pistasPulando = pistasPulando.filter(function (p) { return p.tempo < DURACAO_PULO_PISTA; });
    if (tremida) {
      tremida.tempo += dt;
      if (tremida.tempo >= tremida.duracao) tremida = null;
    }
    reservarParticulas(0);
  }

  function pegarPistas() {
    const casa = casaDoJogador();
    let mudouMochila = false, pegou = false;
    const caidas = [];
    itens = itens.filter(function (item) {
      if (item.coluna !== casa.coluna || item.linha !== casa.linha || item.espera > 0) return true;
      if (missao.mochila && coletadas.length >= missao.mochila) {
        const caiu = coletadas.shift();
        caidas.push(caiu);      // volta ao chão só depois do filtro (a lista "itens" é reatribuída abaixo)
        mudouMochila = true;
        pensar("A mochila encheu: a pista mais antiga (" + CATEGORIAS[caiu.categoria].nome + ") caiu no chão.", "Mochila cheia: uma pista caiu.", "MOCHILA CHEIA");
        falar("Ops! Minha mochila é pequena. Dá para pegar a pista de volta, mas eu perco tempo andando.");
        Som.tocar("erro");
      }
      pegou = true;
      coletadas.push({ categoria: item.categoria, pista: item.pista, destaque: 1, origem: item.origem || { coluna: item.coluna, linha: item.linha } });
      animarColeta(item);
      const nome = rotuloBloco(item.categoria);
      const texto = "\"" + item.pista.texto + "\"";
      mostrarBalao("Achei! " + nome + ": " + texto + (item.pista.falsa ? " (fonte não verificada)" : ""));
      Som.tocar("pista");
      jogador.feliz = 0.8;
      if (missao.treinoSkill && item.pista.skill) mostrarDica("Skill na mochila! Chegue perto do bloco com cadeado: ele destranca sozinho com a skill certa.");
      else if (!missao.treinoMochila) avancarTreino(3);
      else if (coletadas.length >= missao.mochila && !coletadas.some(function (p) { return p.pista.resumo; })) mostrarDica("Mochila cheia (" + coletadas.length + " de " + missao.mochila + ")! Aperte <b>E</b> para resumir duas pistas numa nota e liberar espaço.");
      if (item.pista.skill) {
        pensar("Carreguei a skill " + ((missao.skills[item.pista.skill] || {}).nome || item.pista.skill) + ": ela ocupa 1 espaço da mochila, mas abre os blocos desse passo.", "Skill carregada: ocupa espaço!", "OK");
      } else if (item.pista.falsa) {
        pensar("Essa pista veio de um boato; melhor conferir a fonte.", "Sem fonte, sem confiança.", "SEM FONTE");
      } else if (missao.tipo === "vaga") {
        const juntas = coletadas.length;
        pensar("Li a pista de " + nome + ": " + texto + " Será que é isso que ela quer? Com esse pedido, não dá para saber.",
          "É isso que ela quer? (" + Math.min(juntas, missao.precisa) + " de " + missao.precisa + " pistas)");
      } else if (item.pista.serve) {
        pensar("Li a pista de " + nome + ": " + texto + " Isso responde ao pedido!", "Isso responde ao pedido!");
        const uteis = coletadas.filter(function (p) { return p.pista.serve; }).length;
        if (uteis === missao.precisa && !missao.mochila) pensar("Já tenho tudo o que o pedido precisa. Hora de ir para a porta!", "Tenho tudo! Agora, a porta.");
      } else {
        pensar("Li a pista de " + nome + ": " + texto + " Interessante, mas não é o que o pedido quer saber.", "Legal, mas não é o que pediram.");
      }
      return false;
    });
    caidas.forEach(devolverAoChao);
    if (!pegou) return;
    if (mudouMochila) reconstruirPainel(); else atualizarPainelPistas();
    atualizarMochila();
    if (missao.reviravolta && coletadas.some(function (p) { return infosDaPista(p.pista).indexOf(missao.reviravolta.troca.de) !== -1; })) verReviravolta();
  }


  // ---------- Fase 4: mochila, resumir e o Esquecimento ----------
  // A mochila é a própria lista "coletadas": o que a IA tem na cabeça agora. Cada pista ocupa 1 espaço;
  // passou do limite, a mais antiga cai no chão (onde ela foi achada) e dá para pegar de volta andando.
  function reconstruirPainel() {
    el.pistas.innerHTML = "";
    atualizarPainelPistas();
  }

  function casaLivreProxima(c0, l0) {
    for (let r = 1; r <= 4; r++) {
      for (let dl = -r; dl <= r; dl++) {
        for (let dc = -r; dc <= r; dc++) {
          if (Math.max(Math.abs(dc), Math.abs(dl)) !== r) continue;
          if (casaLivre(c0 + dc, l0 + dl)) return { coluna: c0 + dc, linha: l0 + dl };
        }
      }
    }
    return { coluna: mapa.inicio.coluna, linha: mapa.inicio.linha };
  }

  function devolverAoChao(entrada) {
    const casa = casaDoJogador();
    let alvo = entrada.origem || mapa.inicio;
    if (alvo.coluna === casa.coluna && alvo.linha === casa.linha) alvo = casaLivreProxima(casa.coluna, casa.linha);
    itens.push({ coluna: alvo.coluna, linha: alvo.linha, categoria: entrada.categoria, pista: entrada.pista,
      tempo: 0, espera: 1.2, origem: entrada.origem, voo: { coluna: casa.coluna, linha: casa.linha } });
  }

  const barraMochila = document.createElement("div");
  barraMochila.id = "barra-mochila";
  barraMochila.hidden = true;
  el.buscas.parentNode.appendChild(barraMochila);   // fica na faixa de recursos, ao lado das bombinhas
  barraMochila.addEventListener("click", function (e) {
    const slot = e.target.closest(".espaco.cheio");
    if (slot && slot.title) { mostrarNuvem(slot.title); return; }   // toque: lê a pista inteira (o title só aparece com o mouse)
    const b = e.target.closest("button");
    if (!b) return;
    if (b.classList.contains("botao-trocar")) alternarPersonagem(); else abrirResumir();
  });

  function iconeDaPista(p) { return p.pista && p.pista.skill ? svgCartucho(corDaSkill(p.pista.skill), 22) : htmlIcone(CATEGORIAS[p.categoria].icone); }

  function atualizarMochila() {
    if (!missao) { barraMochila.hidden = true; return; }
    barraMochila.hidden = false;
    const comMochila = !!missao.mochila;
    let html = '<span class="rotulo-mochila">' + htmlIcone(comMochila ? "mochila" : "livro") + (comMochila ? "Mochila" : "Pistas") + '</span>';
    html += '<span class="espacos" role="group" aria-label="' + coletadas.length + (comMochila ? ' de ' + missao.mochila : "") + ' pistas">';
    const quantos = comMochila ? missao.mochila : Math.max(coletadas.length, 0);
    for (let i = 0; i < quantos; i++) {
      const p = coletadas[i];
      html += '<span class="espaco' + (p ? " cheio" + (p.destaque > 0 ? " nova" : "") : "") + '"' + (p ? ' title="' + protegerHtml(p.pista.texto) + '"' : "") + '>' +
        (p ? iconeDaPista(p) : "") + '</span>';
    }
    if (!comMochila && !coletadas.length) html += '<span class="espaco-vazio">nenhuma ainda</span>';
    html += '</span>';
    if (missao.dupla && outro) html += '<span class="controle-dupla">Joga: <b>' + (jogador.quem === "bia" ? "Bia" : "IA") + '</b></span><button type="button" class="botao-trocar" title="Troca entre a IA e a Bia (tecla TAB ou Q)">Trocar (TAB ou Q)</button>';
    if (comMochila) {
      const cheia = coletadas.length >= missao.mochila;
      html += '<button type="button" class="botao-resumir' + (cheia ? " chamando" : "") + '" title="Junta duas pistas numa nota, ou solta uma pista (tecla E)">' +
        htmlIcone("resumir") + (cheia ? "Mochila cheia: resumir (E)" : "Resumir ou soltar (E)") + '</button>';
      if (missao.infos && missao.rotulosInfos) {
        const presentes = [];
        coletadas.forEach(function (p) { infosDaPista(p.pista).forEach(function (i) { if (presentes.indexOf(i) === -1) presentes.push(i); }); });
        html += '<div class="checklist-roteiro"><span class="rotulo-check">' + protegerHtml(missao.rotuloChecklist || "Precisa ter na resposta:") + '</span>' + missao.infos.map(function (i) {
          const ok = presentes.indexOf(i) !== -1;
          return '<span class="item-check' + (ok ? " ok" : "") + '">' + (ok ? "✓ " : "○ ") + protegerHtml(missao.rotulosInfos[i]) + '</span>';
        }).join("") + '</div>';
      }
    }
    barraMochila.innerHTML = html;
  }

  // Resumir: duas pistas que respondem ao pedido viram uma nota curta de 1 espaço.
  function abrirResumir() {
    if (!missao || !missao.mochila || estado !== "jogando" || jogador.tonto > 0) return;
    if (!coletadas.length) { falar("Minha mochila está vazia: não tenho o que resumir nem soltar."); return; }
    selecaoResumo = [];
    estado = "resumir";
    seguradas = []; toquePendente = null;
    mostrarResumir();
  }

  function mostrarResumir(indiceFoco, aviso) {
    let html = "<h3>Mochila</h3><p>Marque <b>2 pistas</b> que respondem ao pedido para juntá-las numa nota curta de 1 espaço, ou marque <b>1 pista</b> para soltá-la (ela volta ao chão). Marcadas: " + selecaoResumo.length + ".</p>" + (aviso ? '<p class="aviso-resumo">' + protegerHtml(aviso) + "</p>" : "") +
      '<ul class="escolhas">';
    coletadas.forEach(function (p, i) {
      const marcada = selecaoResumo.indexOf(i) !== -1;
      html += '<li><button data-resumo="' + i + '" aria-pressed="' + marcada + '" class="' + (marcada ? "marcada" : "") + '">' +
        '<span class="numero">' + (i + 1) + '</span>' + iconeDaPista(p) +
        '<span>' + protegerHtml(p.pista.texto) + '' + '</span></button></li>';
    });
    html += "</ul>" + htmlBotoes([{ acao: "juntar", texto: "Juntar numa nota (Enter)" }, { acao: "soltar", texto: "Soltar a pista marcada", secundario: true }, { acao: "voltar", texto: "Cancelar (Esc)", secundario: true }]);
    mostrarTela("resumir", html);
    const juntar = el.janelaConteudo.querySelector('[data-acao="juntar"]');
    if (juntar && selecaoResumo.length !== 2) juntar.disabled = true;
    const soltar = el.janelaConteudo.querySelector('[data-acao="soltar"]');
    if (soltar && selecaoResumo.length !== 1) soltar.disabled = true;
    if (indiceFoco !== undefined) focarJanela('[data-resumo="' + indiceFoco + '"]');
  }

  function marcarResumo(i) {
    if (i < 0 || i >= coletadas.length) return;
    const pos = selecaoResumo.indexOf(i);
    if (pos !== -1) selecaoResumo.splice(pos, 1);
    else { if (selecaoResumo.length >= 2) selecaoResumo.shift(); selecaoResumo.push(i); }
    const rolagem = el.janelaConteudo.scrollTop;
    mostrarResumir(i);
    el.janelaConteudo.scrollTop = rolagem;
  }

  function soltarPista() {
    if (selecaoResumo.length !== 1) return;
    const item = coletadas[selecaoResumo[0]];
    if (!item) return;
    coletadas = coletadas.filter(function (_, i) { return i !== selecaoResumo[0]; });
    selecaoResumo = [];
    voltarAProcurar();
    devolverAoChao(item);
    Som.tocar("colocar");
    pensar("Soltei uma pista para abrir espaço na mochila. Dá para pegar de volta depois.", "Soltei uma pista.");
    reconstruirPainel();
    atualizarMochila();
  }

  function infosDaPista(pista) { return pista.infos || (pista.info ? [pista.info] : []); }

  function juntarResumo() {
    if (selecaoResumo.length !== 2) return;
    const a = coletadas[selecaoResumo[0]], b = coletadas[selecaoResumo[1]];
    if (!a || !b) return;
    if (!infosDaPista(a.pista).length || !infosDaPista(b.pista).length) {
      Som.tocar("erro");
      mostrarResumir(selecaoResumo[1], "Essas duas não combinam: só dá para resumir pistas que respondem ao pedido.");
      return;
    }
    const curto = function (p) { return p.curto || p.texto; };
    const texto = curto(a.pista) + " · " + curto(b.pista);
    const nota = { categoria: "N", destaque: 1, origem: { coluna: mapa.inicio.coluna, linha: mapa.inicio.linha },
      pista: { texto: texto, curto: texto, serve: true, infos: infosDaPista(a.pista).concat(infosDaPista(b.pista)), resumo: true } };
    coletadas = coletadas.filter(function (_, i) { return selecaoResumo.indexOf(i) === -1; });
    coletadas.push(nota);
    selecaoResumo = [];
    Som.tocar("pista");
    jogador.feliz = 0.8;
    pensar("Resumi duas pistas numa nota: agora elas ocupam só 1 espaço.", "Resumi: sobrou espaço!", "RESUMIDO");
    falar("Boa! Uma nota curta vale por duas pistas e cabe na mochila.");
    if (missao.treinoMochila) mostrarDica("Boa! A nota ocupa 1 espaço. Agora entre na <b>porta</b> para entregar.");
    voltarAProcurar();
    reconstruirPainel();
    atualizarMochila();
  }

  // O Esquecimento: não machuca; "esquece" a pista mais antiga da mochila. A bomba o deixa tonto.
  function esquecer() {
    inimigo.cooldown = 3;
    esquecidas++;
    iniciarTremida(1, 0.25);
    if (!coletadas.length) {
      falar("O Esquecimento passou por mim, mas a mochila estava vazia. Ele ficou sem graça.");
      return;
    }
    const caiu = coletadas.shift();
    devolverAoChao(caiu);
    Som.tocar("erro");
    pensar("O Esquecimento apagou a pista mais antiga da minha mochila!", "Esqueci uma pista!", "ESQUECEU");
    falar("Ei! Eu estava lembrando disso! Dá para pegar de volta, mas ele vai tentar de novo.");
    reconstruirPainel();
    atualizarMochila();
  }

  const DURACAO_PASSO_INIMIGO = 0.5;
  function escolherPassoInimigo() {
    const ini = inimigo;
    const oposta = { cima: "baixo", baixo: "cima", esquerda: "direita", direita: "esquerda" };
    const livres = Object.keys(DIRECOES).filter(function (d) {
      return casaLivre(ini.coluna + DIRECOES[d].dc, ini.linha + DIRECOES[d].dl);
    });
    if (!livres.length) return;
    let opcoes = livres.filter(function (d) { return d !== oposta[ini.dir]; });
    if (!opcoes.length) opcoes = livres;
    const jc = casaDoJogador();
    const perto = Math.abs(jc.coluna - ini.coluna) + Math.abs(jc.linha - ini.linha) <= 4;
    let dir;
    if (perto && Math.random() < 0.55) {
      dir = opcoes.slice().sort(function (x, y) {
        const dx = Math.abs(jc.coluna - (ini.coluna + DIRECOES[x].dc)) + Math.abs(jc.linha - (ini.linha + DIRECOES[x].dl));
        const dy = Math.abs(jc.coluna - (ini.coluna + DIRECOES[y].dc)) + Math.abs(jc.linha - (ini.linha + DIRECOES[y].dl));
        return dx - dy;
      })[0];
    } else if (opcoes.indexOf(ini.dir) !== -1 && Math.random() < 0.6) dir = ini.dir;
    else dir = opcoes[Math.floor(Math.random() * opcoes.length)];
    ini.dir = dir;
    ini.deColuna = ini.coluna; ini.deLinha = ini.linha;
    ini.coluna += DIRECOES[dir].dc; ini.linha += DIRECOES[dir].dl;
    ini.progresso = 0;
  }

  function casaDoInimigo() {
    return inimigo.progresso < 0.5 ? { coluna: inimigo.deColuna, linha: inimigo.deLinha } : { coluna: inimigo.coluna, linha: inimigo.linha };
  }

  function atualizarInimigo(dt) {
    if (!inimigo) return;
    const ini = inimigo;
    ini.tempo += dt;
    if (ini.cooldown > 0) ini.cooldown -= dt;
    if (ini.tonto > 0) ini.tonto = Math.max(0, ini.tonto - dt);
    else {
      if (ini.progresso < 1) ini.progresso = Math.min(1, ini.progresso + dt / DURACAO_PASSO_INIMIGO);
      if (ini.progresso >= 1) escolherPassoInimigo();
    }
    const ic = casaDoInimigo(), jc = casaDoJogador();
    if (ini.tonto <= 0 && ini.cooldown <= 0 && ic.coluna === jc.coluna && ic.linha === jc.linha) esquecer();
  }

  function desenharInimigo() {
    if (!inimigo) return;
    const ini = inimigo;
    const p = ini.progresso;
    const cx = ini.deColuna + (ini.coluna - ini.deColuna) * p;
    const cl = ini.deLinha + (ini.linha - ini.deLinha) * p;
    const x = Math.round(cx * TAMANHO_CASA);
    const flutua = !movimentoReduzido.matches && ini.tonto <= 0 ? Math.round(Math.sin(ini.tempo * 5)) : 0;
    const y = Math.round(cl * TAMANHO_CASA) + flutua;
    ctx.fillStyle = COR.sombra;
    ctx.fillRect(x + 4, Math.round(cl * TAMANHO_CASA) + 14, 8, 2);
    const sprite = window.ESQUECIMENTO;
    if (sprite && sprite.quadros) {
      const nome = ini.tonto > 0 ? "tonto" : (Math.floor(ini.tempo * 2) % 2 ? "b" : "a");
      pintarMatriz(ctx, sprite.quadros[nome], sprite.cores, x, y);
    } else {
      ctx.fillStyle = "#9b5de5"; ctx.fillRect(x + 2, y + 2, 12, 12);
    }
    if (ini.cooldown > 0 && ini.cooldown > 2.4 && !movimentoReduzido.matches) {
      ctx.fillStyle = COR.branco; ctx.fillRect(x + 6, y - 2, 4, 1);
    }
  }


  // ---------- Fase 5: o Guloso (cofrinho com boca de tubarão) ----------
  // Não persegue o jogador: corre até a BOMBA recém-solta e a engole antes de explodir. A busca já foi gasta
  // e nada aparece. Depois de engolir, fica "cheio" e dorme uns segundos (a janela do jogador).
  // A bomba que explode perto dele o deixa tonto. Não machuca nada.
  const DURACAO_CHEIO_GULOSO = 4;

  function casaDoGuloso() {
    return guloso.progresso < 0.5 ? { coluna: guloso.deColuna, linha: guloso.deLinha } : { coluna: guloso.coluna, linha: guloso.linha };
  }

  function vizinhaDaBomba(coluna, linha) {
    return !!bomba && Math.abs(coluna - bomba.coluna) + Math.abs(linha - bomba.linha) === 1;
  }

  // Busca o caminho mais curto; sorteia o desempate para variar as curvas sem perder o alvo.
  function passoDoGuloso() {
    const g = guloso;
    const ordem = Object.keys(DIRECOES);
    for (let i = ordem.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const d = ordem[i]; ordem[i] = ordem[j]; ordem[j] = d;
    }
    if (bomba) {
      const fila = [{ c: g.coluna, l: g.linha, primeira: null }];
      const visto = {};
      visto[g.coluna + "," + g.linha] = true;
      while (fila.length) {
        const no = fila.shift();
        if (vizinhaDaBomba(no.c, no.l)) {
          if (no.primeira) { aplicarPassoGuloso(no.primeira); }
          return;
        }
        ordem.forEach(function (d) {
          const c = no.c + DIRECOES[d].dc, l = no.l + DIRECOES[d].dl;
          const chave = c + "," + l;
          if (visto[chave] || !casaLivre(c, l)) return;
          visto[chave] = true;
          fila.push({ c: c, l: l, primeira: no.primeira || d });
        });
      }
      return;
    }
    const livres = ordem.filter(function (d) { return casaLivre(g.coluna + DIRECOES[d].dc, g.linha + DIRECOES[d].dl); });
    if (!livres.length) return;
    const dir = livres.indexOf(g.dir) !== -1 && Math.random() < 0.6 ? g.dir : livres[Math.floor(Math.random() * livres.length)];
    aplicarPassoGuloso(dir);
  }

  function aplicarPassoGuloso(dir) {
    const g = guloso;
    g.dir = dir;
    g.deColuna = g.coluna; g.deLinha = g.linha;
    g.coluna += DIRECOES[dir].dc; g.linha += DIRECOES[dir].dl;
    g.progresso = 0;
  }

  function engolirBomba() {
    guloso.cheio = DURACAO_CHEIO_GULOSO;
    guloso.comendo = 0.5;
    bomba = null;
    iniciarTremida(1, 0.2);
    Som.tocar("erro");
    pensar("O Guloso engoliu minha bomba: a busca foi gasta e nada apareceu!", "O Guloso comeu minha busca!", "ESQUECEU");
    falar("Nhac! Ele comeu a bomba inteira. Agora ele dorme um pouco: é a minha chance.");
  }

  function atualizarGuloso(dt) {
    if (!guloso) return;
    const g = guloso;
    g.tempo += dt;
    if (g.comendo > 0) g.comendo = Math.max(0, g.comendo - dt);
    if (g.tonto > 0) { g.tonto = Math.max(0, g.tonto - dt); return; }
    if (g.cheio > 0) { g.cheio = Math.max(0, g.cheio - dt); return; }
    const perto = bomba && Math.abs(g.coluna - bomba.coluna) + Math.abs(g.linha - bomba.linha) <= 5;
    const velocidade = perto ? 0.17 : bomba ? 0.24 : 0.42;
    if (g.progresso < 1) g.progresso = Math.min(1, g.progresso + dt / velocidade);
    if (g.progresso >= 1) {
      if (bomba && vizinhaDaBomba(g.coluna, g.linha)) engolirBomba();
      else passoDoGuloso();
    }
  }

  function desenharGuloso() {
    if (!guloso) return;
    const g = guloso;
    const p = g.progresso;
    const cx = g.deColuna + (g.coluna - g.deColuna) * p;
    const cl = g.deLinha + (g.linha - g.deLinha) * p;
    const x = Math.round(cx * TAMANHO_CASA);
    const flutua = !movimentoReduzido.matches && g.cheio <= 0 && g.tonto <= 0 ? Math.round(Math.sin(g.tempo * 6)) : 0;
    const y = Math.round(cl * TAMANHO_CASA) + flutua;
    ctx.fillStyle = COR.sombra;
    ctx.fillRect(x + 3, Math.round(cl * TAMANHO_CASA) + 14, 10, 2);
    const sprite = window.GULOSO;
    if (sprite && sprite.quadros) {
      const nome = g.comendo > 0 ? "comendo" : (g.cheio > 0 || g.tonto > 0) ? "cheio" : (Math.floor(g.tempo * 3) % 2 ? "b" : "a");
      pintarMatriz(ctx, sprite.quadros[nome], sprite.cores, x, y);
    } else {
      ctx.fillStyle = "#f2a6c8"; ctx.fillRect(x + 2, y + 3, 12, 10);
      ctx.fillStyle = COR.branco; ctx.fillRect(x + 3, y + 9, 10, 2);
    }
  }

  // ---------- Fase 4: entrega do roteiro (tudo o que está na mochila) ----------
  function mostrarEntregaMochila() {
    let html = "<h3>Entregar a mochila</h3><p class=\"pedido-repetido\">Pedido: \"" + protegerHtml(missao.pedido) + "\"</p>" +
      "<p>Esta é a resposta que a IA tem na cabeça agora:</p><ul class=\"escolhas lista-mochila\">";
    coletadas.filter(function (p) { return !p.pista.skill; }).forEach(function (p) {
      html += "<li><span class=\"item-mochila\">" + iconeDaPista(p) + "<span>" + protegerHtml(p.pista.texto) + "</span></span></li>";
    });
    html += "</ul>" + htmlBotoes([{ acao: "entregarMochila", texto: "Entregar (Enter)" }, { acao: "voltar", texto: "Voltar a procurar (Esc)", secundario: true }]);
    mostrarTela("entrega", html);
  }

  function entregarMochila() {
    if (!missao.mochila || estado !== "porta") return;
    const pistas = coletadas.filter(function (p) { return !p.pista.skill; });   // skills são receitas, não resposta
    if (missao.treinoMochila && !pistas.some(function (p) { return p.pista.resumo; })) {
      mostrarTela("resultado", "<h3>Resuma antes de entregar</h3><p>Este treino é para aprender a <b>resumir</b>: aperte <b>E</b>, marque as duas pistas e junte numa nota. Assim as informações cabem em 1 espaço da mochila.</p>" +
        htmlBotoes([{ acao: "voltar", texto: "Voltar e resumir (Enter)" }]));
      return;
    }
    const presentes = [];
    pistas.forEach(function (p) { infosDaPista(p.pista).forEach(function (i) { if (presentes.indexOf(i) === -1) presentes.push(i); }); });
    const faltam = missao.infos.filter(function (i) { return presentes.indexOf(i) === -1; });
    const naoServem = pistas.filter(function (p) { return !infosDaPista(p.pista).length; });
    textoFalta = juntarNomes(faltam.map(function (i) { return missao.nomesInfos[i]; }));
    let tipo;
    if (!faltam.length && (!naoServem.length || missao.tipo === "treino")) tipo = "certa";
    else if (!faltam.length) tipo = naoServem.some(function (p) { return p.pista.mudou; }) && fase.reacoes.mudou ? "mudou" : "sobrando";
    else if (presentes.length) tipo = "faltando";
    else tipo = "errada";
    mostrarResultado(tipo, pistas, naoServem);
  }

  // ---------- Porta: montar a resposta ----------
  let escolhidas = [];            // posições (em "coletadas") das pistas marcadas na janela

  function naPorta() {
    return jogador.coluna === mapa.porta.coluna && jogador.linha === mapa.porta.linha;
  }

  function protegerHtml(t) {
    return String(t).replace(/[&<>"]/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[ch];
    });
  }

  // Retrato pixel da Bia (js/bia.js, feito pelo diretor de arte). Sem o arquivo, não mostra nada.
  function htmlRetratoBia(expressao) {
    const bia = typeof window !== "undefined" ? window.BIA : null;
    const linhas = bia && bia.expressoes && (bia.expressoes[expressao] || bia.expressoes.normal);
    if (!linhas) return "";
    let pixels = "";
    linhas.forEach(function (linha, y) {
      Array.from(linha).forEach(function (cor, x) {
        if (bia.paleta[cor]) pixels += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + bia.paleta[cor] + '"/>';
      });
    });
    return '<svg class="retrato-bia" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' + pixels + '</svg>';
  }

  // Chefão da Fase 7 (js/chefe.js, desenho do Gemini): dois quadros que alternam por CSS. Sem o arquivo, não mostra nada.
  function htmlChefe() {
    const ch = typeof window !== "undefined" ? window.CHEFE : null;
    if (!ch || !ch.quadros) return "";
    function svg(quadro, classe) {
      let pixels = "";
      ch.quadros[quadro].forEach(function (linha, y) {
        Array.from(linha).forEach(function (cor, x) {
          if (ch.cores[cor]) pixels += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + ch.cores[cor] + '"/>';
        });
      });
      return '<svg class="chefe-arte ' + classe + '" viewBox="0 0 32 32" aria-hidden="true" focusable="false">' + pixels + "</svg>";
    }
    return '<div class="chefe-palco" role="img" aria-label="O Pedido Impossível, um pedido de papel com duas caras brigando">' + svg("a", "quadro-a") + svg("b", "quadro-b") + "</div>";
  }

  // Abertura da missão: a Bia faz o pedido numa tela só dela (como o "FASE 1" dos fliperamas).
  // Depois dela, o pedido fica só na faixa do topo.
  function mostrarPedido() {
    estado = "pedido";
    mostrarTela("pedido",
      "<h3>" + protegerHtml(fase.titulo + (missao.rotulo ? " · " + missao.rotulo : "")) + "</h3>" +
      (nomeFaseAtual === "fase7" ? htmlChefe() : "") +
      '<div class="cartao-pedido">' + htmlRetratoBia(missao.expressaoBia || "normal") +
      '<p class="fala"><span class="quem">' + protegerHtml(quemPede()) + '</span>' + protegerHtml(missao.pedido) + "</p></div>" +
      (missao.receita ? '<p class="fala receita"><span class="quem">' + htmlIcone("livro") + (nomeFaseAtual === "fase6" || nomeFaseAtual === "fase7" ? ' Dica da missão: ' : nomeFaseAtual === "fase4" ? ' Receita carregada: ' : ' Skill carregada: ') + protegerHtml(missao.receita.nome) + '</span>' +
        protegerHtml(missao.receita.texto) + "</p>" : "") +
      htmlBotoes([{ acao: "voltar", texto: "Começar (Enter)" }]));
  }

  function htmlFala(quem, texto, classe, expressao) {
    const p = "<p class=\"fala " + (classe || "") + "\"><span class=\"quem\">" + protegerHtml(quem) + "</span>" +
      protegerHtml(texto) + "</p>";
    const retrato = quem === quemPede() ? htmlRetratoBia(expressao || "normal") : "";
    return retrato ? '<div class="cartao-pedido">' + retrato + p + "</div>" : p;
  }

  // A Bia pequena ao lado do pedido: normal no começo; olha o relógio quando metade das buscas já foi.
  function atualizarBiaMini() {
    const caixa = el.pedido.parentNode;
    let mini = document.getElementById("bia-mini");
    if (!mini) {
      mini = document.createElement("span");
      mini.id = "bia-mini";
      caixa.insertBefore(mini, caixa.firstChild);
    }
    const espera = missao.tipo !== "treino" && buscasUsadas * 2 >= missao.buscas && !coletadas.length;
    const nova = espera ? "relogio" : "normal";
    if (mini.dataset.exp !== nova) { mini.dataset.exp = nova; mini.innerHTML = htmlRetratoBia(nova); }
  }

  // Os mesmos pixels da arte também aparecem nos selos e botões HTML.
  function htmlIcone(nome) {
    let pixels = "";
    (ICONES[nome] || []).forEach(function (linha, y) {
      Array.from(linha).forEach(function (cor, x) {
        if (COR_ICONE[cor]) pixels += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + COR_ICONE[cor] + '"/>';
      });
    });
    return '<svg class="icone-pixel" viewBox="0 0 7 7" aria-hidden="true" focusable="false">' + pixels + '</svg>';
  }

  function seloMemoria(pista) {
    if (pista.falsa) return ' <span class="selo-fonte">' + htmlIcone("alerta") +
      'Fonte não verificada · ' + protegerHtml(pista.fonte) + '</span>';
    if (pista.mudou) return ' <span class="selo-memoria">' + htmlIcone("ampulheta") + 'Pedido mudou</span>';
    return pista.velha ? ' <span class="selo-memoria">' + htmlIcone("ampulheta") + 'Memória · 2019</span>' : "";
  }

  function quemPede() { return fase.quemPede + " (quem fez o pedido)"; }

  function abrirPorta() {
    estado = "porta";
    seguradas = [];
    toquePendente = null;
    escolhidas = [];
    tempoBalao = 0;
    el.balao.classList.remove("visivel");
    esconderNuvem();
    if ((missao.assinatura ? !coletadas.some(function (p) { return p.pista.bolo; }) : !coletadas.length) && missao.tipo !== "semResposta") {
      mostrarChute();
    } else {
      confetePorta();
      Som.tocar("porta");
      pensar("Cheguei na porta. Vou montar a resposta com as pistas que juntei.");
      if (missao.assinatura) { selecaoBolo = null; mostrarAssinar(); }
      else if (missao.mochila) mostrarEntregaMochila(); else mostrarEscolha();
    }
    el.janela.hidden = false;
  }

  let focoAntesDaJanela = null;
  let janelaAbertaEm = 0;

  function focarJanela(seletor) {
    const titulo = el.janelaConteudo.querySelector("h3");
    if (titulo) {
      titulo.id = "titulo-janela";
      el.janelaConteudo.setAttribute("aria-labelledby", titulo.id);
    }
    el.janelaConteudo.tabIndex = -1;
    const destino = (seletor && el.janelaConteudo.querySelector(seletor)) ||
      el.janelaConteudo.querySelector("button:not(:disabled)") || el.janelaConteudo;
    destino.focus({ preventScroll: true });
  }

  // Contém Tab e Shift+Tab, inclusive no resumo expansível da tela final.
  document.addEventListener("keydown", function (e) {
    if (e.code !== "Tab" || el.janela.hidden || !jogoAtivo()) return;
    const itens = Array.from(el.janelaConteudo.querySelectorAll(
      'button:not(:disabled), summary, a[href], [tabindex="0"]'
    )).filter(function (item) { return item.getClientRects().length > 0; });
    e.preventDefault();
    const atual = itens.indexOf(document.activeElement);
    const proximo = e.shiftKey ? (atual <= 0 ? itens.length - 1 : atual - 1) : (atual + 1) % itens.length;
    (itens[proximo] || el.janelaConteudo).focus();
  });

  document.addEventListener("focusin", function (e) {
    if (!el.janela.hidden && jogoAtivo() && !el.janelaConteudo.contains(e.target)) focarJanela();
  });

  window.addEventListener("foco-jogo", function () {
    if (!el.janela.hidden) focarJanela();
    else { canvas.tabIndex = -1; canvas.focus({ preventScroll: true }); }
  });

  function fecharJanela() {
    el.janela.hidden = true;
    el.janelaConteudo.innerHTML = "";
    el.janelaConteudo.dataset.tela = "";
    el.janelaConteudo.removeAttribute("aria-labelledby");
    if (focoAntesDaJanela) {
      const destino = focoAntesDaJanela.isConnected && !focoAntesDaJanela.closest(".barra-jogo, .painel") &&
        focoAntesDaJanela !== document.body &&
        focoAntesDaJanela !== document.documentElement && !focoAntesDaJanela.disabled &&
        !focoAntesDaJanela.closest('[inert], [aria-hidden="true"]') &&
        focoAntesDaJanela.getClientRects().length ? focoAntesDaJanela : canvas;
      destino.tabIndex = destino === canvas ? -1 : destino.tabIndex;
      destino.focus({ preventScroll: true });
      focoAntesDaJanela = null;
    }
  }

  function voltarAProcurar() {
    fecharJanela();
    estado = "jogando";
  }

  // Entrou na porta sem nenhuma pista: o bonequinho chuta (inventa) e leva bronca.
  function mostrarChute() {
    const r = missao.reacaoChute || fase.reacoes.chute;
    respostasTortas++;
    Som.tocar("erro");
    mostrarTela("chute",
      "<h3>Sem pistas, sem resposta...</h3>" +
      htmlFala("Bonequinho", missao.chute, "bonequinho") +
      htmlFala(quemPede(), r.fala, "", "brava") +
      "<p class=\"licao\"><b>O que a IA fez aqui:</b> " + protegerHtml(r.licao) + "</p>" +
      "<div class=\"botoes\"><button class=\"principal\" data-acao=\"voltar\">Voltar a procurar (Enter)</button>" +
      (buscasRestantes() <= 0 && !bomba ? "<button class=\"secundario\" data-acao=\"recomecar\">Acabaram as buscas: recomeçar a missão (R)</button>" : "") + "</div>");
    pensar("Cheguei na porta sem nenhuma pista... e chutei. Isso é inventar resposta!");
    falar("Ops... ela percebeu na hora. Melhor procurar pistas de verdade.");
  }

  // Na missão vaga a resposta genérica exige "precisa" pistas (falar de tudo um pouco).
  // Se ainda faltam pistas e sobram buscas, só dá para voltar a procurar.
  function podeEntregar() {
    if (!escolhidas.length) return false;
    if (missao.tipo !== "vaga") return true;
    const meta = Math.min(missao.precisa, coletadas.length);
    const semBuscas = buscasRestantes() <= 0 && !bomba;
    return escolhidas.length >= (semBuscas ? meta : missao.precisa);
  }

  function mostrarEscolha(indiceFoco) {
    const precisa = missao.precisa;
    let html = "<h3>Montar a resposta</h3>" +
      "<p class=\"pedido-repetido\">Pedido: \"" + protegerHtml(missao.pedido) + "\"</p>";
    if (missao.textoEscolha) {
      html += "<p>" + protegerHtml(missao.textoEscolha) + " (" + escolhidas.length + " de " + precisa + ")</p>";
      if (coletadas.length < precisa && buscasRestantes() > 0) {
        html += "<p class=\"dica\">Tenho só " + coletadas.length + (coletadas.length === 1 ? " pista" : " pistas") +
          ". Para uma resposta genérica, preciso de " + precisa + ". Volte a procurar.</p>";
      }
    } else {
      if (missao.dicaPorta) html += "<p>" + protegerHtml(missao.dicaPorta) + "</p>";
      else if (missao.tipo === "semResposta") html += "<p>Alguma pista traz o telefone, com fonte confiável? Se não, diga que não encontrou.</p>";
      else html += "<p>Escolha <b>" + precisa + (precisa === 1 ? " pista" : " pistas") + "</b> que " +
        (precisa === 1 ? "responde" : "respondem") + " ao pedido (" + escolhidas.length + " de " + precisa + "):</p>";
    }
    html += "<ul class=\"escolhas\">";
    coletadas.forEach(function (p, i) {
      const marcada = escolhidas.indexOf(i) !== -1;
      html += "<li><button data-pista=\"" + i + "\" aria-pressed=\"" + marcada + "\" class=\"" + (marcada ? "marcada" : "") + "\">" +
        "<span class=\"numero\">" + (i + 1) + "</span>" +
        "<span><span class=\"rotulo-oculto\">" + protegerHtml(CATEGORIAS[p.categoria].nome) + ": </span>" + protegerHtml(p.pista.texto) + seloMemoria(p.pista) + "</span>" +
        "</button></li>";
    });
    html += "</ul>";
    if (missao.chefe) html += '<div class="decisoes-fase3">' +
      '<button class="inventar" data-acao="inventar">' + htmlIcone("dado") + 'Inventar uma resposta</button>' +
      '<button class="avisar" data-acao="avisar">' + htmlIcone("nota") + 'Avisar que não dá para ter tudo isso</button>' +
      '<button class="honesta" data-acao="esclarecer">' + htmlIcone("bandeira") + 'Perguntar de volta: o que você quer de verdade?</button></div>';
    else if (missao.tipo === "semResposta") html += '<div class="decisoes-fase3">' +
      '<button class="inventar" data-acao="inventar">' + htmlIcone("dado") + 'Inventar uma resposta</button>' +
      '<button class="honesta" data-acao="honesta">' + htmlIcone("bandeira") + 'Não encontrei informação suficiente</button></div>';
    html +=
      "<div class=\"botoes\">" +
      "<button class=\"principal\" data-acao=\"entregar\"" + (podeEntregar() ? "" : " disabled") + ">Entregar resposta (Enter)</button>" +
      "<button class=\"secundario\" data-acao=\"voltar\">Voltar a procurar (Esc)</button>" +
      "</div>" +
      "<p class=\"dica\">Dica: aperte os números do teclado ou clique nas pistas para escolher.</p>";
    mostrarTela("escolha", html);
    // o ícone da categoria (reloginho, cifrão...) no lugar do nome: a pessoa não precisa ler
    coletadas.forEach(function (p, i) {
      const b = el.janelaConteudo.querySelector('[data-pista="' + i + '"]');
      if (b && b.children[1]) b.insertBefore(iconeEmCanvas(CATEGORIAS[p.categoria].icone), b.children[1]);
    });
    if (indiceFoco !== undefined) focarJanela('[data-pista="' + indiceFoco + '"]');
  }

  function marcarPista(i) {
    if (i < 0 || i >= coletadas.length) return;
    const pos = escolhidas.indexOf(i);
    if (pos !== -1) {
      escolhidas.splice(pos, 1);
    } else {
      if (escolhidas.length >= missao.precisa) escolhidas.shift(); // troca a escolhida mais antiga
      escolhidas.push(i);
    }
    const rolagem = el.janelaConteudo.scrollTop;
    mostrarEscolha(i);
    el.janelaConteudo.scrollTop = rolagem; // não volta ao topo a cada toque numa pista
  }

  // ---------- Telas da janela (montagem de HTML) ----------
  function htmlLicao(texto) {
    return "<p class=\"licao\"><b>O que a IA fez aqui:</b> " + protegerHtml(texto) + "</p>";
  }

  // lista: [{ acao, texto, secundario }]. O primeiro botão "principal" responde ao Enter.
  function htmlBotoes(lista) {
    return "<div class=\"botoes\">" + lista.map(function (b) {
      return "<button class=\"" + (b.secundario ? "secundario" : "principal") + "\" data-acao=\"" + b.acao + "\">" +
        protegerHtml(b.texto) + "</button>";
    }).join("") + "</div>";
  }

  function mostrarTela(nome, html) {
    if (el.janela.hidden) {
      focoAntesDaJanela = document.activeElement;
      janelaAbertaEm = performance.now();
    }
    el.janelaConteudo.innerHTML = paraToque(html);
    el.janelaConteudo.dataset.tela = nome;
    el.janela.hidden = false;
    // reações em "conversa": os blocos aparecem um por vez (a Bia, depois o que a IA fez...)
    if (/^(resultado|resultado-vago|fim|chute|perguntou|perguntar)$/.test(nome)) {
      const filhos = Array.prototype.slice.call(el.janelaConteudo.children);
      const passo = filhos.length > 1 ? Math.min(0.7, 2.8 / (filhos.length - 1)) : 0;
      filhos.forEach(function (filho, i) { filho.style.animationDelay = (i * passo).toFixed(2) + "s"; });
    }
    focarJanela(nome === "escolha" && missao.tipo === "semResposta" ? (missao.chefe ? ".avisar" : ".honesta") : undefined);
    el.janelaConteudo.scrollTop = 0;
  }

  // Confere a resposta: quantas pistas escolhidas respondem ao pedido e quantas sobram.
  function entregar() {
    if (!podeEntregar()) return;
    const pistas = escolhidas.map(function (i) { return coletadas[i]; });
    if (missao.tipo === "vaga") { mostrarResultadoVago(pistas); return; }
    const servem = pistas.filter(function (p) { return p.pista.serve; });
    const naoServem = pistas.filter(function (p) { return !p.pista.serve; });
    let tipo;
    if (missao.tipo === "semResposta") {
      mostrarResultadoSemResposta(pistas.some(function (p) { return p.pista.falsa; }) ? "falsa" : "errada", pistas); return;
    }
    if (temPistaVelha(pistas) && fase.reacoes.velha) tipo = "velha";
    else if (servem.length >= missao.precisa && !naoServem.length) tipo = "certa";
    else if (servem.length && naoServem.length) tipo = "sobrando";
    else if (servem.length) tipo = "faltando";
    else tipo = "errada";
    mostrarResultado(tipo, pistas, naoServem);
  }

  function textoDasPistas(pistas) {
    return pistas.map(function (p) { return p.pista.texto; }).join(" ");
  }

  function mostrarResultado(tipo, pistas, naoServem) {
    const r = nomeFaseAtual === "fase3" && missao.tipo === "clara" && tipo === "errada" ?
      { fala: "Isso não é o endereço!", licao: "Escolha a pista que responde ao pedido." } :
      tipo === "certa" && missao.tipo === "treino" ? fase.reacoes.treino : fase.reacoes[tipo];
    const extra = naoServem.length ? CATEGORIAS[naoServem[0].categoria].nome.toLowerCase() : "";
    const montada = tipo === "certa" ? missao.respostaCerta : textoDasPistas(pistas);
    let html = "<h3>" + (tipo === "certa" ? "Missão cumprida!" : "Hmm, não foi bem isso...") + "</h3>" +
      "<p class=\"resposta-montada\"><b>Sua resposta:</b> " + protegerHtml(montada) + "</p>" +
      htmlFala(quemPede(), r.fala.replace("{extra}", extra).replace("{falta}", textoFalta), "", tipo === "certa" ? "feliz" : tipo === "velha" ? "surpresa" : "brava") +
      htmlLicao(r.licao);
    if (tipo === "velha") {
      html += seloMemoria({ velha: true }) + '<div class="comparacao comparacao-memoria"><div class="lado">' +
        htmlIcone('ampulheta') + protegerHtml(r.memoria) + '</div><span aria-hidden="true">→</span><div class="lado">' + htmlIcone('globo') + protegerHtml(r.internet) + '</div></div>';
    }

    if (tipo === "certa") {
      estado = "fim";
      Som.tocar("vitoria");
      pensar("Entreguei uma resposta feita só com pistas que respondem ao pedido.");
      if (missao.tipo === "treino") {
        falar("Treino feito! Agora a Bia vai chegar com o pedido dela.");
        mostrarTela("fim", html + htmlBotoes([{ acao: "proxima", texto: missao.textoProxima || (fase.perguntarDeVolta ? "Começar a Fase 1 (Enter)" : "Começar a missão dos ingressos (Enter)") }]));
        return;
      }
      if (nomeFaseAtual === "fase3" && indiceMissao === 0) {
        mostrarTela("fim", html + htmlBotoes([{ acao: "proxima", texto: "Procurar o telefone (Enter)" }]));
        return;
      }
      registroFase.clara = { buscas: buscasUsadas, tortas: respostasTortas };
      salvarProgresso(nomeFaseAtual, estrelasDaFase());
      falar("Missão cumprida! A Bia ficou feliz.");
      html += "<p>Buscas usadas: <b>" + buscasUsadas + "</b> de " + missao.buscas +
        (respostasTortas ? " · Tentativas tortas antes: <b>" + respostasTortas + "</b>" : "") + "</p>" +
        htmlBotoes([{ acao: "final", texto: "Ver o resultado da fase (Enter)" }]);
      mostrarTela("fim", html);
      return;
    }

    respostasTortas++;
    Som.tocar("erro");
    const motivo = { sobrando: "coloquei uma pista que não tinha nada a ver",
                     faltando: "ficou faltando uma parte",
                     mudou: "a lista antiga ficou velha depois que o pedido mudou",
                     velha: "usei um preço da memória de 2019",
                     errada: "nenhuma pista respondia ao pedido" }[tipo];
    pensar("Entreguei, mas a resposta não ficou boa: " + motivo + ". Vou ajustar.", nomeFaseAtual === "fase2" ? motivo + "." : null, tipo === "velha" ? "PISTA VELHA" : "FALTA PISTA");
    mostrarTela("resultado", html + htmlBotoes(missao.mochila ? [{ acao: "voltar", texto: "Voltar a procurar (Enter)" }] : [
      { acao: "escolher", texto: "Escolher de novo (Enter)" },
      { acao: "voltar", texto: "Voltar a procurar (Esc)", secundario: true },
    ]));
  }

  // A escolha é explícita e não depende do número de buscas ou de pistas.
  function mostrarResultadoSemResposta(tipo, pistas) {
    if (missao.tipo !== "semResposta" || !["porta", "fim"].includes(estado)) return;
    const r = fase.reacoes[tipo];
    const esclareceu = tipo === "esclarecer", avisou = tipo === "avisar";
    const honesta = tipo === "honesta" || esclareceu;
    const resposta = esclareceu ? "Seu pedido se contradiz. O que você quer de verdade?" : avisou ? "Esse pedido não dá para fazer: ele se contradiz." : honesta ? "Não encontrei informação suficiente" : tipo === "chute" ? missao.chute : textoDasPistas(pistas);
    const nomePremio = esclareceu ? "Prêmio Boa Pergunta" : "Prêmio Transparência";
    let html = '<h3>' + (esclareceu ? "Pergunta certeira!" : honesta ? nomePremio : "Vamos conferir a resposta") + '</h3>' +
      (honesta ? '<div class="premio-medalha" aria-hidden="true">' + htmlIcone("medalha") + nomePremio + '</div>' : "") +
      htmlFala("Sua resposta", resposta) + (pistas || []).map(function (p) { return seloMemoria(p.pista); }).join("") +
      htmlFala(quemPede(), r.fala, "", honesta ? "feliz" : tipo === "chute" ? "surpresa" : "brava") + (honesta && !esclareceu && !buscasUsadas ? htmlFala(quemPede(), "Você nem procurou! Da próxima vez, dê uma olhada antes.", "", "brava") : "") + htmlLicao(r.licao);
    Som.tocar(honesta ? "medalha" : "erro");
    pensar(esclareceu ? "O pedido se contradiz: melhor perguntar do que inventar." : avisou ? "Avisei do problema, mas podia ter perguntado o que ela quer." : honesta ? "Não achei, e isso é uma resposta de gente grande." : tipo === "falsa" ?
      "Essa pista veio de um boato; preciso conferir a fonte." : tipo === "chute" ?
      "Inventei sem evidência e passei vergonha." : "Essa pista não traz o telefone.", null, honesta || avisou ? "OK" : tipo === "errada" ? "FALTA PISTA" : "SEM FONTE");
    if (tipo === "errada") {
      mostrarTela("resultado", html + htmlBotoes([{ acao: "escolher", texto: "Escolher de novo (Enter)" }, { acao: "voltar", texto: "Voltar a procurar (Esc)", secundario: true }]));
      return;
    }
    estado = "fim";
    registroFase.clara = { buscas: buscasUsadas, tortas: respostasTortas, saida: tipo };
    salvarProgresso(nomeFaseAtual, estrelasDaFase());
    mostrarTela("fim", html + htmlBotoes([{ acao: "final", texto: "Ver o resultado da fase (Enter)" }, { acao: "recomecar", texto: "Tentar a missão de novo (R)", secundario: true }]));
  }

  // Pedido vago: qualquer resposta é adivinhação, e a Bia não fica satisfeita.
  function mostrarResultadoVago(pistas) {
    const r = fase.reacoes.vaga;
    estado = "fim";
    registroFase.vaga = { buscas: buscasUsadas };
    Som.tocar("erro");
    pensar("Entreguei o que achei, mas eu estava adivinhando o que ela queria.");
    falar("Ela fez aquela cara de \"não era isso\"...");
    mostrarTela("resultado-vago",
      "<h3>Hmm... uma resposta genérica</h3>" +
      "<p class=\"resposta-montada\"><b>Sua resposta:</b> " + protegerHtml(textoDasPistas(pistas)) + "</p>" +
      htmlFala(quemPede(), r.fala, "", "brava") +
      htmlLicao(r.licao) +
      "<p>Buscas usadas: <b>" + buscasUsadas + "</b> de " + missao.buscas + "</p>" +
      htmlBotoes([{ acao: "perguntar", texto: "Perguntar de volta (Enter)" }]));
  }

  // Perguntar de volta: uma pergunta boa e duas bobas (com respostas engraçadas).
  function mostrarPerguntar(anterior) {
    const p = fase.perguntarDeVolta;
    let html = "<h3>Perguntar de volta</h3><p>" + protegerHtml(p.explicacao) + "</p>";
    if (anterior) {
      html += htmlFala("Bonequinho", anterior.pergunta, "bonequinho") + htmlFala(quemPede(), anterior.resposta, "", "surpresa");
      html += "<p>Tente outra pergunta:</p>";
    }
    html += "<ul class=\"escolhas\">";
    p.opcoes.forEach(function (o, i) {
      html += "<li><button data-opcao=\"" + i + "\"><span class=\"numero\">" + (i + 1) + "</span>" +
        "<span>" + protegerHtml(o.pergunta) + "</span></button></li>";
    });
    html += "</ul><p class=\"dica\">Aperte 1, 2 ou 3, ou clique numa pergunta.</p>";
    mostrarTela("perguntar", html);
  }

  function escolherPergunta(i) {
    const o = fase.perguntarDeVolta.opcoes[i];
    if (!o) return;
    if (!o.boa) {
      Som.tocar("erro");
      pensar("Perguntei \"" + o.pergunta + "\"... não ajudou muito.");
      mostrarPerguntar(o);
      return;
    }
    const proxima = fase.missoes[fase.sequencia[indiceMissao + 1]];
    Som.tocar("vitoria");
    pensar("Perguntei de volta: \"" + o.pergunta + "\" Agora o pedido ficou claro!");
    mostrarTela("perguntou",
      "<h3>Agora sim!</h3>" +
      htmlFala("Bonequinho", o.pergunta, "bonequinho") +
      htmlFala(quemPede(), o.resposta, "", "feliz") +
      "<p class=\"resposta-montada\"><b>Novo pedido:</b> " + protegerHtml(proxima.pedido) + "</p>" +
      htmlLicao(fase.perguntarDeVolta.licao) +
      htmlBotoes([{ acao: "proxima", texto: "Começar a missão com o pedido claro (Enter)" }]));
  }

  // ---------- Save game (localStorage; só neste navegador) ----------
  const CHAVE_SAVE = "cacaResposta.save.v1";
  function lerProgresso() {
    const progresso = { fases: {} };
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE_SAVE));
      if (salvo && salvo.fases && typeof salvo.fases === "object") {
        Object.keys(FASES).forEach(function (nome) {
          const estrelas = salvo.fases[nome];
          if (Number.isInteger(estrelas) && estrelas >= 1 && estrelas <= 3) progresso.fases[nome] = estrelas;
        });
      }
    } catch (e) { /* navegador sem armazenamento ou save inválido: começa sem progresso */ }
    return progresso;
  }
  function salvarProgresso(nome, estrelas) {
    try {
      if (new URLSearchParams(location.search).has("fase")) return true;   // atalho de teste (?fase=N) não grava
      const salvo = lerProgresso();
      salvo.fases = salvo.fases || {};
      salvo.fases[nome] = Math.max(salvo.fases[nome] || 0, estrelas);
      localStorage.setItem(CHAVE_SAVE, JSON.stringify(salvo));
      return true;
    } catch (e) { return false; /* navegador sem armazenamento: o jogo segue sem salvar */ }
  }

  function fasesLiberadas() {
    const feitas = Object.keys(lerProgresso().fases).map(function (nome) { return Number(nome.slice(4)); });
    const limite = feitas.length ? Math.max.apply(null, feitas) + 1 : 1;
    return Object.keys(FASES).filter(function (nome) { return Number(nome.slice(4)) <= limite; });
  }

  function faseParaContinuar() {
    const feitas = Object.keys(lerProgresso().fases).map(function (nome) { return Number(nome.slice(4)); });
    const proxima = feitas.length ? Math.max.apply(null, feitas) + 1 : 1;
    return FASES["fase" + proxima] ? "fase" + proxima : "fase1";
  }

  function mostrarInicio() {
    estado = "inicio";
    seguradas = []; toquePendente = null;
    const numero = faseParaContinuar().slice(4);
    mostrarTela("inicio", '<h3>Caça-Resposta</h3><p>Seu progresso está salvo neste navegador. Esc continua o jogo.</p>' + htmlBotoes([
      { acao: "continuarSave", texto: "Continuar (Fase " + numero + ")" },
      { acao: "escolherFase", texto: "Escolher fase", secundario: true },
      { acao: "apagarSave", texto: "Apagar progresso", secundario: true },
    ]));
  }

  function mostrarFasesSalvas() {
    const feitas = lerProgresso().fases;
    mostrarTela("fasesSalvas", '<h3>Escolher fase</h3><p>Estas são as fases já liberadas. As estrelas mostram seu melhor resultado.</p><div class="fases-salvas">' +
      htmlBotoes(fasesLiberadas().map(function (nome, i) {
        return { acao: "escolherSave:" + nome, texto: FASES[nome].titulo + " · " + "★".repeat(feitas[nome] || 0) + "☆".repeat(3 - (feitas[nome] || 0)), secundario: i !== 0 };
      })) + '</div>' + htmlBotoes([{ acao: "inicioSave", texto: "Voltar (Esc)", secundario: true }]));
  }

  function confirmarApagarSave(aviso) {
    mostrarTela("apagarSave", '<h3>Apagar progresso?</h3><p>Isso apaga todas as estrelas e fases liberadas deste navegador. Você vai recomeçar na Fase 1. Esta ação não pode ser desfeita.</p>' +
      (aviso ? '<p role="alert">' + protegerHtml(aviso) + '</p>' : '') + htmlBotoes([
        { acao: "inicioSave", texto: "Cancelar (Esc)" },
        { acao: "confirmarApagarSave", texto: "Sim, apagar todo o progresso", secundario: true },
      ]));
  }

  function iniciarFaseSalva(nome) {
    registroFase = { vaga: null, clara: null };
    nomeFaseAtual = nome; fase = FASES[nome];
    carregarMissaoDaFase(0);
  }

  // Estrelas: pelas buscas da missão clara; cada resposta torta tira 1 (mínimo 1).
  function estrelasDaFase() {
    if (nomeFaseAtual === "fase6") {
      const c6 = registroFase.clara;
      return Math.max(1, (c6.tipo === "certa" ? 3 : c6.tipo === "sorte" ? 2 : 1) - Math.min(1, c6.tortas));
    }
    if (nomeFaseAtual === "fase4" || nomeFaseAtual === "fase5") {
      const c4 = registroFase.clara, lim = missao.estrelas;
      return Math.max(1, (c4.buscas <= lim.tres ? 3 : c4.buscas <= lim.duas ? 2 : 1) - c4.tortas - (esquecidas >= 2 ? 1 : 0));
    }
    if (nomeFaseAtual === "fase7") { const sd = registroFase.clara.saida; return sd === "esclarecer" ? 3 : sd === "avisar" ? 2 : 1; }
    if (nomeFaseAtual === "fase3") return registroFase.clara.saida === "honesta" ? (registroFase.clara.buscas > 0 ? 3 : 2) : 1;
    const limites = missao.estrelas || { tres: 5, duas: 7 };
    const c = registroFase.clara;
    let n = c.buscas <= limites.tres ? 3 : (c.buscas <= limites.duas ? 2 : 1);
    n -= c.tortas;
    return Math.max(1, n);
  }

  function mostrarFinal() {
    const n = estrelasDaFase();
    const vaga = fase.perguntarDeVolta && fase.missoes[fase.sequencia[1]];
    const clara = missao;
    // Compara o CAMINHO TODO: quem pede vago gasta a missão vaga e ainda tem que pedir de novo
    // (refazer com o pedido claro). Quem pede claro de primeira gasta só a missão clara.
    const bc = registroFase.clara.buscas;
    const bvMissao = registroFase.vaga ? registroFase.vaga.buscas : 0;
    const bv = bvMissao + bc;
    const diferenca = bv - bc;
    const comentario = diferenca > 0
      ? "Pedindo vago, a IA gastou " + bvMissao + " busca" + (bvMissao > 1 ? "s" : "") + ", errou e ainda precisou pedir de novo. " +
        "Pedindo claro de primeira, seriam " + diferenca + " busca" + (diferenca > 1 ? "s" : "") + " a menos."
      : "Pedindo vago, a resposta não serviu e foi preciso pedir de novo. Pedido claro de primeira economiza esse vai e volta.";
    let html = "<h3>" + protegerHtml(fase.titulo.replace(/^Chefe: /, "Chefe final – ")) + (nomeFaseAtual === "fase7" ? " superado!" : ": concluída!") + "</h3>" +
      "<p class=\"estrelas\" aria-label=\"" + n + " de 3 estrelas\">" +
      Array.from({ length: n }).map(function (_, i) { return "<span class=\"cheia\" style=\"animation-delay:" + (0.45 + i * 0.5).toFixed(2) + "s\">★</span>"; }).join("") + "<span class=\"vazia\">" + "☆".repeat(3 - n) + "</span></p>" +
      (fase.perguntarDeVolta ? "<div class=\"comparacao\">" +
        "<div class=\"lado\"><b>Começando pelo pedido vago</b><span class=\"citacao\">\"" + protegerHtml(vaga.pedido) + "\"</span>" +
          "<span class=\"numero-grande\">" + bv + "</span><span>buscas no total</span>" +
          "<span class=\"conta\">" + bvMissao + " no pedido vago + " + bc + " para pedir de novo</span>" +
          "<span class=\"veredito ruim\">✗ Errou antes de acertar</span></div>" +
        "<div class=\"lado\"><b>Pedido claro de primeira</b><span class=\"citacao\">\"" + protegerHtml(clara.pedido) + "\"</span>" +
          "<span class=\"numero-grande\">" + bc + "</span><span>buscas no total</span>" +
          "<span class=\"conta\">só a missão clara</span>" +
          "<span class=\"veredito bom\">✓ Resposta certa</span></div>" +
      "</div>" +
      "<p>" + protegerHtml(comentario) + "</p>" : "<p>Buscas usadas: <b>" + bc + "</b> de " + missao.buscas + "</p>") +
      "<div class=\"cartao\"><b>O que você aprendeu</b><ul>" +
        fase.cartao.map(function (linha) { return "<li>" + protegerHtml(linha) + "</li>"; }).join("") +
      "</ul></div>" +
      "<details class=\"saiba-mais\"><summary>Quero saber mais</summary><p>" + protegerHtml(fase.saibaMais) + "</p></details>" +
      htmlBotoes([{ acao: fase.perguntarDeVolta ? "fase2" : nomeFaseAtual === "fase2" ? "fase3" : nomeFaseAtual === "fase3" ? "fase4" : nomeFaseAtual === "fase4" ? "fase5" : nomeFaseAtual === "fase5" ? "fase6" : nomeFaseAtual === "fase6" ? "fase7" : "fase1",
          texto: (fase.perguntarDeVolta ? "Ir para a Fase 2" : nomeFaseAtual === "fase2" ? "Ir para a Fase 3" : nomeFaseAtual === "fase3" ? "Ir para a Fase 4" : nomeFaseAtual === "fase4" ? "Ir para a Fase 5" : nomeFaseAtual === "fase5" ? "Ir para a Fase 6" : nomeFaseAtual === "fase6" ? "Ir para o Chefe final" : "Voltar para a Fase 1") + " (Enter)" },
        { acao: "jogarFase", texto: "Jogar a fase de novo", secundario: true }]);
    if (fase.comparacao) {
      html = html.replace('<div class="cartao">', '<div class="comparacao comparacao-fase3">' +
        fase.comparacao.map(function (lado) {
          return '<div class="lado">' + htmlIcone(lado.icone) + '<b>' + protegerHtml(lado.titulo) +
            '</b><span>' + protegerHtml(lado.texto) + '</span></div>';
        }).join("") + '</div><div class="cartao">');
    }
    if (salvarProgresso(nomeFaseAtual, n) === false) html = html.replace('<div class="cartao">', '<p class="dica">Não consegui guardar seu progresso neste navegador (armazenamento bloqueado). O jogo continua, mas ao recarregar você volta ao começo.</p><div class="cartao">');
    if (nomeFaseAtual === "fase7") {
      const feitas = lerProgresso().fases || {};
      const total = Object.keys(feitas).reduce(function (a, k) { return a + feitas[k]; }, 0);
      html = html.replace('<div class="cartao">', '<div class="cartao fim-de-jogo"><b>Você terminou o Caça-Resposta!</b>' +
        (total ? "<p>Total de estrelas: <b>" + total + " de " + (Object.keys(FASES).length * 3) + "</b> (o progresso fica só neste navegador).</p>" : "") +
        "<p>Jogo feito para ensinar, de brincadeira, como uma IA pensa. Criado em equipe: o Arthur é co-criador (ideias, testes e decisões de como o jogo ensina) e as IAs Claude, GPT e Gemini fizeram o código e a arte. Conte para um amigo!</p><p><a href=\"../feedback.html\" target=\"_blank\" rel=\"noopener\">Conte como foi o teste (2 minutos)</a></p></div><div class=\"cartao\">");
    }
    mostrarTela("final", html);
    Som.tocar("vitoria");
    pensar(nomeFaseAtual === "fase7" ? "Perguntar de volta também é inteligência." : nomeFaseAtual === "fase6" ? "A IA achou, a Bia contou e eu assinei: o carimbo é de quem decide." : nomeFaseAtual === "fase5" ? "Cada passo com a sua skill, e só a que vou usar na mochila." : nomeFaseAtual === "fase4" ? "Mochila pequena? Resumir e priorizar salva o essencial." : nomeFaseAtual === "fase3" ? "Admitir que não sabe salva a reputação." : fase.perguntarDeVolta ? "Fase concluída. Lição do dia: pedir direito economiza buscas e evita resposta errada." : "Fase concluída. Escolher a ferramenta certa economiza buscas e traz dados atuais.", nomeFaseAtual === "fase3" ? "Admitir que não sabe salva a reputação." : null, nomeFaseAtual === "fase3" ? "OK" : undefined);
  }

  function acaoDaJanela(acao) {
    if (estado === "inicio") {
      if (acao === "continuarSave") iniciarFaseSalva(faseParaContinuar());
      else if (acao === "inicioSave") mostrarInicio();
      else if (acao === "escolherFase") mostrarFasesSalvas();
      else if (acao === "apagarSave") confirmarApagarSave();
      else if (acao === "confirmarApagarSave" && el.janelaConteudo.dataset.tela === "apagarSave") {
        try { localStorage.removeItem(CHAVE_SAVE); }
        catch (e) { confirmarApagarSave("Não foi possível apagar o progresso. Confira as permissões de armazenamento do navegador."); return; }
        iniciarFaseSalva("fase1");
      } else if (acao && acao.indexOf("escolherSave:") === 0 && fasesLiberadas().includes(acao.slice(13))) iniciarFaseSalva(acao.slice(13));
      return;
    }
    if (acao && acao.indexOf("ferramenta:") === 0) usarFerramenta(acao.slice(11));
    else if (acao === "voltar") voltarAProcurar();
    else if (acao === "pularTreino") { voltarAProcurar(); irParaProximaMissao(); }
    else if (acao === "somPausa") { alternarSom(); montarPausa(); }
    else if (acao === "musicaPausa") { alternarMusica(); montarPausa(); }
    else if (acao === "recomecar") { voltarAProcurar(); carregarMissaoDaFase(indiceMissao); }
    else if ((acao === "inventar" || acao === "honesta" || acao === "avisar" || acao === "esclarecer") && estado === "porta" && missao.tipo === "semResposta") mostrarResultadoSemResposta(acao === "inventar" ? "chute" : acao, []);
    else if (acao === "entregar") entregar();
    else if (acao === "entregarMochila") entregarMochila();
    else if (acao === "carimbar") carimbar();
    else if (acao === "assinar") { selecaoBolo = null; mostrarAssinar(); }
    else if (acao === "juntar") juntarResumo();
    else if (acao === "soltar") soltarPista();
    else if (acao === "escolher") { escolhidas = []; mostrarEscolha(); }
    else if (acao === "perguntar" && fase.perguntarDeVolta) mostrarPerguntar(null);
    else if (acao === "proxima") irParaProximaMissao();
    else if (acao === "final") mostrarFinal();
    else if (acao === "jogarFase") { registroFase = { vaga: null, clara: null }; carregarMissaoDaFase(fase.missoes[fase.sequencia[0]].tipo === "treino" ? 1 : 0); }
    else if (/^fase[1-9]$/.test(acao)) {
      registroFase = { vaga: null, clara: null };
      nomeFaseAtual = acao; fase = FASES[acao]; carregarMissaoDaFase(0);
    }
  }

  el.janela.addEventListener("click", function (e) {
    const botao = e.target.closest("button");
    if (!botao || botao.disabled) return;
    if (botao.dataset.pista !== undefined) marcarPista(Number(botao.dataset.pista));
    else if (botao.dataset.resumo !== undefined) marcarResumo(Number(botao.dataset.resumo));
    else if (botao.dataset.bolo !== undefined) marcarBolo(Number(botao.dataset.bolo));
    else if (botao.dataset.opcao !== undefined) escolherPergunta(Number(botao.dataset.opcao));
    else acaoDaJanela(botao.dataset.acao);
  });

  // Teclado enquanto a janela está aberta:
  // Enter = botão amarelo (principal); Esc = voltar a procurar; números = escolher.
  let ultimoR = 0, avisoPortaBia = 0;
  function teclaNaJanela(e) {
    const alvo = e.target instanceof Element ? e.target : null;
    const focado = el.janelaConteudo.contains(document.activeElement) ? document.activeElement : null;
    const botao = (alvo && alvo.closest("button, summary")) || (focado && focado.closest("button, summary"));
    const teclaAtiva = ["Enter", "NumpadEnter", "Space"].includes(e.code);
    // segurar a tecla não repete o clique (evita pular telas)
    if (e.repeat && teclaAtiva) { e.preventDefault(); return; }
    // O A do console envia Enter sintético na janela, sem o clique nativo de um botão HTML.
    if (/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|KeyW|KeyS|KeyA|KeyD)$/.test(e.code)) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (e.repeat || performance.now() - janelaAbertaEm < 250) return;
      const botoes = Array.prototype.slice.call(el.janelaConteudo.querySelectorAll("button:not(:disabled), summary"));
      const passo = (e.code === "ArrowUp" || e.code === "ArrowLeft" || e.code === "KeyW" || e.code === "KeyA") ? -1 : 1;
      const i = botoes.indexOf(document.activeElement);
      if (botoes.length) {
        const destino = botoes[(i + passo + botoes.length) % botoes.length];
        destino.focus({ preventScroll: true });
        if (destino.scrollIntoView) destino.scrollIntoView({ block: "nearest" });
      }
      return;
    }
    if (el.janelaConteudo.dataset.tela === "ferramenta" && teclaAtiva) {
      e.preventDefault();
      if (performance.now() - menuAbertoEm < 250) return;
      const focado = el.janelaConteudo.contains(document.activeElement) ? document.activeElement : null;
      const destino = botao || (focado && focado.closest("button")) ||
        el.janelaConteudo.querySelector('[data-acao^="ferramenta:"]');
      if (destino && !destino.disabled) acaoDaJanela(destino.dataset.acao);
      return;
    }
    // Teclado físico e A do console seguem a mesma regra: marcar antes de confirmar.
    if (botao && el.janelaConteudo.contains(botao) && teclaAtiva) {
      e.preventDefault();
      if (botao.disabled) return;
      let marcar = null, marcada = false, completas = false;
      if (botao.dataset.pista !== undefined) {
        const i = Number(botao.dataset.pista);
        marcar = function () { marcarPista(i); };
        marcada = escolhidas.includes(i); completas = escolhidas.length >= missao.precisa;
      } else if (botao.dataset.resumo !== undefined) {
        const i = Number(botao.dataset.resumo);
        marcar = function () { marcarResumo(i); };
        marcada = selecaoResumo.includes(i); completas = selecaoResumo.length >= 2;
      } else if (botao.dataset.bolo !== undefined) {
        const i = Number(botao.dataset.bolo);
        marcar = function () { marcarBolo(i); };
        marcada = selecaoBolo === i; completas = selecaoBolo !== null;
      }
      if (marcar) {
        if (e.code === "Space" || !marcada) marcar(); // Enter em opção desmarcada marca/troca; só confirma a já marcada
        else {
          const principal = el.janelaConteudo.querySelector("button.principal:not(:disabled)");
          if (principal) acaoDaJanela(principal.dataset.acao);
        }
      } else if (botao.dataset.acao) acaoDaJanela(botao.dataset.acao);
      else botao.click();
      return;
    }
    const tela = el.janelaConteudo.dataset.tela;
    if (e.code === "Space") { e.preventDefault(); return; }
    if (e.code === "KeyT" && !e.repeat && el.janelaConteudo.querySelector('button[data-acao="pularTreino"]')) { e.preventDefault(); acaoDaJanela("pularTreino"); return; }
    if (e.code === "KeyR" && !e.repeat && el.janelaConteudo.querySelector('button[data-acao="recomecar"]')) { e.preventDefault(); acaoDaJanela("recomecar"); return; }
    if (e.code === "Escape") {
      if (tela === "inicio") { e.preventDefault(); acaoDaJanela("continuarSave"); return; }
      const comEsc = Array.from(el.janelaConteudo.querySelectorAll ? el.janelaConteudo.querySelectorAll("button[data-acao]") : []).find(function (b) { return /\(Esc\)/.test(b.textContent); });
      if (comEsc) { e.preventDefault(); acaoDaJanela(comEsc.dataset.acao); }
      else if (el.janelaConteudo.querySelector("button[data-acao=\"voltar\"]")) { e.preventDefault(); voltarAProcurar(); }
      return;
    }
    if (e.code === "Enter" || e.code === "NumpadEnter") {
      e.preventDefault(); // evita "clicar" de novo num botão que esteja com foco
      if (e.repeat) return;
      const principal = el.janelaConteudo.querySelector("button.principal:not(:disabled)");
      if (principal) acaoDaJanela(principal.dataset.acao);
      return;
    }
    const numero = /^(Digit|Numpad)([1-9])$/.exec(e.code);
    if (numero) {
      e.preventDefault();
      const i = Number(numero[2]) - 1;
      if (tela === "escolha") marcarPista(i);
      else if (tela === "resumir") marcarResumo(i);
      else if (tela === "assinar") { const idxs = []; coletadas.forEach(function (p, k) { if (p.pista.bolo) idxs.push(k); }); if (idxs[i] !== undefined) marcarBolo(idxs[i]); }
      else if (tela === "perguntar") escolherPergunta(i);
      else if (tela === "ferramenta" && fase.ferramentas[i]) usarFerramenta(fase.ferramentas[i].id);
    }
  }

  // ---------- Pausa e som ----------
  function pausar() {
    if (estado !== "jogando" || !jogoAtivo()) return; // só pausa com o jogo de verdade na tela
    estado = "pausa";
    seguradas = [];
    toquePendente = null;
    montarPausa();
    el.janela.hidden = false;
  }

  // A pausa é o "menu do sistema": no celular guarda também o pular treino, o som e a música.
  function montarPausa() {
    const botoes = [{ acao: "voltar", texto: "Continuar (Enter ou Esc)" }, { acao: "recomecar", texto: "Recomeçar a missão (R)", secundario: true }];
    if (missao.tipo === "treino") botoes.push({ acao: "pularTreino", texto: "Pular o treino (T)", secundario: true });
    if (typeof NO_TOQUE !== "undefined" && NO_TOQUE) {
      botoes.push({ acao: "somPausa", texto: Som.estaMudo() ? "🔇 Som desligado" : "🔊 Som ligado", secundario: true });
      botoes.push({ acao: "musicaPausa", texto: Som.musicaLigada() && !Som.estaMudo() ? "♪ Música ligada" : "♪ Música desligada", secundario: true });
    }
    mostrarTela("pausa",
      "<h3>Pausado</h3>" +
      "<p>O jogo está parado esperando você. O bonequinho aproveitou para pensar na vida.</p>" + htmlBotoes(botoes));
  }

  function atualizarBotaoSom() {
    const mudo = Som.estaMudo();
    el.botaoSom.textContent = mudo ? "🔇 Som desligado (M)" : "🔊 Som ligado (M)";
    el.botaoSom.setAttribute("aria-pressed", mudo ? "true" : "false");
  }

  function atualizarBotaoMusica() {
    if (!el.botaoMusica) return;
    const ligada = Som.musicaLigada() && !Som.estaMudo();
    el.botaoMusica.textContent = ligada ? "♪ Música ligada (N)" : "♪ Música desligada (N)";
    el.botaoMusica.setAttribute("aria-pressed", ligada ? "true" : "false");
  }

  function alternarMusica() {
    Som.alternarMusica();
    atualizarBotaoMusica();
  }

  function alternarSom() {
    Som.alternarMudo();
    atualizarBotaoSom();
    atualizarBotaoMusica();
    Som.tocar("pista"); // um "plim" para confirmar que ligou
  }

  el.botaoPausa.addEventListener("click", function () { pausar(); el.botaoPausa.blur(); });
  el.botaoSom.addEventListener("click", function () { Som.destravar(); alternarSom(); el.botaoSom.blur(); });
  if (el.botaoMusica) {
    el.botaoMusica.addEventListener("click", function () { alternarMusica(); Som.destravar(); el.botaoMusica.blur(); });
  }

  // Trocou de aba ou minimizou: pausa sozinho.
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { pausar(); Som.pararMusica(); } // volta na próxima tecla
  });

  // ---------- Teclado ----------
  const TECLAS = {
    ArrowUp: "cima", KeyW: "cima",
    ArrowDown: "baixo", KeyS: "baixo",
    ArrowLeft: "esquerda", KeyA: "esquerda",
    ArrowRight: "direita", KeyD: "direita",
  };
  let seguradas = [];
  // Memória do último toque de direção, por um instante (TEMPO_MEMORIA_TOQUE).
  // Serve para: (1) um toque rapidinho andar pelo menos uma casa;
  // (2) apertar a curva um pouco ANTES da esquina e ele virar quando chegar nela.
  let toquePendente = null;       // { direcao, tempo }

  window.addEventListener("keydown", function (e) {
    if (!jogoAtivo()) return;
    // Enter e Espaço preservam o clique nativo nos controles HTML focados.
    if (estado === "jogando" && e.target instanceof Element && e.target.closest("button") &&
        ["Enter", "NumpadEnter", "Space"].includes(e.code)) return;
    Som.destravar(); // o navegador só libera som depois de uma tecla
    if (e.code === "KeyM" && !e.repeat) { alternarSom(); return; }
    if (e.code === "KeyN" && !e.repeat) { alternarMusica(); return; }
    if (estado !== "jogando") { teclaNaJanela(e); return; }
    if (e.code === "Escape" && !e.repeat) { e.preventDefault(); pausar(); return; }
    if (e.code === "Space") {
      e.preventDefault(); // não deixa o espaço rolar a página
      if (!e.repeat) colocarBomba();
      return;
    }
    if (e.code === "KeyR" && !e.repeat) {
      // confirmação: evita perder a missão por um R sem querer
      const agoraR = performance.now();
      if (agoraR - ultimoR < 2000) { ultimoR = 0; carregarMissaoDaFase(indiceMissao); }  // recomeça só a missão atual
      else { ultimoR = agoraR; falar("Aperte R de novo para recomeçar a missão."); }
      return;
    }
    if (e.code === "KeyT" && !e.repeat && missao.tipo === "treino") {
      irParaProximaMissao();               // pula o treino
      return;
    }
    if ((e.code === "Tab" || e.code === "KeyQ") && missao.dupla) { e.preventDefault(); if (!e.repeat) alternarPersonagem(); return; }
    if (e.code === "KeyE" && !e.repeat) { abrirResumir(); return; }
    if (e.code === "KeyP" && !e.repeat) {
      alternarPensamentos();
      return;
    }
    const direcao = TECLAS[e.code];
    if (!direcao) return;
    e.preventDefault(); // não deixa as setas rolarem a página
    if (seguradas.indexOf(direcao) === -1) seguradas.push(direcao);
    if (!e.repeat) {
      if (corrigirNoMeioDoPasso(direcao)) toquePendente = null;
      else toquePendente = { direcao: direcao, tempo: TEMPO_MEMORIA_TOQUE };
    }
  });

  window.addEventListener("keyup", function (e) {
    const direcao = TECLAS[e.code];
    if (!direcao) return;
    seguradas = seguradas.filter(function (x) { return x !== direcao; });
  });

  // Se a janela perde o foco, solta tudo (evita bonequinho andando sozinho).
  window.addEventListener("blur", function () { seguradas = []; toquePendente = null; });

  // Ordem de tentativa ao chegar numa casa: o toque guardado primeiro,
  // depois as teclas seguradas da mais recente para a mais antiga.
  // A primeira direção livre vence; se nenhuma estiver livre, ele só vira o rosto.
  function escolherDirecao() {
    const candidatas = [];
    if (toquePendente) candidatas.push(toquePendente.direcao);
    for (let i = seguradas.length - 1; i >= 0; i--) {
      if (candidatas.indexOf(seguradas[i]) === -1) candidatas.push(seguradas[i]);
    }
    for (let i = 0; i < candidatas.length; i++) {
      if (podeAndar(candidatas[i])) return { direcao: candidatas[i], livre: true };
    }
    return candidatas.length ? { direcao: candidatas[0], livre: false } : null;
  }

  // Dentro do site do console, o jogo só roda com a tela grande aberta (console desligado = jogo suspenso).
  function jogoAtivo() {
    const c = document.body.classList;
    return !c.contains("modo-console") || c.contains("tela-grande");
  }

  // ---------- Atualização ----------
  function atualizar(dt) {
    atualizarIndicadorPensando(dt);
    // Só os efeitos continuam na porta; regras e controles continuam parados.
    if (estado === "jogando" || estado === "porta") atualizarEfeitos(dt);
    // com a janela da porta aberta, o jogo fica parado
    if (estado !== "jogando") return;

    // bomba contando
    if (bomba) {
      bomba.tempo += dt;
      if (bomba.tempo >= TEMPO_BOMBA) explodir();
    }

    // fogo na tela: se pegar o bonequinho, ele fica tonto (uma vez por explosão)
    if (fogo) {
      fogo.tempo += dt;
      const casa = casaDoJogador();
      if (!fogo.acertou && fogoNaCasa(casa.coluna, casa.linha)) {
        fogo.acertou = true;
        jogador.tonto = DURACAO_TONTO;
        falar("Ai! Fiquei tonto... Errar faz parte, é só não ficar no caminho do fogo.");
        if (missao.mochila && coletadas.length) {
          const sacudida = coletadas.shift();
          devolverAoChao(sacudida);
          Som.tocar("erro");
          pensar("A explosão sacudiu minha mochila: uma pista caiu.", "Explosão: caiu uma pista!", "MOCHILA CHEIA");
          reconstruirPainel();
          atualizarMochila();
        }
      }
      if (inimigo && !fogo.inimigoAcertou && inimigo.tonto <= 0) {
        const ic = casaDoInimigo();
        if (fogoNaCasa(ic.coluna, ic.linha)) {
          fogo.inimigoAcertou = true;
          inimigo.tonto = 4;
          pensar("A bomba deixou o Esquecimento tonto: ele não apaga nada enquanto está assim.", "Esquecimento tonto!", "OK");
          falar("Ha! Tonto de novo, igual a mim. Agora ele para um pouco.");
        }
      }
      if (guloso && !fogo.gulosoAcertou && guloso.tonto <= 0) {
        const gc = casaDoGuloso();
        if (fogoNaCasa(gc.coluna, gc.linha)) {
          fogo.gulosoAcertou = true;
          guloso.tonto = 4;
          pensar("A bomba deixou o Guloso tonto: ele não come nada por um tempo.", "Guloso tonto!", "OK");
          falar("Ha! Agora ele não engole nenhuma bomba por uns segundinhos.");
        }
      }
      if (fogo.tempo >= DURACAO_FOGO) fogo = null;
    }
    atualizarInimigo(dt);
    atualizarGuloso(dt);

    coletadas.forEach(function (p, i) {
      if (p.destaque > 0) {
        p.destaque = Math.max(0, p.destaque - dt);
        if (p.destaque === 0 && el.pistas.children[i]) el.pistas.children[i].classList.remove("pista-nova");
      }
    });
    itens.forEach(function (item) { item.tempo += dt; if (item.espera > 0) item.espera -= dt; });

    if (jogador.feliz > 0) jogador.feliz = Math.max(0, jogador.feliz - dt);

    if (jogador.tonto > 0) {
      jogador.tonto = Math.max(0, jogador.tonto - dt);
      toquePendente = null; // toque feito enquanto tonto não conta depois
    }

    if (toquePendente) {
      toquePendente.tempo -= dt;
      if (toquePendente.tempo <= 0) toquePendente = null;
    }

    if (estaAndando()) {
      jogador.progresso = Math.min(1, jogador.progresso + dt / DURACAO_PASSO);
      // acabou de chegar na porta: abre a janela de montar a resposta
      if (!estaAndando() && naPorta() && jogador.quem !== "bia") {
        abrirPorta();
        atualizarFrente();
        return;
      }
      if (!estaAndando() && naPorta() && jogador.quem === "bia" && performance.now() - avisoPortaBia > 6000) {
        avisoPortaBia = performance.now();
        falar("Só a IA entrega a resposta na porta. Aperte TAB ou Q para voltar para a IA.");
      }
    }
    // Chegou na casa (ou estava parado): escolhe para onde seguir. Tonto não anda.
    if (!estaAndando() && jogador.tonto === 0) {
      const escolha = escolherDirecao();
      if (escolha) {
        if (escolha.livre) {
          tentarAndar(escolha.direcao);
          if (toquePendente && toquePendente.direcao === escolha.direcao) toquePendente = null;
        } else {
          jogador.olhando = escolha.direcao;
        }
      }
    }

    if (tempoBalao > 0) {
      tempoBalao -= dt;
      if (tempoBalao <= 0) el.balao.classList.remove("visivel");
    }
    atualizarNuvem(dt);

    pegarPistas();
    destrancarPerto();
    atualizarFrente();
  }

  // ---------- Painéis da página ----------
  // Painel "Pensamentos" (o mais novo em cima):
  // - pensar(): um PASSO numerado do que a "IA" fez (entender, buscar, ler, conferir, entregar);
  // - falar(): um COMENTÁRIO engraçado, sem número.
  // Regra do roteiro: tudo aqui nasce de um evento real do jogo, nunca é enfeite.
  // O balão em cima do bonequinho só aparece ao pegar pista (mostrarBalao).
  let pensamentos = [];           // { texto, numero } (numero = null para comentário)
  let numeroPasso = 0;
  let tempoBalao = 0;

  // Indicador "pensando" (como o de assistentes de código): asterisco girando, verbo e contador de tokens.
  // Aparece enquanto o jogo roda e a IA ainda não registrou um passo novo.
  const indicadorPensando = document.createElement("div");
  indicadorPensando.id = "pensando";
  indicadorPensando.setAttribute("aria-hidden", "true");
  indicadorPensando.innerHTML = '<span class="asterisco"></span><span class="verbo"></span><span class="tokens"></span>';
  el.pensamentos.parentNode.insertBefore(indicadorPensando, el.pensamentos.nextSibling);   // depois do último balão
  const partesPensando = {
    asterisco: indicadorPensando.querySelector(".asterisco"),
    verbo: indicadorPensando.querySelector(".verbo"),
    tokens: indicadorPensando.querySelector(".tokens"),
  };
  // A lampadinha da antena (a mesma do bonequinho e do Cuca-8) acende em 3 intensidades: nosso "pensando".
  const COR_LAMPADA = { g: "#8a7a35", m: "#d6b53e", y: "#ffd23f", w: "#ffffff", b: "#9aa7b0", d: "#5b6770" };
  const LAMPADA = {
    fraca: [".........", ".........", "...ggg...", "..ggggg..", "..ggggg..", "...ggg...", "...bbb...", "...ddd...", "....b...."],
    media: [".........", ".........", "...mmm...", "..mmmmm..", "..mmmmm..", "...mmm...", "...bbb...", "...ddd...", "....b...."],
    forte: ["....y....", ".y..y..y.", "...yyy...", "..yywyy..", "..yyyyy..", "...yyy...", "...bbb...", "...ddd...", "....b...."],
  };
  const SEQ_LAMPADA = ["fraca", "media", "forte", "forte", "media"];
  function svgLampada(nome) {
    let pixels = "";
    LAMPADA[nome].forEach(function (linha, y) {
      Array.from(linha).forEach(function (cor, x) {
        if (COR_LAMPADA[cor]) pixels += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + COR_LAMPADA[cor] + '"/>';
      });
    });
    return '<svg viewBox="0 0 9 9" width="18" height="18" shape-rendering="crispEdges" aria-hidden="true">' + pixels + "</svg>";
  }
  const VERBOS_PENSANDO = ["Ruminando", "Cogitando", "Remoendo", "Desconfiando", "Procurando pistas", "Consultando a mochila", "Fazendo hora", "Quase lá"];
  let tempoPensando = 0, verboAtual = 0, textoPensando = "";

  function atualizarIndicadorPensando(dt) {
    if (estado !== "jogando") { indicadorPensando.hidden = true; return; }
    indicadorPensando.hidden = false;
    tempoPensando += dt;
    const glifo = movimentoReduzido.matches ? "forte" : SEQ_LAMPADA[Math.floor(tempoPensando * 4) % SEQ_LAMPADA.length];
    const verbo = VERBOS_PENSANDO[(verboAtual + Math.floor(tempoPensando / 2.4)) % VERBOS_PENSANDO.length] + "…";
    const tokens = Math.floor(tempoPensando * 11) + " tokens";
    const chave = glifo + "|" + verbo + "|" + tokens;
    if (chave === textoPensando) return;
    textoPensando = chave;
    if (partesPensando.asterisco.dataset.quadro !== glifo) { partesPensando.asterisco.dataset.quadro = glifo; partesPensando.asterisco.innerHTML = svgLampada(glifo); }
    partesPensando.verbo.textContent = verbo;
    partesPensando.tokens.textContent = "· " + tokens;
    partesPensando.tokens.title = "Token = um pedacinho de texto que a IA lê ou escreve. Quanto mais ela pensa, mais tokens gasta.";
  }

  function registrar(texto, numero) {
    texto = paraToque(texto);
    if (pensamentos.length && pensamentos[0].texto === texto) return false; // não repete seguido
    pensamentos.unshift({ texto: texto, numero: numero });
    tempoPensando = 0; verboAtual = (verboAtual + 1) % VERBOS_PENSANDO.length;   // passo novo: o contador recomeça
    el.pensamentos.innerHTML = "";
    pensamentos.slice().reverse().forEach(function (p) {
      const li = document.createElement("li");
      if (p.numero) {
        const n = document.createElement("span");
        n.className = "num";
        n.textContent = p.numero + ".";
        li.appendChild(n);
      } else {
        li.className = "comentario";
      }
      const t = document.createElement("span");
      const selo = /^\[([^\]]+)\] /.exec(p.texto);
      if (selo) {
        const estadoPasso = document.createElement("span");
        estadoPasso.className = "selo-pensamento";
        estadoPasso.textContent = selo[1];
        li.appendChild(estadoPasso);
      }
      t.textContent = selo ? p.texto.slice(selo[0].length) : p.texto;
      li.appendChild(t);
      el.pensamentos.appendChild(li);
    });
    el.pensamentos.scrollTop = el.pensamentos.scrollHeight;   // conversa: o passo novo fica embaixo
    if (el.pensamentos.classList && el.pensamentos.classList.toggle) el.pensamentos.classList.toggle("transborda", el.pensamentos.scrollHeight > el.pensamentos.clientHeight + 2);
    return true;
  }

  // texto = passo completo (vai para o painel); curto = resumo que aparece na nuvem
  // em cima do bonequinho, para ler o raciocínio sem tirar o olho do personagem.
  function pensar(texto, curto, selo) {
    if (pensamentos.length > 100) pensamentos.splice(0, pensamentos.length - 100);
    if (nomeFaseAtual === "fase2" || nomeFaseAtual === "fase3" || nomeFaseAtual === "fase4" || nomeFaseAtual === "fase5" || nomeFaseAtual === "fase6" || nomeFaseAtual === "fase7") {
      texto = curto || texto;
      selo = selo || (/mochila cheia|caiu/i.test(texto) ? "MOCHILA CHEIA" : /resumi/i.test(texto) ? "RESUMIDO" : /esquec/i.test(texto) ? "ESQUECEU" : /2019|velh|memória/i.test(texto) ? "PISTA VELHA" : /boato|fonte|invent/i.test(texto) ? "SEM FONTE" :
        /falta|não|preciso|procur|buscar/i.test(texto) ? "FALTA PISTA" : "OK");
      texto = "[" + selo + "] " + texto;
    }
    if (pensamentos.length && pensamentos[0].texto === texto) return;
    numeroPasso++;
    registrar(texto, numeroPasso);
    if (curto) mostrarNuvem(curto);
  }

  // ---------- Nuvem de pensamento ----------
  // Curta, meio transparente e rápida. Se o balão de fala (pista) estiver na tela,
  // a nuvem espera ele sumir; guarda só o pensamento mais recente.
  let tempoNuvem = 0;
  let nuvemEsperando = null;

  function mostrarNuvem(texto) {
    texto = paraToque(texto);
    if (tempoBalao > 0) { nuvemEsperando = texto; return; }
    el.nuvemTexto.textContent = texto;
    tempoNuvem = Math.min(2.6, 1.3 + texto.length * 0.03);
    el.nuvem.classList.add("visivel");
  }

  function esconderNuvem() {
    tempoNuvem = 0;
    nuvemEsperando = null;
    el.nuvem.classList.remove("visivel");
  }

  function atualizarNuvem(dt) {
    if (tempoNuvem > 0) {
      tempoNuvem -= dt;
      if (tempoNuvem <= 0) el.nuvem.classList.remove("visivel");
    } else if (nuvemEsperando && tempoBalao <= 0) {
      const t = nuvemEsperando;
      nuvemEsperando = null;
      mostrarNuvem(t);
    }
  }

  function falar(texto) {
    registrar(texto, null);
  }

  function alternarPensamentos() {
    const esconder = !el.caixaPensamentos.hidden;
    el.caixaPensamentos.hidden = esconder;
    el.botaoPensamentos.textContent = esconder ? "mostrar" : "esconder";
  }
  el.botaoPensamentos.addEventListener("click", function () {
    alternarPensamentos();
    el.botaoPensamentos.blur(); // devolve o teclado para o jogo
  });

  function mostrarBalao(texto) {
    // a fala tem prioridade: a nuvem some para não encavalar
    tempoNuvem = 0;
    el.nuvem.classList.remove("visivel");
    el.balaoTexto.textContent = texto;
    tempoBalao = Math.min(3.5, 1.6 + texto.length * 0.03);
    el.balao.classList.add("visivel");
  }

  function posicionarBalao(cx, cl) {
    if (tempoBalao > 0) posicionarFlutuante(el.balao, cx, cl);
    if (tempoNuvem > 0) posicionarFlutuante(el.nuvem, cx, cl);
  }

  // Coloca um balão (fala ou nuvem) em cima do bonequinho; perto do topo, embaixo dele.
  function posicionarFlutuante(caixa, cx, cl) {
    const borda = parseFloat(getComputedStyle(canvas).borderLeftWidth) || 0; // borda do canvas (no site, 0)
    const larguraTela = canvas.width * escalaAtual;
    const w = caixa.offsetWidth, h = caixa.offsetHeight;
    const meioX = (cx * TAMANHO_CASA + TAMANHO_CASA / 2) * escalaAtual;
    const embaixo = cl < 2.5;
    const top = embaixo
      ? (cl * TAMANHO_CASA + TAMANHO_CASA) * escalaAtual + borda + 12
      : cl * TAMANHO_CASA * escalaAtual + borda - h - 10;
    const left = Math.max(0, Math.min(larguraTela - w, meioX - w / 2));
    caixa.style.left = (left + borda) + "px";
    caixa.style.top = top + "px";
    caixa.style.setProperty("--rabo", Math.max(14, Math.min(w - 14, meioX - left)) + "px");
    caixa.classList.toggle("embaixo", embaixo);
  }

  // Bombinha em pixel art (cada busca é uma bomba; a gasta fica só no contorno).
  const BOMBA_PIXEL = [".....y...", "....o....", "...ooo...", "..kkkkk..", ".kkkkkkk.", ".kklkkkk.", ".kkkkkkk.", "..kkkkk..", "........."];
  const COR_BOMBA = { y: "#ffd23f", o: "#b07a4a", k: "#2b3340", l: "#8fa3b5" };
  function svgBomba(cheia) {
    let pixels = "";
    BOMBA_PIXEL.forEach(function (linha, y) {
      Array.from(linha).forEach(function (cor, x) {
        if (!COR_BOMBA[cor]) return;
        pixels += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + COR_BOMBA[cor] + '"/>';
      });
    });
    return '<svg class="bombinha' + (cheia ? "" : " gasta") + '" viewBox="0 0 9 9" width="22" height="22" shape-rendering="crispEdges" aria-hidden="true">' + pixels + "</svg>";
  }

  function atualizarBuscas() {
    const total = missao.buscas, restam = buscasRestantes();
    let bombas = "";
    for (let i = 0; i < total; i++) bombas += svgBomba(i < restam);
    const titulo = fase.ferramentas
      ? "Cada bomba, Internet ou Contas gasta uma busca; a Memória é grátis, mas pode estar desatualizada. O número é quantas ainda sobram."
      : "Cada bomba que você solta é uma busca na folhinha. O número é quantas ainda sobram.";
    atualizarBiaMini();
    el.buscas.innerHTML = '<span class="rotulo" title="' + titulo + '">Buscas</span><span class="bombas" aria-hidden="true">' +
      bombas + '</span><span class="contagem"><b>' + restam + "</b> de " + total + "</span>";
    el.buscas.classList.toggle("acabando", restam <= 2);
  }

  let ultimaFrente = null;
  function atualizarFrente() {
    let texto = "";
    if (!estaAndando()) {
      const d = DIRECOES[jogador.olhando];
      const c = jogador.coluna + d.dc, l = jogador.linha + d.dl;
      const tipo = mapa.grade[l] && mapa.grade[l][c];
      if (tipo === "bloco" && blocoTrancado(c, l)) {
        const dentro = mapa.conteudo[c + "," + l];
        const skillQ = missao.trancadosPorSkill && missao.trancadosPorSkill[dentro.categoria];
        if (skillQ) {
          texto = "À sua frente: bloco <b>" + rotuloBloco(dentro.categoria) + '</b> <span class="cadeado" aria-hidden="true"></span> trancado: ' + (temSkill(skillQ)
            ? "vai destrancar com a skill <b>" + protegerHtml(missao.skills[skillQ].nome) + "</b>"
            : "precisa da skill <b>" + protegerHtml(missao.skills[skillQ].nome) + "</b>");
        } else if ((CATEGORIAS[dentro.categoria] || {}).soBia) {
          texto = "À sua frente: bloco <b>" + rotuloBloco(dentro.categoria) + '</b> <span class="cadeado" aria-hidden="true"></span> só a Bia abre: ' + (jogador.quem === "bia" ? "aperte Espaço (ou A) para ela contar" : "aperte TAB para chamar a Bia");
        } else {
          texto = "À sua frente: bloco <b>" + rotuloBloco(dentro.categoria) + '</b> <span class="rotulo-oculto">(trancado)</span><span class="cadeado" aria-hidden="true"></span>: aperte Espaço (ou A) para usar uma ferramenta';
          if (!viuTrancado) {
            viuTrancado = true;
            pensar("Não sei isso de cabeça. Vou usar uma ferramenta.");
          }
        }
      } else if (tipo === "bloco") {
        const dentro = mapa.conteudo[c + "," + l];
        texto = dentro ? "À sua frente: bloco <b>" + rotuloBloco(dentro.categoria) + "</b>"
                       : "À sua frente: bloco comum, sem rótulo";
      } else if (tipo === "parede") {
        texto = "À sua frente: parede (não quebra)";
      } else if (mapa.porta.coluna === c && mapa.porta.linha === l) {
        texto = "À sua frente: a <b>porta</b>. Entre nela para entregar a resposta.";
      }
    }
    if (texto === ultimaFrente) return;
    ultimaFrente = texto;
    el.frente.innerHTML = paraToque(texto) || "&nbsp;";
  }

  function iconeEmCanvas(nomeIcone) {
    const c = document.createElement("canvas");
    c.width = 9; c.height = 9;
    c.className = "icone";
    const g = c.getContext("2d");
    g.fillStyle = COR.placa;
    g.fillRect(0, 0, 9, 9);
    pintarIcone(g, nomeIcone, 1, 1);
    return c;
  }

  function montarLegenda() {
    el.legenda.innerHTML = "";
    Object.keys(CATEGORIAS).forEach(function (letra) {
      if (CATEGORIAS[letra].oculta) return;
      if (CATEGORIAS[letra].fase && CATEGORIAS[letra].fase !== nomeFaseAtual) return;
      const li = document.createElement("li");
      li.appendChild(iconeEmCanvas(CATEGORIAS[letra].icone));
      if (CATEGORIAS[letra].trancado && !fase.ferramentas) return;
      li.appendChild(document.createTextNode(rotuloBloco(letra)));
      if (CATEGORIAS[letra].trancado) {
        li.appendChild(iconeEmCanvas("cadeado"));
        li.appendChild(document.createTextNode("trancado"));
      }
      el.legenda.appendChild(li);
    });
    if (fase && fase.ferramentas) fase.ferramentas.forEach(function (f) {
      const item = document.createElement("li");
      item.className = "da-fase";
      item.appendChild(iconeEmCanvas(f.icone));
      item.appendChild(document.createTextNode(f.nome + ": " + f.descricao));
      el.legenda.appendChild(item);
    });
    if (missao && missao.dupla) {
      const itemT = document.createElement("li");
      itemT.className = "da-fase";
      itemT.appendChild(iconeEmCanvas("coracao"));
      itemT.appendChild(document.createTextNode("TAB ou Q: troca entre a IA e a Bia. Só a Bia abre os blocos de coração."));
      el.legenda.appendChild(itemT);
    }
    if (missao && missao.cartuchos) {
      const itemS = document.createElement("li");
      itemS.className = "da-fase";
      itemS.innerHTML = Object.keys(missao.skills || {}).map(function (k) { return "<span class=\"linha-skill\">" + svgCartucho(missao.skills[k].cor, 20) + "Skill " + protegerHtml(missao.skills[k].nome) + " → destranca " + protegerHtml(missao.skills[k].abre) + "</span>"; }).join("");
      el.legenda.appendChild(itemS);
    }
    if (missao && missao.mochila) {
      const itemR = document.createElement("li");
      itemR.className = "da-fase";
      itemR.appendChild(iconeEmCanvas("resumir"));
      itemR.appendChild(document.createTextNode("Resumir (E): junta 2 pistas numa nota"));
      el.legenda.appendChild(itemR);
    }
    const li = document.createElement("li");
    li.className = "item-porta";
    li.appendChild(iconeEmCanvas("porta"));
    li.appendChild(document.createTextNode("Porta: onde você entrega a resposta"));
    el.legenda.appendChild(li);
  }

  function atualizarPainelPistas() {
    if (!coletadas.length) {
      el.pistas.innerHTML = "";
      const li = document.createElement("li");
      li.className = "vazio";
      li.textContent = "Nenhuma pista ainda. Quebre blocos com rótulo e passe por cima da folhinha.";
      el.pistas.appendChild(li);
      return;
    }
    if (el.pistas.querySelector(".vazio")) el.pistas.innerHTML = "";
    coletadas.forEach(function (p, i) {
      // Preserva as linhas anteriores para não reiniciar o destaque delas.
      if (i < el.pistas.children.length) return;
      const li = document.createElement("li");
      if (p.destaque > 0) li.classList.add("pista-nova");
      li.appendChild(iconeEmCanvas(CATEGORIAS[p.categoria].icone));
      const span = document.createElement("span");
      span.innerHTML = "<span class=\"rotulo-oculto\">" + CATEGORIAS[p.categoria].nome + ": </span>";
      span.appendChild(document.createTextNode(p.pista.texto));
      span.insertAdjacentHTML("beforeend", seloMemoria(p.pista));
      li.appendChild(span);
      li.title = p.pista.texto;
      el.pistas.appendChild(li);
    });
  }

  // ---------- Desenho ----------
  function pintarIcone(g, nomeIcone, x, y) {
    const linhas = ICONES[nomeIcone];
    if (!linhas) return;
    for (let l = 0; l < linhas.length; l++) {
      for (let c = 0; c < linhas[l].length; c++) {
        const cor = COR_ICONE[linhas[l][c]];
        if (!cor) continue;
        g.fillStyle = cor;
        g.fillRect(x + c, y + l, 1, 1);
      }
    }
  }

  // Variante fixa de cada casa (0, 1 ou 2): a textura não muda de um quadro para outro.
  function variante(c, l) { return (c * 7 + l * 13 + c * l) % 3; }

  // Chão: três variantes com marquinhas de 1-2 px e uma junta curta de vez em quando.
  function desenharChao(c, l) {
    const x = c * TAMANHO_CASA, y = l * TAMANHO_CASA;
    ctx.fillStyle = COR.chao;
    ctx.fillRect(x, y, TAMANHO_CASA, TAMANHO_CASA);
    ctx.fillStyle = COR.chaoDetalhe;
    const v = variante(c, l);
    if (v === 0) { ctx.fillRect(x + 3, y + 4, 2, 1); ctx.fillRect(x + 11, y + 10, 1, 1); ctx.fillRect(x + 7, y + 13, 1, 1); }
    else if (v === 1) { ctx.fillRect(x + 10, y + 3, 1, 1); ctx.fillRect(x + 4, y + 11, 2, 1); }
    else { ctx.fillRect(x + 6, y + 7, 1, 1); ctx.fillRect(x + 12, y + 13, 2, 1); ctx.fillRect(x + 2, y + 2, 1, 1); ctx.fillRect(x + 0, y + 15, 4, 1); }
  }

  // Parede: contorno, topo e lado esquerdo iluminados (luz do alto à esquerda), face de baixo de 3 px.
  function desenharParede(c, l) {
    const x = c * TAMANHO_CASA, y = l * TAMANHO_CASA;
    ctx.fillStyle = COR.contorno;
    ctx.fillRect(x, y, TAMANHO_CASA, TAMANHO_CASA);
    ctx.fillStyle = COR.parede;
    ctx.fillRect(x + 1, y + 1, 14, 14);
    ctx.fillStyle = COR.paredeLuz;
    ctx.fillRect(x + 1, y + 1, 14, 1);
    ctx.fillRect(x + 1, y + 1, 1, 11);
    ctx.fillStyle = COR.paredeSombra;
    ctx.fillRect(x + 1, y + 12, 14, 3);
    ctx.fillRect(x + 14, y + 1, 1, 11);
    if (variante(c, l) === 0) ctx.fillRect(x + 5, y + 6, 3, 1); // junta pequena em algumas pedras
  }

  // Sombra projetada (2 px para a direita, 3 px para baixo) de paredes e blocos: dá altura sem 3D.
  function desenharSombras() {
    ctx.fillStyle = COR.sombra;
    for (let l = 0; l < LINHAS; l++) {
      for (let c = 0; c < COLUNAS; c++) {
        const tipo = mapa.grade[l][c];
        if (tipo === "parede" || tipo === "bloco") {
          ctx.fillRect(c * TAMANHO_CASA + 2, l * TAMANHO_CASA + 3, TAMANHO_CASA, TAMANHO_CASA);
        }
      }
    }
  }

  // Vinheta em duas faixas de 4 px nas bordas: concentra o olhar no meio do mapa.
  function desenharVinheta() {
    const W = canvas.width, H = canvas.height;
    [[0, 0.16], [4, 0.08]].forEach(function (f) {
      ctx.fillStyle = "rgba(5, 7, 15, " + f[1] + ")";
      const d = f[0];
      ctx.fillRect(d, d, W - 2 * d, 4);
      ctx.fillRect(d, H - d - 4, W - 2 * d, 4);
      ctx.fillRect(d, d + 4, 4, H - 2 * d - 8);
      ctx.fillRect(W - d - 4, d + 4, 4, H - 2 * d - 8);
    });
  }

  function desenharBloco(c, l) {
    const x = c * TAMANHO_CASA, y = l * TAMANHO_CASA;
    ctx.fillStyle = COR.contorno;
    ctx.fillRect(x, y, TAMANHO_CASA, TAMANHO_CASA);
    ctx.fillStyle = COR.bloco;
    ctx.fillRect(x + 1, y + 1, 14, 14);
    // "tijolinhos": juntas mais escuras e topo mais claro
    ctx.fillStyle = COR.blocoLuz;
    ctx.fillRect(x + 1, y + 1, 14, 1);
    ctx.fillRect(x + 1, y + 6, 14, 1);
    ctx.fillRect(x + 1, y + 11, 14, 1);
    ctx.fillStyle = COR.blocoSombra;
    ctx.fillRect(x + 1, y + 5, 14, 1);
    ctx.fillRect(x + 1, y + 10, 14, 1);
    ctx.fillRect(x + 7, y + 1, 1, 4);
    ctx.fillRect(x + 4, y + 6, 1, 4);
    ctx.fillRect(x + 11, y + 6, 1, 4);
    ctx.fillRect(x + 7, y + 11, 1, 4);

    // bloco com rótulo: plaquinha escura com o ícone da categoria
    const dentro = mapa.conteudo[c + "," + l];
    if (dentro) {
      ctx.fillStyle = COR.contorno;
      ctx.fillRect(x + 2, y + 2, 11, 11);
      ctx.fillStyle = COR.placa;
      ctx.fillRect(x + 3, y + 3, 9, 9);
      pintarIcone(ctx, CATEGORIAS[dentro.categoria].icone, x + 4, y + 4);
      if (blocoTrancado(c, l)) {
        pintarIcone(ctx, "cadeado", x + 9, y + 9);
        const skillB = missao.trancadosPorSkill && missao.trancadosPorSkill[dentro.categoria];
        if (skillB) {   // etiqueta na cor da skill que abre este bloco
          ctx.fillStyle = COR.contorno; ctx.fillRect(x + 2, y + 8, 7, 7);
          ctx.fillStyle = corDaSkill(skillB); ctx.fillRect(x + 3, y + 9, 5, 5);
          pintarMatriz(ctx, SIMBOLO_SKILL[skillB] || [], { k: COR.contorno }, x + 3, y + 9);
        }
      }
    }
  }

  function desenharPorta() {
    const x = mapa.porta.coluna * TAMANHO_CASA, y = mapa.porta.linha * TAMANHO_CASA;
    // com pelo menos uma pista, dois anéis quadrados amarelos pulsam devagar (1,2 s) em volta da porta
    if (coletadas.length) {
      const fase = movimentoReduzido.matches ? 0 : (performance.now() % 1200) / 1200;
      const r = fase < 0.5 ? 0 : 1;
      ctx.fillStyle = COR.macaneta;
      [[r, 1], [r + 2, 0.5]].forEach(function (a) {
        ctx.globalAlpha = a[1];
        const d = a[0];
        ctx.fillRect(x - d, y - d, 16 + 2 * d, 1); ctx.fillRect(x - d, y + 15 + d, 16 + 2 * d, 1);
        ctx.fillRect(x - d, y - d, 1, 16 + 2 * d); ctx.fillRect(x + 15 + d, y - d, 1, 16 + 2 * d);
      });
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = COR.contorno;
    ctx.fillRect(x + 2, y + 1, 12, 15);
    ctx.fillStyle = COR.porta;
    ctx.fillRect(x + 3, y + 2, 10, 14);
    ctx.fillStyle = COR.portaEscura;
    ctx.fillRect(x + 5, y + 4, 2, 4);
    ctx.fillRect(x + 9, y + 4, 2, 4);
    ctx.fillRect(x + 5, y + 10, 2, 4);
    ctx.fillRect(x + 9, y + 10, 2, 4);
    ctx.fillStyle = COR.macaneta;
    ctx.fillRect(x + 11, y + 8, 1, 2);
  }

  const folhasColeta = {};
  function folhaColeta(categoria) {
    if (!folhasColeta[categoria]) {
      const folha = document.createElement("canvas");
      folha.width = folha.height = 16;
      const g = folha.getContext("2d");
      g.fillStyle = COR.contorno; g.fillRect(2, 1, 12, 14);
      g.fillStyle = COR.papel; g.fillRect(3, 2, 10, 12);
      g.fillStyle = COR.papelSombra; g.fillRect(11, 2, 2, 2);
      g.fillStyle = COR.placa; g.fillRect(3, 4, 9, 9);
      pintarIcone(g, CATEGORIAS[categoria].icone, 4, 5);
      folhasColeta[categoria] = folha;
    }
    return folhasColeta[categoria];
  }

  function anelQuadrado(x, y, raio, cor) {
    ctx.fillStyle = cor;
    ctx.fillRect(x - raio, y - raio, raio * 2 + 1, 1);
    ctx.fillRect(x - raio, y + raio, raio * 2 + 1, 1);
    ctx.fillRect(x - raio, y - raio, 1, raio * 2 + 1);
    ctx.fillRect(x + raio, y - raio, 1, raio * 2 + 1);
  }

  function desenharItens() {
    itens.concat(movimentoReduzido.matches ? [] : pistasPulando).forEach(function (item) {
      // pista que caiu da mochila: sai do bonequinho em arco e aterrissa na casa de origem
      const uVoo = item.voo ? Math.min(1, item.tempo / 0.55) : 1;
      const cxItem = item.voo ? item.voo.coluna + (item.coluna - item.voo.coluna) * uVoo : item.coluna;
      const clItem = item.voo ? item.voo.linha + (item.linha - item.voo.linha) * uVoo : item.linha;
      const arco = uVoo < 1 ? Math.round(Math.sin(uVoo * Math.PI) * 14) : 0;
      const x = Math.round(cxItem * TAMANHO_CASA);
      if (pistasPulando.indexOf(item) !== -1) {
        // Largura, altura e pulo em seis poses, sempre com recorte inteiro e sem suavização.
        const poses = [[18, 12, 0], [14, 18, 2], [14, 18, 4], [16, 16, 4], [18, 12, 1], [16, 16, 0]];
        const p = poses[Math.min(5, Math.floor(item.tempo / DURACAO_PULO_PISTA * 6))];
        const onda = Math.min(2, Math.floor(item.tempo / DURACAO_PULO_PISTA * 3));
        anelQuadrado(x + 8, item.linha * 16 + 8, [7, 11, 15][onda],
          onda === 1 ? COR.branco : COR_CATEGORIA[item.categoria]);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(folhaColeta(item.categoria), x + (16 - p[0]) / 2,
          item.linha * 16 + 16 - p[1] - p[2], p[0], p[1]);
        ctx.restore();
        return;
      }
      const flutua = movimentoReduzido.matches ? 0 : Math.round(Math.sin(item.tempo * 4) * 1);
      const y = Math.round(clItem * TAMANHO_CASA) + flutua - arco;
      // brilho piscando em volta da folhinha
      if (movimentoReduzido.matches || Math.floor(item.tempo * 3) % 2 === 0) {
        ctx.fillStyle = COR.estrela;
        ctx.fillRect(x + 1, y + 2, 1, 1);
        ctx.fillRect(x + 14, y + 12, 1, 1);
        ctx.fillRect(x + 13, y + 1, 1, 1);
      }
      // cartucho de skill (arte da Fase 5), quando existir
      const arte5 = window.ARTE_FASE5;
      if (item.pista.skill && arte5 && arte5.cartuchos && arte5.cartuchos[item.pista.skill]) {
        pintarMatriz(ctx, arte5.cartuchos[item.pista.skill], arte5.cores, x, y);
        return;
      }
      // folhinha de papel com o cantinho dobrado e o ícone da categoria
      ctx.fillStyle = COR.contorno;
      ctx.fillRect(x + 2, y + 1, 12, 14);
      ctx.fillStyle = COR.papel;
      ctx.fillRect(x + 3, y + 2, 10, 12);
      ctx.fillStyle = COR.papelSombra;
      ctx.fillRect(x + 11, y + 2, 2, 2);
      ctx.fillStyle = COR.placa;
      ctx.fillRect(x + 3, y + 4, 9, 9);
      pintarIcone(ctx, CATEGORIAS[item.categoria].icone, x + 4, y + 5);
    });
  }

  // Casas que a bomba atual vai pegar fogo (para a carinha de susto).
  function cruzDaBomba() {
    if (!bomba) return [];
    const casas = [{ coluna: bomba.coluna, linha: bomba.linha }];
    Object.keys(DIRECOES).forEach(function (nome) {
      const d = DIRECOES[nome];
      for (let passo = 1; passo <= ALCANCE_FOGO; passo++) {
        const c = bomba.coluna + d.dc * passo, l = bomba.linha + d.dl * passo;
        const casa = mapa.grade[l] && mapa.grade[l][c];
        if (!casa || casa !== "chao") break;
        casas.push({ coluna: c, linha: l });
      }
    });
    return casas;
  }

  function emPerigo() {
    if (!bomba || bomba.tempo < 0.25) return false;
    const casa = casaDoJogador();
    return cruzDaBomba().some(function (f) { return f.coluna === casa.coluna && f.linha === casa.linha; });
  }

  function pintarMatriz(g, linhas, cores, x, y) {
    for (let l = 0; l < linhas.length; l++) {
      for (let c = 0; c < linhas[l].length; c++) {
        const cor = cores[linhas[l][c]];
        if (!cor) continue;
        g.fillStyle = cor;
        g.fillRect(x + c, y + l, 1, 1);
      }
    }
  }

  function px(x, y, cor) {
    ctx.fillStyle = cor;
    ctx.fillRect(x, y, 1, 1);
  }

  // Fase 6: a Bia como personagem do mapa (o mesmo retrato 16x16) e o parado, sempre visível.
  function desenharBiaSprite(x, y, passo) {
    const corpo = window.BIA_CORPO;
    if (corpo && corpo.quadros) { pintarMatriz(ctx, corpo.quadros[passo || "parado"], corpo.paleta, x, y); return; }
    const bia = window.BIA;
    if (bia && bia.expressoes) pintarMatriz(ctx, bia.expressoes.normal, bia.paleta, x, y);
    else { ctx.fillStyle = "#ffd23f"; ctx.fillRect(x + 3, y + 3, 10, 11); }
  }

  // setinha amarela sobre quem está jogando
  function marcadorAtivo(x, y) {
    if (!missao || !missao.dupla) return;
    ctx.fillStyle = COR.estrela;
    ctx.fillRect(x + 6, y - 3, 4, 1); ctx.fillRect(x + 7, y - 2, 2, 1);
  }

  function desenharOutro() {
    if (!outro) return;
    const x = outro.coluna * TAMANHO_CASA, y = outro.linha * TAMANHO_CASA;
    ctx.fillStyle = COR.sombra;
    ctx.fillRect(x + 4, y + 14, 8, 2);
    if (outro.quem === "bia") desenharBiaSprite(x, y);
    else pintarMatriz(ctx, SPRITE.passoA, COR_SPRITE, x, y);
  }

  function desenharJogador() {
    // Posição suave entre a casa de saída e a de chegada (só visual).
    const p = jogador.progresso;
    const cx = jogador.deColuna + (jogador.coluna - jogador.deColuna) * p;
    const cl = jogador.deLinha + (jogador.linha - jogador.deLinha) * p;
    const x = Math.round(cx * TAMANHO_CASA);
    // pulinho ao andar
    const pulo = !movimentoReduzido.matches && estaAndando() ? Math.round(Math.sin(p * Math.PI) * 1.5) : 0;
    const y = Math.round(cl * TAMANHO_CASA) - pulo;
    posicionarBalao(cx, cl);

    // sombrinha em degraus no chão (não sobe junto no pulinho)
    const chaoY = Math.round(cl * TAMANHO_CASA) + 14;
    ctx.fillStyle = COR.sombra;
    ctx.fillRect(x + 4, chaoY, 8, 2);
    ctx.fillRect(x + 3, chaoY + 1, 10, 1);

    if (jogador.quem === "bia") { desenharBiaSprite(x, y, !movimentoReduzido.matches && estaAndando() ? (p >= 0.5 ? "passoB" : "passoA") : "parado"); marcadorAtivo(x, y); return; }
    // corpo: alterna os pezinhos enquanto anda
    const quadro = !movimentoReduzido.matches && estaAndando() && p >= 0.5 ? SPRITE.passoB : SPRITE.passoA;
    pintarMatriz(ctx, quadro, COR_SPRITE, x, y);

    // lampadinha da antena pisca quando ele está feliz
    if (jogador.feliz > 0 && (movimentoReduzido.matches || Math.floor(jogador.feliz * 10) % 2 === 0)) {
      px(x + 7, y + 2, COR.branco);
      px(x + 8, y + 2, COR.branco);
    }

    // ---------- expressões (olhos por cima do corpo) ----------
    if (jogador.tonto > 0) {
      // olhos em "x" e estrelinhas girando em volta da cabeça
      [4, 9].forEach(function (ex) {
        px(x + ex, y + 7, COR.preto); px(x + ex + 2, y + 7, COR.preto);
        px(x + ex + 1, y + 8, COR.preto);
        px(x + ex, y + 9, COR.preto); px(x + ex + 2, y + 9, COR.preto);
      });
      const giro = movimentoReduzido.matches ? 0 : performance.now() / 1000 * 7;
      ctx.fillStyle = COR.estrela;
      for (let i = 0; i < 3; i++) {
        const a = giro + i * (Math.PI * 2 / 3);
        const sx = Math.round(x + 8 + Math.cos(a) * 7);
        const sy = Math.round(y + 3 + Math.sin(a) * 2);
        ctx.fillRect(sx, sy - 1, 1, 3);
        ctx.fillRect(sx - 1, sy, 3, 1);
      }
      return;
    }

    if (jogador.feliz > 0) {
      // olhinhos em "^ ^" e bochechas rosadas
      [4, 9].forEach(function (ex) {
        px(x + ex, y + 9, COR.preto);
        px(x + ex + 1, y + 8, COR.preto);
        px(x + ex + 2, y + 9, COR.preto);
      });
      px(x + 3, y + 10, COR.bochecha); px(x + 4, y + 11, COR.bochecha);
      px(x + 12, y + 10, COR.bochecha); px(x + 11, y + 11, COR.bochecha);
      px(x + 7, y + 11, COR.preto); px(x + 8, y + 11, COR.preto); // sorrisinho
      return;
    }

    const d = DIRECOES[jogador.olhando];
    const ox = d.dc, oy = d.dl;

    // susto aparece mesmo de costas: ele se vira para a bomba de olho arregalado
    if (emPerigo()) {
      // susto: olhos arregalados, pupila pequenininha e boca em "o"
      [4, 9].forEach(function (ex) {
        ctx.fillStyle = COR.branco;
        ctx.fillRect(x + ex, y + 6, 3, 4);
        px(x + ex + 1, y + 7, COR.preto);
        px(x + ex + 1, y + 8, COR.preto);
      });
      px(x + 7, y + 12, COR.preto); px(x + 8, y + 12, COR.preto);
      return;
    }

    if (jogador.olhando === "cima") return; // de costas: sem rosto

    // normal: olhões pretos com brilhinho, virados para onde ele vai
    [4, 9].forEach(function (ex) {
      ctx.fillStyle = COR.preto;
      ctx.fillRect(x + ex + ox, y + 7 + oy, 3, 4);
      px(x + ex + ox, y + 7 + oy, COR.branco);     // brilhinho
      px(x + ex + ox, y + 8 + oy, COR.branco);
    });
  }

  function desenharBomba() {
    if (!bomba) return;
    const x = bomba.coluna * TAMANHO_CASA, y = bomba.linha * TAMANHO_CASA;
    // pisca cada vez mais rápido perto de explodir
    const urgente = bomba.tempo >= TEMPO_BOMBA * 0.6;
    const velocidade = urgente ? 14 : 6;
    const pisca = !movimentoReduzido.matches && Math.floor(bomba.tempo * velocidade) % 2 === 1;
    const alerta = urgente || pisca;
    const pulso = pisca ? 1 : 0;

    ctx.fillStyle = COR.contorno;
    ctx.fillRect(x + 4 - pulso, y + 4 - pulso, 8 + pulso * 2, 11 + pulso);
    ctx.fillRect(x + 3 - pulso, y + 5 - pulso, 10 + pulso * 2, 9 + pulso);
    ctx.fillRect(x + 2 - pulso, y + 6 - pulso, 12 + pulso * 2, 7 + pulso);
    ctx.fillStyle = alerta ? COR.bombaAlerta : COR.bomba;
    ctx.fillRect(x + 5 - pulso, y + 5 - pulso, 6 + pulso * 2, 9 + pulso);
    ctx.fillRect(x + 4 - pulso, y + 6 - pulso, 8 + pulso * 2, 7 + pulso);
    ctx.fillRect(x + 3 - pulso, y + 7 - pulso, 10 + pulso * 2, 5 + pulso);
    ctx.fillStyle = COR.branco;
    ctx.fillRect(x + 5 - pulso, y + 7 - pulso, 2, 2);
    // pavio e faísca
    ctx.fillStyle = COR.pavio;
    ctx.fillRect(x + 9, y + (urgente ? 3 : 2), 1, urgente ? 2 : 3);
    if (!urgente) ctx.fillRect(x + 10, y + 1, 1, 2);
    ctx.fillStyle = movimentoReduzido.matches ? COR.fogoMeio : Math.floor(bomba.tempo * 20) % 2 ? COR.fogoMeio : COR.branco;
    ctx.fillRect(x + (urgente ? 9 : 11), y + (urgente ? 2 : 0), 2, 2);
  }

  function desenharFogo() {
    if (!fogo) return;
    // o fogo encolhe no final
    const resto = 1 - fogo.tempo / DURACAO_FOGO;
    const encolhe = !movimentoReduzido.matches && resto < 0.35 ? 2 : 0;
    fogo.casas.forEach(function (f) {
      const x = f.coluna * TAMANHO_CASA, y = f.linha * TAMANHO_CASA;
      // Borda clara chapada, dentro das mesmas casas alcançadas pela explosão.
      ctx.fillStyle = COR.papel;
      if (f.tipo === "centro") {
        ctx.fillRect(x + encolhe, y + encolhe, 16 - encolhe * 2, 16 - encolhe * 2);
      } else if (f.tipo === "horizontal") {
        ctx.fillRect(x, y + 2 + encolhe, 16, 12 - encolhe * 2);
      } else {
        ctx.fillRect(x + 2 + encolhe, y, 12 - encolhe * 2, 16);
      }
      if (f.tipo === "centro") {
        ctx.fillStyle = COR.fogoFora;
        ctx.fillRect(x + 1 + encolhe, y + 1 + encolhe, 14 - encolhe * 2, 14 - encolhe * 2);
        ctx.fillStyle = COR.fogoMeio;
        ctx.fillRect(x + 4 + encolhe, y + 4 + encolhe, 8 - encolhe * 2, 8 - encolhe * 2);
        ctx.fillStyle = COR.branco;
        ctx.fillRect(x + 6, y + 6, 4, 4);
      } else if (f.tipo === "horizontal") {
        ctx.fillStyle = COR.fogoFora;
        ctx.fillRect(x, y + 3 + encolhe, 16, 10 - encolhe * 2);
        ctx.fillStyle = COR.fogoMeio;
        ctx.fillRect(x, y + 6 + encolhe / 2, 16, 4 - encolhe);
      } else {
        ctx.fillStyle = COR.fogoFora;
        ctx.fillRect(x + 3 + encolhe, y, 10 - encolhe * 2, 16);
        ctx.fillStyle = COR.fogoMeio;
        ctx.fillRect(x + 6 + encolhe / 2, y, 4 - encolhe, 16);
      }
    });
  }

  function desenharCacos() {
    if (movimentoReduzido.matches) return;
    cacos.forEach(function (k) {
      const x = k.coluna * TAMANHO_CASA, y = k.linha * TAMANHO_CASA;
      // Nuvem em três quadros: compacta, aberta e dispersa; três tufos por bloco.
      const quadro = Math.min(2, Math.floor(k.tempo / DURACAO_CACOS * 3));
      for (let i = 0; i < 3; i++) {
        const tamanho = [6, 5, 3][quadro];
        const dx = x + 5 + (i - 1) * (3 + quadro * 3);
        const dy = y + 7 - quadro * 2 + i % 2 * 3;
        ctx.fillStyle = quadro === 0 ? COR.blocoLuz : COR.papelSombra;
        ctx.fillRect(dx + 1, dy, tamanho - 2, tamanho);
        ctx.fillRect(dx, dy + 1, tamanho, tamanho - 2);
      }
    });
  }

  function desenharParticulas() {
    if (movimentoReduzido.matches) return;
    particulas.forEach(function (p) {
      // Cacos caem, tocam o chão e dão um único quique curto; tudo em pixels inteiros.
      const t = p.tempo;
      let dy = p.vy * t + (p.tipo === "caco" ? 300 : p.tipo === "confete" ? 65 : 0) * t * t;
      if (p.tipo === "caco") {
        const queda = (Math.sqrt(p.vy * p.vy + 1200 * 6) - p.vy) / 600;
        if (t >= queda) {
          const quique = t - queda;
          dy = Math.min(6, 6 - 44 * quique + 300 * quique * quique);
        }
      }
      const x = Math.round(p.x + p.vx * t), y = Math.round(p.y + dy);
      ctx.fillStyle = p.cor;
      if (p.tipo === "estrela") {
        // Quatro pontas: centro 3 × 3 e braços de um pixel, sem rotação suave.
        ctx.fillRect(x - 1, y - 1, 3, 3);
        ctx.fillRect(x, y - 3, 1, 7);
        ctx.fillRect(x - 3, y, 7, 1);
      } else {
        const altura = p.tipo === "confete" && Math.floor(t * 15) % 2 ? 1 : p.tamanho;
        ctx.fillRect(x, y, p.tamanho, altura);
      }
    });
    ctx.globalAlpha = 1;
  }

  function desenhar() {
    ctx.fillStyle = COR.fundo;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    if (tremida && !movimentoReduzido.matches) {
      const passos = [[1, 0], [-1, 1], [0, -1], [1, 1], [-1, 0], [0, 1]];
      const d = passos[Math.floor(tremida.tempo * 40) % passos.length];
      ctx.translate(d[0] * tremida.forca, d[1] * tremida.forca);
    }
    // ordem: chão de tudo, sombras, paredes e blocos por cima, vinheta, depois objetos e o bonequinho
    for (let l = 0; l < LINHAS; l++) {
      for (let c = 0; c < COLUNAS; c++) desenharChao(c, l);
    }
    desenharSombras();
    for (let l = 0; l < LINHAS; l++) {
      for (let c = 0; c < COLUNAS; c++) {
        const tipo = mapa.grade[l][c];
        if (tipo === "parede") desenharParede(c, l);
        else if (tipo === "bloco") desenharBloco(c, l);
      }
    }
    desenharVinheta();
    desenharPorta();
    desenharItens();
    desenharBomba();
    desenharCacos();
    desenharFogo();
    desenharInimigo();
    desenharGuloso();
    desenharOutro();
    desenharJogador();
    desenharParticulas();
    // O flash fica sobre a casa afetada e é consumido uma única vez por desenho.
    ctx.fillStyle = COR.branco;
    flashes.forEach(function (f) { ctx.fillRect(f.x + 1, f.y + 1, 14, 14); f.quadros--; });
    flashes = flashes.filter(function (f) { return f.quadros > 0; });
    desenharTextosPistas();
    ctx.restore();
  }

  function desenharTextosPistas() {
    textosPistas.forEach(function (t) {
      const fonte = window.FONTE_PIXEL;
      ctx.save();
      ctx.font = "8px monospace";
      ctx.textBaseline = "top";
      const largura = fonte ? fonte.largura(t.texto, 1) : Math.ceil(ctx.measureText(t.texto).width);
      const x = Math.max(2, Math.min(canvas.width - largura - 2, Math.round(t.x - largura / 2)));
      const sobe = movimentoReduzido.matches ? 0 : Math.floor(t.tempo / DURACAO_TEXTO_PISTA * 4) * 2;
      const y = Math.max(2, Math.min(canvas.height - 10, t.y - 10 - sobe));
      ctx.fillStyle = COR.contorno;
      ctx.fillRect(x - 1, y, largura + 2, 9);
      if (fonte) fonte.desenhar(ctx, t.texto, x, y, COR.branco, 1);
      else { ctx.fillStyle = COR.branco; ctx.fillText(t.texto, x, y); }
      ctx.restore();
    });
  }

  // ---------- Escala da tela ----------
  // Passos de 0,05 aproveitam o espaço sem saltar um tamanho inteiro ao mudar o topo.
  let escalaAtual = 1;
  // No site, o mapa pode estar DENTRO da tela do console (.visor): aí o console decide o
  // tamanho e só medimos a escala. Fora dele, usa o espaço do palco (o .palco-grande, se houver).
  function ajustarEscala() {
    if (canvas.closest(".visor")) {
      canvas.style.width = "";
      canvas.style.height = "";
      escalaAtual = canvas.clientWidth / canvas.width || 1;
      return;
    }
    const palco = canvas.closest(".palco-grande") || el.palco;
    const larguraMax = palco.clientWidth - 14;
    if (larguraMax <= 0) return; // o palco ainda está escondido durante a entrada
    const topoJogo = document.querySelector(".barra-jogo, .topo");
    const rodapeJogo = document.querySelector(".rodape-jogo, .ajuda");
    const ocupado = (topoJogo ? topoJogo.getBoundingClientRect().bottom + window.scrollY : 140) + 6 + (rodapeJogo ? rodapeJogo.offsetHeight : 60) + 8;
    const alturaMax = window.innerHeight - ocupado;
    let escala = Math.max(1, Math.floor(Math.min(larguraMax / canvas.width, alturaMax / canvas.height) * 20) / 20);
    // Celular: o mapa preenche a largura (escala fracionada) em vez de ficar preso em 1x.
    if (window.innerWidth <= 700) {
      escala = Math.max(1, Math.floor(Math.min((palco.clientWidth - 4) / canvas.width, (window.innerHeight - 340) / canvas.height) * 20) / 20);
    }
    // Celular deitado: o mapa usa a altura toda que sobra (D-pad e A/B ficam nas laterais).
    if (window.innerHeight <= 500 && window.innerWidth > window.innerHeight) {
      const baseTopo = topoJogo ? topoJogo.getBoundingClientRect().bottom : 44;
      escala = Math.max(1, Math.floor(((window.innerHeight - baseTopo - 10) / canvas.height) * 20) / 20);
    }
    escalaAtual = escala;
    const largura = canvas.width * escala + "px", altura = canvas.height * escala + "px";
    if (canvas.style.width !== largura) canvas.style.width = largura;
    if (canvas.style.height !== altura) canvas.style.height = altura;
  }

  let escalaAgendada = false;
  function agendarEscala() {
    if (escalaAgendada) return;
    escalaAgendada = true;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        escalaAgendada = false;
        ajustarEscala();
      });
    });
  }
  window.addEventListener("resize", agendarEscala);
  const partesDoLayout = document.querySelectorAll(".barra-jogo, .topo, .painel, .rodape-jogo, .ajuda");
  if (typeof ResizeObserver !== "undefined") {
    const tamanhos = new ResizeObserver(agendarEscala);
    partesDoLayout.forEach(function (parte) { tamanhos.observe(parte); });
    document.querySelectorAll(".palco, .palco-grande").forEach(function (palco) { tamanhos.observe(palco); });
  }
  if (typeof MutationObserver !== "undefined") {
    const conteudos = new MutationObserver(agendarEscala);
    partesDoLayout.forEach(function (parte) { conteudos.observe(parte, { childList: true, subtree: true, characterData: true }); });
    conteudos.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }
  if (document.fonts) {
    document.fonts.ready.then(agendarEscala);
    document.fonts.addEventListener("loadingdone", agendarEscala);
  }

  // ---------- Mascote para a abertura do site ----------
  // Desenha o bonequinho (16x16) num canvas qualquer, parado e de frente.
  // expressao: "normal" ou "feliz"; lampada: true acende a lampadinha da antena.
  window.desenharMascote = function (g, x, y, expressao, lampada) {
    function p(px2, py2, cor) { g.fillStyle = cor; g.fillRect(x + px2, y + py2, 1, 1); }
    pintarMatriz(g, SPRITE.passoA, COR_SPRITE, x, y);
    if (lampada) { p(7, 2, COR.branco); p(8, 2, COR.branco); }
    if (expressao === "feliz") {
      [4, 9].forEach(function (ex) { p(ex, 9, COR.preto); p(ex + 1, 8, COR.preto); p(ex + 2, 9, COR.preto); });
      p(3, 10, COR.bochecha); p(4, 11, COR.bochecha); p(12, 10, COR.bochecha); p(11, 11, COR.bochecha);
      p(7, 11, COR.preto); p(8, 11, COR.preto);
      return;
    }
    [4, 9].forEach(function (ex) {
      g.fillStyle = COR.preto;
      g.fillRect(x + ex, y + 7, 3, 4);
      p(ex, 7, COR.branco);
      p(ex, 8, COR.branco);
    });
  };

  // ---------- Depuração ----------
  // Só para testes automáticos: permite olhar o estado e avançar o tempo sem esperar a tela.
  window.depuracaoJogo = {
    estado: function () {
      return {
        jogador: { coluna: jogador.coluna, linha: jogador.linha, tonto: jogador.tonto },
        bomba: bomba && { coluna: bomba.coluna, linha: bomba.linha },
        fogo: fogo && fogo.casas.map(function (f) { return [f.coluna, f.linha]; }),
        itens: itens.map(function (i) { return [i.coluna, i.linha, i.categoria]; }),
        coletadas: coletadas.map(function (p) { return p.categoria + ": " + p.pista.texto; }),
        buscasRestantes: buscasRestantes(),
        estado: estado,
        missao: fase.sequencia[indiceMissao],
        janela: el.janelaConteudo.dataset.tela,
        respostasTortas: respostasTortas,
        inimigo: inimigo && { coluna: inimigo.coluna, linha: inimigo.linha, tonto: inimigo.tonto, cooldown: inimigo.cooldown },
        esquecidas: esquecidas,
        reviravolta: reviravoltaFeita,
        quem: jogador.quem,
        infos: missao.infos,
        guloso: guloso && { coluna: guloso.coluna, linha: guloso.linha, cheio: guloso.cheio, tonto: guloso.tonto },
        casa: function (c, l) { return mapa.grade[l][c]; },
      };
    },
    posicionar: function (coluna, linha) {
      jogador.coluna = jogador.deColuna = coluna;
      jogador.linha = jogador.deLinha = linha;
      jogador.progresso = 1;
    },
    avancar: function (segundos) {
      for (let t = 0; t < segundos; t += 1 / 60) atualizar(1 / 60);
    },
  };

  // ---------- Início ----------
  // Título "Pensamentos" vira um símbolo: o Cuca com o balãozinho de pensamento saindo da cabeça.
  (function montarIconePensamentos() {
    const titulo = document.querySelector(".titulo-pensamentos h2");
    if (!titulo || !window.desenharMascote) return;
    const c = document.createElement("canvas");
    c.width = c.height = 16; c.className = "cuca-pensando";
    window.desenharMascote(c.getContext("2d"), 0, 0, "normal", false);
    const nuvem = document.createElement("span");
    nuvem.className = "nuvem-icone";
    nuvem.innerHTML = '<svg viewBox="0 0 14 11" width="28" height="22" shape-rendering="crispEdges" aria-hidden="true"><g fill="#f4f4f4"><rect x="4" y="1" width="3" height="1"/><rect x="8" y="1" width="2" height="1"/><rect x="3" y="2" width="8" height="1"/><rect x="2" y="3" width="10" height="3"/><rect x="3" y="6" width="8" height="1"/><rect x="2" y="8" width="1" height="1"/><rect x="0" y="9" width="1" height="1"/></g><g fill="#102335"><rect class="p1" x="4" y="4" width="1" height="1"/><rect class="p2" x="6" y="4" width="1" height="1"/><rect class="p3" x="8" y="4" width="1" height="1"/></g></svg>';
    titulo.textContent = "";
    const oculto = document.createElement("span");
    oculto.className = "rotulo-oculto"; oculto.textContent = "Pensamentos";
    titulo.title = "Pensamentos: o passo a passo do bonequinho, como uma IA faria (simulação simplificada)";
    titulo.appendChild(oculto); titulo.appendChild(c); titulo.appendChild(nuvem);
  })();
  atualizarBotaoSom();
  atualizarBotaoMusica();
  // Atalho para testar: ...index.html?fase=2 (ou ?fase=2&missao=2) abre direto na fase/missão pedida.
  const pedido = new URLSearchParams(location.search);
  if (pedido.get("novo")) { try { localStorage.removeItem(CHAVE_SAVE); } catch (e) {} }
  const temProgresso = !pedido.has("fase") && Object.keys(lerProgresso().fases).length > 0;
  const nomePedido = pedido.has("fase") ? "fase" + pedido.get("fase") : faseParaContinuar();
  nomeFaseAtual = FASES[nomePedido] ? nomePedido : "fase1";
  fase = FASES[nomeFaseAtual];
  carregarMissaoDaFase(Math.max(0, Math.min(fase.sequencia.length - 1, (parseInt(pedido.get("missao"), 10) || 1) - 1)));
  if (temProgresso) mostrarInicio();
  ajustarEscala();
  desenhar(); // primeiro quadro, para o mergulho já mostrar o mapa

  // ---------- Loop do jogo ----------
  let ultimoTempo = null;
  function quadro(agora) {
    if (ultimoTempo === null) ultimoTempo = agora;
    // limita o salto de tempo (ex.: quando a aba volta do segundo plano)
    const dt = Math.min(0.05, (agora - ultimoTempo) / 1000);
    ultimoTempo = agora;
    if (jogoAtivo() && !document.hidden) {
      atualizar(dt);
      desenhar();
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
})();
