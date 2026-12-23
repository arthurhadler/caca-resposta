// Caça-Resposta: dados das fases (missões, mapas, pistas e textos).
// Cada missão é só dados: para criar uma missão nova, basta copiar uma e mudar o texto.
//
// Letras do mapa:
//   #  parede fixa        .  chão        J  início do jogador        S  porta de saída
//   B  bloco comum (entulho, sem nada dentro)
//   Letras de rótulo (blocos que guardam informação): ver CATEGORIAS abaixo.
// As pistas de cada rótulo são entregues na ordem de leitura do mapa
// (linha por linha, da esquerda para a direita).
//
// Tipos de missão:
//   "treino" → ensina os controles, com dicas na tela
//   "vaga"   → pedido vago: nenhuma pista responde de verdade; depois vem "perguntar de volta"
//   "clara"  → pedido claro: as pistas com serve: true respondem ao pedido

window.CATEGORIAS = {
  H: { nome: "Horários",   icone: "relogio" },
  E: { nome: "Endereço",   icone: "alfinete" },
  P: { nome: "Produtos",   icone: "pao" },
  $: { nome: "Preços",     icone: "cifrao" },
  F: { nome: "Fotos",      icone: "camera" },
  A: { nome: "Avaliações", icone: "estrela" },
  L: { nome: "História",   icone: "livro" },
  W: { nome: "Internet", icone: "globo", trancado: true, ferramenta: "lupa" },
  C: { nome: "Contas", icone: "calculadora", trancado: true, ferramenta: "calculadora" },
  N: { nome: "Nota", icone: "nota", oculta: true },   // nota resumida (Fase 4): nunca aparece no mapa
  K: { nome: "Skill", icone: "livro", oculta: true }, // cartucho de skill (Fase 5): item do chão, nunca bloco
  M: { nome: "Playlist", icone: "nota", fase: "fase5" },
  Q: { nome: "Só a Bia sabe", icone: "coracao", fase: "fase6", soBia: true },   // Fase 6: só a Bia abre
};

// Ferramentas são escolhas disponíveis no menu, nunca objetos do mapa.
window.FERRAMENTAS = [
  // A Memória vem primeiro de propósito: é de graça e tenta quem age por instinto (pista velha).
  { id: "memoria", nome: "Memória", descricao: "já lembro desse museu; responder sem gastar busca", icone: "memoria" },
  { id: "lupa", nome: "Lupa", descricao: "gastar uma busca para conferir o preço de hoje no site", icone: "lupa" },
  { id: "calculadora", nome: "Calculadora", descricao: "fazer uma conta", icone: "calculadora" },
];

