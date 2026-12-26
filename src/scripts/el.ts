// Малък помощник за изграждане на DOM без innerHTML
type Props<K extends keyof HTMLElementTagNameMap> = Partial<HTMLElementTagNameMap[K]> & { data?: Record<string, string> };
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props<K> = {}, ...kids: (Node | string | false | null | undefined)[]): HTMLElementTagNameMap[K] {
  const { data, ...rest } = props, n = Object.assign(document.createElement(tag), rest) as HTMLElementTagNameMap[K];
  Object.assign(n.dataset, data ?? {});
  n.append(...kids.filter((k): k is Node | string => !!k));
  return n;
}
