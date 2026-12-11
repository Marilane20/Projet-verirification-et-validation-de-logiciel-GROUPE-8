// EXEMPLE — test de charge k6 (séance 12). Lancer : k6 run tests/perf/estimation.k6.js
// Objectif de niveau de service (SLO) du cahier des charges : p95 < 300 ms, erreurs < 1 %.
import http from 'k6/http';
import { check } from 'k6';
import { creerCorpsEstimation } from './donnees-estimation.k6.js';

export const options = {
  stages: [
    { duration: '30s', target: 20 },
    { duration: '1m', target: 20 },
    { duration: '15s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const iteration = (__VU - 1) * 1_000_000 + __ITER;
  const corps = JSON.stringify(creerCorpsEstimation(iteration));
  const r = http.post(`${BASE}/api/estimations`, corps, { headers: { 'Content-Type': 'application/json' } });
  check(r, { 'statut 200': x => x.status === 200 });
}
