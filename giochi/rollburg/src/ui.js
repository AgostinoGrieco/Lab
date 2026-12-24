// Piccoli attrezzi per costruire le schermate.
export function h(tag, attr = {}, ...figli) {
  const [nome, ...cl] = tag.split('.'), e = document.createElement(nome || 'div'); if (cl.length) e.className = cl.join(' ');
  for (const k in attr) { const v = attr[k]; if (v == null || v === false) continue; if (k === 'on') for (const n in v) e.addEventListener(n, v[n]); else if (k === 'style') Object.assign(e.style, v); else if (k === 'html') e.innerHTML = v; else if (k.startsWith('--')) e.style.setProperty(k, v); else e.setAttribute(k, v === true ? '' : v); }
  for (const f of figli.flat()) if (f != null && f !== false) e.append(f.nodeType ? f : String(f));
  return e;
}
const I = {
  indietro: 'M15 5l-7 7 7 7', occhio: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 100 6 3 3 0 000-6z', annulla: 'M9 6L4.5 10.5 9 15M5 10.5h9a5 5 0 010 10h-3', pausa: 'M8.5 5.5v13M15.5 5.5v13', ingranaggio: 'M12 8.6a3.4 3.4 0 100 6.8 3.4 3.4 0 000-6.8zM12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8',
  spunta: 'M5 12.5l4.5 4.5L19 7.5', lucchetto: 'M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z', stella: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z', condividi: 'M12 15V4M8 7.5L12 3.5l4 4M5.5 12v7.5h13V12', freccia: 'M5 12h14M13 6l6 6-6 6', grafico: 'M5 19V11M12 19V5M19 19v-6', calendario: 'M5 6.5h14v13H5zM5 10.5h14M9 4v4M15 4v4', puzzle: 'M5 9h4a2 2 0 114 0h4v4a2 2 0 110 4v3H5z', due: 'M8 11a3 3 0 100-6 3 3 0 000 6zM16.5 11a2.5 2.5 0 100-5M3 19.5c0-3 2-5 5-5s5 2 5 5M15 14.8c2.8 0 5 1.8 5 4.7', bandiera: 'M6 21V4M6 5h11l-2.5 3.5L17 12H6', chiudi: 'M6 6l12 12M18 6L6 18', aiuto: 'M9.2 9a2.9 2.9 0 115 2c-1.2 1-2.2 1.500-2.200 3M12 17.600v.2', dado: 'M5 5h14v14H5zM9 9h.01M15 15h.01M15 9h.01M9 15h.01',
};
export function icona(n, misura = 24) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', misura); s.setAttribute('height', misura); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<path d="${I[n]}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`; return s; }
export const bottone = (classe, contenuto, tocco, attr = {}) => h('button.' + classe, { type: 'button', ...attr, on: { click: tocco } }, contenuto);
