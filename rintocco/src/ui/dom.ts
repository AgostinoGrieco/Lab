// Costruire pezzi di pagina senza librerie.
type Child = Node | string | null | undefined | false
type Props = { class?: string; html?: string; onclick?: (e: MouseEvent) => void } & Record<string, unknown>

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || (v === false && !k.startsWith('aria-'))) continue
    if (k === 'class') el.className = v as string
    else if (k === 'html') el.innerHTML = v as string
    else if (k === 'onclick') el.addEventListener('click', v as EventListener)
    else el.setAttribute(k, v === true && !k.startsWith('aria-') ? '' : String(v))
  }
  el.append(...children.filter((c): c is Node | string => c !== null && c !== undefined && c !== false))
  return el
}

/** Fa ripartire un'animazione CSS. */
export function pop(el: HTMLElement, name = 'pop'): void {
  el.classList.remove(name)
  void el.offsetWidth
  el.classList.add(name)
}

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
