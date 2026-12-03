// Todo o texto deste projeto num lugar só, escrito em primeira pessoa.
// Sobre mim, só o geral: nome, áreas de interesse e links. Nada de cargo ou currículo.

const USUARIO = 'felipeccguimaraes003-png';
const REPO = 'serverest-testes-api-pytest';

export const PERFIL = {
  nome: 'Felipe Guimarães',
  palavras: ['Python', 'pytest', 'APIs REST', 'Postman', 'SQL', 'Automação de testes'],
  links: {
    github: `https://github.com/${USUARIO}`,
    linkedin: 'https://www.linkedin.com/in/felipecguimar%C3%A3es/',
  },
};

export const PROJETO = {
  id: 'pytest',
  titulo: 'Testes de API da ServeRest com pytest',
  apelido: 'O saldo fecha?',
  etiqueta: 'TESTES DE API',
  temExecucao: true,
  // Troque para true quando o repositório estiver no GitHub.
  publicado: true,
  repoUrl: `https://github.com/${USUARIO}/${REPO}`,
  resultadoUrl: new URL('../resultado.json', import.meta.url).href,

  // Tela inicial
  pitch: [
    'Escrevi 30 testes pra descobrir se uma loja de mentira mente sobre o próprio estoque.',
    'Aperta o START: eu reproduzo a última rodada do pytest na sua frente, requisição por requisição. Os tempos são reais. A trilha sonora é imaginária.',
  ],

  // Replay
  abertura: {
    fala: 'Bora! Subi a ServeRest no Docker, rodei o pytest e gravei tudo. Agora vou repetir a rodada aqui, devagar, pra dar pra ver.',
  },
  fases: [
    {
      prefixo: 'AUTH',
      titulo: 'AUTENTICAÇÃO',
      personagens: ['kakashi'],
      cenario: 'cenario-quarto-console.webp',
      fala: 'Primeiro, a porta. Se a API deixa qualquer um entrar sem token, nem adianta testar o resto. Kakashi na portaria.',
    },
    {
      prefixo: 'USER',
      titulo: 'USUÁRIOS',
      personagens: ['naruto'],
      cenario: 'cenario-chuva-roxa.webp',
      fala: 'Cadastro de gente. Vou tentar criar clones com o mesmo e-mail. Dattebayo: a API tem que dizer não.',
    },
    {
      prefixo: 'PROD',
      titulo: 'PRODUTOS',
      personagens: ['link'],
      cenario: 'cenario-campo-musica.webp',
      fala: 'Só administrador mexe no catálogo. Usuário comum tentando cadastrar ou apagar produto? 403, com todo o carinho.',
    },
    {
      prefixo: 'CART',
      titulo: 'CARRINHO E ESTOQUE',
      personagens: ['jake'],
      cenario: 'cenario-casa-arvore.webp',
      fala: 'A fase do chefão. Coloco produto no carrinho, cancelo, concluo, e confiro o saldo a cada passo. É aqui que o saldo fecha… ou não.',
    },
    {
      prefixo: 'CONT',
      titulo: 'CONTRATO',
      personagens: ['bmo'],
      cenario: 'cenario-noite-estrelada.webp',
      fala: 'Agora o formato. Jogo cada resposta no caldeirão do JSON Schema e vejo se sai poção ou gororoba. O BMO confere campo por campo.',
    },
  ],
  final: {
    sucesso: 'Zerado! A porta tá trancada, o saldo fechou e o contrato tá em dia. Pode mandar pro deploy… depois de um café.',
    falha: 'Deu ruim em {n}. Calma: é pra isso que teste existe. O ID e a mensagem estão aí embaixo, é só seguir a trilha.',
  },

  // Abas (liberadas depois do replay)
  porque: [
    'Numa loja, o bug que mais dói não é o botão torto: é o estoque que não bate. Vende o que não tem, devolve o que não saiu, e o financeiro descobre no fim do mês.',
    'Então escolhi a ServeRest (uma loja de mentira feita pra estudar teste de API) e foquei no carrinho: criar baixa o estoque, cancelar devolve, concluir mantém. Conferido antes e depois, toda vez.',
    'O resto (login, usuários, produtos, contrato) está aqui porque um carrinho só funciona se a porta, o cadastro e o catálogo funcionarem antes.',
  ],
  competencias: ['Python', 'pytest', 'requests', 'fixtures', 'jsonschema', 'Docker', 'GitHub Actions'],
  fluxo: [
    'Subo a ServeRest limpinha num container Docker.',
    'Cada teste monta a própria massa: admin, cliente, token e produto. Nada compartilhado, nada de "funciona na minha máquina".',
    'Leio o saldo, faço a operação, leio o saldo de novo. Se a conta não fecha, o teste grita.',
    'No fim, os testes apagam tudo o que criaram, na ordem que a API permite (carrinho, produto, usuário).',
    'Um plugin de pytest deste projeto grava o resultado.json com cada requisição. É ele que alimenta o replay desta página.',
  ],
  ferramentas: [
    ['pytest', 'Acha os testes, roda e compara esperado com obtido. O juiz da partida.'],
    ['fixtures', 'Preparam e limpam a massa de cada teste. O contrarregra.'],
    ['requests', 'Faz as chamadas HTTP. O mensageiro.'],
    ['Faker pt_BR', 'Inventa nomes brasileiros a cada rodada. O figurinista.'],
    ['jsonschema', 'Confere campos e tipos das respostas. O fiscal do contrato.'],
    ['pytest-html', 'Gera o relatório HTML. O cronista.'],
    ['Docker', 'Sobe a ServeRest limpa em localhost:3000. O palco.'],
    ['GitHub Actions', 'Roda tudo a cada push e publica esta página. O estagiário que nunca dorme.'],
  ],
  decisoes: [
    'Cliente HTTP pequeno: só base URL, headers e timeout. As asserções ficam à vista no teste, nada escondido em helper mágico.',
    'Cada teste limpa a própria bagunça. Uma falha não contamina a próxima.',
    'API local em Docker no CI: dados limpos e sem disputar o limite de requisições do ambiente público.',
    'Os números desta página vêm só da execução. Se a API cair, aparece "API indisponível", não um selo verde mentiroso.',
  ],
  cobertura: [
    ['Autenticação', 'Login válido; senha ou e-mail errados; token ausente ou inventado.', 'Alta'],
    ['Usuários', 'Cadastro; e-mail duplicado; PUT com ID novo; não exclui usuário com carrinho.', 'Alta'],
    ['Produtos', 'Só admin cadastra e exclui; nome repetido; edição; não exclui produto em carrinho.', 'Alta'],
    ['Carrinho e estoque', 'Criar baixa; cancelar devolve; concluir mantém; sem estoque; duplicados.', 'Crítica'],
    ['Contrato e entradas', 'Schemas de login, listas e carrinho; e-mail, preço e campo vazio inválidos.', 'Média'],
  ],
  limites: [
    'Não testa carga nem desempenho. Isso é outro jogo.',
    'Só testo o que o Swagger da ServeRest documenta. Regra que não está escrita vira pergunta, não teste.',
  ],
  reproduzir: {
    intro: 'Quer ver com os próprios olhos? Cinco comandos e você tem a mesma rodada na sua máquina.',
    requisitos: ['Python 3.12 ou mais novo', 'Docker Desktop aberto', 'Git'],
    comandos: [
      ['1. Subir a ServeRest', 'docker run -d --name serverest -p 3000:3000 paulogoncalvesbh/serverest:3.5.0'],
      ['2. Baixar o projeto', `git clone https://github.com/${USUARIO}/${REPO}.git; cd ${REPO}`],
      ['3. Instalar as dependências', 'python -m venv .venv; .venv\\Scripts\\Activate.ps1; pip install -r requirements.txt'],
      ['4. Rodar os testes', 'pytest'],
      ['5. Ver esta página com a sua rodada', 'python -m http.server 8000 --directory site'],
    ],
  },
};
