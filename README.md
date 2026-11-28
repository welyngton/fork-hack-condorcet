# Paradoxo de Condorcet: ciclos, distâncias e agendas

Ensaio interativo sobre **teoria da escolha social**, escrito em JavaScript puro
(módulos ES nativos, sem frameworks e sem etapa de build obrigatória).

Três vizinhos decidem quanto investir na praça e na iluminação da rua. Cada um
tem um ponto ideal num mapa 2D e vota sempre na proposta mais próxima. O site
mostra, em quatro seções interativas:

1. **O ciclo**: os planos A, B e C formam um ciclo de Condorcet (A vence B, B vence C,
   C vence A, sempre 2 a 1), e a ordem de uma agenda em duas etapas define o vencedor.
2. **Quanto pesa cada preferência?**: comparação pela soma das distâncias (ou pela
   maior distância), com plano em teste arrastável, ideais arrastáveis, limites de
   investimento e cálculo do ótimo (problema de programação não linear). Inclui o
   caso de um só tema (eleitor mediano).
3. **A ordem das votações**: tour em 5 passos mostrando como quem organiza a pauta
   leva a decisão, com votos majoritários, a um plano pior para os outros dois
   (teorema de McKelvey).
4. **Teste a ordem**: o usuário escolhe o proponente e monta sua própria sequência
   clicando no mapa, com tabela de rodadas, desfazer e sugestão automática.

> Reimplementação independente, inspirada no ensaio
> [aldomonteiro.com.br/condorcet](https://aldomonteiro.com.br/condorcet/). Todo o
> código, os textos e o cenário numérico foram escritos do zero para este repositório.

## Rodando localmente

Módulos ES não carregam via `file://`, então é preciso um servidor estático:

```bash
npm start            # python3 -m http.server 8000
# ou: npx serve .
```

Abra <http://localhost:8000>.

## Testes

A lógica (geometria, votação, otimização, agenda) é pura e testada com o
executor nativo do Node (`node:test`), sem dependências:

```bash
npm test
```

Requer Node 20 ou superior.

## Publicação (GitHub Pages)

O workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml):

- em pull requests, roda os testes;
- em push na `main` (ou manualmente, em *Actions → Run workflow*), roda os testes,
  gera `_site/` com `npm run build` e publica no GitHub Pages.

**Configuração única:** em *Settings → Pages → Build and deployment*, escolha
**Source: GitHub Actions**. O endereço será
`https://<usuário>.github.io/fork-hack-condorcet/`.

## Estrutura

```
index.html                 Estrutura e textos das 4 seções
css/styles.css             Estilos, tokens de cor, tema claro/escuro
js/
  main.js                  Ponto de entrada: registra e inicia cada seção
  data/scenario.js         Posições dos eleitores e planos, limites, rótulos
  core/                    Lógica pura (sem DOM), testável no Node
    geometry.js            Distância, interpolação, caixas
    voting.js              Preferência, maioria, ciclo, vencedor de Condorcet, agenda
    optimize.js            Minimização da soma/máximo das distâncias com limites
    agenda.js              Região-alvo, sugestão de jogadas, planejamento do zigue-zague
  ui/                      Componentes de interface reutilizáveis
    dom.js                 Helpers para criar HTML/SVG
    format.js              Números no padrão pt-BR
    mapView.js             Mapa SVG: eixos, camadas, regiões, arraste
    agendaScene.js         Cena comum às seções 3 e 4
    theme.js               Alternância de tema (claro/escuro)
  sections/                Uma seção do ensaio por arquivo
    cycle.js               Seção 1
    distances.js           Seção 2
    singleIssue.js         Seção 2, quadro de um só tema
    agendaTour.js          Seção 3
    playground.js          Seção 4
scripts/build.js           Copia os arquivos publicáveis para _site/
tests/                     Testes unitários do núcleo
```

### Princípios

- **Núcleo puro, interface fina.** Tudo em `js/core/` recebe e devolve dados
  (pontos são arrays `[x, y]`); as seções só desenham. Isso torna a matemática
  testável e permite trocar a interface sem mexer nos cálculos.
- **Nada fixo no código das seções.** Textos numéricos, passos do tour e regiões
  são calculados a partir de `js/data/scenario.js`. Mude o cenário e o resto se adapta
  (os testes de `tests/voting.test.js` conferem que o cenário ainda forma um ciclo).
- **Cores por variáveis CSS.** O mapa usa classes; a paleta fica em `:root`. O visual segue o
  estilo de quadro de aula: plano cartesiano com eixos na origem, planos como pontos vermelhos
  e ideais como círculos lavanda vazados (`--plan`, `--voter`).

### Como estender

- **Nova seção:** crie o HTML em `index.html`, um módulo em `js/sections/` que exporte
  `initAlgo(root)` e registre-o na lista `SECTIONS` de `js/main.js`.
- **Novo critério de otimização:** adicione uma função em `OBJECTIVES`
  (`js/core/optimize.js`) e uma opção no `<select id="objective">`.
- **Mais eleitores:** acrescente-os em `VOTERS` e uma cor `--v4` / `.voter-3` no CSS.
  A regra de maioria (`proposalPasses`) já usa maioria simples para qualquer número.

## Modelo matemático

- Preferência espacial euclidiana: o eleitor *i* prefere *p* a *q* se
  ‖xᵢ − p‖ < ‖xᵢ − q‖.
- Plano ótimo: min Σᵢ ‖x − xᵢ‖ (ponto de Fermat–Weber) ou min maxᵢ ‖x − xᵢ‖, sujeito a
  limites por tema. Resolvido por busca em grade + busca por padrões (as funções são
  convexas, então o mínimo encontrado é global).
- Uma proposta passa se estiver em pelo menos dois dos discos centrados nos ideais com
  raio até o plano atual. A região-alvo fica fora dos discos dos dois não proponentes
  em relação ao plano inicial.
- Referência: R. D. McKelvey, *Intransitivities in multidimensional voting models and
  some implications for agenda control*, Journal of Economic Theory 12 (1976) 472–482.
