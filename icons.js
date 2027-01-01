const marks = [
  '<path fill-rule="evenodd" d="M7 54Q16 46 13 33Q9 18 11 8Q22 10 29 20Q37 18 43 24L56 18Q60 24 54 30L41 37Q46 41 53 39Q51 47 39 47L36 57Q21 61 7 54ZM35 26a2.5 2.5 0 1 0 .01 0"/><path d="M45 15l2-8m7 7 6-5" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  '<path fill-rule="evenodd" d="M9 31Q-1 34 5 19Q9 7 24 13Q32 11 40 13Q55 7 59 19Q65 34 55 31Q56 53 29 53L14 60L16 48Q9 42 9 31M20 28a2.6 2.6 0 1 0 .01 0M39 28a2.6 2.6 0 1 0 .01 0M27 35Q32 33 37 35Q36 41 32 41Q28 41 27 35"/>',
  '<ellipse cx="23" cy="16" rx="6.6" ry="10" transform="rotate(-13 23 16)"/><ellipse cx="41" cy="16" rx="6.6" ry="10" transform="rotate(13 41 16)"/><ellipse cx="10" cy="31" rx="6" ry="9" transform="rotate(-28 10 31)"/><ellipse cx="54" cy="31" rx="6" ry="9" transform="rotate(28 54 31)"/><path d="M17 42Q32 17 47 42C56 54 46 60 36 56Q32 54 28 56C18 60 8 54 17 42"/>',
];
const paths = [
  'M2 10L11 2.8Q12 2 13 2.8L22 10H20V19q0 2-2 2h-3v-6a3 3 0 0 0-6 0v6H6q-2 0-2-2v-9Z',
  'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5.5 5.5',
  'M4 18q-2 0-1-2 2-3 2-7a7 7 0 0 1 14 0q0 4 2 7 1 2-1 2ZM10 21q2 2 4 0',
  'M5 4h14q3 0 3 3v10q0 3-3 3H5q-3 0-3-3V7q0-3 3-3ZM2 7l9 6q1 .7 2 0l9-6',
  'M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 21q0-7 9-7t9 7Z',
  'M12 3C-1 3 0 16 8 18v4c2-1 5-2 8-4C25 13 23 3 12 3Z',
  'M2 9l4-4 4 4M6 5v11q0 3 3 3h4M22 15l-4 4-4-4M18 19V8q0-3-3-3h-4',
  'M12 21C-6 10 5-1 12 6 19-1 30 10 12 21Z',
  'M5 22V5q0-3 3-3h8q3 0 3 3v17l-7-5Z',
  'M12 15V2m-5 5 5-5 5 5M4 13v5q0 3 3 3h10q3 0 3-3v-5',
  'M3 17l1-5L15 1l5 5L9 17l-6 1ZM13 4l5 5M3 22h18',
  'M2 7h6M5 4v6M5 22l12-14M8 18Q9 4 22 2q0 6-3 9l-4 2h3q-3 5-10 5Z',
  'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
  'M14 2q1 9 8 10-7 1-8 10-1-9-8-10 7-1 8-10ZM3 5h5M5.5 2.5v5',
];
paths.push(
  'M3 5h18v14H3ZM3 17l6-6 5 5 3-3 4 4M15 8h.1',
  'M3 4h18v16H3ZM7 9h10M7 14h7',
  'M5 6l14 0v13H5zM9 2v4m6-4v4M3 11h18M9 15h2m3 0h1',
  'M4 4l16 16M20 4 4 20',
  'M4 12h16m-8-8v16',
  'M5 9l7 7 7-7',
  'M4 12h.1M12 12h.1M20 12h.1',
  'M3 12h18M11 4l-8 8 8 8',
);
const $ = (id) => document.getElementById(id),
  ic = (i, fill = false) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="' +
    (fill ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="' +
    (i == 20 ? 3.6 : 1.85) +
    '" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[i] +
    '"/></svg>',
  logo = (i) =>
    '<svg viewBox="0 0 64 64" fill="currentColor">' + marks[i] + '</svg>',
  esc = (s) =>
    s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
