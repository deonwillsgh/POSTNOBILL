export function signupError(password: string, confirm: string): string | null {
  if (password.length < 8) return 'Use at least 8 characters for your password.';
  if (password !== confirm) return 'Your passwords don’t match.';
  return null;
}