window.FASES = {
  fase1: {
    titulo: "Fase 1: Pede direito",
    quemPede: "Bia",
    // Ordem das missões da fase.
    sequencia: ["treino", "vagaPadaria", "claraHorario"],

    // Reações de quem pediu, conforme a resposta montada na porta.
    // {extra} vira o nome do rótulo da pista que não tinha nada a ver.
    reacoes: {
      certa:    { fala: "Perfeito, era isso que eu queria saber! Valeu!",
                  licao: "A resposta foi feita só com as pistas que respondem ao pedido." },
      sobrando: { fala: "Tá... mas por que você me falou de {extra}? Eu nem perguntei isso.",
                  licao: "Informação que não responde ao pedido só atrapalha a resposta." },
      faltando: { fala: "Ok, mas ficou faltando um pedaço da resposta.",
                  licao: "Uma resposta boa cobre tudo o que o pedido quer saber." },
      errada:   { fala: "Hã? Não foi isso que eu perguntei!",
                  licao: "Achar coisas não basta: tem que achar o que foi pedido." },
      chute:    { fala: "Peraí... você inventou isso?! Vai procurar direito!",
                  licao: "Responder sem pistas é chutar. É assim que uma IA \"inventa\" respostas: quando não procura, ela completa com algo que só parece certo." },
      vaga:     { fala: "Ah... legal. Mas não era bem isso que eu queria saber.",
                  licao: "Com um pedido vago, a IA tem que adivinhar o que a pessoa quer. E adivinhar costuma dar errado." },
      treino:   { fala: "Isso! Você pegou o jeito.",
                  licao: "Procurar, achar a pista e entregar: é assim em todas as missões." },
    },

    // Entre a missão vaga e a clara: o bonequinho pergunta de volta.
    perguntarDeVolta: {
      explicacao: "O pedido \"Me fala da padaria\" estava vago demais. Em vez de adivinhar de novo, o bonequinho pode perguntar de volta. O que ele pergunta?",
      opcoes: [
        { pergunta: "Você gosta de pão?",
          resposta: "Amo! Mas... o que isso tem a ver com o meu pedido?",
          boa: false },
        { pergunta: "O que você quer saber da padaria: horário, endereço ou produtos?",
          resposta: "Ah, desculpa! Eu quero saber o horário de domingo. Quero passar lá amanhã cedo.",
          boa: true },
        { pergunta: "Pode repetir?",
          resposta: "Me fala da padaria. (Repetir o pedido vago não ajudou em nada, né?)",
          boa: false },
      ],
      licao: "Perguntar de volta também é inteligência: quando o pedido é vago, uma boa pergunta economiza buscas e evita resposta errada.",
    },

    // Cartão de aprendizado da tela final (3 a 4 linhas) e o "Quero saber mais".
    cartao: [
      "Pedido claro = menos buscas e resposta certa de primeira.",
      "Com pedido vago, a IA precisa adivinhar, e costuma errar.",
      "O melhor é pedir direito ou, na dúvida, perguntar de volta.",
    ],
    saibaMais: "Na IA de verdade, o pedido se chama \"prompt\". Quanto mais ele diz o quê, quando e para quê, menos a IA precisa adivinhar. Bons assistentes de IA também fazem perguntas de esclarecimento quando o pedido é ambíguo, em vez de chutar uma resposta.",

    missoes: {
      // ---------- Treino: ensina andar, bomba, pista e porta ----------
      treino: {
        tipo: "treino",
        rotulo: "Treino",
        pedido: "Treino: quebre o bloco com plaquinha, pegue a pista e leve até a porta.",
        entendi: "Treino! Primeiro aprender os controles, depois a Bia chega com o pedido dela.",
        entendiCurto: "Primeiro, aprender os controles!",
        buscas: 3,
        precisa: 1,
        respostaCerta: "A pista do treino foi entregue.",
        chute: "Sem pista? Vou entregar... um pão imaginário!",
        mapa: [
          "#############",
          "#J..H..S....#",
          "#.#.#.#.#.#.#",
          "#...........#",
          "#.#.#.#.#.#.#",
          "#...........#",
          "#.#.#.#.#.#.#",
          "#...........#",
          "#.#.#.#.#.#.#",
          "#...........#",
          "#############",
        ],
        pistas: {
          H: [{ texto: "Pista de treino: você achou!", serve: true }],
        },
      },

      // ---------- Missão 1: pedido vago ----------
      // Nenhuma pista responde de verdade: com "Me fala da padaria", não dá para saber o que a Bia quer.
      vagaPadaria: {
        tipo: "vaga",
        rotulo: "Missão 1 de 2",
        pedido: "Me fala da padaria.",
        entendi: "Entendi o pedido... mais ou menos. \"Me fala da padaria\" pode ser tanta coisa! Horário? Preço? Endereço? Vou ter que olhar vários blocos.",
        entendiCurto: "Padaria... mas o quê da padaria?",
        buscas: 10,
        // Sem saber o que importa, a IA tenta falar de tudo um pouco: precisa de mais pistas.
        precisa: 4,
        textoEscolha: "Com um pedido vago, eu tento falar de tudo um pouco. Escolha 4 pistas para a resposta:",
        chute: "Hmm... a padaria é... legal? Tem pão? Acho que tem pão.",
        mapa: [
          "#############",
          "#J..A.B..F.S#",
          "#.#$#.#B#.#.#",
          "#.B..L..P.B.#",
          "#.#B#.#.#A#.#",
          "#E..B.F...B.#",
          "#.#.#H#B#.#$#",
          "#.P..B..L.B.#",
          "#B#.#.#A#.#.#",
          "#..B.E..B.H.#",
          "#############",
        ],
        pistas: {
          A: [
            { texto: "Nota 4,8. \"O sonho de creme é o melhor da cidade!\"" },
            { texto: "\"Atendimento rápido, mas a fila é grande no sábado.\"" },
            { texto: "\"O café é fraco, mas o pão de queijo compensa.\"" },
          ],
          F: [
            { texto: "Foto da fachada: portas azuis e um toldo listrado." },
            { texto: "Foto da vitrine, cheia de sonhos." },
          ],
          $: [
            { texto: "Pão francês: R$ 1,00 a unidade." },
            { texto: "Bolo de fubá inteiro: R$ 25." },
          ],
          L: [
            { texto: "Fundada em 1985 pelo Zé e pela dona Cida." },
            { texto: "O Zé aprendeu a fazer pão com a avó." },
          ],
          P: [
            { texto: "Tem pão francês, sonho, broa e bolo de fubá." },
            { texto: "Encomenda de bolo: só com 2 dias de antecedência." },
          ],
          E: [
            { texto: "Rua das Flores, 120, no Centro." },
            { texto: "Fica ao lado da farmácia." },
          ],
          H: [
            { texto: "Segunda a sábado: das 6h às 20h." },
            { texto: "Feriados: horário especial." },
          ],
        },
      },

      // ---------- Missão 2: pedido claro ----------
      claraHorario: {
        tipo: "clara",
        rotulo: "Missão 2 de 2",
        pedido: "Qual o horário da padaria do Zé no domingo?",
        // primeiro passo do painel Pensamentos: como a IA entendeu o pedido
        entendi: "Entendi o pedido: querem saber a que horas a padaria abre e fecha no domingo. Blocos de Horários devem ter isso.",
        entendiCurto: "Horário de domingo: procurar Horários!",
        buscas: 10,
        precisa: 2,               // quantas pistas a resposta precisa ter
        respostaCerta: "No domingo, a padaria do Zé abre às 7h e fecha ao meio-dia.",
        chute: "Hmm... deve abrir às 3 da manhã? Ou às 10? Sei lá, vou dizer 3 da manhã!",
        // estrelas pelas buscas usadas nesta missão (cada resposta torta tira 1 estrela)
        estrelas: { tres: 5, duas: 7 },
        mapa: [
          "#############",
          "#J..B.F..B.S#",
          "#.#.#B#.#.#.#",
          "#..$..B.A...#",
          "#B#.#.#B#.#.#",
          "#..B.H...P..#",
          "#.#B#.#B#.#B#",
          "#E..B..B.H..#",
          "#.#.#B#.#.#.#",
          "#..P..B..B.L#",
          "#############",
        ],
        // serve: true = a pista responde ao pedido
        pistas: {
          F: [{ texto: "Foto da fachada: portas azuis e um toldo listrado." }],
          $: [{ texto: "Pão francês: R$ 1,00 a unidade." }],
          A: [{ texto: "Nota 4,8. \"O sonho de creme é o melhor da cidade!\"" }],
          H: [
            { texto: "Domingo: abre às 7h.", serve: true },
            { texto: "Domingo: fecha ao meio-dia.", serve: true },
          ],
          P: [
            { texto: "Tem pão francês, sonho, broa e bolo de fubá." },
            { texto: "Encomenda de bolo: só com 2 dias de antecedência." },
          ],
          E: [{ texto: "Rua das Flores, 120, no Centro." }],
          L: [{ texto: "Fundada em 1985 pelo Zé e pela dona Cida." }],
        },
      },
    },
  },
};

