// Mouse and keyboard, both complete: click a card then a slot (or drag it),
// or drive everything from keys — 1-7 select, Q/W/E choose a lane, A/S choose
// Front or Support, Enter plays, Space ends the turn, H help, M mute, R restart.

export function bindInputController(root, actions) {
  root.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'select') actions.selectCard(Number(target.dataset.index));
    else if (action === 'slot' && target.dataset.side === 'player') {
      actions.playToSlot(Number(target.dataset.lane), target.dataset.slot);
    } else if (action === 'end') actions.endTurn();
    else if (action === 'start') actions.startDuel();
    else if (action === 'draft') actions.pickDraft(Number(target.dataset.index));
    else if (action === 'help') actions.toggleHelp();
    else if (action === 'close-help') actions.toggleHelp();
    else if (action === 'mute') actions.toggleMute();
    else if (action === 'restart') actions.restart();
  });

  root.addEventListener('dragstart', (event) => {
    const card = event.target.closest('[data-action="select"]');
    if (!card) return;
    actions.selectCard(Number(card.dataset.index));
    event.dataTransfer.setData('text/plain', card.dataset.index);
    event.dataTransfer.effectAllowed = 'move';
  });
  root.addEventListener('dragover', (event) => {
    if (event.target.closest('.slot-player')) event.preventDefault();
  });
  root.addEventListener('drop', (event) => {
    const slot = event.target.closest('.slot-player');
    if (!slot) return;
    event.preventDefault();
    actions.playToSlot(Number(slot.dataset.lane), slot.dataset.slot);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '7') actions.selectCard(Number(key) - 1);
    else if (key === 'q') actions.focusLane(0);
    else if (key === 'w') actions.focusLane(1);
    else if (key === 'e') actions.focusLane(2);
    else if (key === 'a') actions.focusSlot('front');
    else if (key === 's') actions.focusSlot('support');
    else if (key === 'enter') actions.playFocused();
    else if (key === ' ') { event.preventDefault(); actions.endTurn(); }
    else if (key === 'h') actions.toggleHelp();
    else if (key === 'm') actions.toggleMute();
    else if (key === 'r') actions.restart();
  });
}
