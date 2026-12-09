import { SharedArray } from 'k6/data';
import { check, sleep } from 'k6';
import { environment } from './config/environment.js';
import { mainOptions } from './config/options.js';
import { createUniqueProduct, createUniqueUser, pickRandom } from './helpers/data.js';
import { login, registerUser, getMyProfile } from './helpers/requests/auth.js';
import { addItemToCart } from './helpers/requests/cart.js';
import { createProduct, listProducts, searchProducts } from './helpers/requests/catalog.js';
import { completedJourneys, createdUsers, recordResponse } from './metrics/commerce-metrics.js';

const products = new SharedArray('catalog test data', () => JSON.parse(open('./fixtures/products.json')));

export const options = mainOptions;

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

export function closedUserJourney(data) {
  const fixture = pickRandom(products);
  const user = createUniqueUser();

  const registerResponse = registerUser(data.baseUrl, user);
  const userCreated = check(registerResponse, { 'POST /auth/register retorna 201': (r) => r.status === 201 });
  recordResponse(registerResponse, userCreated);
  if (!userCreated) return;
  createdUsers.add(1);
  sleep(1);

  const loginResponse = login(data.baseUrl, user.email, user.password);
  const authenticated = check(loginResponse, { 'POST /auth/login retorna token': (r) => r.status === 200 && !!r.json('token') });
  recordResponse(loginResponse, authenticated);
  if (!authenticated) return;
  const userToken = loginResponse.json('token');
  sleep(1);

  const profileResponse = getMyProfile(data.baseUrl, userToken);
  const profileLoaded = check(profileResponse, { 'GET /auth/me retorna 200': (r) => r.status === 200 && r.json('user.email') === user.email });
  recordResponse(profileResponse, profileLoaded);
  if (!profileLoaded) return;
  sleep(1);

  const productResponse = createProduct(data.baseUrl, createUniqueProduct(fixture), userToken);
  const productCreated = check(productResponse, { 'POST /products retorna 201': (r) => r.status === 201 && Number.isInteger(r.json('id')) });
  recordResponse(productResponse, productCreated);
  if (!productCreated) return;
  const productId = productResponse.json('id');
  sleep(1);

  const cartResponse = addItemToCart(data.baseUrl, productId, userToken);
  const itemAdded = check(cartResponse, { 'POST /cart/items retorna 201': (r) => r.status === 201 });
  recordResponse(cartResponse, itemAdded);
  if (itemAdded) completedJourneys.add(1);
  sleep(1);
}

export function openCatalogThroughput(data) {
  const fixture = pickRandom(products);
  const catalogResponse = listProducts(data.baseUrl, fixture.searchTerm);
  const catalogLoaded = check(catalogResponse, { 'GET /products retorna 200': (r) => r.status === 200 && Array.isArray(r.json('items')) });
  recordResponse(catalogResponse, catalogLoaded, true);

  const searchResponse = searchProducts(data.baseUrl, fixture.searchTerm);
  const searchLoaded = check(searchResponse, { 'GET /search/products retorna 200': (r) => r.status === 200 && Array.isArray(r.json('items')) });
  recordResponse(searchResponse, searchLoaded, true);
  // Sem sleep: em modelo aberto o executor controla o throughput.
}
