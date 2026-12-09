# Projeto Final - Testes de Performance com k6

Testes de performance para a [E-commerce Performance Lab API](https://github.com/tiagotaq/ecommerce_performance_lab_api). Este repositório contém os scripts K6, a massa de dados, os dashboards HTML e o documento de evidências do bônus.

## Estrutura

```text
artifacts/                  # dashboards HTML exportados pelo k6
evidencias/
  bonus-slo.md              # descrição complementar dos resultados
  relatorio-bonus.html      # fonte HTML do PDF de evidências
  prints/                   # capturas dos dashboards usadas no relatório
output/pdf/
  evidencias-bonus-dashboard.pdf  # relatório do bônus com capturas e código
tests/
  ecommerce.js              # teste principal
  bonus.js                  # investigação de um endpoint por vez
  config/                   # cenários, thresholds e variáveis
  fixtures/                 # massa de dados externa
  helpers/                  # requests e geração de dados
  metrics/                  # métricas customizadas
```

## Pré-requisitos

- Git Bash;
- k6 instalado e disponível no `PATH`;
- Node.js 18+ e npm somente para iniciar a API externa.

Verifique o k6 no Git Bash:

```bash
k6 version
```

## Passo 1 - Iniciar a API

O código da API não faz parte deste repositório. Em um terminal Git Bash separado, clone e inicie a API:

```bash
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
cd ecommerce_performance_lab_api
npm install
npm start
```

Mantenha esse terminal aberto. A API deve responder em `http://localhost:3000/status`.

> O `npm install` é executado apenas na pasta da API. O projeto de testes K6 não possui `package.json` e não precisa de `npm install`.

## Passo 2 - Abrir outro terminal na pasta deste projeto

Em um segundo Git Bash, navegue até a raiz do repositório que você clonou e prepare a pasta dos relatórios:

```bash
cd testes-de-performance-k6
mkdir -p artifacts
```

> Substitua `testes-de-performance-k6` pelo nome da pasta criada ao clonar o seu repositório.

Se a API estiver em outra porta ou servidor, use `-e BASE_URL=...` nos comandos de teste.

## Passo 3 - Executar o teste principal

O teste principal roda ao mesmo tempo:

- uma jornada fechada de usuário, com ramp-up, ramp-down, cadastro único, login, token, produto e carrinho;
- uma carga aberta de catálogo baseada em throughput.

Execute:

```bash
K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=artifacts/dashboard-main.html \
k6 run tests/ecommerce.js
```

Durante a execução, abra `http://127.0.0.1:5665` para acompanhar o Web Dashboard. Ao final, confirme o arquivo:

```bash
ls -lh artifacts/dashboard-main.html
```

Com API em outra URL, por exemplo porta 3001:

```bash
K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=artifacts/dashboard-main.html \
k6 run -e BASE_URL=http://localhost:3001 tests/ecommerce.js
```

O resultado depende do ambiente e da carga: o k6 informa ao final se cada threshold foi aprovado ou não.

## Passo 4 - Executar os testes de bônus

O bônus testa um endpoint por execução. Todos os cenários usam modelo aberto (`constant-arrival-rate`), portanto não possuem `sleep()`. Execute os três comandos abaixo, um de cada vez.

### 4.1 Produtos - identificar latência

```bash
K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=artifacts/bonus-products.html \
k6 run -e ENDPOINT=products tests/bonus.js
```

Request investigada: `GET /products?search=Notebook&limit=10`.

### 4.2 Busca - identificar latência

```bash
K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=artifacts/bonus-search.html \
k6 run -e ENDPOINT=search tests/bonus.js
```

Request investigada: `GET /search/products?q=Notebook&limit=10`.

### 4.3 Pedidos - identificar erros da aplicação

```bash
K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=artifacts/bonus-orders.html \
k6 run -e ENDPOINT=orders tests/bonus.js
```

Antes da carga, o `setup()` faz login e reutiliza um JWT válido em `GET /orders`. O dashboard registra a taxa agregada de falhas HTTP; ele não apresenta a distribuição por código de resposta.

Quando uma métrica ultrapassa seu limite, o k6 informa que o threshold falhou e encerra com código de saída diferente de zero. Os resultados podem variar conforme o ambiente e a execução.

Ao final das três execuções, confira os relatórios:

```bash
ls -lh artifacts/dashboard-main.html artifacts/bonus-products.html artifacts/bonus-search.html artifacts/bonus-orders.html
```

## Variáveis de ambiente do script

Variáveis usadas pelo código K6 devem ser passadas com `-e NOME=valor`.

| Variável | Padrão | Uso |
|---|---:|---|
| `BASE_URL` | `http://localhost:3000` | URL da API alvo. |
| `ADMIN_EMAIL` | `admin@ecommerce.local` | Login usado pelo `setup()`. |
| `ADMIN_PASSWORD` | `123456` | Senha usada pelo `setup()`. |
| `SLO_P95_MS` | `400` | Limite p(95) do teste principal, em ms. |
| `SLO_ERROR_RATE` | `0.01` | Taxa máxima de falhas do teste principal. |
| `CLOSED_TARGET_VUS` | `5` | Pico de VUs na jornada fechada. |
| `OPEN_TARGET_RATE` | `5` | Pico de iterações/s no catálogo aberto. |
| `ENDPOINT` | `products` | Endpoint do bônus: `products`, `search` ou `orders`. |
| `BONUS_RATE` | `65` para latência; `40` para pedidos | Throughput do bônus. |

Exemplo de carga menor para desenvolvimento:

```bash
K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=artifacts/dashboard-main.html \
k6 run -e CLOSED_TARGET_VUS=2 -e OPEN_TARGET_RATE=2 tests/ecommerce.js
```

## Requisitos do trabalho e aplicação no código

| Conceito | Aplicação |
|---|---|
| Ramp-up e ramp-down | `ramping-vus` e `stages` em `tests/config/options.js`. |
| Think time | `sleep(1)` entre ações de `closedUserJourney()` em `tests/ecommerce.js`. |
| Checks | Valida cadastro, login, perfil, produto, carrinho, catálogo, busca e pedidos. |
| Thresholds | Limites de duração, erros, checks e métricas customizadas em `tests/config/options.js`. |
| Dados únicos | `tests/helpers/data.js` usa VU, iteração e timestamp em e-mail e produto. |
| Reaproveitamento de dados | Token de login é usado nas rotas protegidas; id do produto é usado no carrinho. |
| Variáveis de ambiente | `tests/config/environment.js` lê `__ENV`. |
| SharedArray / data-driven | `tests/fixtures/products.json` é carregado em `SharedArray`. |
| setup() | Autentica o administrador; no bônus de pedidos, disponibiliza JWT válido. |
| Métricas customizadas | `Trend`, `Counter`, `Rate` e `Gauge` em `tests/metrics/commerce-metrics.js`. |
| Modelo fechado | `closed-user-journey` com `ramping-vus`. |
| Modelo aberto | Catálogo e bônus com executores arrival-rate. |
| Modularização | Configuração, requests, massa, métricas e dados estão separados em `tests/`. |

## Bônus e evidências

Os artefatos documentam resultados de uma execução registrada em 8 de dezembro de 2026:

| Endpoint | Evidência registrada |
|---|---|
| `GET /products` | média de 786,76 ms, acima do SLO de 400 ms. |
| `GET /search/products` | média de 1.287,80 ms, acima do SLO de 400 ms. |
| `GET /orders` com JWT válido | 16,49% de falhas HTTP, acima do SLO de 1%. |

Na busca, 179 iterações foram descartadas e a taxa efetiva foi de aproximadamente 55,23 iterações/s, frente às 65 planejadas. Os resultados variam a cada execução. Consulte [as evidências](evidencias/bonus-slo.md) e o [PDF com capturas](output/pdf/evidencias-bonus-dashboard.pdf).

Os arquivos `artifacts/dashboard-main.html` e `artifacts/bonus-{products,search,orders}.html` são os dashboards gerados pelo k6. As imagens em `evidencias/prints/` são capturas desses dashboards, e `evidencias/relatorio-bonus.html` é o arquivo usado para compor o PDF; as imagens já estão incorporadas ao PDF. O arquivo `artifacts/dashboard-bonus.html` corresponde a uma execução anterior e não é a fonte dos números da tabela acima.

O dashboard de pedidos apresenta a taxa agregada de falhas HTTP, sem detalhar os códigos ou comprovar a causa individual de cada falha. Os dois casos de latência, por sua vez, ultrapassaram o limite de média nessa execução.
