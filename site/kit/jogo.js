// Replay da última rodada do pytest. Cada teste vira um passo visível:
// o personagem da fase explica o caso, o console mostra as requisições reais
// (método, rota, status e tempo), o Pac-Man come um ponto e o HUD pontua.
// Os números são os da execução gravada no resultado.json; só o ritmo é de replay.

import { el, sprite, asset, imagemAnimada, movimentoReduzido } from './dom.js';
import { tocar } from './tema.js';
import { painel } from './placar.js';

const ONOMATOPEIAS = ['POW!', 'BAM!', 'WHAM!', 'ZAP!', 'BOOM!'];
const VELOCIDADES = [1, 2, 4];

// Participação especial: um personagem por teste, um de cada vez, sem repetir até a lista acabar.
// No palco ficam no máximo dois: o anfitrião da fase e o convidado do teste.
// [imagem, o que ele faz, é animado?]
const CONVIDADOS = [
  ['rato-eletrico', 'pula', false],
  ['fantasma-roxo', 'flutua', false],
  ['livro', 'flutua', true],
  ['dino', 'pula', false],
  ['olho-piramide', 'gira', false],
  ['gato-preto', 'espreita', true],
  ['caldeirao', 'borbulha', true],
  ['nyan', 'voa', true],
];

/** Agrupa os testes nas fases, na ordem das fases, pelo prefixo do ID. */
function agrupar(testes, fases) {
  return fases
    .map((f) => ({ ...f, testes: testes.filter((t) => t.id.startsWith(`SR-${f.prefixo}-`)) }))
    .filter((f) => f.testes.length);
}

