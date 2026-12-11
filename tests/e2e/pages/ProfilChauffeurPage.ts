
import type { Page, Locator } from '@playwright/test';

export class ProfilChauffeurPage {

  readonly page: Page;

  readonly nom: Locator;
  readonly noteMoyenne: Locator;
  readonly listeAvis: Locator;
  readonly avis: Locator;
  readonly aucunAvis: Locator;

  constructor(page: Page) {
    this.page = page;

    this.nom =
      page.getByTestId('nom-chauffeur');

    this.noteMoyenne =
      page.getByTestId('note-chauffeur');

    this.listeAvis =
      page.getByTestId('liste-avis');

    this.avis =
      page.getByTestId('avis');

    this.aucunAvis =
      page.getByTestId('aucun-avis');
  }

  async ouvrir(id: string): Promise<void> {
    await this.page.goto(`/chauffeurs/${id}`);
  }

  avisAvecCommentaire(
    commentaire: string
  ): Locator {
    return this.avis.filter({
      hasText: commentaire,
    });
  }
}
