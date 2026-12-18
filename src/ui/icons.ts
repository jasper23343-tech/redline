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
};
export function icon(name: string): string {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${P[name] ?? ''}</svg>`;
}
