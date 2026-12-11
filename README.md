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

- Git Bash ou PowerShell (os comandos estão nas duas versões);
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
cd pgats-automacao-performance
mkdir -p artifacts
```

Se a API estiver em outra porta ou servidor, use `-e BASE_URL=...` nos comandos de teste.

## Passo 3 - Executar o teste principal

O teste principal roda ao mesmo tempo:

- uma jornada fechada de usuário, com ramp-up, ramp-down, cadastro único, login, token, produto e carrinho;
- uma carga aberta de catálogo baseada em throughput.

Git Bash:

```bash
K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=artifacts/dashboard-main.html \
k6 run tests/ecommerce.js
```

PowerShell:

```powershell
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="artifacts/dashboard-main.html"; k6 run tests/ecommerce.js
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

Git Bash:

```bash
K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=artifacts/bonus-products.html \
k6 run -e ENDPOINT=products tests/bonus.js
```

PowerShell:

```powershell
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="artifacts/bonus-products.html"; k6 run -e ENDPOINT=products tests/bonus.js
```

Request investigada: `GET /products?search=Notebook&limit=10`.

### 4.2 Busca - identificar latência

Git Bash:

```bash
K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=artifacts/bonus-search.html \
k6 run -e ENDPOINT=search tests/bonus.js
```

PowerShell:

```powershell
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="artifacts/bonus-search.html"; k6 run -e ENDPOINT=search tests/bonus.js
```

Request investigada: `GET /search/products?q=Notebook&limit=10`.

### 4.3 Pedidos - identificar erros da aplicação

Git Bash:

```bash
K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=artifacts/bonus-orders.html \
k6 run -e ENDPOINT=orders tests/bonus.js
```

PowerShell:

```powershell
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="artifacts/bonus-orders.html"; k6 run -e ENDPOINT=orders tests/bonus.js
```

Antes da carga, o `setup()` faz login e reutiliza um JWT válido em `GET /orders`. Os checks separam respostas 503 (erro da aplicação) de 401 (erro de autenticação), e o contador `bonus_orders_503` mostra no resumo quantas falhas foram erro da aplicação.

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
| `SLO_AVG_MS` | `400` | Limite de duração média (SLO) do teste principal, em ms. |
| `SLO_P95_MS` | `400` | Limite complementar de p(95) do teste principal, em ms. |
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

## Onde cada conceito foi aplicado

### 1. Ramp-up e ramp-down (stages)
Arquivo `tests/config/options.js`, cenário `closed-user-journey` (executor `ramping-vus`). Os `stages` sobem de 0 até `CLOSED_TARGET_VUS` em 10s (ramp-up), mantêm a carga por 20s e descem até 0 em 10s (ramp-down):

```js
stages: [
  { duration: '10s', target: environment.closedTargetVUs }, // ramp-up
  { duration: '20s', target: environment.closedTargetVUs }, // carga constante
  { duration: '10s', target: 0 },                           // ramp-down
],
```

O cenário aberto `open-catalog-throughput` também usa `stages`, mas para subir e descer a taxa de iterações por segundo.

### 2. Think time (sleep)
Arquivo `tests/ecommerce.js`, função `closedUserJourney`. Há um `sleep(1)` após cada ação da jornada (cadastro, login, perfil, criação de produto e carrinho), simulando o tempo que um usuário real leva entre uma ação e outra. As funções do modelo aberto (`openCatalogThroughput` e `runBonus` em `tests/bonus.js`) não usam `sleep`, porque nesse modelo o ritmo é controlado pelo executor.

### 3. Checks
- `tests/ecommerce.js`: cada request é validada com `check`, conferindo o status e, quando faz sentido, o conteúdo da resposta. Exemplos: `'POST /auth/register retorna 201'`, `'POST /auth/login retorna token'` (status 200 e token presente), `'GET /auth/me retorna 200'` (confere se o e-mail é o do usuário cadastrado) e `'POST /products retorna 201'` (confere se o id é um inteiro).
- `setup()` valida a autenticação do administrador e interrompe o teste se ela falhar.
- `tests/bonus.js`: checks de status 200 e checks que separam erro 503 (aplicação) de erro 401 (autenticação).

