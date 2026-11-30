// Lê o resultado.json de um projeto e o classifica num estado de jogo.
// Regra de ouro: só mostra sucesso quando o dado chegou e diz sucesso.
// Falta de dado nunca vira selo verde nem "zero falhas".

export const DIAS_PARA_ANTIGO = 7;
const STATUS = ['aprovado', 'falha', 'ignorado'];

export const CATEGORIAS = {
  autenticacao: { rotulo: 'Autenticação', cena: 'Token assombrado', sprite: 'fantasma-roxo' },
  permissao: { rotulo: 'Permissão', cena: 'Acesso só para administradores', sprite: 'olho-piramide' },
  estoque: { rotulo: 'Estoque', cena: 'O saldo não fechou', sprite: 'heroi-bigode' },
  contrato: { rotulo: 'Contrato', cena: 'Preso na teia do contrato', sprite: 'aranha-pendurada' },
  indisponibilidade: { rotulo: 'API indisponível', cena: 'Sem energia na API', sprite: 'rato-eletrico' },
  usuarios: { rotulo: 'Usuários', cena: 'Cadastro fora da regra', sprite: null },
  produtos: { rotulo: 'Produtos', cena: 'Produto fora da regra', sprite: null },
};

// Cenários de exemplo para o modo protótipo (?demo=...).
export const DEMOS = {
  sucesso: 'Todos os testes aprovados',
  parcial: 'Aprovado com testes pulados',
  'falha-unica': 'GAME OVER com uma falha',
  'falhas-multiplas': 'GAME OVER com várias falhas',
  'api-fora': 'API fora do ar durante a rodada',
  antigo: 'Execução antiga',
  indisponivel: 'Resultado indisponível',
  carregando: 'Carregando',
};

export function lerDemo() {
  const demo = new URLSearchParams(location.search).get('demo');
  return demo && demo in DEMOS ? demo : null;
}

function indisponivel(motivo) {
  return { estado: 'indisponivel', motivo };
}

/** Confere o formato. Devolve uma frase com o problema, ou null se estiver tudo certo. */
export function validar(d) {
  if (!d || typeof d !== 'object') return 'o arquivo não é um objeto JSON';
  if (d.schema !== 1) return 'versão de schema desconhecida';
  if (Number.isNaN(Date.parse(d.executadoEm))) return 'data da execução inválida';
  const t = d.totais;
  if (!t || !['aprovados', 'falhas', 'ignorados'].every((k) => Number.isInteger(t[k]) && t[k] >= 0)) {
    return 'totais ausentes ou inválidos';
  }
  if (!Array.isArray(d.testes)) return 'lista de testes ausente';
  if (d.testes.some((x) => !x || !x.id || !x.nome || !STATUS.includes(x.status))) {
    return 'algum teste está sem id, nome ou status válido';
  }
  const conta = (s) => d.testes.filter((x) => x.status === s).length;
  if (conta('aprovado') !== t.aprovados || conta('falha') !== t.falhas || conta('ignorado') !== t.ignorados) {
    return 'os totais não batem com a lista de testes';
  }
  return null;
}

/** Transforma um resultado válido no estado que a interface mostra. */
export function classificar(d, agora = new Date()) {
  const erro = validar(d);
  if (erro) return indisponivel(`O resultado publicado tem formato inesperado: ${erro}.`);

  const { aprovados, falhas, ignorados } = d.totais;
  if (aprovados + falhas + ignorados === 0) return indisponivel('A última execução registrada não rodou nenhum teste.');

  const executadoEm = new Date(d.executadoEm);
  const idadeDias = Math.max(0, (agora - executadoEm) / 864e5);
  const falhos = d.testes.filter((x) => x.status === 'falha');
  const porCategoria = {};
  for (const f of falhos) {
    const c = f.categoria in CATEGORIAS ? f.categoria : 'outros';
    porCategoria[c] = (porCategoria[c] || 0) + 1;
  }
  const categorias = Object.entries(porCategoria).sort((a, b) => b[1] - a[1]);

  return {
    estado: falhas > 0 ? 'falha' : ignorados > 0 ? 'parcial' : 'sucesso',
    antigo: idadeDias > DIAS_PARA_ANTIGO,
    idadeDias,
    executadoEm,
    pontos: aprovados, // 1 ponto por teste aprovado nesta rodada; não acumula entre rodadas
    totais: d.totais,
    falhos,
    ignorados: d.testes.filter((x) => x.status === 'ignorado'),
    categorias,
    dados: d,
  };
}

async function buscar(url) {
  let resposta;
  try {
    resposta = await fetch(url, { cache: 'no-store' });
  } catch {
    return { erro: 'Não foi possível alcançar o resultado publicado. Pode ser a rede ou o CI que ainda não publicou.' };
  }
  if (!resposta.ok) return { erro: `O resultado publicado não pôde ser lido (HTTP ${resposta.status}).` };
  try {
    return { json: await resposta.json() };
  } catch {
    return { erro: 'O resultado publicado não é um JSON válido.' };
  }
}

/** Carrega e classifica o resultado de um projeto. Nunca lança erro. */
export async function carregarResultado(projeto, demo = null) {
  if (!projeto.temExecucao) return { estado: 'sem-execucao' };

  if (demo) {
    const cenario = demo;
    if (cenario === 'carregando') return new Promise(() => {}); // fica carregando, de propósito
    if (!cenario || cenario === 'indisponivel') {
      return { ...indisponivel('Exemplo de resultado indisponível: o CI não publicou nada.'), demo: true };
    }
    const { json, erro } = await buscar(new URL(`../dados/exemplos/${cenario}.json`, import.meta.url).href);
    if (erro) return { ...indisponivel(erro), demo: true };
    if (json.executadoEm === 'RECENTE') json.executadoEm = new Date(Date.now() - 2 * 36e5).toISOString();
    json.projeto = projeto.id;
    return { ...classificar(json), demo: true };
  }

  const url = projeto.resultadoUrl;
  if (!url) return indisponivel('Ainda não há execução publicada.');
  const { json, erro } = await buscar(url);
  if (erro) return indisponivel(erro);
  // links do resultado podem vir relativos ao próprio resultado.json (ex.: "relatorio.html")
  for (const campo of ['relatorioUrl', 'execucaoUrl']) {
    if (typeof json?.[campo] === 'string') json[campo] = new URL(json[campo], url).href;
  }
  return classificar(json);
}

export function formatarData(data) {
  return data.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export function formatarIdade(dias) {
  if (dias < 1 / 24) return 'há poucos minutos';
  if (dias < 1) return `há ${Math.round(dias * 24)} h`;
  const d = Math.floor(dias);
  return d === 1 ? 'há 1 dia' : `há ${d} dias`;
}
