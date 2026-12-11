import { Counter, Gauge, Rate, Trend } from 'k6/metrics';

// Trend: duração de cada request, separada por endpoint através da tag "endpoint"
export const endpointDuration = new Trend('endpoint_duration_ms', true);
// Trend: duração apenas das requests de catálogo (produtos e busca)
export const catalogDuration = new Trend('catalog_duration_ms', true);
// Rate: taxa de respostas fora do status esperado, também separada por endpoint
export const businessRequestFailed = new Rate('business_request_failed');
// Counter: quantidade de usuários criados e de jornadas concluídas
export const createdUsers = new Counter('created_users');
export const completedJourneys = new Counter('completed_journeys');
// Gauge: quantidade de itens retornados na última consulta de catálogo
export const lastCatalogResultCount = new Gauge('last_catalog_result_count');

export function recordResponse(response, isExpectedStatus, endpoint, isCatalog = false) {
  const tags = { endpoint };
  endpointDuration.add(response.timings.duration, tags);
  businessRequestFailed.add(!isExpectedStatus, tags);
  if (isCatalog) {
    catalogDuration.add(response.timings.duration);
    if (response.status === 200) {
      const items = response.json('items') || [];
      lastCatalogResultCount.add(items.length);
    }
  }
}