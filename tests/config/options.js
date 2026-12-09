import { environment } from './environment.js';

export const mainOptions = {
  thresholds: {
    checks: ['rate>0.99'],
    http_req_failed: [`rate<${environment.sloErrorRate}`],
    http_req_duration: [`p(95)<${environment.sloP95Ms}`],
    business_request_failed: [`rate<${environment.sloErrorRate}`],
    catalog_duration_ms: [`p(95)<${environment.sloP95Ms}`],
  },
  scenarios: {
    'closed-user-journey': {
      executor: 'ramping-vus', exec: 'closedUserJourney', startVUs: 0,
      stages: [
        { duration: '10s', target: environment.closedTargetVUs },
        { duration: '20s', target: environment.closedTargetVUs },
        { duration: '10s', target: 0 },
      ],
      gracefulRampDown: '5s',
    },
    'open-catalog-throughput': {
      executor: 'ramping-arrival-rate', exec: 'openCatalogThroughput', startRate: 1,
      timeUnit: '1s', preAllocatedVUs: 5, maxVUs: 30,
      stages: [
        { duration: '10s', target: environment.openTargetRate },
        { duration: '20s', target: environment.openTargetRate },
        { duration: '10s', target: 1 },
      ],
    },
  },
};

const bonusThresholdByEndpoint = {
  products: { 'http_req_duration{endpoint:products}': ['avg<400'] },
  search: { 'http_req_duration{endpoint:search}': ['avg<400'] },
  orders: { 'http_req_failed{endpoint:orders}': ['rate<0.01'] },
};

if (!bonusThresholdByEndpoint[environment.bonusEndpoint]) {
  throw new Error('ENDPOINT deve ser products, search ou orders.');
}

export const bonusOptions = {
  thresholds: bonusThresholdByEndpoint[environment.bonusEndpoint],
  scenarios: {
    'bonus-open-workload': {
      executor: 'constant-arrival-rate',
      exec: 'runBonus',
      rate: environment.bonusRate,
      timeUnit: '1s',
      duration: '30s',
      preAllocatedVUs: environment.bonusEndpoint === 'orders' ? 20 : 80,
      maxVUs: environment.bonusEndpoint === 'orders' ? 60 : 110,
    },
  },
};
