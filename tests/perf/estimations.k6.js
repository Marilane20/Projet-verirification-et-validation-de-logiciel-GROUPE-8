import http from 'k6/http';
import { check } from 'k6';
import { creerCorpsEstimation } from './donnees-estimation.k6.js';

export const options = {
  vus: 20,
  duration: '1m',
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const iteration = (__VU - 1) * 1_000_000 + __ITER;
  const corps = JSON.stringify(creerCorpsEstimation(iteration));
  const reponse = http.post(`${BASE}/api/estimations`, corps, {
    headers: { 'Content-Type': 'application/json' },
  });
  check(reponse, { 'statut 200': x => x.status === 200 });
}
