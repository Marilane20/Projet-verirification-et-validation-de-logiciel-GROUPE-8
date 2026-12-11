const BASE_URL = process.env.BASE_URL ?? 'http://127.0.0.1:3001';
const OBJECTIF_COURSES_PAYEES = Number(process.env.COURSES_CIBLE ?? 10_000);
if (![1_000, 10_000].includes(OBJECTIF_COURSES_PAYEES)) {
  throw new Error('COURSES_CIBLE doit être égal à 1000 ou 10000.');
}
const MOT_DE_PASSE_DEMO = 'motdepasse-demo';
const PASSAGER = { telephone: '+237677000001', motDePasse: MOT_DE_PASSE_DEMO };
const ADMIN = { telephone: '+237600000000', motDePasse: 'admin-bendskin-2026' };
const CHAUFFEURS = new Map([
  ['chf-1', '+237699000001'],
  ['chf-2', '+237699000002'],
  ['chf-3', '+237699000003'],
  ['chf-4', '+237699000004'],
]);

const baseUrl = new URL(BASE_URL);
if (!['localhost', '127.0.0.1', '[::1]'].includes(baseUrl.hostname)) {
  throw new Error(`Le peuplement est réservé à une API locale, BASE_URL=${BASE_URL}`);
}

async function requete(chemin, { methode = 'GET', jeton, corps, statutsAttendus = [200] } = {}) {
  const entetes = {};
  if (jeton) entetes.authorization = `Bearer ${jeton}`;
  if (corps !== undefined) entetes['content-type'] = 'application/json';

  const reponse = await fetch(new URL(chemin, baseUrl), {
    method: methode,
    headers: entetes,
    body: corps === undefined ? undefined : JSON.stringify(corps),
    signal: AbortSignal.timeout(30_000),
  });
  const texte = await reponse.text();
  let donnees = null;
  if (texte) {
    try {
      donnees = JSON.parse(texte);
    } catch {
      throw new Error(`${methode} ${chemin} a renvoyé un corps non JSON (${reponse.status}).`);
    }
  }

  if (!statutsAttendus.includes(reponse.status)) {
    throw new Error(
      `${methode} ${chemin}: statut attendu ${statutsAttendus.join(' ou ')}, reçu ${reponse.status}: ${texte}`,
    );
  }
  return donnees;
}

async function connecter(compte) {
  const session = await requete('/api/auth/connexion', {
    methode: 'POST',
    corps: compte,
  });
  if (typeof session.token !== 'string') {
    throw new Error(`La connexion de ${compte.telephone} n'a pas renvoyé de jeton.`);
  }
  return session.token;
}

function exigerChaine(valeur, nom) {
  if (typeof valeur !== 'string' || valeur.length === 0) {
    throw new Error(`La réponse de l'API ne contient pas ${nom}.`);
  }
  return valeur;
}

const jetonAdmin = await connecter(ADMIN);
const statistiquesInitiales = await requete('/api/admin/stats', { jeton: jetonAdmin });
const nombreInitial = statistiquesInitiales.nbCourses;
if (!Number.isInteger(nombreInitial) || nombreInitial < 0) {
  throw new Error('GET /api/admin/stats n’a pas renvoyé un nombre valide de courses payées.');
}
if (nombreInitial > OBJECTIF_COURSES_PAYEES) {
  throw new Error(
    `La base contient déjà ${nombreInitial} courses payées, soit plus que l’objectif ${OBJECTIF_COURSES_PAYEES}; aucune donnée n’a été supprimée.`,
  );
}

const nombreACreer = OBJECTIF_COURSES_PAYEES - nombreInitial;
console.log(`Courses payées au départ: ${nombreInitial}; à créer: ${nombreACreer}.`);

if (nombreACreer > 0) {
  const jetonPassager = await connecter(PASSAGER);
  const jetonsChauffeurs = new Map();

  async function jetonChauffeur(id) {
    if (!CHAUFFEURS.has(id)) {
      throw new Error(`Le chauffeur assigné ${id} ne fait pas partie des comptes de démonstration connus.`);
    }
    if (!jetonsChauffeurs.has(id)) {
      jetonsChauffeurs.set(
        id,
        await connecter({ telephone: CHAUFFEURS.get(id), motDePasse: MOT_DE_PASSE_DEMO }),
      );
    }
    return jetonsChauffeurs.get(id);
  }

  for (let index = 0; index < nombreACreer; index += 1) {
    const numero = nombreInitial + index + 1;
    const decalage = (numero % 97) * 0.000001;
    const course = await requete('/api/courses', {
      methode: 'POST',
      jeton: jetonPassager,
      corps: {
        depart: { lat: 4.0511 + decalage, lon: 9.7679 + decalage },
        arrivee: { lat: 4.0612 + decalage, lon: 9.7861 + decalage },
      },
      statutsAttendus: [201],
    });
    const id = exigerChaine(course.id, 'l’identifiant de la course créée');

    const attribution = await requete(`/api/courses/${id}/attribuer`, {
      methode: 'POST',
      jeton: jetonPassager,
    });
    const chauffeurId = exigerChaine(attribution.chauffeurId, 'le chauffeur assigné');
    const jetonDuChauffeur = await jetonChauffeur(chauffeurId);

    await requete(`/api/courses/${id}/arriver`, {
      methode: 'POST',
      jeton: jetonDuChauffeur,
    });
    await requete(`/api/courses/${id}/demarrer`, {
      methode: 'POST',
      jeton: jetonDuChauffeur,
    });
    await requete(`/api/courses/${id}/terminer`, {
      methode: 'POST',
      jeton: jetonDuChauffeur,
      corps: {
        trace: [
          { lat: 4.0511 + decalage, lon: 9.7679 + decalage },
          { lat: 4.0612 + decalage, lon: 9.7861 + decalage },
        ],
        attenteSec: 0,
      },
    });
    await requete(`/api/courses/${id}/payer`, {
      methode: 'POST',
      jeton: jetonPassager,
      corps: { operateur: 'ORANGE' },
    });
    await requete(`/api/courses/${id}/noter`, {
      methode: 'POST',
      jeton: jetonPassager,
      corps: { note: 5, commentaire: `Charge Lot 7 ${numero}` },
    });
    await requete(`/api/courses/${id}/noter`, {
      methode: 'POST',
      jeton: jetonPassager,
      corps: { note: 5, commentaire: `Deuxième note Lot 7 ${numero}` },
      statutsAttendus: [409],
    });

    if (numero % 100 === 0 || numero === OBJECTIF_COURSES_PAYEES) {
      console.log(`Courses payées créées: ${numero}/${OBJECTIF_COURSES_PAYEES}.`);
    }
  }
}

const statistiquesFinales = await requete('/api/admin/stats', { jeton: jetonAdmin });
if (statistiquesFinales.nbCourses !== OBJECTIF_COURSES_PAYEES) {
  throw new Error(
    `Oracle final invalide: ${statistiquesFinales.nbCourses} courses payées, attendu ${OBJECTIF_COURSES_PAYEES}.`,
  );
}
console.log(`Oracle vérifié: ${statistiquesFinales.nbCourses} courses payées.`);
