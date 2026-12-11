import { beforeEach, describe, expect, test, vi } from 'vitest';
import { api, DEMO, jetonAdmin, jetonChauffeur, jetonPassager, reinitialiser } from '../helpers/api';

beforeEach(reinitialiser);

const MAINTENANT = '2026-11-23T09:00:00Z';

async function creerCourse(jeton: string): Promise<string> {
  const creation = await api('POST', '/api/courses', {
    jeton,
    maintenant: MAINTENANT,
    corps: {
      depart: { lat: 4.0511, lon: 9.7679 },
      arrivee: { lat: 4.0612, lon: 9.7861 },
    },
  });
  expect(creation.statut).toBe(201);
  const id = creation.donnees.id;
  if (typeof id !== 'string') {
    throw new Error('Une course créée doit renvoyer un identifiant.');
  }
  return id;
}

async function attribuerCourse(id: string, jeton: string): Promise<string> {
  const attribution = await api('POST', `/api/courses/${id}/attribuer`, {
    jeton,
    maintenant: MAINTENANT,
  });
  expect(attribution.statut).toBe(200);
  const chauffeurId = attribution.donnees.chauffeurId;
  if (typeof chauffeurId !== 'string') {
    throw new Error('Une attribution réussie doit renvoyer un identifiant de chauffeur.');
  }
  return chauffeurId;
}

async function creerCourseAttribuee(jetonPassager: string) {
  const id = await creerCourse(jetonPassager);
  const chauffeurId = await attribuerCourse(id, jetonPassager);
  return { id, chauffeurId, jetonChauffeur: await jetonChauffeur(chauffeurId) };
}

async function arriverCourse(id: string, jeton: string) {
  const reponse = await api('POST', `/api/courses/${id}/arriver`, {
    jeton,
    maintenant: MAINTENANT,
  });
  expect(reponse.statut).toBe(200);
}

async function demarrerCourse(id: string, jeton: string) {
  const reponse = await api('POST', `/api/courses/${id}/demarrer`, {
    jeton,
    maintenant: MAINTENANT,
  });
  expect(reponse.statut).toBe(200);
}

async function mettreCourseEnCours(jetonPassager: string) {
  const course = await creerCourseAttribuee(jetonPassager);
  await arriverCourse(course.id, course.jetonChauffeur);
  await demarrerCourse(course.id, course.jetonChauffeur);
  return course;
}

const TRACE_COURSE = [
  { lat: 4.0511, lon: 9.7679 },
  { lat: 4.0612, lon: 9.7861 },
];

async function terminerCourse(id: string, jeton: string) {
  const reponse = await api('POST', `/api/courses/${id}/terminer`, {
    jeton,
    maintenant: MAINTENANT,
    corps: { trace: TRACE_COURSE, attenteSec: 0 },
  });
  expect(reponse.statut).toBe(200);
}

async function payerCourse(id: string, jeton: string) {
  const reponse = await api('POST', `/api/courses/${id}/payer`, {
    jeton,
    maintenant: MAINTENANT,
    corps: { operateur: 'ORANGE' },
  });
  expect(reponse.statut).toBe(200);
}

