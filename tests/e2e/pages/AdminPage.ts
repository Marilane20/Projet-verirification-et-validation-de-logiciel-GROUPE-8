
import type { Page, Locator } from '@playwright/test';

export class AdminPage {

  readonly page: Page;

  readonly erreurAdmin: Locator;

  readonly stats: Locator;
  readonly statNb: Locator;
  readonly statCA: Locator;
  readonly statCommissions: Locator;

  readonly filtreStatut: Locator;
  readonly recherche: Locator;

  readonly tableCourses: Locator;
  readonly lignesCourses: Locator;

  constructor(page: Page) {
    this.page = page;

    this.erreurAdmin =
      page.getByTestId('erreur-admin');

    this.stats =
      page.getByTestId('stats');

    this.statNb =
      page.getByTestId('stat-nb');

    this.statCA =
      page.getByTestId('stat-ca');

    this.statCommissions =
      page.getByTestId('stat-commissions');

    this.filtreStatut =
      page.getByTestId('filtre-statut');

    this.recherche =
      page.getByTestId('recherche');

    this.tableCourses =
      page.getByTestId('table-courses');

    this.lignesCourses =
      page.getByTestId('ligne-course');
  }

  async ouvrir(): Promise<void> {
    await this.page.goto('/admin');
  }

  async filtrerParStatut(
    statut: string
  ): Promise<void> {

    const reponse = this.page.waitForResponse(r => {
      const url = new URL(r.url());

      return r.request().method() === 'GET'
        && url.pathname === '/api/admin/courses'
        && (url.searchParams.get('statut') ?? '') === statut
        && (url.searchParams.get('q') ?? '') === '';
    });

    await this.filtreStatut.selectOption(statut);
    await reponse;
  }

  async rechercher(
    nom: string
  ): Promise<void> {

    const statut =
      await this.filtreStatut.inputValue();

    const reponse = this.page.waitForResponse(r => {
      const url = new URL(r.url());

      return r.request().method() === 'GET'
        && url.pathname === '/api/admin/courses'
        && (url.searchParams.get('q') ?? '') === nom
        && (url.searchParams.get('statut') ?? '') === statut;
    });

    await this.recherche.fill(nom);
    await reponse;
  }
}
