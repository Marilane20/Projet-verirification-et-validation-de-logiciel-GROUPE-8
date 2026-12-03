import { jwtVerify, SignJWT } from 'jose';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Role } from '@/domain/modeles';

export interface Session { id: string; role: Role; nom: string }

function secret(): Uint8Array {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error('JWT_SECRET absent ou trop court (32 caractères minimum)');
  return new TextEncoder().encode(s);
}

export async function emettreJeton(s: Session): Promise<string> {
  return new SignJWT({ role: s.role, nom: s.nom })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(s.id)
    .setIssuedAt()
    .setExpirationTime('2h')
    .sign(secret());
}

export async function lireJeton(jeton: string): Promise<Session | null> {
  try {
    const { payload } = await jwtVerify(jeton, secret(), { algorithms: ['HS256'] });
    if (!payload.sub || typeof payload.role !== 'string') return null;
    return { id: payload.sub, role: payload.role as Role, nom: String(payload.nom ?? '') };
  } catch {
    return null;
  }
}

export function hacherMotDePasse(mdp: string): string {
  const sel = randomBytes(16).toString('hex');
  return `${sel}:${scryptSync(mdp, sel, 32).toString('hex')}`;
}

export function verifierMotDePasse(mdp: string, stocke: string): boolean {
  const [sel, h] = stocke.split(':');
  const calcule = scryptSync(mdp, sel, 32);
  const attendu = Buffer.from(h, 'hex');
  return attendu.length === calcule.length && timingSafeEqual(attendu, calcule);
}
