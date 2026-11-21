export function canModerate(roles: readonly string[]) {
  return roles.includes('Admin') || roles.includes('Moderator');
}
