import type { ReactNode } from 'react';
import Link from 'next/link';
import './styles.css';

export const metadata = { title: 'BendSkin Go', description: 'Réservation et paiement de moto-taxis' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <header className="entete">
          <Link href="/" className="logo">BendSkin <b>Go</b></Link>
          <nav>
            <Link href="/" data-testid="nav-estimer">Estimer</Link>
            <Link href="/courses/nouvelle" data-testid="nav-commander">Commander</Link>
            <Link href="/inscription-chauffeur" data-testid="nav-devenir-chauffeur">Devenir chauffeur</Link>
            <Link href="/admin" data-testid="nav-admin">Back-office</Link>
            <Link href="/connexion" data-testid="nav-connexion">Connexion</Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
