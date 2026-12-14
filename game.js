// =====================================================================
// Memory — 8 par, czysty JS, bez bibliotek i zewnętrznych zasobów.
// Montuje się w #game-slot. Bez JS sekcja #gra jest ukryta w CSS.
// Klawiatura: strzałki (ruch po siatce 4 x 4), Enter / Spacja (odkrycie),
// Home / End (pierwsza / ostatnia karta). Bez animacji i dźwięku.
// =====================================================================
(() => {
  const slot = document.getElementById('game-slot');
  if (!slot) return;

  // Proste symbole SVG (viewBox 0 0 24 24), rysowane kolorem currentColor.
  const SYMBOLS = [
    ['koło', '<circle cx="12" cy="12" r="7"/>'],
    ['kwadrat', '<rect x="5.5" y="5.5" width="13" height="13"/>'],
    ['trójkąt', '<path d="M12 4.5 20 19H4z"/>'],
    ['romb', '<path d="M12 3.5 20.5 12 12 20.5 3.5 12z"/>'],
    ['krzyż', '<path d="M12 4.5v15M4.5 12h15"/>'],
    ['pierścień', '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3.5"/>'],
    ['półkole', '<path d="M4.5 15a7.5 7.5 0 0 1 15 0z"/>'],
    ['trzy linie', '<path d="M5 7h14M5 12h14M5 17h14"/>'],
  ];
  const COLS = 4;
  const HIDE_DELAY = 900; // ms, po którym niedopasowana para się zakrywa

  slot.innerHTML = `
    <p class="game__help" id="game-help"><span class="game__help--keys">Strzałki — wybór karty, Enter lub Spacja — odkrycie.</span><span class="game__help--touch">Dotknij kart, aby je odkrywać.</span></p>
    <div class="game__grid" role="group" aria-label="Plansza memory, 16 kart" aria-describedby="game-help"></div>
    <p class="game__status" role="status" aria-live="polite"></p>
    <button type="button" class="btn btn--quiet game__restart">Zagraj jeszcze raz</button>`;
  const grid = slot.querySelector('.game__grid');
  const statusEl = slot.querySelector('.game__status');
  const restartBtn = slot.querySelector('.game__restart');

  let cards, open, moves, pairs, lock, hideTimer;

  const shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const label = (card, i) => {
    const pos = `Karta ${i + 1}`;
    if (card.matched) return `${pos}: ${SYMBOLS[card.sym][0]}, para znaleziona`;
    if (card.open) return `${pos}: ${SYMBOLS[card.sym][0]}`;
    return `${pos}, zakryta`;
  };

  const render = (card, i) => {
    const el = card.el;
    el.className = 'game__card' + (card.open ? ' is-open' : '') + (card.matched ? ' is-matched' : '');
    el.setAttribute('aria-label', label(card, i));
    el.setAttribute('aria-disabled', String(card.open || card.matched));
    el.innerHTML = card.open || card.matched
      ? `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${SYMBOLS[card.sym][1]}</svg>`
      : '';
  };

  const say = (text) => { statusEl.textContent = text; };
  const score = () => `Ruchy: ${moves}. Pary: ${pairs} z ${SYMBOLS.length}.`;

  const focusCard = (i) => {
    cards.forEach((c, k) => { c.el.tabIndex = k === i ? 0 : -1; });
    cards[i].el.focus();
  };

  const closeOpen = () => {
    clearTimeout(hideTimer);
    open.forEach((i) => { cards[i].open = false; render(cards[i], i); });
    open = [];
    lock = false;
  };

  const flip = (i) => {
    const card = cards[i];
    if (card.open || card.matched) return;
    if (lock) closeOpen(); // kliknięcie przyspiesza zakrycie poprzedniej pary
    card.open = true;
    open.push(i);
    render(card, i);
    if (open.length < 2) { say(`Odkryta: ${SYMBOLS[card.sym][0]}. ${score()}`); return; }

    moves++;
    const [a, b] = open;
    if (cards[a].sym === cards[b].sym) {
      cards[a].matched = cards[b].matched = true;
      cards[a].open = cards[b].open = false;
      render(cards[a], a); render(cards[b], b);
      open = [];
      pairs++;
      say(pairs === SYMBOLS.length
        ? `Wszystkie pary znalezione w ${moves} ruchach.`
        : `Para: ${SYMBOLS[cards[a].sym][0]}. ${score()}`);
      if (pairs === SYMBOLS.length) restartBtn.focus();
    } else {
      lock = true;
      say(`Nie pasują: ${SYMBOLS[cards[a].sym][0]} i ${SYMBOLS[cards[b].sym][0]}. ${score()}`);
      hideTimer = setTimeout(closeOpen, HIDE_DELAY);
    }
  };

  const start = () => {
    clearTimeout(hideTimer);
    open = []; moves = 0; pairs = 0; lock = false;
    grid.textContent = '';
    cards = shuffle([...SYMBOLS.keys(), ...SYMBOLS.keys()]).map((sym, i) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.tabIndex = i === 0 ? 0 : -1;
      el.addEventListener('click', () => { focusCard(i); flip(i); });
      grid.appendChild(el);
      const card = { sym, el, open: false, matched: false };
      render(card, i);
      return card;
    });
    say(`Nowa gra. ${score()}`);
  };

  grid.addEventListener('keydown', (e) => {
    const i = cards.findIndex((c) => c.el === document.activeElement);
    if (i < 0) return;
    const moveMap = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLS, ArrowUp: -COLS };
    let next = null;
    if (e.key in moveMap) next = i + moveMap[e.key];
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = cards.length - 1;
    if (next === null) return;
    e.preventDefault();
    if (next >= 0 && next < cards.length) focusCard(next);
  });

  restartBtn.addEventListener('click', () => { start(); focusCard(0); });
  start();
})();
