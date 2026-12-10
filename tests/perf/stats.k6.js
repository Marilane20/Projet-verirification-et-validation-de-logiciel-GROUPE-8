import http from 'k6/http';
import { check } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:3000';
const OBJECTIF_COURSES = Number(__ENV.TARGET_COURSES || 10_000);
if (![1_000, 10_000].includes(OBJECTIF_COURSES)) {
  throw new Error('TARGET_COURSES doit être égal à 1000 ou 10000.');
}

export const options = {
  vus: 20,
  duration: '1m',
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};

export function setup() {
  const connexion = http.post(
    `${BASE}/api/auth/connexion`,
    JSON.stringify({
      telephone: __ENV.ADMIN_PHONE || '+237600000000',
      motDePasse: __ENV.ADMIN_PASSWORD || 'admin-bendskin-2026',
    }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  if (connexion.status !== 200) {
    throw new Error(`Connexion administrateur impossible: HTTP ${connexion.status}.`);
  }

  const jeton = connexion.json('token');
  if (typeof jeton !== 'string' || jeton.length === 0) {
    throw new Error('La connexion administrateur n’a pas renvoyé de jeton.');
  }

  const initial = http.get(`${BASE}/api/admin/stats`, {
    headers: { Authorization: `Bearer ${jeton}` },
  });
  if (initial.status !== 200) {
    throw new Error(`Lecture initiale des statistiques impossible: HTTP ${initial.status}.`);
  }
  if (initial.json('nbCourses') !== OBJECTIF_COURSES) {
    throw new Error(
      `Le test exige ${OBJECTIF_COURSES} courses payées; reçu ${initial.json('nbCourses')}.`,
    );
  }

  return { jeton };
}

export default function ({ jeton }) {
  const reponse = http.get(`${BASE}/api/admin/stats`, {
    headers: { Authorization: `Bearer ${jeton}` },
  });
  check(reponse, {
    'statut 200': r => r.status === 200,
    'nombre de courses conforme à la cible': r => r.json('nbCourses') === OBJECTIF_COURSES,
  });
}
