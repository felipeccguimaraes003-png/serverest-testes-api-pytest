// Ajudante mínimo para criar elementos sem innerHTML: texto vindo do resultado.json
// entra sempre como texto, nunca como HTML.

export function el(tag, attrs = {}, ...filhos) {
  const no = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') no.className = v;
    else if (k === 'text') no.textContent = v;
    else if (k.startsWith('on')) no.addEventListener(k.slice(2), v);
    else no.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) {
    if (f == null || f === false) continue;
    no.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
  return no;
}

// Endereço das imagens a partir do próprio kit: funciona no portfólio e no site de cada projeto.
export const asset = (caminho) => new URL(`../assets/img/${caminho}`, import.meta.url).href;

export function sprite(nome, { alt = '', classe = '' } = {}) {
  return el('img', {
    src: asset(`${nome}.png`),
    alt,
    'aria-hidden': alt ? null : 'true',
    class: `sprite ${classe}`.trim(),
    loading: 'lazy',
    decoding: 'async',
  });
}

export function linkOuAviso(url, texto, { externo = true, classe = 'botao', avisoTexto } = {}) {
  if (!url) {
    return el('span', { class: `${classe} botao--desativado`, 'aria-disabled': 'true' }, avisoTexto || `${texto} (em breve)`);
  }
  return el(
    'a',
    { href: url, class: classe, target: externo ? '_blank' : null, rel: externo ? 'noopener' : null },
    texto,
    externo ? el('span', { class: 'sr-only', text: ' (abre em nova aba)' }) : null,
  );
}

// As animações ficam ligadas por padrão: quem quiser desliga no botão "Parar animações"
// (ou no modo leitura). A preferência do sistema só deixa a rolagem sem efeito.
export const movimentoReduzido = () =>
  document.documentElement.dataset.animacoes === 'off' || document.documentElement.dataset.leitura === 'on';

/** Imagem animada (GIF/WebP) que troca para o quadro parado quando as animações estão desligadas. */
export function imagemAnimada(animada, parada, attrs = {}) {
  return el('img', {
    ...attrs,
    src: asset(movimentoReduzido() ? parada : animada),
    'data-animada': asset(animada),
    'data-parada': asset(parada),
    alt: attrs.alt ?? '',
  });
}

// A fonte pixelada embola acentos em tamanho pequeno. O rótulo visível vai sem acento
// e o leitor de tela recebe o texto correto.
export const semAcento = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '');
export function rotuloPixel(texto) {
  if (semAcento(texto) === texto) return texto;
  return el('span', {}, el('span', { 'aria-hidden': 'true' }, semAcento(texto)), el('span', { class: 'sr-only' }, texto));
}
