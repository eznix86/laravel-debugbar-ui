const svg = (body: string, size = 14) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const icons = {
  logo: '<svg width="16" height="16" viewBox="-0.316 -0.316 29.632 29.776" fill="none" aria-hidden="true"><path d="M22.9 16.1275L28.5 13.0164V6.7942L22.9 3.68309L17.3 6.7942V13.0164M28.5 6.7942L22.9 9.90531M17.3 6.7942L22.9 9.90531M17.3 13.0164L22.9 16.1275M17.3 13.0164L6.1 19.2386M11.7 16.1275V3.68309L6.1 0.571979L0.5 3.68309V22.3498L11.7 28.572L22.9 22.3498V16.1275M22.9 16.1275V9.90531M22.9 16.1275L11.7 22.3498M6.1 6.7942V19.2386L11.7 22.3498M0.5 3.68309L6.1 6.7942M11.7 28.572V22.3498M6.1 6.7942L11.7 3.68309" stroke="currentColor" stroke-width="1.8975"/></svg>',
  system: svg('<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 20h8M12 16v4"/>', 13),
  light: svg(
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    13,
  ),
  dark: svg('<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>', 13),
  up: svg('<path d="m6 15 6-6 6 6"/>'),
  down: svg('<path d="m6 9 6 6 6-6"/>'),
  left: svg('<path d="m15 6-6 6 6 6"/>'),
  right: svg('<path d="m9 6 6 6-6 6"/>'),
  minimize: svg('<path d="M5 19h14"/>'),
  expand: svg('<path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6"/>', 13),
  shrink: svg('<path d="M20 10h-6V4M4 14h6v6M14 10l6-6M10 14l-6 6"/>', 13),
  check: svg('<path d="m5 12 5 5 9-10"/>', 12),
  chevrons: svg('<path d="m7 9 5-5 5 5M7 15l5 5 5-5"/>', 12),
  settings: svg(
    '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    13,
  ),
  "dock-bottom": svg('<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 14h18"/>', 13),
  "dock-left": svg('<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M9 4v16"/>', 13),
  "dock-right": svg('<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M15 4v16"/>', 13),
  annotate: svg('<path d="M4 5h16v11H9l-5 4z"/><path d="M12 8v5M9.5 10.5h5"/>', 13),
  "kind-request": svg(
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    12,
  ),
  "kind-measure": svg('<circle cx="12" cy="13" r="8"/><path d="M12 13V9M9 2h6"/>', 12),
  "kind-query": svg(
    '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    12,
  ),
  "kind-cache": svg('<path d="M13 2 4 14h7l-1 8 10-13h-7z"/>', 12),
  "kind-http": svg('<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>', 12),
  "kind-view": svg(
    '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    12,
  ),
  "kind-mail": svg('<rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 7 9 6 9-6"/>', 12),
  "kind-notification": svg('<path d="M6 9a6 6 0 0 1 12 0c0 6 2 8 2 8H4s2-2 2-8M10 21h4"/>', 12),
  "kind-broadcast": svg(
    '<circle cx="12" cy="12" r="2"/><path d="M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
    12,
  ),
  "kind-agent": svg(
    '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 8V4M2 13v3M22 13v3M9 13v1M15 13v1M10 17h4"/><circle cx="12" cy="3" r="1"/>',
    12,
  ),
  "kind-model": svg(
    '<path d="M11 3c.8 4.500 3.5 7.200 8 8-4.500.800-7.200 3.500-8 8-.800-4.500-3.500-7.200-8-8 4.500-.800 7.200-3.500 8-8zM19 3v4M17 5h4"/>',
    12,
  ),
  "kind-embeddings": svg(
    '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="9" cy="18" r="2"/><path d="m8 6.200 8 1.600M7 8l1.200 8M16.800 9.600l-6.200 6.800"/>',
    12,
  ),
  "kind-classification": svg(
    '<path d="M3 12V4h8l10 10-7 7z"/><circle cx="7.500" cy="8.500" r="1"/>',
    12,
  ),
  "kind-image": svg(
    '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.500"/><path d="m3 17 5-4 4 3 3-2 6 4"/>',
    12,
  ),
  "kind-audio": svg('<path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/>', 12),
  "kind-transcription": svg('<path d="M4 5h16M4 10h10M4 15h16M4 20h8"/>', 12),
  "kind-middleware": svg('<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4"/>', 12),
  "kind-handler": svg('<path d="m8 6-6 6 6 6M16 6l6 6-6 6"/>', 12),
  "kind-tool": svg(
    '<path d="M14.5 6.500a4 4 0 0 0-5.3 5L3.500 17.2a2.100 2.100 0 0 0 3 3l5.700-5.700a4 4 0 0 0 5-5.300l-2.600 2.600-2.400-.600-.600-2.400z"/>',
    12,
  ),
};

export type IconName = keyof typeof icons;
