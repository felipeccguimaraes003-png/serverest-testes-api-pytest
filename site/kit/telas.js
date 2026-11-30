// Telas da identidade para o site de um projeto: HUD, tela de título com PRESS START,
// replay da rodada (jogo.js) e o menu de pausa, que só libera depois do replay.
// A página sempre começa do zero: nada fica guardado entre visitas.

import { el, sprite, asset, linkOuAviso, rotuloPixel, movimentoReduzido, imagemAnimada } from './dom.js';
import { carregarResultado, lerDemo, DEMOS, CATEGORIAS } from './resultado.js';
import { painel } from './placar.js';
import { ligarControles, tocar, aviso } from './tema.js';
import { criarArena } from './jogo.js';

/* ---------- Navegação por setas, como num menu de jogo ---------- */
function ligarSetas(lista, seletor, { aoMover } = {}) {
  lista.addEventListener('keydown', (e) => {
    const itens = [...lista.querySelectorAll(seletor)].filter((i) => i.offsetParent !== null);
    const atual = itens.indexOf(document.activeElement);
    if (atual < 0) return;
    const prox = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1 }[e.key];
    let alvo;
    if (prox) alvo = itens[(atual + prox + itens.length) % itens.length];
    else if (e.key === 'Home') alvo = itens[0];
    else if (e.key === 'End') alvo = itens.at(-1);
    if (!alvo) return;
    e.preventDefault();
    alvo.focus();
    tocar('cursor');
    aoMover?.(alvo);
  });
}

const alternar = (chave, texto) =>
  el('button', { type: 'button', class: 'alternar', 'data-alternar': chave, 'aria-pressed': 'false' }, texto);

/* ---------- HUD de cima ---------- */
function cabecalho(perfil) {
  return el(
    'div',
    { class: 'hud' },
    el('a', { class: 'pular', href: '#topo' }, 'Pular para o conteúdo'),
    el(
      'div',
      { class: 'conteiner hud__linha' },
      el(
        'a',
        { class: 'hud__marca', href: '#topo' },
        el('span', { class: 'hud__logo', 'aria-hidden': 'true' }, 'FG'),
        el('span', { class: 'hud__nome' }, perfil.nome, el('small', {}, perfil.palavras.join(' · '))),
      ),
      el(
        'nav',
        { class: 'hud__nav', 'aria-label': 'Links' },
        el('a', { href: perfil.links.github, target: '_blank', rel: 'noopener' }, 'GITHUB'),
        el('a', { href: perfil.links.linkedin, target: '_blank', rel: 'noopener' }, 'LINKEDIN'),
      ),
      el('div', { class: 'hud__controles' }, alternar('som', 'Som'), alternar('parar', 'Parar animações'), alternar('leitura', 'Modo leitura')),
    ),
  );
}

function rodape(perfil) {
  return [
    el(
      'div',
      { class: 'chao chao--vivo decorativo', 'aria-hidden': 'true' },
      el(
        'span',
        { class: 'chao__corredor dupla dupla--rodape' },
        imagemAnimada('corredor-vermelho.webp', 'corredor-vermelho-parado.png', { class: 'dupla__mario' }),
        imagemAnimada('corredor-azul.webp', 'corredor-azul-parado.png', { class: 'dupla__sonic' }),
      ),
    ),
    el(
      'div',
      { class: 'rodape' },
      el(
        'div',
        { class: 'conteiner rodape__grade' },
        el('p', { style: 'margin:0' }, el('strong', {}, perfil.nome), ` · ${perfil.palavras.join(' · ')}`),
        el(
          'ul',
          {},
          el('li', {}, linkOuAviso(perfil.links.github, 'GitHub', { classe: '' })),
          el('li', {}, linkOuAviso(perfil.links.linkedin, 'LinkedIn', { classe: '' })),
          el('li', {}, el('a', { href: '?demo=falhas-multiplas' }, 'Ver um GAME OVER de exemplo')),
        ),
        el('p', {
          class: 'rodape__nota',
          text: 'Os números vêm do resultado.json gravado pela última execução do pytest. A página não guarda nada: recarregou, começou de novo. Dica: tente o código Konami.',
        }),
      ),
    ),
  ];
}

