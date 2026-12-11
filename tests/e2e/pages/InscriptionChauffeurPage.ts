
import type { Page, Locator } from '@playwright/test';

export interface DonneesChauffeur {
  nom: string;
  telephone: string;
  motDePasse: string;
  permis: string;
  plaque: string;
  dateNaissance: string;
  anneeMoto: string;
}

export class InscriptionChauffeurPage {

  readonly page: Page;

  readonly nom: Locator;
  readonly telephone: Locator;
  readonly motDePasse: Locator;
  readonly permis: Locator;
  readonly plaque: Locator;
  readonly dateNaissance: Locator;
  readonly anneeMoto: Locator;

  readonly boutonInscrire: Locator;

  readonly erreurNom: Locator;
  readonly erreurTelephone: Locator;
  readonly erreurMotDePasse: Locator;

  readonly inscriptionErreur: Locator;
  readonly inscriptionOK: Locator;

  constructor(page: Page) {
    this.page = page;

    this.nom =
      page.getByTestId('champ-nom');

    this.telephone =
      page.getByTestId('champ-telephone');

    this.motDePasse =
      page.getByTestId('champ-motDePasse');

    this.permis =
      page.getByTestId('champ-permis');

    this.plaque =
      page.getByTestId('champ-plaque');

    this.dateNaissance =
      page.getByTestId('champ-dateNaissance');

    this.anneeMoto =
      page.getByTestId('champ-anneeMoto');

    this.boutonInscrire =
      page.getByTestId('bouton-inscrire');

    this.erreurNom =
      page.getByTestId('erreur-nom');

    this.erreurTelephone =
      page.getByTestId('erreur-telephone');

    this.erreurMotDePasse =
      page.getByTestId('erreur-motDePasse');

    this.inscriptionErreur =
      page.getByTestId('inscription-erreur');

    this.inscriptionOK =
      page.getByTestId('inscription-ok');
  }

  async ouvrir(): Promise<void> {
    await this.page.goto('/inscription-chauffeur');
  }

  async remplir(
    donnees: DonneesChauffeur
  ): Promise<void> {

    await this.nom.fill(donnees.nom);

    await this.telephone.fill(
      donnees.telephone
    );

    await this.motDePasse.fill(
      donnees.motDePasse
    );

    await this.permis.fill(donnees.permis);

    await this.plaque.fill(donnees.plaque);

    await this.dateNaissance.fill(
      donnees.dateNaissance
    );

    await this.anneeMoto.fill(
      donnees.anneeMoto
    );
  }

  async corrigerIdentifiants(
    nom: string,
    telephone: string,
    motDePasse: string
  ): Promise<void> {

    await this.nom.fill(nom);
    await this.telephone.fill(telephone);
    await this.motDePasse.fill(motDePasse);
  }

  async inscrire(): Promise<void> {
    await this.boutonInscrire.click();
  }
}
