import http from 'k6/http';
import { jsonHeaders } from '../../config/environment.js';

export function registerUser(baseUrl, user) {
  return http.post(`${baseUrl}/auth/register`, JSON.stringify(user), { headers: jsonHeaders, tags: { endpoint: 'register' } });
}

export function login(baseUrl, email, password) {
  return http.post(`${baseUrl}/auth/login`, JSON.stringify({ email, password }), { headers: jsonHeaders, tags: { endpoint: 'login' } });
}

export function getMyProfile(baseUrl, token) {
  return http.get(`${baseUrl}/auth/me`, { headers: { Authorization: `Bearer ${token}` }, tags: { endpoint: 'profile' } });
}
