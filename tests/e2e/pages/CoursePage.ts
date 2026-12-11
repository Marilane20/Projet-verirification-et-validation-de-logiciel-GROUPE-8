
import type { Page, Locator } from '@playwright/test';
import { expect } from '@playwright/test';

export class CoursePage {
  readonly page: Page;

  readonly etat: Locator;
  readonly chauffeur: Locator;
  readonly montant: Locator;

  readonly note: Locator;
  readonly commentaire: Locator;
  readonly boutonNoter: Locator;

  readonly messageCourse: Locator;
  readonly messageAction: Locator;

  readonly boutonAttribuer: Locator;
  readonly boutonArriver: Locator;
  readonly boutonDemarrer: Locator;
  readonly boutonTerminer: Locator;
  readonly boutonPayerMTN: Locator;
  readonly boutonPayerOrange: Locator;

  constructor(page: Page) {
    this.page = page;

    this.etat = page.getByTestId('etat-course');
    this.chauffeur = page.getByTestId('chauffeur-course');
    this.montant = page.getByTestId('montant-course');

    this.messageCourse =
      page.getByTestId('message-course');

    this.messageAction =
      page.getByTestId('message-action');

    this.boutonAttribuer =
      page.getByTestId('action-attribuer');

    this.boutonArriver =
      page.getByTestId('action-arriver');

    this.boutonDemarrer =
      page.getByTestId('action-demarrer');

    this.boutonTerminer =
      page.getByTestId('action-terminer');

    this.boutonPayerMTN =
      page.getByTestId('action-payer-mtn');

    this.boutonPayerOrange =
      page.getByTestId('action-payer-orange');


      this.note = page.getByTestId('note');

    this.commentaire =
     page.getByTestId('commentaire');

   this.boutonNoter =
  page.getByTestId('action-noter');
  }

  async ouvrir(id: string): Promise<void> {
    await this.page.goto(`/courses/${id}`);
  }

  async actualiser(): Promise<void> {
    await this.page.reload();
  }

 async attribuer(): Promise<void> {
  await this.executerAction(
    this.boutonAttribuer, 'attribuer'
  );
}

async arriver(): Promise<void> {
  await this.executerAction(
    this.boutonArriver, 'arriver'
  );
}

async demarrer(): Promise<void> {
  await this.executerAction(
    this.boutonDemarrer, 'demarrer'
  );
}

async terminer(): Promise<void> {
  await this.executerAction(
    this.boutonTerminer, 'terminer'
  );
}

async payerMTN(): Promise<void> {
  await this.executerAction(
    this.boutonPayerMTN, 'payer'
  );
}

async payerOrange(): Promise<void> {
  await this.executerAction(
    this.boutonPayerOrange, 'payer'
  );
}

async noter(
  note: number,
  commentaire: string
): Promise<void> {
  await this.note.selectOption(String(note));
  await this.commentaire.fill(commentaire);

  await this.executerAction(
    this.boutonNoter, 'noter'
  );
}


 private async executerAction(
  bouton: Locator,
  action: string
): Promise<void> {

  const idCourse = new URL(this.page.url())
    .pathname.split('/').pop();

  const [reponse] = await Promise.all([
    this.page.waitForResponse(
      response =>
        new URL(response.url()).pathname ===
          `/api/courses/${idCourse}/${action}` &&
        response.request().method() === 'POST',
      { timeout: 30000 }
    ),

    bouton.click(),
  ]);

  expect(
    reponse.status(),
    `L'action ${action} doit réussir`
  ).toBe(200);
}
}