/* ---------- Modo protótipo (?demo=...) ---------- */
function barraPrototipo(demo) {
  const escolha = el(
    'select',
    {
      id: 'escolha-demo',
      onchange: (e) => {
        const url = new URL(location.href);
        url.searchParams.set('demo', e.target.value);
        location.href = url.href;
      },
    },
    Object.entries(DEMOS).map(([v, t]) => el('option', { value: v, selected: v === demo }, t)),
  );
  const sair = new URL(location.href);
  sair.searchParams.delete('demo');
  return el(
    'div',
    { class: 'prototipo-barra', role: 'region', 'aria-label': 'Modo protótipo' },
    el(
      'div',
      { class: 'conteiner' },
      el('span', {}, 'PROTÓTIPO: resultado de exemplo, não é a execução real.'),
      el('label', { for: 'escolha-demo' }, 'Estado:'),
      escolha,
      el('a', { href: sair.href }, 'Voltar ao resultado real'),
    ),
  );
}

/* ---------- PRESS START animado ---------- */
function pressStart(aoApertar) {
  const brilhos = Array.from({ length: 6 }, (_, i) => el('span', { class: `brilho brilho--${i}`, 'aria-hidden': 'true' }));
  const botao = el(
    'button',
    { type: 'button', class: 'press-start', 'aria-label': 'Press start: começar o replay da rodada de testes' },
    el('span', { class: 'press-start__moeda', 'aria-hidden': 'true' }),
    el('span', { class: 'press-start__texto', 'aria-hidden': 'true' }, el('img', { src: asset('press-start-texto.png'), alt: '' })),
    brilhos,
  );
  botao.addEventListener('click', () => {
    if (botao.disabled) return;
    tocar('moeda');
    botao.classList.add('press-start--apertado');
    setTimeout(aoApertar, movimentoReduzido() ? 0 : 420);
  });
  return botao;
}

/* ---------- Conteúdo das abas ---------- */
function comando([rotulo, texto]) {
  const botao = el('button', { type: 'button', class: 'comando__copiar' }, 'COPIAR');
  botao.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(texto);
      botao.textContent = 'COPIADO!';
      tocar('moeda');
    } catch {
      botao.textContent = 'SELECIONE';
    }
    setTimeout(() => (botao.textContent = 'COPIAR'), 2000);
  });
  return el(
    'div',
    { class: 'comando' },
    el('p', { class: 'comando__rotulo', text: rotulo }),
    el('div', { class: 'comando__caixa' }, el('pre', {}, el('code', { text: texto })), botao),
  );
}

function tabela(rotulo, cabecas, linhas) {
  return el(
    'div',
    { class: 'tabela-rolagem', tabindex: '0', role: 'region', 'aria-label': rotulo },
    el('table', {}, el('thead', {}, el('tr', {}, cabecas.map((c) => el('th', { scope: 'col' }, c)))), el('tbody', {}, linhas)),
  );
}

const STATUS = {
  aprovado: ['✔', 'PASSOU', 'ok'],
  falha: ['✕', 'FALHOU', 'falha'],
  ignorado: ['–', 'PULADO', 'pulado'],
};

/** Requisições de um caso, como no console do replay. */
function requisicoes(t) {
  const chamadas = (t.chamadas || []).filter((c) => c.fase !== 'preparo');
  if (!chamadas.length && !(t.notas || []).length) return null;
  return el(
    'details',
    { class: 'caso__detalhes' },
    el('summary', {}, chamadas.length === 1 ? 'Ver a requisição do teste' : `Ver as ${chamadas.length} requisições do teste`),
    el(
      'ul',
      { class: 'caso__chamadas' },
      chamadas.map((c) => el('li', {}, el('code', { text: `${c.metodo} ${c.rota} → ${c.status} · ${c.ms} ms` }))),
      (t.notas || []).map((n) => el('li', {}, el('code', { text: `◆ ${n}` }))),
    ),
  );
}

