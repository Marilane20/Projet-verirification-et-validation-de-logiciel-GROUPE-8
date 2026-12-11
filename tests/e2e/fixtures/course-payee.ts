
import { expect } from '@playwright/test';

import type {
  Page,
  Browser
} from '@playwright/test';

import { ConnexionPage } from '../pages/ConnexionPage';
import { CommandePage } from '../pages/CommandePage';
import { CoursePage } from '../pages/CoursePage';

export async function preparerCoursePayee(
  page: Page,
  browser: Browser,
  baseURL: string | undefined
): Promise<string> {

  const connexion = new ConnexionPage(page);
  const commande = new CommandePage(page);
  const course = new CoursePage(page);

  await connexion.ouvrir();

  await connexion.connecter(
    '+237677000002',
    'motdepasse-demo'
  );

  await expect(
    connexion.messageConnexion
  ).toHaveText('Connecté (passager)');

  await commande.ouvrir();

  await commande.saisirCoordonnees(
    '4.0511',
    '9.7679',
    '4.0521',
    '9.7679'
  );

  await commande.commander();

  await expect(page).toHaveURL(
    /\/courses\/(?!nouvelle$)[^/]+$/
  );

  const idCourse =
    new URL(page.url())
      .pathname.split('/').pop()!;

  await expect(
    course.etat
  ).toHaveText('DEMANDEE');

  await course.attribuer();

  await expect(
    course.etat
  ).toHaveText('ACCEPTEE');

  await expect(
    course.chauffeur
  ).toHaveText('Paul Ngô');

  const contexteChauffeur =
    await browser.newContext({ baseURL });

  try {

    const pageChauffeur =
      await contexteChauffeur.newPage();

    const connexionChauffeur =
      new ConnexionPage(pageChauffeur);

    const courseChauffeur =
      new CoursePage(pageChauffeur);

    await connexionChauffeur.ouvrir();

    await connexionChauffeur.connecter(
      '+237699000001',
      'motdepasse-demo'
    );

    await expect(
      connexionChauffeur.messageConnexion
    ).toHaveText('Connecté (chauffeur)');

    await courseChauffeur.ouvrir(idCourse);

    await expect(
      courseChauffeur.etat
    ).toHaveText('ACCEPTEE');

    await courseChauffeur.arriver();

    await expect(
      courseChauffeur.etat
    ).toHaveText('ARRIVEE');

    await courseChauffeur.demarrer();

    await expect(
      courseChauffeur.etat
    ).toHaveText('EN_COURS');

    await courseChauffeur.terminer();

    await expect(
      courseChauffeur.etat
    ).toHaveText('TERMINEE');

    await course.actualiser();

    await expect(
      course.etat
    ).toHaveText('TERMINEE');

    await expect(
      course.montant
    ).toHaveText('500');

    await course.payerMTN();

    await expect(
      course.etat
    ).toHaveText('PAYEE');

    return idCourse;

  } finally {
    await contexteChauffeur.close();
  }
}
