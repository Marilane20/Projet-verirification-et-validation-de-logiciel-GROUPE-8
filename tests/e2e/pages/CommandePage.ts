
import type { Page, Locator } from '@playwright/test';
import { expect } from '@playwright/test';

export class CommandePage {
  readonly page: Page;

  readonly depLat: Locator;
  readonly depLon: Locator;
  readonly arrLat: Locator;
  readonly arrLon: Locator;

  readonly boutonCommander: Locator;
  readonly erreurCommande: Locator;

  constructor(page: Page) {
    this.page = page;

    this.depLat = page.getByTestId('depLat');
    this.depLon = page.getByTestId('depLon');
    this.arrLat = page.getByTestId('arrLat');
    this.arrLon = page.getByTestId('arrLon');

    this.boutonCommander =
      page.getByTestId('bouton-commander');

    this.erreurCommande =
      page.getByTestId('erreur-commande');
  }

  async ouvrir(): Promise<void> {
    await this.page.goto('/courses/nouvelle');
  }

  async saisirCoordonnees(
    depLat: string,
    depLon: string,
    arrLat: string,
    arrLon: string
  ): Promise<void> {
    await this.depLat.fill(depLat);
    await this.depLon.fill(depLon);
    await this.arrLat.fill(arrLat);
    await this.arrLon.fill(arrLon);
  }

  async commander(): Promise<void> {
  const [reponse] = await Promise.all([
    this.page.waitForResponse(
      response =>
        new URL(response.url()).pathname === '/api/courses' &&
        response.request().method() === 'POST',
      { timeout: 30000 }
    ),

    this.boutonCommander.click(),
  ]);

  expect(
    reponse.status(),
    'La création de la course doit réussir'
  ).toBe(201);
}
}
