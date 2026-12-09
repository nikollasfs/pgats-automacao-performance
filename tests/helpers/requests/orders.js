import http from 'k6/http';
import { authHeaders } from '../../config/environment.js';

export function listOrders(baseUrl, token) {
  return http.get(`${baseUrl}/orders`, {
    headers: authHeaders(token),
    tags: { endpoint: 'orders' },
  });
}
