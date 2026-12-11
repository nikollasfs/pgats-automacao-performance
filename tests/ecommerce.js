import { SharedArray } from 'k6/data';
import { check, sleep } from 'k6';
import { environment } from './config/environment.js';
import { mainOptions } from './config/options.js';
import { createUniqueProduct, createUniqueUser, pickRandom } from './helpers/data.js';
import { login, registerUser, getMyProfile } from './helpers/requests/auth.js';
import { addItemToCart } from './helpers/requests/cart.js';
import { createProduct, listProducts, searchProducts } from './helpers/requests/catalog.js';
import { listOrders } from './helpers/requests/orders.js';
import { completedJourneys, createdUsers, recordResponse } from './metrics/commerce-metrics.js';

// Massa de dados externa carregada uma única vez e compartilhada entre os VUs (Data Driven Test)
const products = new SharedArray('catalog test data', () => JSON.parse(open('./fixtures/products.json')));

export const options = mainOptions;

// setup: autentica o administrador uma única vez; o token é reaproveitado em openCatalogThroughput
export function setup() {
  const response = login(environment.baseUrl, environment.adminEmail, environment.adminPassword);
  const authenticated = check(response, {
    'setup - administrador autenticado': (r) => r.status === 200 && !!r.json('token'),
  });
  if (!authenticated) {
    throw new Error(`Não foi possível autenticar o usuário administrador. Status: ${response.status}`);
  }
  return { baseUrl: environment.baseUrl, adminToken: response.json('token') };
}

// MODELO FECHADO (ramping-vus): jornada completa de um usuário, com think time entre as ações
export function closedUserJourney(data) {
  const fixture = pickRandom(products);
  const user = createUniqueUser();

  const registerResponse = registerUser(data.baseUrl, user);
  const userCreated = check(registerResponse, { 'POST /auth/register retorna 201': (r) => r.status === 201 });
  recordResponse(registerResponse, userCreated, 'register');
  if (!userCreated) return;
  createdUsers.add(1);
  sleep(1);

  const loginResponse = login(data.baseUrl, user.email, user.password);
  const authenticated = check(loginResponse, { 'POST /auth/login retorna token': (r) => r.status === 200 && !!r.json('token') });
  recordResponse(loginResponse, authenticated, 'login');
  if (!authenticated) return;
  // Token gerado no login reaproveitado nas próximas requests protegidas
  const userToken = loginResponse.json('token');
  sleep(1);

  const profileResponse = getMyProfile(data.baseUrl, userToken);
  const profileLoaded = check(profileResponse, { 'GET /auth/me retorna 200': (r) => r.status === 200 && r.json('user.email') === user.email });
  recordResponse(profileResponse, profileLoaded, 'profile');
  if (!profileLoaded) return;
  sleep(1);

  const productResponse = createProduct(data.baseUrl, createUniqueProduct(fixture), userToken);
  const productCreated = check(productResponse, { 'POST /products retorna 201': (r) => r.status === 201 && Number.isInteger(r.json('id')) });
  recordResponse(productResponse, productCreated, 'create_product');
  if (!productCreated) return;
  // Id do produto criado reaproveitado no carrinho
  const productId = productResponse.json('id');
  sleep(1);

  const cartResponse = addItemToCart(data.baseUrl, productId, userToken);
  const itemAdded = check(cartResponse, { 'POST /cart/items retorna 201': (r) => r.status === 201 });
  recordResponse(cartResponse, itemAdded, 'cart_item');
  if (itemAdded) completedJourneys.add(1);
  sleep(1);
}

// MODELO ABERTO (ramping-arrival-rate): consultas controladas por throughput
export function openCatalogThroughput(data) {
  const fixture = pickRandom(products);
  const catalogResponse = listProducts(data.baseUrl, fixture.searchTerm);
  const catalogLoaded = check(catalogResponse, { 'GET /products retorna 200': (r) => r.status === 200 && Array.isArray(r.json('items')) });
  recordResponse(catalogResponse, catalogLoaded, 'products', true);

  const searchResponse = searchProducts(data.baseUrl, fixture.searchTerm);
  const searchLoaded = check(searchResponse, { 'GET /search/products retorna 200': (r) => r.status === 200 && Array.isArray(r.json('items')) });
  recordResponse(searchResponse, searchLoaded, 'search', true);

  // Token do administrador gerado no setup() reaproveitado em uma rota protegida
  const ordersResponse = listOrders(data.baseUrl, data.adminToken);
  const ordersLoaded = check(ordersResponse, { 'GET /orders (token do setup) retorna 200': (r) => r.status === 200 && Array.isArray(r.json('items')) });
  recordResponse(ordersResponse, ordersLoaded, 'orders');
  // Sem sleep: em modelo aberto o executor controla o throughput.
}