/** Lista dos casos da última rodada, com filtro por categoria. */
function listaCasos(r) {
  if (!r.dados) return el('p', {}, 'Sem rodada publicada: rode o pytest para ver os casos aqui.');
  const testes = r.dados.testes;
  const categorias = [...new Set(testes.map((t) => t.categoria))];
  const linhas = testes.map((t) => {
    const [icone, texto, classe] = STATUS[t.status];
    return el(
      'tr',
      { 'data-categoria': t.categoria },
      el('td', {}, el('code', { text: t.id })),
      el(
        'th',
        { scope: 'row' },
        t.nome,
        t.explicacao ? el('span', { class: 'caso__explicacao', text: t.explicacao }) : null,
        t.mensagem ? el('span', { class: 'caso__mensagem', text: t.mensagem }) : null,
        requisicoes(t),
      ),
      el('td', {}, CATEGORIAS[t.categoria]?.rotulo || t.categoria),
      el('td', {}, el('span', { class: `status status--${classe}` }, el('span', { 'aria-hidden': 'true' }, `${icone} `), texto)),
    );
  });
  const contagem = el('p', { class: 'casos__contagem', 'aria-live': 'polite' });
  let filtros;
  const filtrar = (cat) => {
    linhas.forEach((l) => (l.hidden = cat !== 'todas' && l.dataset.categoria !== cat));
    const n = linhas.filter((l) => !l.hidden).length;
    contagem.textContent = `${n} ${n === 1 ? 'caso' : 'casos'}${cat === 'todas' ? '' : ` em ${CATEGORIAS[cat]?.rotulo || cat}`}`;
    filtros.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
  };
  filtros = el(
    'div',
    { class: 'filtros', role: 'group', 'aria-label': 'Filtrar casos por categoria' },
    ['todas', ...categorias].map((c) =>
      el('button', { type: 'button', class: 'filtro', 'data-cat': c, 'aria-pressed': 'false', onclick: () => (tocar('cursor'), filtrar(c)) }, c === 'todas' ? 'Todas' : CATEGORIAS[c]?.rotulo || c),
    ),
  );
  const caixa = el('div', {}, filtros, contagem, tabela('Casos de teste da última rodada', ['ID', 'CASO', 'CATEGORIA', 'STATUS'], linhas));
  filtrar('todas');
  return caixa;
}

