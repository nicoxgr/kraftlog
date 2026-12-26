// Stroke icons on a 24 px grid.

const P = {
  history: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  dumbbell: '<path d="M7.5 6.5v11M4.5 8.5v7M16.5 6.5v11M19.5 8.5v7M7.5 12h9M2.5 11v2M21.5 11v2"/>',
  list: '<path d="M8.5 6h12M8.5 12h12M8.5 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="2.6"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', down: '<path d="M5 9l7 7 7-7"/>', up: '<path d="M5 15l7-7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  more: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="3"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4M9.5 2.5h5"/>', play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>', pause: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3"/>',
  note: '<path d="M5 4h14v11l-5 5H5zM14 20v-5h5"/>', pin: '<path d="M9 4h6l-1 6 3.5 3.5h-11L10 10zM12 13.5V21"/>', trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
  swap: '<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>',
  flame: '<path d="M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2 1-3 1.8-4 .4 1.3 1 1.8 1.7 2C10.3 8.5 10.5 5.5 12 3z"/>', warm: '<path d="M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M17.7 6.3l-1.4 1.4M7.7 16.3l-1.4 1.4"/><circle cx="12" cy="12" r="3.5"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9L3.5 9.7l5.9-.8z"/>', starOn: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9L3.5 9.7l5.9-.8z" fill="currentColor"/>',
  trophy: '<path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0zM7.5 5.5H4c0 3 1.5 4.5 3.7 4.7M16.5 5.5H20c0 3-1.5 4.5-3.7 4.7M12 13.5V17M8.5 20h7M10 17h4v3"/>',
  sort: '<path d="M5 8h14M5 12h14M5 16h14"/>', folder: '<path d="M3.5 6h6l2 2.5h9V18.5h-17z"/>', edit: '<path d="M4 20l1-4L16.5 4.5l3 3L8 19zM14 7l3 3"/>', copy: '<path d="M8.5 8.5h11v11h-11zM5 15.5H4.5v-11h11V5"/>',
  cloud: '<path d="M7 18.5a4.2 4.2 0 0 1-.6-8.4 5.8 5.8 0 0 1 11.2 1.1 3.7 3.7 0 0 1-.4 7.3zM12 16v-5M9.8 13l2.2-2.2 2.2 2.2"/>',
  calendar: '<path d="M4 6h16v14H4zM4 10.5h16M8 3.5V7M16 3.5V7"/>', share: '<path d="M12 15V3.5M8 7l4-3.5L16 7M6.5 11H5v9h14v-9h-1.5"/>', save: '<path d="M12 4v11M8 11.5l4 3.5 4-3.5M5 16v4h14v-4"/>',
  hide: '<path d="M3.5 5h17v10h-17zM7 8.5h.01M10.3 8.5h.01M13.7 8.5h.01M17 8.5h.01M8.5 12h7M9.5 18.5l2.5 2 2.5-2"/>', del: '<path d="M8.5 5.5h12v13h-12L3 12zM12 9.5l5 5M17 9.5l-5 5"/>',
  body: '<circle cx="12" cy="4.8" r="2.3"/><path d="M12 8.5c-3 0-5 1-5.5 3.5L5.5 16M12 8.5c3 0 5 1 5.5 3.5l1 4M9 11.5V21M15 11.5V21M12 15v6"/>', target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01" stroke-width="3"/>',
  bolt: '<path d="M13 3L5.5 13.5H11L10 21l8-11h-5.5z"/>', scale: '<path d="M4 5h16v15H4zM8 9a5.5 5.5 0 0 1 8 0l-2.5 2.5h-3z"/>', info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>', plan: '<path d="M5 4h14v16H5zM8.5 8.5h7M8.5 12h7M8.5 15.5h4"/>',
  rotate: '<path d="M4.5 12a7.5 7.5 0 1 0 2.5-5.6M4.5 4v4.5H9"/>', bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>',
  sides: '<path d="M12 4v16M8.5 8L4.5 12l4 4M15.5 8l4 4-4 4"/>', filter: '<path d="M4 7h16M7 12h10M10 17h4"/>', arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>', arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>', eye: '<path d="M2.5 12C5 7.5 8.5 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-6 6.5-9.5 6.5S5 16.5 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
};
export const ic = (name, cls = '') => `<svg class="ic${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true">${P[name] || ''}</svg>`;