### 4. Thresholds
Arquivo `tests/config/options.js`. O SLO do trabalho (duração média até 400 ms e no máximo 1% de erros) está aplicado:
- às métricas padrão: `http_req_duration` (`avg<=400` e, como complemento, `p(95)<400`), `http_req_failed` e `checks`;
- às métricas customizadas **de cada endpoint**: `endpoint_duration_ms{endpoint:<nome>}` com `avg<=400` e `business_request_failed{endpoint:<nome>}` com `rate<=0.01`, geradas em um laço sobre a lista `mainEndpoints`;
- no bônus (`bonusOptions`): `http_req_duration{endpoint:products}` e `{endpoint:search}` com `avg<400`, `http_req_failed{endpoint:orders}` com `rate<0.01` e `bonus_orders_503` com `count<1`.

Os limites do teste principal podem ser alterados pelas variáveis `SLO_AVG_MS`, `SLO_P95_MS` e `SLO_ERROR_RATE`; os limites do bônus são fixos em `bonusOptions`. O limite `count<1` é mais rigoroso do que o SLO de 1%: ele falha quando há qualquer resposta 503.

### 5. Geração dinâmica de dados únicos
Arquivo `tests/helpers/data.js`. As funções `createUniqueUser` e `createUniqueProduct` montam um identificador com o id do VU, o número da iteração e o timestamp, garantindo que o e-mail do usuário (que a API não aceita repetido) e o nome do produto nunca se repitam:

```js
const uniqueId = `${exec.vu.idInTest}-${exec.scenario.iterationInInstance}-${Date.now()}`;
email: `cliente.performance.${uniqueId}@example.test`,
```

Essas funções são chamadas em `closedUserJourney` antes do `POST /auth/register` e do `POST /products`.

### 6. Reaproveitamento de dados de outra request
Arquivo `tests/ecommerce.js`:
- em `closedUserJourney`, o `token` retornado pelo `POST /auth/login` do usuário recém-cadastrado é reaproveitado em `GET /auth/me`, `POST /products` e `POST /cart/items`;
- ainda em `closedUserJourney`, o `id` retornado pelo `POST /products` é reaproveitado no `POST /cart/items`;
- em `openCatalogThroughput`, o token do administrador gerado no `setup()` (`data.adminToken`) é reaproveitado no `GET /orders`;
- em `tests/bonus.js`, o token gerado no `setup()` é reaproveitado em `GET /orders`.

### 7. Variáveis de ambiente
Arquivo `tests/config/environment.js`: todas as configurações são lidas de `__ENV` com valores padrão (`BASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SLO_AVG_MS`, `SLO_P95_MS`, `SLO_ERROR_RATE`, `CLOSED_TARGET_VUS`, `OPEN_TARGET_RATE`, `ENDPOINT` e `BONUS_RATE`). Elas são passadas na execução com `-e NOME=valor`, conforme a tabela da seção "Variáveis de ambiente do script".

### 8. Massa de dados com SharedArray (Data Driven Test)
Arquivo `tests/ecommerce.js`, lendo `tests/fixtures/products.json`:

```js
const products = new SharedArray('catalog test data', () => JSON.parse(open('./fixtures/products.json')));
```

A cada iteração, `pickRandom(products)` sorteia um registro. Na jornada fechada, os dados dele (nome, descrição, categoria, preço e estoque) são usados para criar o produto; no modelo aberto, o campo `searchTerm` é usado nas consultas de `GET /products` e `GET /search/products`.