describe('Contrôle d’accès des transitions de course', () => {
  test('EF-CYC-02 · RIS-03 · F5-G02 : un autre chauffeur ne peut pas faire arriver la course', async () => {
    const jetonDuPassager = await jetonPassager();
    const maintenant = '2026-11-23T09:00:00Z';
    const creation = await api('POST', '/api/courses', {
      jeton: jetonDuPassager,
      maintenant,
      corps: {
        depart: { lat: 4.0511, lon: 9.7679 },
        arrivee: { lat: 4.0612, lon: 9.7861 },
      },
    });

    expect(creation.statut).toBe(201);

    const idCourse = creation.donnees.id;
    const attribution = await api('POST', `/api/courses/${idCourse}/attribuer`, {
      jeton: jetonDuPassager,
      maintenant,
    });

    expect(attribution.statut).toBe(200);
    expect(attribution.donnees.etat).toBe('ACCEPTEE');

    const chauffeurAutre = DEMO.chauffeurs.find(
      chauffeur => chauffeur.id !== attribution.donnees.chauffeurId,
    );
    if (!chauffeurAutre) {
      throw new Error('Le jeu de démonstration doit contenir un autre chauffeur.');
    }

    const refus = await api('POST', `/api/courses/${idCourse}/arriver`, {
      jeton: await jetonChauffeur(chauffeurAutre.id),
      maintenant,
    });

    expect(refus.statut).toBe(403);

    const courseRelue = await api('GET', `/api/courses/${idCourse}`, {
      jeton: jetonDuPassager,
    });
    expect(courseRelue.statut).toBe(200);
    expect(courseRelue.donnees.etat).toBe('ACCEPTEE');
  });

  test('EF-CYC-02 · RIS-03 · F5-G03 : un autre chauffeur ne peut pas démarrer la course', async () => {
    const jetonDuPassager = await jetonPassager();
    const maintenant = '2026-11-23T09:00:00Z';
    const creation = await api('POST', '/api/courses', {
      jeton: jetonDuPassager,
      maintenant,
      corps: {
        depart: { lat: 4.0511, lon: 9.7679 },
        arrivee: { lat: 4.0612, lon: 9.7861 },
      },
    });

    expect(creation.statut).toBe(201);

    const idCourse = creation.donnees.id;
    const attribution = await api('POST', `/api/courses/${idCourse}/attribuer`, {
      jeton: jetonDuPassager,
      maintenant,
    });

    expect(attribution.statut).toBe(200);
    expect(attribution.donnees.etat).toBe('ACCEPTEE');

    const chauffeurAssigne = DEMO.chauffeurs.find(
      chauffeur => chauffeur.id === attribution.donnees.chauffeurId,
    );
    if (!chauffeurAssigne) {
      throw new Error('Le chauffeur assigné doit appartenir au jeu de démonstration.');
    }

    const arrivee = await api('POST', `/api/courses/${idCourse}/arriver`, {
      jeton: await jetonChauffeur(chauffeurAssigne.id),
      maintenant,
    });

    expect(arrivee.statut).toBe(200);
    expect(arrivee.donnees.etat).toBe('ARRIVEE');

    const chauffeurAutre = DEMO.chauffeurs.find(
      chauffeur => chauffeur.id !== chauffeurAssigne.id,
    );
    if (!chauffeurAutre) {
      throw new Error('Le jeu de démonstration doit contenir un autre chauffeur.');
    }

    const refus = await api('POST', `/api/courses/${idCourse}/demarrer`, {
      jeton: await jetonChauffeur(chauffeurAutre.id),
      maintenant,
    });

    expect(refus.statut).toBe(403);

    const courseRelue = await api('GET', `/api/courses/${idCourse}`, {
      jeton: jetonDuPassager,
    });
    expect(courseRelue.statut).toBe(200);
    expect(courseRelue.donnees.etat).toBe('ARRIVEE');
  });
});

