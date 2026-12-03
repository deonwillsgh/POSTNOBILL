import { describe, expect, it } from 'vitest';
import { signupError } from '@/lib/auth-validation';
describe('Account password validation', () => {
  it('rejects different confirmation passwords', () => expect(signupError('abcdefgh', 'abcdxxxx')).toBe('Your passwords don’t match.'));
  it('requires eight characters', () => expect(signupError('abcdefg', 'abcdefg')).toBe('Use at least 8 characters for your password.'));
  it('accepts matching valid passwords', () => expect(signupError('abcdefgh', 'abcdefgh')).toBeNull());
});
