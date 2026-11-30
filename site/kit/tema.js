// Preferências do visitante e pequenos efeitos: modo leitura, som e o código Konami.
// Nada é guardado no navegador: cada visita começa limpa, e recarregar zera tudo.

const prefs = {};
const ler = () => prefs;
const gravar = (parcial) => Object.assign(prefs, parcial);

/** Troca as imagens animadas pelo quadro parado (e volta). */
function trocarImagensAnimadas(parar) {
  document.querySelectorAll('img[data-animada]').forEach((img) => {
    img.src = parar ? img.dataset.parada : img.dataset.animada;
  });
}

export function aviso(texto) {
  document.querySelector('.aviso')?.remove();
  const caixa = document.createElement('div');
  caixa.className = 'aviso';
  caixa.setAttribute('role', 'status');
  caixa.textContent = texto;
  document.body.append(caixa);
  setTimeout(() => caixa.remove(), 3200);
}

/* ---------- Som (desligado por padrão, só toca depois de uma ação) ---------- */
let audio;
const MELODIAS = {
  vitoria: [523, 659, 784, 1047],
  gameover: [392, 330, 262, 196],
  moeda: [988, 1319],
  cursor: [660],
};
export function tocar(nome) {
  if (!ler().som) return;
  try {
    audio ||= new AudioContext();
    const notas = MELODIAS[nome] || [];
    notas.forEach((freq, i) => {
      const osc = audio.createOscillator();
      const vol = audio.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      const t = audio.currentTime + i * 0.11;
      vol.gain.setValueAtTime(0.05, t);
      vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      osc.connect(vol).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  } catch {
    /* navegador sem áudio: ignora */
  }
}

/* ---------- Botões de alternar (HUD e menu de opções) ---------- */
const ALTERNAVEIS = {
  leitura: {
    aplicar: (ligado) => {
      if (ligado) document.documentElement.dataset.leitura = 'on';
      else delete document.documentElement.dataset.leitura;
      trocarImagensAnimadas(ligado || Boolean(ler().parar));
    },
    texto: (ligado) => (ligado ? 'Modo leitura ligado: sem cenários nem animações.' : 'Modo leitura desligado.'),
  },
  som: {
    aplicar: () => {},
    texto: (ligado) => (ligado ? 'Som ligado: efeitos curtos no menu, em vitória e em GAME OVER.' : 'Som desligado.'),
  },
  parar: {
    aplicar: (ligado) => {
      if (ligado) document.documentElement.dataset.animacoes = 'off';
      else delete document.documentElement.dataset.animacoes;
      trocarImagensAnimadas(ligado);
    },
    texto: (ligado) => (ligado ? 'Animações paradas.' : 'Animações ligadas de novo.'),
  },
  crt: {
    aplicar: (ligado) => (ligado ? (document.documentElement.dataset.crt = 'on') : delete document.documentElement.dataset.crt),
    texto: (ligado) => (ligado ? 'Tela de tubo ligada.' : 'Tela de tubo desligada.'),
  },
};

function sincronizar(chave) {
  const ligado = Boolean(ler()[chave]);
  document.querySelectorAll(`[data-alternar="${chave}"]`).forEach((b) => b.setAttribute('aria-pressed', String(ligado)));
}

export function alternar(chave) {
  const ligado = !ler()[chave];
  gravar({ [chave]: ligado });
  ALTERNAVEIS[chave].aplicar(ligado);
  sincronizar(chave);
  if (ligado || chave !== 'som') tocar('moeda');
  aviso(ALTERNAVEIS[chave].texto(ligado));
  dispatchEvent(new CustomEvent('preferencia', { detail: { chave, ligado } }));
}

/** Liga todos os botões [data-alternar] da página. Pode ser chamada de novo sem duplicar. */
export function ligarControles(raiz = document) {
  raiz.querySelectorAll('[data-alternar]').forEach((b) => {
    if (b.dataset.ligado) return;
    b.dataset.ligado = '1';
    b.addEventListener('click', () => alternar(b.dataset.alternar));
  });
  Object.keys(ALTERNAVEIS).forEach(sincronizar);
  if (!ligarControles.konami) {
    ligarControles.konami = true;
    ligarKonami();
  }
}

/* ---------- Código Konami: liga a tela de tubo ---------- */
function ligarKonami() {
  const codigo = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let pos = 0;
  addEventListener('keydown', (e) => {
    const tecla = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    pos = tecla === codigo[pos] ? pos + 1 : tecla === codigo[0] ? 1 : 0;
    if (pos === codigo.length) {
      pos = 0;
      alternar('crt');
    }
  });
}
