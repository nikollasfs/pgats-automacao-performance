# Evidências do bônus - investigação de SLO

## Objetivo

Demonstrar violações reais de SLO na E-commerce Performance Lab API sem provocar erros por requests inválidas. O SLO definido no trabalho é duração média de até **400 ms** e no máximo **1% de erros da aplicação**.

## Execução reproduzível

Inicie a API em outro diretório e execute um endpoint por vez na raiz deste projeto. Todos os comandos usam carga aberta (`constant-arrival-rate`) e não usam `sleep()`.

```bash
K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=artifacts/bonus-products.html \
k6 run -e ENDPOINT=products tests/bonus.js

K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=artifacts/bonus-search.html \
k6 run -e ENDPOINT=search tests/bonus.js

K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=artifacts/bonus-orders.html \
k6 run -e ENDPOINT=orders tests/bonus.js
```

Os thresholds são intencionalmente rígidos. Um threshold falho neste teste comprova que o endpoint excedeu o SLO.

## Endpoints encontrados

| Endpoint | Request válida | Carga padrão | Métrica/SLO | Resultado registrado |
|---|---|---:|---|---|
| `GET /products` | `/products?search=Notebook&limit=10` | 65 iterações/s | média até 400 ms | média de **788,32 ms**, p(95) de 816,93 ms; 1.951 requests. |
| `GET /search/products` | `/search/products?q=Notebook&limit=10` | 65 iterações/s | média até 400 ms | média de **1.284,80 ms**, p(95) de 2.009,50 ms; 1.778 requests. |
| `GET /orders` | `/orders` com token do login | 40 iterações/s | erros até 1% | **186 respostas 503 em 1.200 iterações** (15,50%); 1.201 requests no total incluindo login. |

Na busca, 173 iterações foram descartadas; a taxa observada foi de aproximadamente 55,39 iterações/s. Assim, a carga pretendida não foi integralmente atingida. Valores das execuções de 11/12/2026; podem variar em novas execuções.

## Comprovação de que as falhas em pedidos são erros da aplicação

`tests/bonus.js` faz login no `setup()` quando `ENDPOINT=orders`, verifica status 200 e presença do token e o repassa a `GET /orders`. A presença do token não prova, por si só, que todas as requests foram autenticadas.

Cada resposta passa por três checks e as respostas 503 são contadas em uma métrica customizada:

```javascript
const bonusOrders503 = new Counter('bonus_orders_503');

check(response, {
  'bônus - GET /orders respondeu 200': (r) => r.status === 200,
  'bônus - GET /orders sem erro da aplicação (503)': (r) => r.status !== 503,
  'bônus - GET /orders sem erro de autenticação (401)': (r) => r.status !== 401,
});
if (response.status === 503) bonusOrders503.add(1);
```

Como ler o resumo do k6:

- o contador registrou **186 respostas 503**; dividido pelas 1.200 iterações de pedidos, corresponde a **15,50%**;
- o dashboard registra **15,487% de falhas HTTP** sobre 1.201 requests totais, incluindo o login; 186/1.201 é aproximadamente 15,487%;
- o threshold `bonus_orders_503: count<1` falha com qualquer 503 e é mais rigoroso que o SLO de 1%; a contagem não esclarece, por si só, a causa interna das respostas.

## Evidências para entrega

- Relatórios HTML exportados pelo Web Dashboard para produtos, busca e pedidos;
- `output/pdf/evidencias-bonus-dashboard.pdf`, com capturas reais dos dashboards, requests, código, cargas e métricas;
- Este documento Markdown;
- `tests/bonus.js` e `tests/config/options.js`, que mostram a execução aberta e os thresholds.
