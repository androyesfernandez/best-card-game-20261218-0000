// Juice: floating damage numbers, lane lunges, combo banners and the victory
// card-confetti. Pure DOM/CSS animation driven by combat events, so the game
// stays readable even if every animation is skipped.

export function spawnFloatingText(layer, text, xPercent, yPercent, className) {
  if (!layer) return;
  const node = document.createElement('div');
  node.className = `float-text ${className || ''}`;
  node.textContent = text;
  node.style.left = `${xPercent}%`;
  node.style.top = `${yPercent}%`;
  layer.appendChild(node);
  window.setTimeout(() => node.remove(), 1500);
}

export function laneAnchorPercent(laneIndex, side) {
  return { x: side === 'player' ? 62 : 38, y: 30 + laneIndex * 15 };
}

export function directCombatAnimations(layer, events) {
  events.forEach((event, index) => {
    window.setTimeout(() => {
      if (event.kind === 'strike') {
        const at = laneAnchorPercent(event.lane, event.side === 'player' ? 'enemy' : 'player');
        const label = event.target === 'life' ? `-${event.overflow} LIFE` : `-${event.power}`;
        spawnFloatingText(layer, label, at.x, at.y, event.side === 'player' ? 'hurt-enemy' : 'hurt-player');
        if (event.killed) spawnFloatingText(layer, 'DESTROYED', at.x, at.y - 4, 'destroyed');
        if (event.overflow > 0 && event.target !== 'life') {
          spawnFloatingText(layer, `-${event.overflow} LIFE`, at.x + 6, at.y + 3, 'overflow');
        }
      } else if (event.kind === 'materialise') {
        const at = laneAnchorPercent(event.lane, 'enemy');
        spawnFloatingText(layer, 'SABLE PLAYS', at.x, at.y - 5, 'ghost-text');
      } else if (event.kind === 'advance') {
        const at = laneAnchorPercent(event.lane, event.side);
        spawnFloatingText(layer, 'ADVANCES', at.x, at.y + 4, 'advance-text');
      }
    }, index * 260);
  });
}

export function confettiCardBurst(layer, count = 42) {
  if (!layer) return;
  const glyphs = ['▲', '●', '◆', '☾'];
  const colours = ['#ff5a26', '#22a7ff', '#35d95f', '#b26bff', '#ffd23e'];
  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement('div');
    piece.className = 'confetti-card';
    piece.textContent = glyphs[i % glyphs.length];
    piece.style.left = `${4 + (i * 37) % 92}%`;
    piece.style.background = colours[i % colours.length];
    piece.style.animationDelay = `${(i % 12) * 0.09}s`;
    piece.style.transform = `rotate(${(i * 53) % 70 - 35}deg)`;
    layer.appendChild(piece);
    window.setTimeout(() => piece.remove(), 4200);
  }
}

export function pulseElement(element, className) {
  if (!element) return;
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}