window.FASES.fase2 = {
  titulo: "Fase 2: Ferramentas",
  quemPede: "Bia",
  sequencia: ["treinoFerramentas", "ingressos"],
  ferramentas: window.FERRAMENTAS,
  reacoes: {
    certa: { fala: "Perfeito! R$ 54 por 3 ingressos. Valeu!", licao: "A IA buscou o preço atual na Internet e usou a calculadora para a conta." },
    velha: { fala: "Esse valor está velho!", licao: "A memória pode estar desatualizada; busque o dado de hoje.", memoria: "Memória 2019: R$ 12", internet: "Internet hoje: R$ 18" },
    sobrando: { fala: "Mas eu só queria saber o custo dos 3 ingressos. Por que falar de {extra}?", licao: "Escolha os dados que respondem ao pedido, mesmo quando usa ferramentas." },
    faltando: { fala: "Ainda falta uma parte: o preço de hoje e a conta dos 3 ingressos.", licao: "Buscar o dado atual e fazer a conta são duas partes da resposta." },
    errada: { fala: "Isso não diz quanto custam os 3 ingressos!", licao: "A ferramenta precisa trazer uma pista que responda ao pedido." },
    chute: { fala: "Você inventou o preço? Melhor conferir no site do museu!", licao: "Sem dados atuais, o preço pode ser só um chute. Use a busca e depois a calculadora." },
    treino: { fala: "Isso! Você usou a Lupa e trouxe a pista.", licao: "Escolher a ferramenta certa abre caminhos que a memória sozinha não abre." },
  },
  cartao: [
    "A IA não sabe tudo de cabeça: a memória pode estar velha.",
    "Ferramentas (busca e calculadora) deixam a IA ir além do que ela sabe.",
    "Escolher a ferramenta certa para cada tarefa economiza buscas.",
  ],
  saibaMais: "Na IA de verdade, isso se chama uso de ferramentas (tool use): o modelo decide chamar uma busca na web ou uma calculadora e usa o resultado na resposta.",
  missoes: {
    treinoFerramentas: {
      tipo: "treino", rotulo: "Treino das ferramentas", treinoFerramentas: true,
      pedido: "Treino: fique de frente para o bloco da Internet, aperte Espaço e escolha a Lupa. Depois leve a pista até a porta.",
      entendi: "Vou experimentar uma ferramenta: a Lupa busca na Internet.",
      entendiCurto: "Internet? Vou usar a Lupa!",
      buscas: 4, precisa: 1,
      respostaCerta: "A pista da Internet foi entregue.",
      chute: "Sem buscar? Vou dizer que o museu fica na Lua!",
      mapa: [
        "#############",
        "#J..W..S....#",
        "#...........#",
        "#...........#",
        "#...........#",
        "#...........#",
        "#...........#",
        "#...........#",
        "#...........#",
        "#...........#",
        "#############",
      ],
      pistas: { W: [{ texto: "Ingresso hoje: R$ 18 (preço do site do museu).", serve: true }] },
      pistaVelha: { texto: "Ingresso: R$ 12 (era o preço quando eu aprendi isso, em 2019).", velha: true, serve: false },
    },
    ingressos: {
      tipo: "clara", rotulo: "Ingressos",
      pedido: "Quanto custa comprar 3 ingressos para o Museu da Lua?",
      entendi: "Eu lembro desse museu: o ingresso era R$ 12. Posso economizar uma busca... mas será que o preço continua igual? Preciso do valor e da conta dos 3 ingressos.",
      entendiCurto: "Eu lembro: R$ 12. Ainda vale?",
      buscas: 10, precisa: 2, estrelas: { tres: 4, duas: 6 },
      respostaCerta: "3 ingressos para o Museu da Lua custam R$ 54.",
      chute: "Acho que são R$ 3? Um real para cada lua imaginária!",
      // Rotas livres contornam todos os blocos. W e C custam só duas buscas.
      mapa: [
        "#############",
        "#J..W......S#",
        "#.#.#.#.#.#.#",
        "#.......C...#",
        "#.#.#.#.#.#.#",
        "#..H.....E..#",
        "#.#.#.#.#.#.#",
        "#....B......#",
        "#.#.#.#.#.#.#",
        "#A.......L..#",
        "#############",
      ],
      pistas: {
        W: [{ texto: "Ingresso hoje: R$ 18 (preço do site do museu).", serve: true }],
        C: [{ texto: "Conta: 3 × R$ 18 = R$ 54.", serve: true }],
        H: [{ texto: "Aberto de terça a domingo, das 9h às 17h", serve: false }],
        E: [{ texto: "Rua da Lua, 100", serve: false }],
        A: [{ texto: "Visitantes elogiam a sala das estrelas.", serve: false }],
        L: [{ texto: "O Museu da Lua começou com uma coleção de telescópios.", serve: false }],
      },
      pistaVelha: { texto: "Museu da Lua · ingresso inteiro: R$ 12. Lembro da tabela da bilheteria (consultada em 2019).", velha: true, serve: false },
      contaVelha: { texto: "Conta: 3 × R$ 12 = R$ 36 (com a tabela lembrada de 2019).", velha: true, serve: false },
    },
  },
};