### 9. Função setup
- `tests/ecommerce.js`: `setup()` autentica o administrador uma única vez, valida o login com `check`, interrompe o teste se falhar e retorna `{ baseUrl, adminToken }`. O `adminToken` é usado em `openCatalogThroughput` no `GET /orders`.
- `tests/bonus.js`: `setup()` autentica o administrador quando `ENDPOINT=orders` e fornece o token usado em `GET /orders`.

### 10. Métricas customizadas
Arquivo `tests/metrics/commerce-metrics.js`, com os quatro tipos de métrica:
- `Trend`: `endpoint_duration_ms` (duração de cada request, separada pela tag `endpoint`) e `catalog_duration_ms` (duração das consultas de catálogo);
- `Rate`: `business_request_failed` (taxa de respostas fora do status esperado, também separada por endpoint);
- `Counter`: `created_users` e `completed_journeys` (usuários criados e jornadas concluídas);
- `Gauge`: `last_catalog_result_count` (quantidade de itens retornados na última consulta de catálogo).

A função `recordResponse` alimenta essas métricas após cada request. Em `tests/bonus.js` há ainda o `Counter` `bonus_orders_503`, que conta os erros 503 da aplicação.

### 11. Carga com modelo fechado (quantidade de VUs)
Arquivo `tests/config/options.js`, cenário `closed-user-journey` com o executor `ramping-vus`, que executa a função `closedUserJourney`. A carga é definida pela quantidade de usuários virtuais (`CLOSED_TARGET_VUS`), e cada VU percorre a jornada completa: cadastro → login → perfil → criação de produto → carrinho.

### 12. Carga com modelo aberto (throughput)
- `tests/config/options.js`, cenário `open-catalog-throughput` com o executor `ramping-arrival-rate`, que executa `openCatalogThroughput`. A carga é definida em iterações por segundo (`OPEN_TARGET_RATE`, `timeUnit: '1s'`), independentemente do tempo de resposta. O k6 aloca de 5 (`preAllocatedVUs`) até 30 (`maxVUs`) VUs para manter a taxa.
- `bonusOptions`, cenário `bonus-open-workload` com o executor `constant-arrival-rate`, com taxa fixa definida por `BONUS_RATE`.

### 13. Modularização
- `tests/config/`: variáveis de ambiente (`environment.js`) e cenários e thresholds (`options.js`);
- `tests/helpers/requests/`: uma função por request, agrupadas por domínio (`auth.js`, `catalog.js`, `cart.js`, `orders.js`);
- `tests/helpers/data.js`: geração de dados únicos e sorteio da massa;
- `tests/metrics/`: métricas customizadas;
- `tests/fixtures/`: massa de dados separada do código;
- `tests/ecommerce.js` e `tests/bonus.js`: apenas importam esses módulos e definem os fluxos.

## Bônus e evidências

Os artefatos documentam resultados das execuções registradas em 11 de dezembro de 2026:

| Endpoint | Evidência registrada |
|---|---|
| `GET /products` | média de 788,32 ms, acima do SLO de 400 ms. |
| `GET /search/products` | média de 1.284,80 ms, acima do SLO de 400 ms. |
| `GET /orders` com token do login | 186 respostas 503 em 1.200 iterações de pedidos (15,50%). |

Na busca, 173 iterações foram descartadas e a taxa efetiva foi de aproximadamente 55,39 iterações/s, frente às 65 planejadas. Os resultados variam a cada execução. Consulte [as evidências](evidencias/bonus-slo.md) e o [PDF com capturas](output/pdf/evidencias-bonus-dashboard.pdf).

Os arquivos `artifacts/dashboard-main.html` e `artifacts/bonus-{products,search,orders}.html` são os dashboards gerados pelo k6. As imagens em `evidencias/prints/` são capturas desses dashboards, e `evidencias/relatorio-bonus.html` é o arquivo usado para compor o PDF; as imagens já estão incorporadas ao PDF.

O contador `bonus_orders_503` evidencia respostas 503 no cenário de pedidos; a classificação de suas causas requer investigação adicional. Os dois casos de latência ultrapassaram o limite de média nessa execução.
