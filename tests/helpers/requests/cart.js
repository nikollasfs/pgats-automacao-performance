import http from 'k6/http';
import { authHeaders } from '../../config/environment.js';

export function addItemToCart(baseUrl, productId, token) {
  return http.post(`${baseUrl}/cart/items`, JSON.stringify({ productId, quantity: 1 }), { headers: authHeaders(token), tags: { endpoint: 'cart_item' } });
}