/** Menu de pausa com as abas de detalhe. Fica trancado até o replay terminar. */
function menuDetalhes(projeto, r, { comResultado = false } = {}) {
  const comFigura = (nome, animado, ...conteudo) => {
    const attrs = { class: 'com-figura__img personagem personagem--pula decorativo', alt: '' };
    const figura = animado ? imagemAnimada(`${nome}.webp`, `${nome}-parado.png`, attrs) : el('img', { ...attrs, src: asset(`${nome}.png`) });
    return el('div', { class: 'com-figura' }, el('div', {}, ...conteudo), figura);
  };

  const secoes = [
    comResultado ? ['resultado', 'RESULTADO', 'Resultado da última rodada', null, [painel(r, { titulo: projeto.titulo })]] : null,
    ['casos', 'CASOS', 'Os casos, um por um', null, [
      el('p', {}, 'Cada linha é um teste de verdade. Clica em "ver as requisições" pra ver exatamente o que ele perguntou pra API.'),
      listaCasos(r),
    ]],
    ['porque', 'POR QUE', 'Por que este projeto existe', null, [
      comFigura('olho-piramide', false, ...projeto.porque.map((p) => el('p', {}, p))),
      el('ul', { class: 'chips', 'aria-label': 'O que este projeto usa' }, projeto.competencias.map((c) => el('li', {}, c))),
      el('h3', {}, 'O que eu não testei (de propósito)'),
      el('ul', { class: 'lista-simples' }, projeto.limites.map((l) => el('li', {}, l))),
    ]],
    ['como', 'COMO FUNCIONA', 'Como funciona por dentro', null, [
      comFigura('livro', true, el('ol', { class: 'fluxo' }, projeto.fluxo.map((f) => el('li', {}, f)))),
      el('h3', {}, 'O elenco'),
      el('dl', { class: 'ferramentas' }, projeto.ferramentas.map(([n, p]) => el('div', {}, el('dt', {}, n), el('dd', {}, p)))),
      el('h3', {}, 'Cobertura'),
      tabela('Cobertura por grupo', ['GRUPO', 'CASOS', 'PRIORIDADE'], projeto.cobertura.map(([g, c, p]) =>
        el('tr', {}, el('th', { scope: 'row' }, g), el('td', {}, c), el('td', { class: `prioridade ${p === 'Crítica' ? 'prioridade--critica' : ''}` }, p)),
      )),
      el('h3', {}, 'Decisões que eu tomei'),
      el('ul', { class: 'lista-simples' }, projeto.decisoes.map((d) => el('li', {}, d))),
    ]],
    ['reproduzir', 'REPRODUZIR', 'Rode na sua máquina', 'disquete', [
      el(
        'figure',
        { class: 'escalada' },
        imagemAnimada('cenario-escalada.webp', 'cenario-escalada-parado.webp', { loading: 'lazy' }),
        el('figcaption', { class: 'pixel' }, 'UM COMANDO DE CADA VEZ'),
      ),
      el('p', {}, projeto.reproduzir.intro),
      el('p', {}, el('strong', {}, 'Precisa de: '), projeto.reproduzir.requisitos.join(' · ')),
      el('div', { class: 'comandos' }, projeto.reproduzir.comandos.map(comando)),
    ]],
    ['controles', 'CONTROLES', 'Controles e opções', null, [
      el(
        'div',
        { class: 'controles' },
        sprite('controle', { classe: 'controles__imagem personagem personagem--vibra' }),
        el(
          'dl',
          { class: 'controles__teclas' },
          [['↑ ↓ ← →', 'Andar pelo menu'], ['Enter', 'Escolher'], ['Home / End', 'Primeiro e último item'], ['↑↑↓↓←→←→ B A', 'Tela de tubo']].map(([t, d]) =>
            el('div', {}, el('dt', {}, el('kbd', {}, t)), el('dd', {}, d)),
          ),
        ),
      ),
      el('div', { class: 'controles__opcoes' }, alternar('som', 'Som'), alternar('parar', 'Parar animações'), alternar('leitura', 'Modo leitura'), alternar('crt', 'Tela de tubo')),
    ]],
  ].filter(Boolean);

  const abas = [];
  const paineis = [];
  for (const [id, rotulo, titulo, enfeite, conteudo] of secoes) {
    abas.push(el('button', { type: 'button', class: 'aba', role: 'tab', id: `aba-${id}`, 'aria-controls': id, 'aria-selected': 'false', tabindex: '-1' }, rotuloPixel(rotulo)));
    paineis.push(
      el(
        'section',
        { class: 'painel painel-aba', id, role: 'tabpanel', 'aria-labelledby': `aba-${id}`, tabindex: '0', hidden: true },
        el('h2', { class: 'painel__titulo' }, enfeite ? sprite(enfeite, { classe: 'decorativo' }) : null, titulo),
        ...conteudo,
      ),
    );
  }
  const selecionar = (id, { focar = false, rolar = false } = {}) => {
    const i = Math.max(0, secoes.findIndex(([sid]) => sid === id));
    abas.forEach((a, j) => {
      a.setAttribute('aria-selected', String(i === j));
      a.tabIndex = i === j ? 0 : -1;
    });
    paineis.forEach((p, j) => (p.hidden = i !== j));
    if (focar) abas[i].focus();
    if (rolar && matchMedia('(max-width: 959px)').matches) paineis[i].scrollIntoView({ block: 'start' });
    paineis[i].querySelector('.placar')?.aoMostrar?.();
  };
  const listaAbas = el('div', { class: 'menu-pausa__lista', role: 'tablist', 'aria-label': 'Seções do projeto', 'aria-orientation': 'vertical' }, abas);
  abas.forEach((a) => a.addEventListener('click', () => (tocar('cursor'), selecionar(a.getAttribute('aria-controls'), { rolar: true }))));
  ligarSetas(listaAbas, '.aba', { aoMover: (a) => selecionar(a.getAttribute('aria-controls')) });

  const raiz = el(
    'section',
    { class: 'conteiner tela-pausa', id: 'jogo', 'aria-label': 'Detalhes do projeto' },
    el(
      'nav',
      { class: 'menu-pausa', 'aria-label': 'Seções' },
      el('p', { class: 'titulo-jogo titulo-jogo--azul menu-pausa__titulo' }, 'MENU'),
      listaAbas,
      projeto.publicado
        ? el('a', { class: 'botao botao--vermelho', href: projeto.repoUrl, target: '_blank', rel: 'noopener' }, 'VER O CODIGO ▶', el('span', { class: 'sr-only' }, ' no GitHub (abre em nova aba)'))
        : null,
    ),
    el('div', {}, paineis),
  );
  selecionar(secoes[0][0]);
  return { raiz, selecionar };
}

