import { expect, it } from 'vitest';
import { profileShareUrl } from '@/lib/share-url';
it('shares the user-chosen postnobill.app domain', () => {
  expect(profileShareUrl('ama.creates')).toBe('https://postnobill.app/ama.creates');
});
