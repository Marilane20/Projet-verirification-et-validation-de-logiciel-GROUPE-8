
import { expect } from '@playwright/test';
import type { Page, Locator } from '@playwright/test';

export class ConnexionPage {
  readonly page: Page;

  readonly telephone: Locator;
  readonly motDePasse: Locator;
  readonly boutonConnexion: Locator;
  readonly messageConnexion: Locator;

  constructor(page: Page) {
    this.page = page;

    this.telephone = page.getByTestId('telephone');
    this.motDePasse = page.getByTestId('mot-de-passe');

    this.boutonConnexion =
      page.getByTestId('bouton-connexion');

    this.messageConnexion =
      page.getByTestId('message-connexion');
  }

  async ouvrir(): Promise<void> {
    await this.page.goto('/connexion');

    await this.page.waitForLoadState('networkidle');

    await expect(this.telephone).toBeVisible();
    await expect(this.motDePasse).toBeVisible();
    await expect(this.boutonConnexion).toBeEnabled();
  }

  async connecter(
    telephone: string,
    motDePasse: string
  ): Promise<void> {

    await this.telephone.fill(telephone);
    await this.motDePasse.fill(motDePasse);

    await expect(this.telephone).toHaveValue(telephone);
    await expect(this.motDePasse).toHaveValue(motDePasse);

   await Promise.all([
  this.page.waitForResponse(
    reponse =>
      new URL(reponse.url()).pathname === '/api/auth/connexion'
      && reponse.request().method() === 'POST',
    { timeout: 10_000 }
  ),

  this.motDePasse.press('Enter'),
   ]);
  }
}