const relogio = (ms) => {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}.${String(Math.floor((ms % 1000) / 100))}`;
};

/* ---------- HUD ao vivo: tempo, vida, dano, dinheiro e estrelas de fase ---------- */
function hudVivo(total, nFases) {
  const tempo = el('dd', { class: 'pixel', text: '00:00.0' });
  const vida = el('span', { class: 'barra__cheio', style: '--p:0%' });
  const dano = el('span', { class: 'barra__cheio', style: '--p:0%' });
  const rotVida = el('dt', {}, `Aprovados: 0 de ${total}`);
  const rotDano = el('dt', {}, 'Falhas: 0');
  const dinheiro = el('dd', { class: 'pixel', text: '$00000000' });
  const estrelas = Array.from({ length: nFases }, () => el('img', { class: 'sprite estrela', src: asset('estrela.png'), alt: '' }));
  const rotEstrelas = el('dt', {}, `Fases: 0 de ${nFases}`);
  const raiz = el(
    'section',
    { class: 'hud-rodada hud-rodada--vivo', 'aria-label': 'Placar ao vivo' },
    sprite('hud-punho', { classe: 'hud-rodada__punho' }),
    el(
      'dl',
      { class: 'hud-rodada__dados' },
      el('div', { class: 'hud-rodada__tempo' }, el('dt', {}, 'Tempo real dos testes'), tempo),
      el('div', { class: 'hud-rodada__vida' }, rotVida, el('dd', {}, el('span', { class: 'barra' }, vida))),
      el('div', { class: 'hud-rodada__dano' }, rotDano, el('dd', {}, el('span', { class: 'barra barra--vermelha' }, dano))),
      el('div', { class: 'hud-rodada__dinheiro' }, el('dt', {}, 'Pontos'), dinheiro),
      el('div', { class: 'hud-rodada__procurado' }, rotEstrelas, el('dd', { 'aria-hidden': 'true' }, estrelas)),
    ),
  );
  return {
    raiz,
    atualizar({ ms, aprovados, falhas, fases }) {
      tempo.textContent = relogio(ms);
      vida.style.setProperty('--p', `${(aprovados / total) * 100}%`);
      dano.style.setProperty('--p', `${(falhas / total) * 100}%`);
      rotVida.textContent = `Aprovados: ${aprovados} de ${total}`;
      rotDano.textContent = `Falhas: ${falhas}`;
      dinheiro.textContent = `$${String(aprovados).padStart(8, '0')}`;
      rotEstrelas.textContent = `Fases: ${fases} de ${nFases}`;
    },
    pular() {
      dinheiro.classList.remove('pula');
      void dinheiro.offsetWidth;
      dinheiro.classList.add('pula');
    },
    acenderEstrela(i) {
      estrelas[i]?.classList.add('estrela--acesa', 'estrela--nova');
    },
  };
}

/**
 * Monta a arena. `r` é o resultado classificado (de carregarResultado).
 * Devolve { raiz, iniciar(), pular() }.
 */
export function criarArena({ r, projeto, aoTerminar, aoDeNovo }) {
  let velocidade = 1;
  let pausado = false;
  let pulando = false;

  const esperar = async (ms) => {
    let falta = ms;
    while (falta > 0 && !pulando) {
      await new Promise((ok) => setTimeout(ok, 40));
      if (!pausado) falta -= 40 * velocidade;
    }
  };

  /* --- peças da tela --- */
  const testes = r.dados?.testes || [];
  const fases = agrupar(testes, projeto.fases);
  const hud = hudVivo(testes.length || 1, fases.length || 5);

  const fundo = el('div', { class: 'palco__fundo' });
  const cartaoFase = el('div', { class: 'palco__fase', 'aria-hidden': 'true' });
  const lugarPersonagem = el('div', { class: 'palco__personagem' });
  const fala = el('p', { class: 'palco__fala', hidden: true });
  const efeitos = el('div', { class: 'palco__efeitos', 'aria-hidden': 'true' });
  const corredores = el('div', { class: 'palco__corredores', 'aria-hidden': 'true' });
  const lugarConvidado = el('div', { class: 'palco__convidado', 'aria-hidden': 'true' });
  const palco = el('div', { class: 'palco' }, fundo, lugarPersonagem, lugarConvidado, corredores, fala, cartaoFase, efeitos);

  const consoleLista = el('ol', { class: 'console__linhas' });
  const consoleCaixa = el(
    'div',
    { class: 'console', role: 'log', 'aria-live': 'off', 'aria-label': 'Console do pytest' },
    el('p', { class: 'console__barra' }, el('span', { 'aria-hidden': 'true' }, '● ● ●'), ' pytest — replay da rodada'),
    consoleLista,
  );

  const pontos = Array.from({ length: testes.length }, () => el('span', { class: 'pista__ponto' }));
  const comedor = imagemAnimada('pacman.webp', 'pacman-parado.png', { class: 'pista__pacman' });
  const fimPista = el('span', { class: 'pista__fim' });
  const pista = el('div', { class: 'pista', 'aria-hidden': 'true' }, el('div', { class: 'pista__pontos' }, pontos), comedor, fimPista);

  const anuncio = el('p', { class: 'sr-only', 'aria-live': 'polite' });

  const botaoPausa = el('button', { type: 'button', class: 'botao botao--secundario', 'aria-pressed': 'false' }, '❚❚ PAUSAR');
  const botaoVel = el('button', { type: 'button', class: 'botao botao--secundario' }, '⏩ VELOCIDADE 1X');
  const botaoPular = el('button', { type: 'button', class: 'botao botao--vermelho' }, '⏭ PULAR PRO FINAL');
  const controles = el('div', { class: 'arena__controles' }, botaoPausa, botaoVel, botaoPular);

  const fim = el('div', { class: 'arena__fim', hidden: true });

  // As peças entram uma de cada vez: primeiro o palco, depois o console, o placar e a pista.
  for (const peca of [hud.raiz, consoleCaixa, pista]) peca.classList.add('arena__peca', 'arena__peca--oculta');
  const revelar = (peca) => {
    if (!peca.classList.contains('arena__peca--oculta')) return;
    peca.classList.remove('arena__peca--oculta');
    if (!pulando) peca.classList.add('arena__peca--entra');
  };

  const raiz = el(
    'section',
    { class: 'arena', id: 'arena', 'aria-label': 'Replay da rodada de testes' },
    el('div', { class: 'conteiner arena__grade' },
      hud.raiz,
      el('div', { class: 'arena__corpo' }, palco, consoleCaixa),
      pista,
      controles,
      fim,
      anuncio,
    ),
  );

  botaoPausa.addEventListener('click', () => {
    pausado = !pausado;
    botaoPausa.setAttribute('aria-pressed', String(pausado));
    botaoPausa.textContent = pausado ? '▶ CONTINUAR' : '❚❚ PAUSAR';
    raiz.classList.toggle('arena--pausada', pausado);
  });
  botaoVel.addEventListener('click', () => {
    velocidade = VELOCIDADES[(VELOCIDADES.indexOf(velocidade) + 1) % VELOCIDADES.length];
    botaoVel.textContent = `⏩ VELOCIDADE ${velocidade}X`;
    raiz.style.setProperty('--vel', velocidade);
    tocar('cursor');
  });
  botaoPular.addEventListener('click', () => pular());
  raiz.addEventListener('click', (e) => {
    if (e.target.closest('[data-acao="de-novo"]')) aoDeNovo?.();
  });

  /* --- efeitos --- */
  const linha = (classe, ...partes) => {
    const li = el('li', { class: `console__linha console__linha--${classe}` }, ...partes);
    consoleLista.append(li);
    consoleCaixa.scrollTop = consoleCaixa.scrollHeight; // rola só o console, não a página
    return li;
  };

  // Balão de quadrinho: borda preta, fundo com retícula de jornal e o texto tremendo.
  const onomatopeia = (texto, { x = 50, y = 30, cor = 'amarela', giro = -8 } = {}) => {
    if (pulando) return;
    efeitos.querySelectorAll('.onomatopeia').forEach((o) => o.remove()); // um balão por vez
    const b = el(
      'span',
      { class: `onomatopeia onomatopeia--${cor}`, style: `left:${x}%;top:${y}%;--giro:${giro}deg` },
      el(
        'span',
        { class: 'onomatopeia__corpo' },
        el('span', { class: 'onomatopeia__borda' }),
        el('span', { class: 'onomatopeia__fundo' }),
        el('span', { class: 'onomatopeia__texto', text: texto }),
      ),
    );
    efeitos.append(b);
    // sai quando a animação termina (respeita o PAUSAR); sem animação, sai pelo relógio
    b.addEventListener('animationend', (e) => e.target === b && b.remove());
    if (movimentoReduzido()) setTimeout(() => b.remove(), 1900);
  };

  let proximoConvidado = 0;
  const chamarConvidado = () => {
    if (pulando) return;
    const [nome, acao, animado] = CONVIDADOS[proximoConvidado++ % CONVIDADOS.length];
    const attrs = { class: `convidado convidado--${acao}`, alt: '' };
    lugarConvidado.replaceChildren(
      animado ? imagemAnimada(`${nome}.webp`, `${nome}-parado.png`, attrs) : el('img', { ...attrs, src: asset(`${nome}.png`) }),
    );
  };
  const dispensarConvidado = () => {
    const c = lugarConvidado.firstElementChild;
    if (!c) return;
    c.classList.add('convidado--sai');
    setTimeout(() => c.remove(), 280);
  };

  // Mario e Sonic sempre correm juntos, cruzando o palco na troca de fase.
  const correrDupla = () => {
    if (pulando) return;
    const dupla = el(
      'span',
      { class: 'dupla' },
      imagemAnimada('corredor-vermelho.webp', 'corredor-vermelho-parado.png', { class: 'dupla__mario' }),
      imagemAnimada('corredor-azul.webp', 'corredor-azul-parado.png', { class: 'dupla__sonic' }),
    );
    corredores.replaceChildren(dupla);
    dupla.addEventListener('animationend', () => dupla.remove());
  };

  const falar = (texto) => {
    fala.hidden = false;
    fala.textContent = texto;
    fala.classList.remove('palco__fala--nova');
    void fala.offsetWidth;
    fala.classList.add('palco__fala--nova');
  };

  const trocarPersonagem = (nomes) => {
    lugarPersonagem.replaceChildren(
      ...nomes.map((n, i) =>
        n === 'naruto'
          ? el('img', { class: `personagem-fase personagem-fase--${i}`, src: asset('naruto.png'), alt: '' })
          : imagemAnimada(`${n}.webp`, `${n}-parado.png`, { class: `personagem-fase personagem-fase--${i}` }),
      ),
    );
  };

  /* --- placar --- */
  const estado = { ms: 0, aprovados: 0, falhas: 0, fases: 0, feitos: 0 };
  const andarPacman = () => {
    pontos[estado.feitos - 1]?.classList.add('pista__ponto--comido');
    comedor.style.setProperty('--progresso', estado.feitos / Math.max(1, testes.length));
  };

  /* --- um teste --- */
  async function rodarTeste(t) {
    linha('caso', el('span', { class: 'console__id', text: t.id }), ` ${t.nome}`);
    if (t.explicacao) falar(t.explicacao);
    chamarConvidado();
    await esperar(500);

    const chamadas = t.chamadas || [];
    const preparo = chamadas.filter((c) => c.fase === 'preparo');
    const doTeste = chamadas.filter((c) => c.fase !== 'preparo');
    if (preparo.length) {
      const rotas = [...new Set(preparo.map((c) => `${c.metodo} ${c.rota.split('/')[1]}`))].join(', ');
      linha('preparo', `  preparo da massa: ${preparo.length} ${preparo.length === 1 ? 'chamada' : 'chamadas'} (${rotas})`);
      await esperar(260);
    }
    const notas = t.notas || [];
    for (const n of notas.filter((n) => n.includes('antes'))) {
      linha('nota', '  ◆ ', n);
      await esperar(240);
    }
    for (const c of doTeste) {
      const tipo = c.status >= 500 ? 'erro' : c.status >= 400 ? 'recusa' : 'ok';
      linha(
        'chamada',
        el('span', { class: 'console__metodo', text: `  ${c.metodo.padEnd(6)}` }),
        el('span', { class: 'console__rota', text: c.rota }),
        ' → ',
        el('span', { class: `console__status console__status--${tipo}`, text: String(c.status) }),
        el('span', { class: 'console__ms', text: ` · ${c.ms} ms` }),
      );
      await esperar(200);
    }
    for (const n of notas.filter((n) => !n.includes('antes'))) {
      linha('nota', '  ◆ ', n);
      await esperar(240);
    }

    estado.ms += t.duracaoMs || 0;
    estado.feitos += 1;
    if (t.status === 'aprovado') {
      estado.aprovados += 1;
      linha('passou', `  ✔ PASSOU${t.duracaoMs != null ? ` · ${t.duracaoMs} ms` : ''}`);
      tocar('moeda');
      hud.pular();
      if (!pulando) {
        const pop = el('span', { class: 'mais-um', 'aria-hidden': 'true', text: '+$1' });
        efeitos.append(pop);
        pop.addEventListener('animationend', () => pop.remove());
      }
    } else if (t.status === 'falha') {
      estado.falhas += 1;
      linha('falhou', `  ✕ FALHOU: ${t.mensagem || 'sem mensagem'}`);
      tocar('gameover');
      onomatopeia('ARRGH!', { x: 55, y: 18, cor: 'vermelha', giro: 6 });
      raiz.classList.add('arena--tremendo');
      setTimeout(() => raiz.classList.remove('arena--tremendo'), 450);
    } else {
      linha('pulou', `  – PULADO: ${t.mensagem || ''}`);
    }
    andarPacman();
    hud.atualizar(estado);
    await esperar(t.status === 'falha' ? 1100 : 450);
    dispensarConvidado();
    await esperar(250);
  }

  /* --- uma fase --- */
  async function rodarFase(f, i) {
    fundo.style.backgroundImage = `url('${asset(f.cenario)}')`;
    fundo.classList.remove('palco__fundo--entra');
    void fundo.offsetWidth;
    fundo.classList.add('palco__fundo--entra');
    cartaoFase.replaceChildren(el('span', { class: 'palco__fase-num', text: `FASE ${i + 1}/${fases.length}` }), el('span', { class: 'palco__fase-nome', text: f.titulo }));
    cartaoFase.classList.remove('palco__fase--ativa');
    void cartaoFase.offsetWidth;
    cartaoFase.classList.add('palco__fase--ativa');
    // troca de fase: o palco esvazia, Mario e Sonic passam correndo e o anfitrião entra
    lugarPersonagem.replaceChildren();
    lugarConvidado.replaceChildren();
    efeitos.replaceChildren();
    fala.hidden = true;
    correrDupla();
    await esperar(1300);
    trocarPersonagem(f.personagens);
    falar(f.fala);
    anuncio.textContent = `Fase ${i + 1}: ${f.titulo}. ${f.testes.length} testes.`;
    linha('fase', `── FASE ${i + 1} · ${f.titulo} · ${f.testes.length} casos ──`);
    if (i === 0) revelar(pista);
    await esperar(2400);

    const antes = estado.falhas;
    for (const t of f.testes) await rodarTeste(t);

    if (estado.falhas === antes) {
      estado.fases += 1;
      hud.acenderEstrela(i);
      hud.atualizar(estado);
      tocar('vitoria');
      onomatopeia(ONOMATOPEIAS[i % ONOMATOPEIAS.length], { x: 62, y: 26, cor: ['amarela', 'azul', 'verde', 'rosa', 'amarela'][i % 5], giro: i % 2 ? 7 : -7 });
      linha('fase-ok', `★ fase ${f.titulo.toLowerCase()} limpa`);
    } else {
      onomatopeia('OUCH!', { x: 58, y: 22, cor: 'vermelha' });
      linha('fase-falha', `☆ fase ${f.titulo.toLowerCase()} com falha: estrela perdida`);
    }
    await esperar(1500);
  }

  /* --- abertura --- */
  async function abertura() {
    fundo.style.backgroundImage = `url('${asset('cenario-estrada.webp')}')`;
    fundo.classList.add('palco__fundo--estrada');
    onomatopeia('READY?', { x: 50, y: 24, cor: 'azul', giro: -6 });
    falar(projeto.abertura.fala);
    await esperar(1400);
    revelar(consoleCaixa);
    linha('comando', '$ pytest');
    linha('info', `replay da rodada de ${r.executadoEm.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} · commit ${r.dados.commit || '?'}`);
    if (r.dados.ambiente?.ferramenta) linha('info', `${r.dados.ambiente.ferramenta} · API em ${r.dados.ambiente.baseUrl || '?'}`);
    linha('info', `coletados ${testes.length} casos em ${fases.length} fases. os tempos em ms são os reais.`);
    anuncio.textContent = `Replay da rodada de testes começou: ${testes.length} casos em ${fases.length} fases.`;
    await esperar(1600);
    revelar(hud.raiz);
    onomatopeia('GO!', { x: 50, y: 26, cor: 'verde', giro: 6 });
    await esperar(1600);
    fundo.classList.remove('palco__fundo--estrada');
  }

  /* --- final --- */
  async function final() {
    const { aprovados, falhas, ignorados } = r.totais;
    const segundos = r.dados.duracaoSegundos;
    const resumo = [falhas && `${falhas} failed`, `${aprovados} passed`, ignorados && `${ignorados} skipped`].filter(Boolean).join(', ');
    linha(falhas ? 'resumo-falha' : 'resumo', `====== ${resumo}${segundos != null ? ` in ${segundos}s` : ''} ======`);
    cartaoFase.classList.remove('palco__fase--ativa');
    lugarConvidado.replaceChildren();

    // o Pac-Man termina a pista e some; no lugar dele, o veredito
    fimPista.textContent = falhas === 0 ? 'MISSÃO COMPLETA!' : `MISSÃO COM ${falhas} ${falhas === 1 ? 'FALHA' : 'FALHAS'}`;
    pista.classList.add('pista--fim', falhas === 0 ? 'pista--completa' : 'pista--falha');

    if (falhas === 0) {
      fundo.style.backgroundImage = `url('${asset('cenario-noite-estrelada.webp')}')`;
      trocarPersonagem(['aranha-pose']);
      falar(projeto.final.sucesso);
      onomatopeia('KABOOM!', { x: 50, y: 20, giro: -6 });
      tocar('vitoria');
    } else {
      fundo.style.backgroundImage = `url('${asset('cenario-chuva-roxa.webp')}')`;
      trocarPersonagem(['gato-preto']);
      falar(projeto.final.falha.replace('{n}', String(falhas)));
      onomatopeia('GAME OVER', { x: 50, y: 16, cor: 'vermelha', giro: -4 });
    }
    anuncio.textContent = `Fim do replay: ${aprovados} aprovados, ${falhas} falhas, ${ignorados} pulados.`;

    // Tela final: ONE MORE TIME
    const resultado = painel(r, { titulo: projeto.titulo });
    fim.replaceChildren(
      el(
        'div',
        { class: 'fim__tela' },
        imagemAnimada('cenario-one-more-time.webp', 'cenario-one-more-time-parado.webp', { class: 'fim__imagem', alt: '' }),
        el(
          'div',
          { class: 'fim__botoes' },
          el('button', { type: 'button', class: 'botao', 'data-acao': 'de-novo' }, '↻ ONE MORE TIME'),
          el('a', { class: 'botao botao--secundario', href: '#jogo', 'data-acao': 'detalhes' }, 'VER OS DETALHES ▼'),
        ),
      ),
      resultado,
    );
    fim.hidden = false;
    controles.hidden = true;
    requestAnimationFrame(() => resultado.aoMostrar?.());
    fim.scrollIntoView({ behavior: pulando ? 'auto' : 'smooth', block: 'start' });
  }

  async function iniciar() {
    if (!r.dados) {
      // sem rodada publicada: mostra o motivo direto
      fim.replaceChildren(painel(r, { titulo: projeto.titulo }));
      fim.hidden = false;
      controles.hidden = true;
      aoTerminar?.(r);
      return;
    }
    hud.atualizar(estado);
    await abertura();
    for (const [i, f] of fases.entries()) await rodarFase(f, i);
    await final();
    aoTerminar?.(r);
  }

  function pular() {
    pulando = true;
    pausado = false;
    raiz.classList.add('arena--pulando');
    [hud.raiz, consoleCaixa, pista].forEach(revelar);
  }

  return { raiz, iniciar, pular };
}