describe('Contrôle d’accès à la lecture des courses', () => {
  test('EF-CYC-02 · RIS-03 · F5-L01 : le passager propriétaire peut lire sa course', async () => {
    const jeton = await jetonPassager();
    const id = await creerCourse(jeton);

    const lecture = await api('GET', `/api/courses/${id}`, { jeton });

    expect(lecture.statut).toBe(200);
  });

  test('EF-CYC-02 · RIS-03 · F5-L02 : le chauffeur assigné peut lire la course', async () => {
    const jeton = await jetonPassager();
    const id = await creerCourse(jeton);
    const chauffeurId = await attribuerCourse(id, jeton);

    const lecture = await api('GET', `/api/courses/${id}`, {
      jeton: await jetonChauffeur(chauffeurId),
    });

    expect(lecture.statut).toBe(200);
  });

  test('EF-CYC-02 · RIS-03 · F5-L03 : l’administrateur peut lire une course', async () => {
    const id = await creerCourse(await jetonPassager());

    const lecture = await api('GET', `/api/courses/${id}`, {
      jeton: await jetonAdmin(),
    });

    expect(lecture.statut).toBe(200);
  });

  test('EF-CYC-02 · RIS-03 · F5-L06 : sans jeton, invalide ou expiré, la lecture est refusée', async () => {
    const id = await creerCourse(await jetonPassager());
    const sansJeton = await api('GET', `/api/courses/${id}`);
    const invalide = await api('GET', `/api/courses/${id}`, { jeton: 'pas-un-jeton' });

    expect(sansJeton.statut).toBe(401);
    expect(invalide.statut).toBe(401);

    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const debut = new Date('2026-11-23T09:00:00Z');
      vi.setSystemTime(debut);
      const jetonExpire = await jetonPassager();
      vi.setSystemTime(new Date(debut.getTime() + 2 * 60 * 60 * 1000 + 1000));

      const expire = await api('GET', `/api/courses/${id}`, { jeton: jetonExpire });

      expect(expire.statut).toBe(401);
    } finally {
      vi.useRealTimers();
    }
  });

  test('EF-CYC-02 · RIS-03 · F5-L07 : un identifiant inexistant renvoie 404 à l’administrateur', async () => {
    const lecture = await api('GET', '/api/courses/introuvable', {
      jeton: await jetonAdmin(),
    });

    expect(lecture.statut).toBe(404);
  });
});

describe('Contrôle d’accès à l’attribution et à l’annulation', () => {
  test('EF-CYC-02 · RIS-03 · F4-S07 : un autre passager ne peut pas attribuer la course', async () => {
    const proprietaire = await jetonPassager();
    const id = await creerCourse(proprietaire);

    const refus = await api('POST', `/api/courses/${id}/attribuer`, {
      jeton: await jetonPassager(1),
      maintenant: MAINTENANT,
    });

    expect(refus.statut).toBe(403);
    const lecture = await api('GET', `/api/courses/${id}`, { jeton: proprietaire });
    expect(lecture.donnees.etat).toBe('DEMANDEE');
  });

  test('EF-CYC-02 · RIS-03 · F4-S08 : un chauffeur ne peut pas attribuer la course', async () => {
    const proprietaire = await jetonPassager();
    const id = await creerCourse(proprietaire);

    const refus = await api('POST', `/api/courses/${id}/attribuer`, {
      jeton: await jetonChauffeur(DEMO.chauffeurs[0].id),
      maintenant: MAINTENANT,
    });

    expect(refus.statut).toBe(403);
    const lecture = await api('GET', `/api/courses/${id}`, { jeton: proprietaire });
    expect(lecture.donnees.etat).toBe('DEMANDEE');
  });

  test('EF-CYC-02 · RIS-03 · F6-20 : un autre passager ne peut pas annuler une course acceptée', async () => {
    const proprietaire = await jetonPassager();
    const id = await creerCourse(proprietaire);
    await attribuerCourse(id, proprietaire);

    const refus = await api('POST', `/api/courses/${id}/annuler`, {
      jeton: await jetonPassager(1),
      maintenant: MAINTENANT,
    });

    expect(refus.statut).toBe(403);
    const lecture = await api('GET', `/api/courses/${id}`, { jeton: proprietaire });
    expect(lecture.donnees.etat).toBe('ACCEPTEE');
    expect(lecture.donnees.fraisAnnulation).toBeNull();
  });

  test('EF-CYC-02 · RIS-03 · F6-21 : un chauffeur non assigné ne peut pas annuler une course acceptée', async () => {
    const proprietaire = await jetonPassager();
    const id = await creerCourse(proprietaire);
    const chauffeurAssigne = await attribuerCourse(id, proprietaire);
    const chauffeurAutre = DEMO.chauffeurs.find(chauffeur => chauffeur.id !== chauffeurAssigne);
    if (!chauffeurAutre) {
      throw new Error('Le jeu de démonstration doit contenir un chauffeur non assigné.');
    }

    const refus = await api('POST', `/api/courses/${id}/annuler`, {
      jeton: await jetonChauffeur(chauffeurAutre.id),
      maintenant: MAINTENANT,
    });

    expect(refus.statut).toBe(403);
    const lecture = await api('GET', `/api/courses/${id}`, { jeton: proprietaire });
    expect(lecture.donnees.etat).toBe('ACCEPTEE');
    expect(lecture.donnees.fraisAnnulation).toBeNull();
  });
});