/** Página completa do projeto. */
export function paginaProjeto({ perfil, projeto }) {
  const demo = lerDemo();
  document.getElementById('hud').replaceChildren(cabecalho(perfil));
  document.getElementById('rodape').replaceChildren(...rodape(perfil));
  if (demo) document.getElementById('hud').after(barraPrototipo(demo));
  document.title = `${projeto.apelido} · ${projeto.titulo}`;
  history.replaceState(null, '', location.pathname + location.search); // sempre começa do topo

  const resultado = carregarResultado(projeto, demo);
  const lugarArena = el('div', { class: 'lugar-arena' });
  const lugarJogo = el('div', { class: 'lugar-jogo', hidden: true });
  const conteudo = document.getElementById('conteudo');

  const fundoVideo = el('video', {
    class: 'tela-titulo__video decorativo',
    src: asset('cenario-espada.mp4'),
    poster: asset('cenario-espada.webp'),
    muted: true,
    loop: true,
    playsinline: true,
    autoplay: !movimentoReduzido(),
    'aria-hidden': 'true',
  });
  fundoVideo.muted = true; // o atributo sozinho não basta para o autoplay em todo navegador

  let comecou = false;
  const comecar = async ({ pularDireto = false } = {}) => {
    if (comecou) return;
    comecou = true;
    titulo.classList.add('tela-titulo--saindo');
    const espera = setTimeout(() => lugarArena.replaceChildren(el('p', { class: 'conteiner carregando pixel', role: 'status' }, 'CARREGANDO A FITA...')), 500);
    const r = await resultado;
    clearTimeout(espera);
    rodarReplay(r, pularDireto);
  };

  const rodarReplay = (r, pularDireto) => {
    const arena = criarArena({
      r,
      projeto,
      aoTerminar: () => liberarMenu(r),
      aoDeNovo: () => {
        tocar('moeda');
        rodarReplay(r, false);
      },
    });
    lugarArena.replaceChildren(arena.raiz);
    ligarControles();
    arena.raiz.scrollIntoView({ behavior: pularDireto || movimentoReduzido() ? 'auto' : 'smooth', block: 'start' });
    if (pularDireto) arena.pular();
    arena.iniciar();
  };

  let liberado = false;
  const liberarMenu = (r, { comResultado = false } = {}) => {
    if (liberado) return;
    liberado = true;
    const menu = menuDetalhes(projeto, r, { comResultado });
    lugarJogo.replaceChildren(menu.raiz);
    lugarJogo.hidden = false;
    lugarJogo.classList.add('lugar-jogo--liberado');
    ligarControles();
    aviso('MENU DESBLOQUEADO! Os detalhes estão logo abaixo.');
  };

  const titulo = el(
    'section',
    { class: 'tela-titulo', id: 'topo', 'aria-labelledby': 'titulo' },
    el('div', { class: 'tela-titulo__fundo tela-titulo__fundo--video decorativo' }, fundoVideo),
    el(
      'div',
      { class: 'conteiner tela-titulo__centro' },
      pressStart(() => comecar()),
      el('span', { class: 'etiqueta' }, projeto.etiqueta),
      el('h1', { class: 'titulo-jogo', id: 'titulo' }, projeto.apelido.toUpperCase(), el('span', { class: 'sr-only' }, `: ${projeto.titulo}`)),
      el('div', { class: 'painel tela-titulo__diferencial' }, projeto.pitch.map((p) => el('p', {}, p))),
      el('button', { type: 'button', class: 'link-pular', onclick: () => comecar({ pularDireto: true }) }, 'Sem tempo? Pular direto pro resultado'),
    ),
    el(
      'div',
      { class: 'tela-titulo__personagens decorativo', 'aria-hidden': 'true' },
      imagemAnimada('gato-preto.webp', 'gato-preto-parado.png', { class: 'sprite personagem personagem--assombra tela-titulo__gato' }),
    ),
  );

  conteudo.replaceChildren(titulo, el('div', { class: 'chao decorativo', 'aria-hidden': 'true' }), lugarArena, lugarJogo);
  ligarControles();

  // No modo leitura não tem jogo: mostra o resultado e os detalhes direto.
  addEventListener('preferencia', (e) => {
    if (e.detail.chave === 'leitura' && e.detail.ligado && !comecou) resultado.then((r) => liberarMenu(r, { comResultado: true }));
    if (e.detail.chave === 'parar' || e.detail.chave === 'leitura') {
      if (movimentoReduzido()) fundoVideo.pause();
      else fundoVideo.play().catch(() => {});
    }
  });

  // toque nos personagens dispara a mesma animação do hover
  document.addEventListener('pointerdown', (e) => {
    const p = e.target.closest?.('.personagem');
    if (!p) return;
    p.classList.remove('ativo');
    void p.offsetWidth;
    p.classList.add('ativo');
  });
  document.addEventListener('animationend', (e) => e.target.classList?.remove('ativo'));
}
