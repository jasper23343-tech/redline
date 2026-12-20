// Inline line icons (24x24 viewBox, stroked via CSS).
const P: Record<string, string> = {
  resume: '<path d="M8 5.5v13l10.5-6.5z"/>',
  restart: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4.5 4.5v4h4"/>',
  camera: '<path d="M3.5 8.5h3l1.5-2.5h8l1.5 2.5h3v10h-17z"/><circle cx="12" cy="13" r="3.2"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  controls: '<rect x="3" y="6.5" width="18" height="11" rx="2"/><path d="M7 10.5h1M10.5 10.5h1M14 10.5h1M17 10.5h0M8 14h8"/>',
  quit: '<path d="M10 4.5H5.5v15H10"/><path d="M14 8l4 4-4 4M18 12H9.5"/>',
  lap: '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V9.5M9.5 3.5h5"/>',
  wheel: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M3.8 10.5h6.2M14 10.5h6.2M12 14v6.5"/>',
  car: '<path d="M3 15.5v-3l2.2-4.5h13.6L21 12.5v3z"/><path d="M3 15.5h18M7 18.5v-3M17 18.5v-3"/><path d="M8 12.5h8"/>',
  pin: '<path d="M12 20.5s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z"/><circle cx="12" cy="10.5" r="2.2"/>',
  back: '<path d="M14.5 6l-6 6 6 6"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  wrench: '<path d="M14.5 4.5a4.5 4.5 0 0 0-4.2 6.1L4.5 16.4l3.1 3.1 5.8-5.8a4.5 4.5 0 0 0 6.1-4.2l-2.6 2.6-2.8-.6-.6-2.8z"/>',
  trophy: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0z"/><path d="M8 6.5H5v1.5a3 3 0 0 0 3 3M16 6.5h3v1.5a3 3 0 0 1-3 3M12 13.5v3M8.5 19.5h7M10 16.5h4v3h-4z"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="1.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  arrow: '<path d="M4.5 12h14M13 6.5l5.5 5.5-5.5 5.5"/>',
  chevL: '<path d="M14.5 6l-6 6 6 6"/>',
  chevR: '<path d="M9.5 6l6 6-6 6"/>',
  sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6"/>',
  drop: '<path d="M12 4s5.5 6.2 5.5 9.8a5.5 5.5 0 0 1-11 0C6.5 10.2 12 4 12 4z"/>',
  road: '<path d="M8.5 4.5L5 19.5M15.5 4.5L19 19.5M12 5v2.5M12 10.5v3M12 16.5v3"/>',
};
export function icon(name: string): string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${P[name] ?? ''}</svg>`;
}
