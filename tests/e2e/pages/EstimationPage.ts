
import type { Page, Locator } from '@playwright/test';

export class EstimationPage {
  readonly page: Page;

  readonly depLat: Locator;
  readonly depLon: Locator;
  readonly arrLat: Locator;
  readonly arrLon: Locator;
  readonly attente: Locator;

  readonly boutonEstimer: Locator;
  readonly resultatEstimation: Locator;
  readonly distance: Locator;
  readonly montant: Locator;
  readonly erreurEstimation: Locator;

  constructor(page: Page) {
    this.page = page;

    this.depLat = page.getByTestId('depLat');
    this.depLon = page.getByTestId('depLon');
    this.arrLat = page.getByTestId('arrLat');
    this.arrLon = page.getByTestId('arrLon');
    this.attente = page.getByTestId('attente');

    this.boutonEstimer =
      page.getByTestId('bouton-estimer');

    this.resultatEstimation =
      page.getByTestId('resultat-estimation');

    this.distance = page.getByTestId('distance');
    this.montant = page.getByTestId('montant');

    this.erreurEstimation =
      page.getByTestId('erreur-estimation');
  }

  async ouvrir(): Promise<void> {
    await this.page.goto('/');
  }

  async saisirCoordonnees(
    depLat: string,
    depLon: string,
    arrLat: string,
    arrLon: string,
    attente: string
  ): Promise<void> {
    await this.depLat.fill(depLat);
    await this.depLon.fill(depLon);
    await this.arrLat.fill(arrLat);
    await this.arrLon.fill(arrLon);
    await this.attente.fill(attente);
  }

  async estimer(): Promise<void> {
    await this.boutonEstimer.click();
  }
}
