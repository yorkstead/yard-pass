import { describe, expect, test } from 'bun:test';
import { scopedYardId } from '@/db/scoped';
import { requireYardRole } from '@/lib/auth/guards';

describe('Spec 002 tenant scoping and role guards', () => {
  test('derives yardId strictly from session and enforces YardRole', () => {
    const session = {
      sessionId: 'sess-1',
      userId: 'user-1',
      yardId: 'yard-a',
      role: 'yard_tech' as const,
      email: 'tech@example.com',
      displayName: 'Alex Example',
    };
    expect(scopedYardId(session)).toBe('yard-a');
    expect(requireYardRole(session, ['yard_tech', 'owner'])).toBeNull();
    expect(requireYardRole(session, ['owner'])?.status).toBe(403);
  });
});
