// Desenha o resultado de uma execução como estado de jogo.
// O tema reage ao dado real; a mensagem técnica fica sempre ao lado do efeito.

import { el, sprite, asset, linkOuAviso, movimentoReduzido, imagemAnimada } from './dom.js';
import { CATEGORIAS, DIAS_PARA_ANTIGO, formatarData, formatarIdade } from './resultado.js';
import { tocar } from './tema.js';

const VIDAS = 3;
const CORREDORES = ['corredor-azul', 'corredor-laranja', 'corredor-vermelho'];

/** Um dos corredores animados; com menos movimento, mostra o quadro parado. */
function corredor() {
  const nome = CORREDORES[Math.floor(Math.random() * CORREDORES.length)];
  return el(
    'div',
    { class: 'carregando decorativo', 'aria-hidden': 'true' },
    el('img', { class: 'balao sprite', src: asset('balao-thinking.png'), alt: '' }),
    imagemAnimada(`${nome}.webp`, `${nome}-parado.png`, { class: 'sprite' }),
  );
}

// Balão de reação ao lado do GAME OVER: muda com o tipo e a quantidade de falhas.
function balaoFalha(r) {
  const [cat] = r.categorias[0] || [];
  if (cat === 'indisponibilidade') return 'balao-xingamento';
  return r.totais.falhas === 1 ? 'balao-arrgh' : 'balao-explosao';
}

/** Selo curto para os cartões da página inicial. */
export function selo(r) {
  const base = (classe, icone, texto) =>
    el('span', { class: `selo selo--${classe}` }, el('span', { class: 'selo__icone', 'aria-hidden': 'true' }, icone), texto);
  switch (r.estado) {
    case 'carregando':
      return base('carregando', '…', 'Carregando resultado');
    case 'sucesso':
      return base('sucesso', '★', `Missão concluída · ${r.pontos} pontos`);
    case 'parcial':
      return base('parcial', '!', `${r.totais.aprovados} aprovados · ${r.totais.ignorados} pulados`);
    case 'falha':
      return base('falha', '✕', `GAME OVER · ${r.totais.falhas} ${r.totais.falhas === 1 ? 'falha' : 'falhas'}`);
    case 'sem-execucao':
      return base('neutro', '✎', 'Documentação: sem execução própria');
    default:
      return base('indisponivel', '?', 'Resultado indisponível');
  }
}

function coracoes(perdidos) {
  const vivos = VIDAS - perdidos;
  return el(
    'div',
    { class: 'vidas' },
    el(
      'div',
      { class: 'vidas__icones', 'aria-hidden': 'true' },
      Array.from({ length: VIDAS }, (_, i) => el('span', { class: `coracao coracao--${i} ${i < vivos ? '' : 'coracao--perdido'}` })),
    ),
    el('span', { class: 'vidas__texto', text: `Vidas: ${vivos} de ${VIDAS}` }),
  );
}

function totais(t) {
  const item = (rotulo, valor, classe) =>
    el('div', { class: `totais__item totais__item--${classe}` }, el('dt', { text: rotulo }), el('dd', { text: String(valor) }));
  return el(
    'dl',
    { class: 'totais' },
    item('Aprovados', t.aprovados, 'aprovado'),
    item('Falhas', t.falhas, 'falha'),
    item('Pulados', t.ignorados, 'ignorado'),
  );
}

function meta(r) {
  const d = r.dados;
  const partes = [`Executado em ${formatarData(r.executadoEm)} (${formatarIdade(r.idadeDias)})`];
  if (d.commit) partes.push(`commit ${d.commit}`);
  if (d.ambiente?.api) partes.push(d.ambiente.api);
  if (d.ambiente?.ferramenta) partes.push(d.ambiente.ferramenta);
  return el('p', { class: 'placar__meta', text: partes.join(' · ') });
}

function acoes(r) {
  return el(
    'div',
    { class: 'placar__acoes' },
    linkOuAviso(r.dados.relatorioUrl, 'Abrir relatório da rodada', { avisoTexto: 'Relatório não publicado' }),
    // rodada local não tem link de CI: o botão só aparece quando existe
    r.dados.execucaoUrl ? linkOuAviso(r.dados.execucaoUrl, 'Ver execução no GitHub', { classe: 'botao botao--secundario' }) : null,
  );
}