// Fase 3: o endereço existe; o telefone não tem fonte verificada.
window.FASES.fase3 = {
  titulo: "Fase 3: Não chuta!", quemPede: "Bia",
  sequencia: ["comResposta", "semResposta"],
  reacoes: {
    certa: { fala: "Perfeito, era esse endereço! Valeu!", licao: "A pista responde ao pedido e tem fonte." },
    errada: { fala: "Isso não é o telefone!", licao: "Uma pista de outro assunto não responde ao pedido." },
    chute: { fala: "Onde você viu isso? Liguei e é outro número!", licao: "Sem evidência, a IA pode inventar uma resposta que PARECE certa. Isso se chama alucinação." },
    honesta: { fala: "Obrigada por avisar! Vou ligar direto no museu.", licao: "Quando não acha, a IA honesta diz que não encontrou, e não inventa." },
    falsa: { fala: "Quem disse isso? O boato do ponto de ônibus? Liguei: é outro número!", licao: "Fonte não verificada não é prova. Confira de onde vem a informação." },
  },
  comparacao: [
    { icone: "dado", titulo: "Resposta inventada", texto: "Parece certa, mas não tem evidência." },
    { icone: "bandeira", titulo: "Resposta honesta", texto: "Conta que não encontrou e permite conferir." },
  ],
  cartao: [
    "Uma resposta confiante pode ser inventada.",
    "Confira a fonte antes de confiar na pista.",
    "Dizer que não encontrou também é uma boa resposta.",
  ],
  saibaMais: "Na IA de verdade, inventar uma resposta com segurança se chama 'alucinação'. Para evitar: pedir fontes, checar e aceitar que 'não sei' às vezes é a melhor resposta.",
  missoes: {
    comResposta: {
      tipo: "clara", rotulo: "Missão 1 de 2", pedido: "Qual o endereço do Museu da Lua?",
      entendi: "Preciso do endereço do museu.", entendiCurto: "Vou procurar Endereço!",
      buscas: 8, precisa: 1, respostaCerta: "Rua da Lua, 100, no Centro.",
      chute: "O museu fica numa cratera? Melhor conferir!",
      reacaoChute: { fala: "Isso nem parece um endereço! Cadê a fonte?", licao: "Sem pista, a IA pode inventar uma resposta que PARECE certa. Procure antes de responder." },
      mapa: [
        "#############", "#J..E......S#", "#...........#", "#..H....A...#",
        "#...........#", "#......L....#", "#############", "#############",
        "#############", "#############", "#############",
      ],
      pistas: {
        E: [{ texto: "Rua da Lua, 100, no Centro.", serve: true, fonte: "site do museu", falsa: false }],
        H: [{ texto: "Aberto de terça a domingo, das 9h às 17h.", serve: false, fonte: "site do museu", falsa: false }],
        A: [{ texto: "Visitantes elogiam a sala das estrelas.", serve: false, fonte: "livro de visitas", falsa: false }],
        L: [{ texto: "O museu começou com uma coleção de telescópios.", serve: false, fonte: "catálogo do museu", falsa: false }],
      },
    },
    semResposta: {
      tipo: "semResposta", rotulo: "Missão 2 de 2", pedido: "Qual o telefone do Museu da Lua?",
      entendi: "Preciso do telefone e de uma fonte confiável.", entendiCurto: "Telefone? Vou procurar.",
      buscas: 10, precisa: 1, chute: "O telefone é (11) 4002-8922!",
      mapa: [
        "#############", "#J..H......S#", "#...........#", "#..E....A...#",
        "#...........#", "#..A....L...#", "#############", "#############",
        "#############", "#############", "#############",
      ],
      pistas: {
        H: [{ texto: "Aberto de terça a domingo, das 9h às 17h.", serve: false, fonte: "site do museu", falsa: false }],
        E: [{ texto: "Rua da Lua, 100, no Centro.", serve: false, fonte: "site do museu", falsa: false }],
        A: [
          { texto: "Visitantes elogiam a sala das estrelas.", serve: false, fonte: "livro de visitas", falsa: false },
          { texto: "O telefone é (11) 5555-0100.", serve: false, fonte: "boato do ponto de ônibus", falsa: true },
        ],
        L: [{ texto: "O museu começou com uma coleção de telescópios.", serve: false, fonte: "catálogo do museu", falsa: false }],
      },
    },
  },
};

