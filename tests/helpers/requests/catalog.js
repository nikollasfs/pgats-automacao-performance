import http from 'k6/http';
import { authHeaders } from '../../config/environment.js';

export function listProducts(baseUrl, searchTerm = '') {
  const query = searchTerm ? `?search=${encodeURIComponent(searchTerm)}&limit=10` : '?page=1&limit=10';
  return http.get(`${baseUrl}/products${query}`, { tags: { endpoint: 'products' } });
}

export function searchProducts(baseUrl, searchTerm) {
  return http.get(`${baseUrl}/search/products?q=${encodeURIComponent(searchTerm)}&limit=10`, { tags: { endpoint: 'search' } });
}

export function createProduct(baseUrl, product, token) {
  return http.post(`${baseUrl}/products`, JSON.stringify(product), { headers: authHeaders(token), tags: { endpoint: 'create_product' } });
}
