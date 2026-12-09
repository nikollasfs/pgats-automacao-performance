import { Counter, Gauge, Rate, Trend } from 'k6/metrics';

export const catalogDuration = new Trend('catalog_duration_ms', true);
export const businessRequestFailed = new Rate('business_request_failed');
export const createdUsers = new Counter('created_users');
export const completedJourneys = new Counter('completed_journeys');
export const lastCatalogResultCount = new Gauge('last_catalog_result_count');

export function recordResponse(response, isExpectedStatus, isCatalog = false) {
  businessRequestFailed.add(!isExpectedStatus);
  if (isCatalog) {
    catalogDuration.add(response.timings.duration);
    const items = response.json('items') || [];
    lastCatalogResultCount.add(items.length);
  }
}