function listaFalhas(r) {
  return el(
    'details',
    { class: 'falhas', open: r.falhos.length <= 3 },
    el('summary', { text: `${r.falhos.length === 1 ? 'Qual teste falhou' : `Quais ${r.falhos.length} testes falharam`} e como investigar` }),
    el(
      'ul',
      { class: 'falhas__lista' },
      r.falhos.map((f) =>
        el(
          'li',
          {},
          el('code', { class: 'falhas__id', text: f.id }),
          ' ',
          el('strong', { text: f.nome }),
          f.categoria ? el('span', { class: 'falhas__categoria', text: CATEGORIAS[f.categoria]?.rotulo || f.categoria }) : null,
          f.mensagem ? el('span', { class: 'falhas__mensagem', text: f.mensagem }) : null,
        ),
      ),
    ),
    el('p', {
      class: 'falhas__dica',
      text: 'Para reproduzir: abra o relatório da rodada, procure o ID do caso e rode o mesmo teste localmente com o comando de "Como reproduzir".',
    }),
  );
}

function cenaFalha(r) {
  const sprites = r.categorias.map(([c]) => CATEGORIAS[c]?.sprite).filter(Boolean);
  const unicos = [...new Set(sprites)].slice(0, 3);
  if (r.totais.falhas === 1 || unicos.length <= 1) {
    const [cat] = r.categorias[0] || [];
    const info = CATEGORIAS[cat];
    return {
      classe: 'cena--unica',
      figuras: [
        sprite(balaoFalha(r), { classe: 'cena__balao' }),
        info?.sprite ? sprite(info.sprite, { classe: info.sprite === 'aranha-pendurada' ? 'balanca' : 'flutua' }) : null,
        sprite('game-over', { classe: 'cena__selo' }),
      ],
      legenda: info ? info.cena : 'Uma regra quebrou',
    };
  }
  return {
    classe: 'cena--multipla',
    figuras: [
      sprite(balaoFalha(r), { classe: 'cena__balao' }),
      el('div', { class: 'cena__grupo' }, unicos.map((s, i) => sprite(s, { classe: `flutua flutua--${i}` }))),
      sprite('game-over', { classe: 'cena__selo' }),
    ],
    legenda: `Falhas em ${r.categorias.length} frentes: ${r.categorias.map(([c, n]) => `${CATEGORIAS[c]?.rotulo || 'Outros'} (${n})`).join(', ')}`,
  };
}

