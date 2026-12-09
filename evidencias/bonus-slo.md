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
| `GET /products` | `/products?search=Notebook&limit=10` | 65 iterações/s | média até 400 ms | média de **786,76 ms**, p(95) de 819,83 ms; 1.951 requests. |
| `GET /search/products` | `/search/products?q=Notebook&limit=10` | 65 iterações/s | média até 400 ms | média de **1.287,80 ms**, p(95) de 2.018,80 ms; 1.772 requests. |
| `GET /orders` | `/orders` com `Authorization: Bearer <JWT válido>` | 40 iterações/s | erros até 1% | **16,49%** de falhas HTTP, em 1.201 requests totais. |

Na busca, 179 iterações foram descartadas; a taxa observada foi de aproximadamente 55,23 iterações/s. Assim, a carga pretendida não foi integralmente atingida. Os valores são desta execução e podem variar em novas execuções.

## Limitação da evidência de falhas em pedidos

`tests/bonus.js` faz login no `setup()` quando `ENDPOINT=orders` e exige um token antes de iniciar a carga. O token é repassado a `GET /orders`. O dashboard registra falhas HTTP nessa execução, mas a taxa agregada não discrimina os códigos de resposta; ela, isoladamente, não comprova quantas foram 503 nem a causa individual de cada falha.

```javascript
export function setup() {
  const response = login(environment.baseUrl, environment.adminEmail, environment.adminPassword);
  // O teste valida status e token antes de retorná-lo.
  return { token: response.json('token') };
}

const response = listOrders(environment.baseUrl, data.token);
check(response, { 'bônus - GET /orders respondeu 200': (r) => r.status === 200 });
```

## Evidências para entrega

- Relatórios HTML exportados pelo Web Dashboard para produtos, busca e pedidos;
- `output/pdf/evidencias-bonus-dashboard.pdf`, com capturas reais dos dashboards, requests, código, cargas e métricas;
- Este documento Markdown;
- `tests/bonus.js` e `tests/config/options.js`, que mostram a execução aberta e os thresholds.
