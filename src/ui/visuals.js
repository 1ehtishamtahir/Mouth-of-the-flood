// Inline SVG skipper silhouettes and dynamic source-to-syllable splice connectors.

export function skipperSilhouette(boatIndex) {
  if (boatIndex === 0) {
    // Noor — angular rain hood silhouette
    return `<svg class="silhouette" viewBox="0 0 36 36" aria-hidden="true">
      <polygon points="18,4 30,18 26,32 10,32 6,18" fill="#173e37" stroke="#ffae54" stroke-width="1.8"/>
      <polygon points="18,8 25,18 11,18" fill="#ffae54" opacity="0.28"/>
      <circle cx="18" cy="22" r="4" fill="#f6efd6" opacity="0.85"/>
    </svg>`;
  }
  // Pip — round cap silhouette
  return `<svg class="silhouette" viewBox="0 0 36 36" aria-hidden="true">
    <path d="M8,20 A10,10 0 0,1 28,20 L31,20 L31,23 L5,23 L5,20 Z" fill="#173e37" stroke="#86d5bf" stroke-width="1.8"/>
    <circle cx="18" cy="26" r="5" fill="#f6efd6" opacity="0.85"/>
  </svg>`;
}

/**
 * Renders an inline SVG connector tracing the two stolen calls (#n, #m)
 * from the 3-call tape buffer directly into the forged counterfeit phrase.
 */
export function renderSpliceConnectors(tape, attack, names, words, idleBoatIdx, forgedRouteIdx, jammed = false) {
  if (!attack) return '';
  const [nameTurn, routeTurn] = attack;
  const slots = tape.slice(-3);
  const slotWidth = 112;
  const gap = 12;
  const startX = 12;

  const boxes = slots
    .map((c, idx) => {
      const x = startX + idx * (slotWidth + gap);
      const isName = c.i === nameTurn;
      const isRoute = c.i === routeTurn;
      const stroke = isName ? '#ffae54' : isRoute ? '#ff9878' : '#345854';
      const fill = isName || isRoute ? '#1f1616' : '#092324';
      return `<g>
        <rect x="${x}" y="8" width="${slotWidth}" height="38" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${isName || isRoute ? 2 : 1}"/>
        <text x="${x + 8}" y="23" font-family="monospace" font-size="10" fill="#86d5bf">#${c.i + 1}</text>
        <text x="${x + 8}" y="38" font-family="system-ui" font-size="12" font-weight="700" fill="${isName ? '#ffae54' : isRoute ? '#ff9878' : '#c4d5ce'}">${names[c.i % 2]} / ${words[c.route]}</text>
      </g>`;
    })
    .join('');

  const nameIdx = slots.findIndex((c) => c.i === nameTurn);
  const routeIdx = slots.findIndex((c) => c.i === routeTurn);
  const nameX = nameIdx >= 0 ? startX + nameIdx * (slotWidth + gap) + slotWidth / 2 : 68;
  const routeX = routeIdx >= 0 ? startX + routeIdx * (slotWidth + gap) + slotWidth / 2 : 192;

  const badgeText = jammed
    ? `JAMMED · ${names[idleBoatIdx]} (#${nameTurn + 1}), ${words[forgedRouteIdx]} (#${routeTurn + 1})`
    : `FAKE · ${names[idleBoatIdx]} (#${nameTurn + 1}), ${words[forgedRouteIdx]} (#${routeTurn + 1})`;

  return `<svg class="splice-svg" viewBox="0 0 384 114" role="img" aria-label="${badgeText}">
    ${boxes}
    <path d="M ${nameX} 46 C ${nameX} 72, 130 62, 146 78" fill="none" stroke="#ffae54" stroke-width="2" stroke-dasharray="4 3"/>
    <path d="M ${routeX} 46 C ${routeX} 72, 254 62, 238 78" fill="none" stroke="#ff9878" stroke-width="2" stroke-dasharray="4 3"/>
    <rect x="34" y="78" width="316" height="28" rx="6" fill="${jammed ? '#173e37' : '#3a1816'}" stroke="${jammed ? '#86d5bf' : '#ff9878'}" stroke-width="1.6"/>
    <text x="192" y="96" text-anchor="middle" font-family="monospace" font-size="11.5" font-weight="700" fill="${jammed ? '#86d5bf' : '#ff9878'}" ${jammed ? 'text-decoration="line-through"' : ''}>${badgeText}</text>
  </svg>`;
}