/** Painel completo do resultado. Devolve o elemento; `aoMostrar` dispara animações. */
export function painel(r, { titulo = 'Resultado verificável' } = {}) {
  const raiz = el('div', { class: `placar placar--${r.estado}` });
  const aviso = el('p', { class: 'sr-only', 'aria-live': 'polite' });
  raiz.append(aviso);

  if (r.demo) {
    raiz.append(el('p', { class: 'placar__prototipo', text: 'PROTÓTIPO · dados de exemplo, não é uma execução real' }));
  }

  if (r.estado === 'carregando') {
    raiz.append(
      el('div', { class: 'placar__cena' }, corredor()),
      el('div', { class: 'placar__info' }, el('p', { class: 'placar__titulo pixel', text: 'Carregando resultado' }), el('p', { text: 'Buscando a última execução publicada.' })),
    );
    aviso.textContent = `${titulo}: carregando resultado.`;
    return raiz;
  }

  if (r.estado === 'indisponivel') {
    raiz.append(
      el('div', { class: 'placar__cena' }, sprite('dino', { classe: 'flutua' })),
      el(
        'div',
        { class: 'placar__info' },
        el('p', { class: 'placar__titulo pixel', text: 'Resultado indisponível' }),
        el('p', { text: r.motivo }),
        el('p', { class: 'placar__nota', text: 'Sem dado, não há pontuação nem selo: o placar só mostra o que foi executado de verdade.' }),
      ),
    );
    aviso.textContent = `${titulo}: resultado indisponível. ${r.motivo}`;
    return raiz;
  }

  if (r.antigo) {
    raiz.append(
      el(
        'p',
        { class: 'placar__antigo' },
        sprite('balao-sentido-aranha', { classe: 'decorativo' }),
        el('span', {
          text: `Última execução registrada: ${formatarData(r.executadoEm)}, ${formatarIdade(r.idadeDias)}. Pode não refletir o código atual (limite: ${DIAS_PARA_ANTIGO} dias).`,
        }),
      ),
    );
  }

  const info = el('div', { class: 'placar__info' });
  const cena = el('div', { class: 'placar__cena' });
  const contador = el('span', { class: 'contador', 'aria-hidden': 'true', text: '0' });
  const pontos = el(
    'p',
    { class: 'placar__pontos' },
    contador,
    el('span', { 'aria-hidden': 'true', text: ' pontos' }),
    el('span', { class: 'sr-only', text: `${r.pontos} pontos, um por teste aprovado nesta rodada` }),
  );

  let resumo;
  if (r.estado === 'falha') {
    const c = cenaFalha(r);
    cena.classList.add(c.classe);
    cena.append(...c.figuras.filter(Boolean));
    info.append(
      el('p', { class: 'placar__titulo pixel', text: 'GAME OVER' }),
      el('p', { class: 'placar__legenda', text: c.legenda }),
      coracoes(Math.min(r.totais.falhas, VIDAS)),
      pontos,
      totais(r.totais),
      meta(r),
      listaFalhas(r),
      acoes(r),
    );
    resumo = `GAME OVER: ${r.totais.falhas} ${r.totais.falhas === 1 ? 'teste falhou' : 'testes falharam'}, ${r.totais.aprovados} aprovados.`;
  } else {
    const parcial = r.estado === 'parcial';
    cena.append(sprite(parcial ? 'mais-1up' : 'mais-999-aura', { classe: 'cena__selo' }));
    info.append(
      el('p', { class: 'placar__titulo pixel', text: parcial ? 'Missão concluída com pulos' : 'Missão concluída' }),
      el('p', {
        class: 'placar__legenda',
        text: parcial
          ? `Nenhuma falha, mas ${r.totais.ignorados} ${r.totais.ignorados === 1 ? 'teste foi pulado' : 'testes foram pulados'}: a cobertura desta rodada é parcial.`
          : 'Todos os testes da rodada passaram.',
      }),
      pontos,
      totais(r.totais),
      meta(r),
      acoes(r),
    );
    resumo = `${parcial ? 'Missão concluída com testes pulados' : 'Missão concluída'}: ${r.totais.aprovados} aprovados, ${r.totais.falhas} falhas, ${r.totais.ignorados} pulados.`;
  }

  raiz.append(cena, info);
  aviso.textContent = `${titulo}: ${resumo}`;
  let mostrado = false;
  raiz.aoMostrar = () => {
    if (mostrado || raiz.offsetParent === null) return; // só uma vez, e só se estiver visível
    mostrado = true;
    animarPontos(contador, r.pontos);
    if (r.estado === 'falha') tocar('gameover');
    else tocar('vitoria');
  };
  return raiz;
}

/** Conta de 0 até o total, com "+1 ponto" saltando. Respeita movimento reduzido. */
export function animarPontos(contador, total) {
  if (movimentoReduzido() || total === 0) {
    contador.textContent = String(total);
    return;
  }
  const duracao = Math.min(1600, 120 + total * 45);
  const inicio = performance.now();
  const saltos = Math.min(total, 6);
  let feitos = 0;
  const caixa = contador.parentElement;
  const passo = (agora) => {
    const p = Math.min(1, (agora - inicio) / duracao);
    contador.textContent = String(Math.round(total * p));
    while (feitos < saltos && p >= (feitos + 1) / (saltos + 1)) {
      feitos += 1;
      const pop = el('span', { class: 'mais-um', 'aria-hidden': 'true', text: '+1 ponto' });
      caixa.append(pop);
      pop.addEventListener('animationend', () => pop.remove());
    }
    if (p < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}
