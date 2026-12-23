/* Fonte original do Caça-Resposta. Célula 6 × 8: cinco colunas de tinta
 * e uma de intervalo. Linhas 0–1: acentos; 2–6: maiúsculas;
 * linha 7: cedilha e descendentes. Origem de desenho: topo da célula.
 * Escalas são inteiras e positivas; coordenadas são arredondadas.
 * largura() mede o avanço completo, incluindo o intervalo final.
 */
(function () {
    'use strict';

    var vazio = '.....';
    var glifos = {};

    // Desenhos manuais de cinco linhas, posicionados abaixo dos acentos.
    var corpos = {
        'A': ['.###.', '#...#', '#####', '#...#', '#...#'],
        'B': ['####.', '#...#', '####.', '#...#', '####.'],
        'C': ['.####', '#....', '#....', '#....', '.####'],
        'D': ['####.', '#...#', '#...#', '#...#', '####.'],
        'E': ['#####', '#....', '####.', '#....', '#####'],
        'F': ['#####', '#....', '####.', '#....', '#....'],
        'G': ['.####', '#....', '#.###', '#...#', '.###.'],
        'H': ['#...#', '#...#', '#####', '#...#', '#...#'],
        'I': ['.###.', '..#..', '..#..', '..#..', '.###.'],
        'J': ['..###', '...#.', '...#.', '#..#.', '.##..'],
        'K': ['#...#', '#..#.', '###..', '#..#.', '#...#'],
        'L': ['#....', '#....', '#....', '#....', '#####'],
        'M': ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
        'N': ['#...#', '##..#', '#.#.#', '#..##', '#...#'],
        'O': ['.###.', '#...#', '#...#', '#...#', '.###.'],
        'P': ['####.', '#...#', '####.', '#....', '#....'],
        'Q': ['.###.', '#...#', '#...#', '#..#.', '.##.#'],
        'R': ['####.', '#...#', '####.', '#..#.', '#...#'],
        'S': ['.####', '#....', '.###.', '....#', '####.'],
        'T': ['#####', '..#..', '..#..', '..#..', '..#..'],
        'U': ['#...#', '#...#', '#...#', '#...#', '.###.'],
        'V': ['#...#', '#...#', '#...#', '.#.#.', '..#..'],
        'W': ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
        'X': ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
        'Y': ['#...#', '.#.#.', '..#..', '..#..', '..#..'],
        'Z': ['#####', '...#.', '..#..', '.#...', '#####'],
        'a': ['.....', '.###.', '....#', '.####', '#..##'],
        'b': ['#....', '#....', '####.', '#...#', '####.'],
        'c': ['.....', '.###.', '#....', '#....', '.###.'],
        'd': ['....#', '....#', '.####', '#...#', '.####'],
        'e': ['.....', '.###.', '#####', '#....', '.####'],
        'f': ['..##.', '.#...', '###..', '.#...', '.#...'],
        'g': ['.....', '.####', '#...#', '.####', '....#'],
        'h': ['#....', '#....', '####.', '#...#', '#...#'],
        'i': ['..#..', '.....', '.##..', '..#..', '.###.'],
        'j': ['...#.', '.....', '..##.', '...#.', '#..#.'],
        'k': ['#....', '#..#.', '#.#..', '###..', '#..#.'],
        'l': ['.##..', '..#..', '..#..', '..#..', '.###.'],
        'm': ['.....', '##.#.', '#.#.#', '#.#.#', '#...#'],
        'n': ['.....', '####.', '#...#', '#...#', '#...#'],
        'o': ['.....', '.###.', '#...#', '#...#', '.###.'],
        'p': ['.....', '####.', '#...#', '####.', '#....'],
        'q': ['.....', '.####', '#...#', '.####', '....#'],
        'r': ['.....', '#.##.', '##...', '#....', '#....'],
        's': ['.....', '.####', '###..', '...##', '####.'],
        't': ['.#...', '###..', '.#...', '.#...', '..##.'],
        'u': ['.....', '#...#', '#...#', '#...#', '.####'],
        'v': ['.....', '#...#', '#...#', '.#.#.', '..#..'],
        'w': ['.....', '#...#', '#.#.#', '#.#.#', '.#.#.'],
        'x': ['.....', '#...#', '.#.#.', '.#.#.', '#...#'],
        'y': ['.....', '#...#', '#...#', '.####', '....#'],
        'z': ['.....', '#####', '..##.', '.#...', '#####'],
        '0': ['.###.', '#..##', '#.#.#', '##..#', '.###.'],
        '1': ['..#..', '.##..', '..#..', '..#..', '.###.'],
        '2': ['.###.', '#...#', '...#.', '.#...', '#####'],
        '3': ['####.', '....#', '..##.', '....#', '####.'],
        '4': ['#..#.', '#..#.', '#####', '...#.', '...#.'],
        '5': ['#####', '#....', '####.', '....#', '####.'],
        '6': ['.###.', '#....', '####.', '#...#', '.###.'],
        '7': ['#####', '...#.', '..#..', '.#...', '.#...'],
        '8': ['.###.', '#...#', '.###.', '#...#', '.###.'],
        '9': ['.###.', '#...#', '.####', '....#', '.###.'],
        ' ': ['.....', '.....', '.....', '.....', '.....'],
        '.': ['.....', '.....', '.....', '.....', '..#..'],
        ',': ['.....', '.....', '.....', '..#..', '..#..'],
        '!': ['..#..', '..#..', '..#..', '.....', '..#..'],
        '?': ['.###.', '....#', '..##.', '.....', '..#..'],
        ':': ['.....', '..#..', '.....', '..#..', '.....'],
        ';': ['.....', '..#..', '.....', '..#..', '..#..'],
        '-': ['.....', '.....', '.###.', '.....', '.....'],
        '+': ['.....', '..#..', '.###.', '..#..', '.....'],
        '/': ['....#', '...#.', '..#..', '.#...', '#....'],
        '$': ['..#..', '.####', '#.#..', '.#.##', '####.'],
        '%': ['##..#', '##.#.', '..#..', '.#.##', '#..##'],
        '(': ['...#.', '..#..', '..#..', '..#..', '...#.'],
        ')': ['.#...', '..#..', '..#..', '..#..', '.#...'],
        "'": ['..#..', '.#...', '.....', '.....', '.....'],
        '"': ['.#.#.', '.#.#.', '.....', '.....', '.....']
    };

    Object.keys(corpos).forEach(function (letra) {
        glifos[letra] = [vazio, vazio].concat(corpos[letra], [vazio]);
    });
    // Descendentes ficam dentro da própria célula, sem invadir a linha seguinte.
    glifos.g[7] = '.###.';
    glifos.j[7] = '.##..';
    glifos.p[7] = '#....';
    glifos.q[7] = '....#';
    glifos.y[7] = '.###.';
    glifos[','][7] = '.#...';
    glifos[';'][7] = '.#...';
    glifos['$'][7] = '..#..';

    var acentos = {
        agudo: ['...#.', '..#..'],
        grave: ['.#...', '..#..'],
        circunflexo: ['..#..', '.#.#.'],
        til: ['.##.#', '#..#.']
    };
    var grupos = {
        agudo: 'áéíóúÁÉÍÓÚ',
        grave: 'àÀ',
        circunflexo: 'âêôÂÊÔ',
        til: 'ãõÃÕ'
    };
    Object.keys(grupos).forEach(function (nome) {
        Array.from(grupos[nome]).forEach(function (letra) {
            var base = letra.normalize('NFD')[0];
            var desenho = glifos[base].slice();
            desenho[0] = acentos[nome][0];
            desenho[1] = acentos[nome][1];
            // O acento substitui o pingo do i, mantendo uma linha de respiro.
            if (base === 'i') desenho[2] = vazio;
            glifos[letra] = desenho;
        });
    });
    ['ç', 'Ç'].forEach(function (letra) {
        glifos[letra] = glifos[letra === 'ç' ? 'c' : 'C'].slice();
        glifos[letra][7] = '..#..';
    });

    function escalaInteira(escala) {
        if (escala === undefined) return 1;
        if (!Number.isInteger(escala) || escala < 1) {
            throw new RangeError('A escala da fonte deve ser um inteiro positivo.');
        }
        return escala;
    }

    function linhasDe(texto) {
        // Aceita acentos digitados como letra + marca combinante e quebras do Windows.
        return String(texto).normalize('NFC').replace(/\r\n?/g, '\n').split('\n');
    }

    window.FONTE_PIXEL = {
        altura: 8,
        glifos: glifos,
        desenhar: function (ctx, texto, x, y, cor, escala) {
            var passo = escalaInteira(escala);
            var origemX = Math.round(x);
            var origemY = Math.round(y);
            ctx.save();
            try {
                ctx.imageSmoothingEnabled = false;
                ctx.fillStyle = cor === undefined ? '#f4f4f4' : cor;
                linhasDe(texto).forEach(function (linha, indice) {
                    Array.from(linha).forEach(function (letra, coluna) {
                        var desenho = Object.prototype.hasOwnProperty.call(glifos, letra)
                            ? glifos[letra] : glifos['?'];
                        desenho.forEach(function (pixels, linhaPixel) {
                            for (var pixel = 0; pixel < pixels.length; pixel += 1) {
                                if (pixels[pixel] === '#') {
                                    ctx.fillRect(origemX + (coluna * 6 + pixel) * passo,
                                        origemY + (indice * 8 + linhaPixel) * passo, passo, passo);
                                }
                            }
                        });
                    });
                });
            } finally {
                ctx.restore();
            }
        },
        // Quebra o texto em linhas que cabem em larguraMax (px), sem cortar palavras.
        // Palavra maior que a linha é partida no limite. Devolve o texto com quebras de linha.
        quebrar: function (texto, larguraMax, escala) {
            var passo = escalaInteira(escala);
            var maxLetras = Math.max(1, Math.floor(larguraMax / (6 * passo)));
            return linhasDe(texto).map(function (linha) {
                var saida = [];
                var atual = '';
                linha.split(' ').forEach(function (palavra) {
                    var letras = Array.from(palavra);
                    while (letras.length > maxLetras) {
                        if (atual) { saida.push(atual); atual = ''; }
                        saida.push(letras.splice(0, maxLetras).join(''));
                    }
                    palavra = letras.join('');
                    var junto = atual ? atual + ' ' + palavra : palavra;
                    if (Array.from(junto).length <= maxLetras) atual = junto;
                    else { saida.push(atual); atual = palavra; }
                });
                saida.push(atual);
                return saida.join('\n');
            }).join('\n');
        },
        largura: function (texto, escala) {
            var passo = escalaInteira(escala);
            return linhasDe(texto).reduce(function (maior, linha) {
                return Math.max(maior, Array.from(linha).length * 6 * passo);
            }, 0);
        }
    };
}());
