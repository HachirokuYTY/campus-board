export function hasPerm(perms: string[], isSuper: boolean, code?: string): boolean {
  if (!code) return true;
  if (isSuper) return true;
  return perms.includes(code);
}