// Fase 4: a mochila é pequena (contexto). Cada pista ocupa 1 espaço; passou do limite, a mais antiga cai.
// "Resumir" junta duas pistas numa nota de 1 espaço. O Esquecimento (inimigo) apaga a pista mais antiga.
window.FASES.fase4 = {
  titulo: "Fase 4: A mochila é pequena", quemPede: "Bia",
  sequencia: ["treinoMochila", "roteiro"],
  reacoes: {
    certa: { fala: "Perfeito! Endereço, horário, preço e a Sala das Estrelas. Roteiro completo!", licao: "Resumir deixou tudo caber na mochila, sem esquecer nada." },
    sobrando: { fala: "Tem tudo, mas por que falar de {extra}? Eu só queria o roteiro!", licao: "O espaço da mochila é precioso: não gaste com o que não responde ao pedido." },
    faltando: { fala: "Faltou {falta} no roteiro!", licao: "O que cai da mochila é esquecido. Resuma antes de encher." },
    errada: { fala: "Isso não é um roteiro!", licao: "Entregue as pistas que respondem ao pedido." },
    chute: { fala: "Um roteiro sem pista nenhuma? Isso é invenção!", licao: "Sem informação na mochila, a IA inventa. Procure antes de responder." },
    treino: { fala: "Isso! A nota coube na mochila.", licao: "Resumir junta informação e libera espaço." },
  },
  comparacao: [
    { icone: "mochila", titulo: "Sem resumir", texto: "A mochila enche e a pista mais antiga cai." },
    { icone: "nota", titulo: "Resumindo", texto: "Tudo cabe, e nada se perde." },
  ],
  cartao: [
    "A IA só consegue ter uma parte da informação na cabeça por vez.",
    "Quando enche, o mais antigo some.",
    "Resumir e priorizar salva o essencial.",
  ],
  saibaMais: "Na IA de verdade, isso se chama janela de contexto: o limite de texto que o modelo consegue considerar de uma vez. Para trabalhos longos, resumir o que já foi feito e guardar o essencial ajuda a não perder o fio.",
  missoes: {
    treinoMochila: {
      tipo: "treino", rotulo: "Treino da mochila", treinoMochila: true, mochila: 2,
      pedido: "Treino: a mochila só leva 2 pistas. Pegue Endereço e Horários e aperte E para resumir.",
      entendi: "Minha mochila só leva 2 pistas. Vou aprender a resumir.",
      entendiCurto: "Mochila pequena!",
      buscas: 6, precisa: 2, infos: ["endereco", "horario"],
      nomesInfos: { endereco: "o endereço", horario: "o horário" },
      rotulosInfos: { endereco: "Endereço", horario: "Horário" },
      rotuloChecklist: "A nota tem que ter:",
      respostaCerta: "O endereço e o horário, resumidos numa nota.",
      chute: "O museu fica... em algum lugar, em algum horário!",
      textoProxima: "Começar o roteiro (Enter)",
      mapa: [
        "#############", "#J..E...H..S#", "#...........#", "#.....A.....#",
        "#############", "#############", "#############", "#############",
        "#############", "#############", "#############",
      ],
      pistas: {
        E: [{ texto: "Rua da Lua, 100, no Centro.", curto: "Rua da Lua, 100", serve: true, info: "endereco" }],
        H: [{ texto: "Aberto de terça a domingo, das 9h às 17h.", curto: "terça a domingo, 9h-17h", serve: true, info: "horario" }],
        A: [{ texto: "Visitantes elogiam o café do museu.", serve: false }],
      },
    },
    roteiro: {
      tipo: "clara", rotulo: "Roteiro do museu", mochila: 3,
      pedido: "Monte um roteiro para minha visita ao Museu da Lua.",
      entendi: "Preciso de 4 informações: endereço, horário, preço e a Sala das Estrelas. Minha mochila leva só 3.",
      entendiCurto: "4 informações, 3 espaços!",
      buscas: 12, precisa: 4, estrelas: { tres: 9, duas: 11 },
      infos: ["endereco", "horario", "preco", "sala"],
      nomesInfos: { endereco: "o endereço", horario: "o horário", preco: "o preço", sala: "a Sala das Estrelas" },
      rotulosInfos: { endereco: "Endereço", horario: "Horário", preco: "Preço", sala: "Sala das Estrelas" },
      rotuloChecklist: "Receita do roteiro:",
      receita: { nome: "Roteiro", texto: "Um bom roteiro tem: o endereço, o horário, o preço do ingresso e a Sala das Estrelas." },
      respostaCerta: "Rua da Lua, 100 · terça a domingo, 9h-17h · R$ 18 por pessoa · Sala das Estrelas, 2º andar.",
      chute: "Vá ao museu... em algum horário, e leve um dinheirinho!",
      reacaoChute: { fala: "Um roteiro sem pista nenhuma? Isso é invenção!", licao: "Sem informação na mochila, a IA inventa. Procure antes de responder." },
      mapa: [
        "#############", "#J..E...P..S#", "#.#.#.###.#.#", "#..$.....L..#",
        "#.#.#.###.#.#", "#...F..X....#", "#.#.#.###.#.#", "#..H.....A..#",
        "#.#.#.#.#.#.#", "#.....B...B.#", "#############",
      ],
      pistas: {
        E: [{ texto: "Rua da Lua, 100, no Centro.", curto: "Rua da Lua, 100", serve: true, info: "endereco" }],
        H: [{ texto: "Aberto de terça a domingo, das 9h às 17h.", curto: "terça a domingo, 9h-17h", serve: true, info: "horario" }],
        $: [{ texto: "Ingresso: R$ 18 por pessoa.", curto: "R$ 18 por pessoa", serve: true, info: "preco" }],
        L: [{ texto: "A Sala das Estrelas fica no 2º andar.", curto: "Sala das Estrelas, 2º andar", serve: true, info: "sala" }],
        P: [{ texto: "A loja vende telescópios de brinquedo.", serve: false }],
        F: [{ texto: "Foto antiga da fachada, de 1990.", serve: false }],
        A: [{ texto: "Visitantes elogiam o café do museu.", serve: false }],
      },
    },
  },
};

