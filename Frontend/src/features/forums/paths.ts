export function postLink(path: string, id: number) {
  return `${path}?post=${id}#post-${id}`;
}
