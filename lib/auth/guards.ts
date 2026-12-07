import 'server-only';

import { redirect } from 'next/navigation';
import { currentSession } from './session';
import type { SessionUser, UserRole } from '@/lib/domain/types';

export class NotAuthenticatedError extends Error {
  constructor() {
    super('Sign in required.');
    this.name = 'NotAuthenticatedError';
  }
}

export class ForbiddenError extends Error {
  constructor(message = 'You do not have access to this record.') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export async function requireSession(): Promise<SessionUser> {
  const session = await currentSession();
  if (!session) throw new NotAuthenticatedError();
  return session;
}

export async function requirePageSession(): Promise<SessionUser> {
  const session = await currentSession();
  if (!session) redirect('/login');
  return session;
}

export function requireRole(session: SessionUser, ...roles: UserRole[]): void {
  if (!roles.includes(session.role)) {
    throw new ForbiddenError('This action needs a different yard role.');
  }
}

/** Every query in the repositories is scoped by the caller's tenant id. */
export function tenantScope(session: SessionUser): { tenantId: string } {
  return { tenantId: session.tenantId };
}