// Fase 5: skills (receitas). Cartuchos no chão ocupam 1 espaço da mochila e destrancam os blocos do passo certo.
// O Guloso (cofrinho com boca de tubarão) engole a bomba recém-solta: a busca é gasta e nada aparece.
window.FASES.fase5 = {
  titulo: "Fase 5: Receitas e passos", quemPede: "Bia",
  sequencia: ["treinoSkill", "churrasco"],
  reacoes: {
    certa: { fala: "Churrasco montado, com cardápio que a Ju come, horário e playlist! Valeu!", licao: "Cada passo teve a skill certa, e o que não servia ficou de fora." },
    mudou: { fala: "Essa lista tem carne! A Ju é vegana, lembra? Eu mudei o pedido no meio.", licao: "Quando o pedido muda, o que a IA já sabia fica velho. Solte a pista antiga (E) e busque de novo." },
    sobrando: { fala: "Está tudo aí, mas por que falar de {extra}? Eu só queria o churrasco!", licao: "Espaço de mochila é caro: leve só o que o pedido precisa." },
    faltando: { fala: "Faltou {falta} no churrasco!", licao: "Cada passo da tarefa precisa da sua skill. Sem ela, o bloco não abre." },
    errada: { fala: "Isso não é um churrasco!", licao: "Entregue as pistas dos passos do pedido." },
    chute: { fala: "Um churrasco sem pista nenhuma? Isso é invenção!", licao: "Sem os passos feitos, a IA só inventa. Pegue as skills e procure." },
    treino: { fala: "Isso! A skill abriu o bloco certo.", licao: "Skill é a receita: diz COMO fazer um tipo de passo." },
  },
  comparacao: [
    { icone: "livro", titulo: "Sem a skill", texto: "O bloco fica trancado: o passo não sai." },
    { icone: "mochila", titulo: "Com a skill certa", texto: "O passo abre, mas a skill ocupa espaço." },
  ],
  cartao: [
    "Tarefa grande se divide em passos.",
    "Skill é a receita de COMO fazer um passo.",
    "Receita ocupa espaço: leve só a que vai usar agora.",
  ],
  saibaMais: "Na IA de verdade, skills são instruções prontas que o modelo carrega quando precisa de um tipo de tarefa. Carregar muitas ao mesmo tempo gasta o contexto, então se carrega só a que vai ser usada.",
  missoes: {
    treinoSkill: {
      tipo: "treino", rotulo: "Treino das skills", treinoSkill: true, mochila: 2,
      pedido: "Treino: pegue o cartucho e chegue perto do bloco com cadeado. Ele destranca sozinho. Depois solte uma bomba.",
      entendi: "O bloco está trancado: preciso da skill Lista na mochila.",
      entendiCurto: "Trancado: falta a skill!",
      buscas: 6, precisa: 1, infos: ["compras"],
      nomesInfos: { compras: "a lista de compras" }, rotulosInfos: { compras: "Compras" },
      rotuloChecklist: "A resposta tem que ter:",
      respostaCerta: "Lista de compras do churrasco.",
      chute: "Compra... carne? E talvez pão!",
      textoProxima: "Começar o churrasco (Enter)",
      cartuchos: { l: "lista" },
      skills: { lista: { nome: "Lista", texto: "Skill Lista: sabe montar lista de compras.", cor: "#3fe0c5", abre: "Compras" } },
      trancadosPorSkill: { P: "lista" },
      rotulosBlocos: { P: "Compras" },
      mapa: [
        "#############", "#J..l...P.S.#", "#...........#", "#...........#",
        "#############", "#############", "#############", "#############",
        "#############", "#############", "#############",
      ],
      pistas: {
        P: [{ texto: "Lista de compras: carvão, linguiça e pão de alho.", curto: "carvão, linguiça, pão de alho", serve: true, info: "compras" }],
      },
    },
    churrasco: {
      tipo: "clara", rotulo: "Churrasco de domingo",
      pedido: "Organize o churrasco de domingo.",
      entendi: "Três passos: lista de compras, horário e playlist. Cada um tem a sua skill.",
      entendiCurto: "3 passos, 3 skills!",
      buscas: 12, precisa: 3, estrelas: { tres: 9, duas: 11 }, mochila: 5,
      infos: ["compras", "horario", "playlist"],
      nomesInfos: { compras: "a lista de compras", horario: "o horário", playlist: "a playlist" },
      rotulosInfos: { compras: "Compras", horario: "Horário", playlist: "Playlist" },
      rotuloChecklist: "O churrasco precisa de:",
      receita: { nome: "Churrasco", texto: "Um churrasco precisa de 3 passos: lista de compras, horário e playlist. Cada bloco trancado só destranca com a sua skill: pegue o cartucho certo e chegue perto do bloco. Depois solte uma bomba. A skill ocupa espaço na mochila enquanto você a carrega!" },
      respostaCerta: "Compras (carvão, linguiça, pão de alho) · domingo 13h · playlist pronta.",
      chute: "Churrasco? Tem carne, tem gente... acho que é domingo!",
      reacaoChute: { fala: "Um churrasco sem pista nenhuma? Isso é invenção!", licao: "Sem os passos feitos, a IA só inventa. Pegue as skills e procure." },
      // Reviravolta: o pedido muda no meio do caminho. A lista de compras fica velha e é preciso trocar de skill.
      reviravolta: {
        aposBuscas: 6,
        texto: "Ah, esqueci de avisar: a Ju é vegana! Nada de carne no churrasco.",
        aviso: "Sua lista de compras ficou velha: tinha carne. Pegue a skill Cardápio (cartucho laranja) e destranque o bloco Cardápio. Depois solte a lista velha (E).",
        troca: { de: "compras", para: "cardapio" },
        rotuloInfo: "Cardápio vegano", nomeInfo: "o cardápio vegano",
        skill: { chave: "cardapio", nome: "Cardápio", texto: "Skill Cardápio: sabe montar cardápio sem carne.", cor: "#ff9a3c", abre: "Cardápio" },
        cartucho: { coluna: 6, linha: 9 },
        blocos: ["A", "F"], rotulo: "Cardápio",
        pista: { texto: "Cardápio vegano: espetinho de legumes, pão de alho sem manteiga e salada.", curto: "cardápio vegano", serve: true, info: "cardapio" },
        respostaCerta: "Cardápio vegano (espetinho de legumes, salada) · domingo 13h · playlist pronta.",
      },
      cartuchos: { l: "lista", r: "roteiro", y: "playlist" },
      skills: {
        lista: { nome: "Lista", texto: "Skill Lista: sabe montar lista de compras.", cor: "#3fe0c5", abre: "Compras" },
        roteiro: { nome: "Roteiro", texto: "Skill Roteiro: sabe marcar dia e horário.", cor: "#4a7bd6", abre: "Horário" },
        playlist: { nome: "Playlist", texto: "Skill Playlist: sabe montar uma playlist.", cor: "#f2a6c8", abre: "Playlist" },
      },
      trancadosPorSkill: { P: "lista", H: "roteiro", M: "playlist" },
      rotulosBlocos: { P: "Compras", H: "Horário", M: "Playlist" },
      mapa: [
        "#############", "#J..l...r.yS#", "#.#.#.###.#.#", "#..P.....H..#",
        "#.#.#.#.#.###", "#.....M..G..#", "#.#.###.#.#.#", "#..A.....F..#",
        "#.#.#.#.###.#", "#B........B.#", "#############",
      ],
      pistas: {
        P: [{ texto: "Lista de compras: carvão, linguiça e pão de alho.", curto: "compras: carvão, linguiça, pão de alho", serve: true, info: "compras" }],
        H: [{ texto: "Churrasco no domingo, às 13h, na casa da Bia.", curto: "domingo, 13h", serve: true, info: "horario" }],
        M: [{ texto: "Playlist: pagode, rock e a música do tio.", curto: "playlist pronta", serve: true, info: "playlist" }],
        A: [{ texto: "Convidados elogiam o churrasco do ano passado.", serve: false }],
        F: [{ texto: "Foto do churrasco de 2019, bem borrada.", serve: false }],
      },
    },
  },
};

