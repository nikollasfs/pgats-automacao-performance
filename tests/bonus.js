import { check } from 'k6';
import { environment } from './config/environment.js';
import { bonusOptions } from './config/options.js';
import { login } from './helpers/requests/auth.js';
import { listProducts, searchProducts } from './helpers/requests/catalog.js';
import { listOrders } from './helpers/requests/orders.js';

export const options = bonusOptions;

export function setup() {
  if (environment.bonusEndpoint !== 'orders') return {};
  const response = login(environment.baseUrl, environment.adminEmail, environment.adminPassword);
  const authenticated = check(response, {
    'bônus - login administrativo retornou token': (r) => r.status === 200 && !!r.json('token'),
  });
  if (!authenticated) throw new Error(`Login do bônus falhou. Status: ${response.status}`);
  return { token: response.json('token') };
}

export function runBonus(data) {
  if (environment.bonusEndpoint === 'products') {
    const response = listProducts(environment.baseUrl, 'Notebook');
    check(response, { 'bônus - GET /products respondeu 200': (r) => r.status === 200 });
    return;
  }

  if (environment.bonusEndpoint === 'search') {
    const response = searchProducts(environment.baseUrl, 'Notebook');
    check(response, { 'bônus - GET /search/products respondeu 200': (r) => r.status === 200 });
    return;
  }

  const response = listOrders(environment.baseUrl, data.token);
  // 200 é a única resposta funcional esperada; 503 é falha intencional da aplicação sob carga.
  check(response, { 'bônus - GET /orders respondeu 200': (r) => r.status === 200 });
}
