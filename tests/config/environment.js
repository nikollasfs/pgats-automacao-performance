export const environment = {
  baseUrl: (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  adminEmail: __ENV.ADMIN_EMAIL || 'admin@ecommerce.local',
  adminPassword: __ENV.ADMIN_PASSWORD || '123456',
  sloAvgMs: Number(__ENV.SLO_AVG_MS || 400),
  sloP95Ms: Number(__ENV.SLO_P95_MS || 400),
  sloErrorRate: Number(__ENV.SLO_ERROR_RATE || 0.01),
  closedTargetVUs: Number(__ENV.CLOSED_TARGET_VUS || 5),
  openTargetRate: Number(__ENV.OPEN_TARGET_RATE || 5),
  bonusEndpoint: __ENV.ENDPOINT || 'products',
  bonusRate: Number(__ENV.BONUS_RATE || ((__ENV.ENDPOINT || 'products') === 'orders' ? 40 : 65)),
};

export const jsonHeaders = { 'Content-Type': 'application/json' };

export function authHeaders(token) {
  return { ...jsonHeaders, Authorization: `Bearer ${token}` };
}