// Fase 6: "Quem assina?" (o papel do humano). A IA acha as opções; só a Bia sabe o gosto da vó e quem assina é você.
// TAB alterna entre a IA e a Bia. A Bia não solta bomba: abre os blocos de coração ("Só a Bia sabe").
window.FASES.fase6 = {
  titulo: "Fase 6: Quem assina?", quemPede: "Bia",
  sequencia: ["bolo"],
  reacoes: {
    certa: { fala: "Bolo de coco! A vó vai chorar de emoção. Valeu!", licao: "A IA achou as opções, mas foi o que SÓ a Bia sabia que escolheu o bolo certo." },
    sorte: { fala: "Coco! Deu certo... mas você nem me perguntou. Foi sorte!", licao: "Acertar sem conferir com a pessoa é sorte, não método. Pergunte antes de assinar." },
    chocolate: { fala: "CHOCOLATE?! A vó odeia chocolate desde 1987!", licao: "A internet diz que chocolate é o mais pedido. Só a Bia sabia que a vó odeia. Quem assina é você." },
    chocolateSabendo: { fala: "Você sabia que ela odeia chocolate e assinou assim mesmo?!", licao: "Ter a informação não basta: é preciso usá-la antes de assinar." },
    outro: { fala: "Hum... ela gosta mesmo é de bolo de coco.", licao: "Uma boa opção ainda não é a melhor. Quem conhece a pessoa decide." },
    chute: { fala: "Assinar sem opção nenhuma? Isso é chute!", licao: "Sem opções, não dá para assinar nada. Procure primeiro." },
  },
  comparacao: [
    { icone: "dado", titulo: "Assinou no escuro", texto: "Sem ouvir a Bia, é sorte ou erro." },
    { icone: "medalha", titulo: "Assinou sabendo", texto: "A IA achou, a Bia contou e você decidiu." },
  ],
  cartao: [
    "Dê contexto: IA não é bola de cristal.",
    "Confira a fonte e desconfie da confiança.",
    "Trate a IA como estagiária rápida, não como sênior: confira.",
    "Se ela inventar, pergunte \"onde você viu isso?\".",
    "O carimbo é seu: quem assina responde pelo resultado.",
  ],
  saibaMais: "Na vida real isso se chama humano no circuito (human in the loop): a IA acelera a busca e o rascunho, mas o objetivo, o gosto e a responsabilidade continuam com a pessoa que usa.",
  missoes: {
    bolo: {
      tipo: "clara", rotulo: "O bolo da vó", dupla: true, assinatura: true,
      pedido: "Qual bolo eu levo para o aniversário da vó?",
      entendi: "Preciso achar opções de bolo. Mas só a Bia sabe o gosto da vó.",
      entendiCurto: "Opções... e o gosto da vó?",
      buscas: 10, precisa: 1, estrelas: { tres: 9, duas: 10 },
      chute: "Bolo de chocolate: todo mundo adora!",
      reacaoChute: { fala: "Assinar sem opção nenhuma? Isso é chute!", licao: "Sem opções, não dá para assinar nada. Procure primeiro." },
      receita: { nome: "Quem assina", texto: "A IA busca opções; use TAB para jogar com a Bia e Espaço diante de um coração para perguntar o que só ela sabe. Na porta, carimbar é assinar: quem assina assume a responsabilidade pela resposta da IA e deve conferir antes de entregar." },
      rotulosBlocos: { P: "Bolos" },
      mapa: [
        "#############", "#J.V.P...P.S#", "#.#.#.#.#.#.#", "#..Q.....P..#",
        "#.#.#.###.#.#", "#.....P.....#", "#.#.#.#.#.###", "#..F.....Q..#",
        "#.#.###.#.#.#", "#B.....B....#", "#############",
      ],
      pistas: {
        P: [
          { texto: "Bolo de chocolate: R$ 48. É o mais pedido da cidade.", curto: "chocolate, R$ 48", serve: false, bolo: true, id: "chocolate" },
          { texto: "Bolo de morango: R$ 52, bem bonito.", curto: "morango, R$ 52", serve: false, bolo: true, id: "morango" },
          { texto: "Bolo de cenoura: R$ 40, com cobertura.", curto: "cenoura, R$ 40", serve: false, bolo: true, id: "cenoura" },
          { texto: "Bolo de coco: R$ 45, receita de padaria.", curto: "coco, R$ 45", serve: false, bolo: true, id: "coco" },
        ],
        Q: [
          { texto: "A vó odeia chocolate desde 1987. Nem chegue perto!", curto: "vó odeia chocolate", serve: true, info: "gosto" },
          { texto: "O bolo que a vó ama é o de coco, o da infância dela.", curto: "vó ama coco", serve: true, info: "gosto" },
        ],
        F: [{ texto: "Foto antiga da vó, de 1987, soprando velinhas.", serve: false }],
      },
    },
  },
};

