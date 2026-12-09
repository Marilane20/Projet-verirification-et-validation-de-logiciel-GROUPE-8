import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import { Commentaires } from '@/app/chauffeurs/[id]/Commentaires';

describe('Anomalies XSS sur les avis chauffeur', () => {
  test('ANO-002 · EF-NOT-03 · RIS-11 : un commentaire HTML est affiché comme texte', () => {
    const commentaire = '<script>alert(1)</script>';
    const rendu = renderToStaticMarkup(
      createElement(Commentaires, { avis: [{ note: 5, commentaire, le: null }] }),
    );

    expect(rendu).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });
});