describe('EF-CYC-02 · RIS-03 · F5-G04 : acteur incorrect sur les transitions permises', () => {
  test('t5 : un chauffeur non assigné ne peut pas terminer une course en cours', async () => {
    const proprietaire = await jetonPassager();
    const course = await mettreCourseEnCours(proprietaire);
    const chauffeurAutre = DEMO.chauffeurs.find(
      chauffeur => chauffeur.id !== course.chauffeurId,
    );
    if (!chauffeurAutre) {
      throw new Error('Le jeu de démonstration doit contenir un chauffeur non assigné.');
    }

    const refus = await api('POST', `/api/courses/${course.id}/terminer`, {
      jeton: await jetonChauffeur(chauffeurAutre.id),
      maintenant: MAINTENANT,
      corps: { trace: TRACE_COURSE, attenteSec: 0 },
    });

    expect(refus.statut).toBe(403);
    const lecture = await api('GET', `/api/courses/${course.id}`, { jeton: proprietaire });
    expect(lecture.donnees.etat).toBe('EN_COURS');
  });

  test('t6 : un autre passager ne peut pas payer une course terminée', async () => {
    const proprietaire = await jetonPassager();
    const course = await mettreCourseEnCours(proprietaire);
    await terminerCourse(course.id, course.jetonChauffeur);

    const refus = await api('POST', `/api/courses/${course.id}/payer`, {
      jeton: await jetonPassager(1),
      maintenant: MAINTENANT,
      corps: { operateur: 'ORANGE' },
    });

    expect(refus.statut).toBe(403);
    const lecture = await api('GET', `/api/courses/${course.id}`, { jeton: proprietaire });
    expect(lecture.donnees.etat).toBe('TERMINEE');
  });

  test('t9 : un autre passager ne peut pas annuler une course demandée', async () => {
    const proprietaire = await jetonPassager();
    const id = await creerCourse(proprietaire);

    const refus = await api('POST', `/api/courses/${id}/annuler`, {
      jeton: await jetonPassager(1),
      maintenant: MAINTENANT,
    });

    expect(refus.statut).toBe(403);
    const lecture = await api('GET', `/api/courses/${id}`, { jeton: proprietaire });
    expect(lecture.donnees.etat).toBe('DEMANDEE');
  });

  test('t11 : un autre passager ne peut pas annuler une course arrivée', async () => {
    const proprietaire = await jetonPassager();
    const course = await creerCourseAttribuee(proprietaire);
    await arriverCourse(course.id, course.jetonChauffeur);

    const refus = await api('POST', `/api/courses/${course.id}/annuler`, {
      jeton: await jetonPassager(1),
      maintenant: MAINTENANT,
    });

    expect(refus.statut).toBe(403);
    const lecture = await api('GET', `/api/courses/${course.id}`, { jeton: proprietaire });
    expect(lecture.donnees.etat).toBe('ARRIVEE');
  });

  test('t12 : un autre passager ne peut pas noter une course payée', async () => {
    const proprietaire = await jetonPassager();
    const course = await mettreCourseEnCours(proprietaire);
    await terminerCourse(course.id, course.jetonChauffeur);
    await payerCourse(course.id, proprietaire);

    const refus = await api('POST', `/api/courses/${course.id}/noter`, {
      jeton: await jetonPassager(1),
      corps: { note: 5, commentaire: 'Avis non autorisé' },
    });

    expect(refus.statut).toBe(403);
    const lecture = await api('GET', `/api/courses/${course.id}`, { jeton: proprietaire });
    expect(lecture.donnees.etat).toBe('PAYEE');
    expect(lecture.donnees.note).toBeNull();
  });
});