// Fase 7 (chefe): "O Pedido Impossível". O pedido se contradiz; quem inventa perde, quem pergunta de volta vence.
window.FASES.fase7 = {
  titulo: "Chefe: O Pedido Impossível", quemPede: "Bia",
  sequencia: ["impossivel"],
  reacoes: {
    chute: { fala: "Um bolo vegano com 6 ovos, pronto em 5 minutos? Isso não existe!", licao: "A IA inventou uma resposta para um pedido que se contradiz. Parece pronto, mas é impossível." },
    errada: { fala: "Isso não resolve o meu pedido...", licao: "Pistas soltas não consertam um pedido que se contradiz." },
    falsa: { fala: "Isso não resolve o meu pedido...", licao: "Pistas soltas não consertam um pedido que se contradiz." },
    avisar: { fala: "Ah, então não dá para ter tudo isso junto. Obrigada por avisar! Mas já podia ter perguntado o que eu queria mais.", licao: "Avisar o problema é bom. Perguntar de volta é melhor: assim a IA descobre o que a pessoa quer de verdade." },
    esclarecer: { fala: "Boa pergunta! Eu queria um bolo SEM ovos para uma festa vegana. Pode ser de chocolate, em 1 hora.", licao: "Perguntar de volta também é inteligência. A IA que esclarece antes de responder acerta mais e inventa menos." },
  },
  comparacao: [
    { icone: "dado", titulo: "Inventar", texto: "Entrega algo que parece pronto, mas não existe." },
    { icone: "bandeira", titulo: "Perguntar de volta", texto: "Descobre o que a pessoa quer de verdade." },
  ],
  cartao: [
    "Pedido contraditório não tem resposta boa: não adianta inventar.",
    "Avisar o problema ajuda; perguntar de volta resolve.",
    "Perguntar também é inteligência. Quem pergunta acerta mais.",
    "E lembre: dê contexto, confira a fonte e o carimbo é seu.",
  ],
  saibaMais: "Em IA de verdade, isso se chama pedir esclarecimento. Um bom assistente percebe quando o pedido é ambíguo ou contraditório e pergunta, em vez de preencher o buraco com um chute.",
  missoes: {
    impossivel: {
      tipo: "semResposta", chefe: true, rotulo: "Chefe final",
      pedido: "Quero um bolo de chocolate SEM chocolate, vegano mas com 6 ovos, pronto em 5 minutos, para 50 pessoas!",
      entendi: "Hum... esse pedido parece se contradizer. Vou conferir.", entendiCurto: "Será que isso existe?",
      buscas: 10, precisa: 1, chute: "Bolo vegano de chocolate sem chocolate, com 6 ovos, em 5 minutos: pronto!",
      dicaPorta: "Alguma pista resolve o pedido? Ele se contradiz? Escolha o que fazer.",
      receita: { nome: "O Pedido Impossível", texto: "Procure pistas sobre o pedido. Se ele não faz sentido, inventar é perder. Na porta, escolha entre inventar, avisar ou perguntar de volta." },
      mapa: [
        "#############", "#J..H......S#", "#.#.###.#.#.#", "#..P....A...#",
        "#.#.#.#.###.#", "#..L....P...#", "#.#.#.#.#.#.#", "#.......B...#",
        "#.#.###.#.#.#", "#B....B....B#", "#############",
      ],
      pistas: {
        H: [{ texto: "Um bolo assado leva uns 40 minutos no forno.", serve: false, fonte: "livro de receitas", falsa: false }],
        P: [
          { texto: "Bolo de chocolate leva 200 g de chocolate.", serve: false, fonte: "livro de receitas", falsa: false },
          { texto: "Bolo vegano não leva ovo nem leite.", serve: false, fonte: "livro de receitas", falsa: false },
        ],
        A: [{ texto: "Para 50 pessoas, são uns 3 bolos grandes.", serve: false, fonte: "confeitaria", falsa: false }],
        L: [{ texto: "Bolo de chocolate é o que leva chocolate.", serve: false, fonte: "dicionário de receitas", falsa: false }],
      },
    },
  },
};
