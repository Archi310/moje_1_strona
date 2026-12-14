// =====================================================================
// Elementy interaktywne — czysty JS, bez bibliotek.
// 1. Diagram „Zobacz, jak to działa” (hero)
// 2. Kalkulator „Ile czasu odzyskasz”
// 3. Przełączniki widoku w przykładach (ręcznie / automatycznie)
// 4. Log przykładowej automatyzacji przy kontakcie
// 5. Pasek postępu czytania + łagodne ujawnianie sekcji (tylko opacity)
// Każdy element ma w HTML statyczną wersję, czytelną bez JS.
// Przy prefers-reduced-motion: reduce wszystko od razu przechodzi
// do stanu końcowego (bez kroków w czasie i bez przejść).
// =====================================================================
(() => {
  const motionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => motionMQ.matches;

  // ===== 1. Diagram =====
  const demo = document.querySelector('[data-demo]');
  if (demo) {
    const steps = [...demo.querySelectorAll('.pipe__step')];
    const runBtn = demo.querySelector('.demo__run');
    const panel = demo.querySelector('.demo__panel');
    const STATUS = { idle: '', active: 'w toku', done: 'gotowe' };
    const STEP_MS = 1300;
    let timer = null;

    // Etykiety etapów → przyciski (bez JS zostają zwykłym tekstem).
    const buttons = steps.map((li, i) => {
      const span = li.querySelector('.pipe__node');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = span.className;
      b.innerHTML = span.innerHTML;
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-controls', panel.id);
      span.replaceWith(b);
      b.addEventListener('click', () => showStep(i));
      return b;
    });

    const setState = (i, state) => {
      steps[i].classList.toggle('is-active', state === 'active');
      steps[i].classList.toggle('is-done', state === 'done');
      const st = steps[i].querySelector('.pipe__status');
      st.textContent = '';
      if (STATUS[state]) {
        const sep = document.createElement('span');
        sep.className = 'visually-hidden';
        sep.textContent = ', ';
        st.append(sep, STATUS[state]);
      }
    };
    const stop = () => { clearTimeout(timer); timer = null; };
    const unpress = () => buttons.forEach((b) => b.setAttribute('aria-pressed', 'false'));

    const showStep = (i) => {
      if (timer) { stop(); runBtn.textContent = 'Uruchom przykład'; }
      unpress();
      buttons[i].setAttribute('aria-pressed', 'true');
      const name = steps[i].querySelector('.pipe__name').textContent;
      const desc = steps[i].querySelector('.pipe__desc').textContent;
      const p = document.createElement('p');
      const strong = document.createElement('strong');
      strong.textContent = `${i + 1}. ${name}. `;
      p.append(strong, desc);
      panel.replaceChildren(p);
    };

    const addLine = (list, i) => {
      const li = document.createElement('li');
      li.textContent = steps[i].dataset.run;
      list.append(li);
    };

    const run = () => {
      stop();
      unpress();
      steps.forEach((_, i) => setState(i, 'idle'));
      const list = document.createElement('ol');
      list.className = 'demo__log';
      panel.replaceChildren(list);

      if (reduced()) {
        steps.forEach((_, i) => { setState(i, 'done'); addLine(list, i); });
        runBtn.textContent = 'Uruchom ponownie';
        return;
      }

      runBtn.textContent = 'Uruchom od początku';
      let i = 0;
      const tick = () => {
        if (i > 0) setState(i - 1, 'done');
        if (i === steps.length) { timer = null; runBtn.textContent = 'Uruchom ponownie'; return; }
        setState(i, 'active');
        addLine(list, i);
        i += 1;
        timer = setTimeout(tick, STEP_MS);
      };
      tick();
    };

    runBtn.hidden = false;
    runBtn.addEventListener('click', run);
  }

  // ===== 2. Kalkulator =====
  const calc = document.querySelector('[data-calc]');
  if (calc) {
    const WEEKS = 46; // tygodnie pracy w roku — założenie opisane w nocie pod wynikiem
    const $ = (id) => document.getElementById(id);
    const times = $('c-times'), mins = $('c-mins'), rate = $('c-rate');
    const live = $('c-live');
    let liveTimer = null;

    // Grupowanie tysięcy zawsze spacją nierozdzielającą (jak w cenniku: 1 200 zł).
    const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const plural = (n, one, few, many) => {
      if (n === 1) return one;
      const d = n % 10, h = n % 100;
      return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
    };
    const timesText = (n) => `${n} ${plural(n, 'raz', 'razy', 'razy')} w tygodniu`;

    const update = () => {
      const t = +times.value, m = +mins.value, r = +rate.value;
      const weekMin = t * m;
      const hours = Math.max(1, Math.round((weekMin * WEEKS) / 60));
      const money = Math.round(((weekMin * WEEKS) / 60) * r / 10) * 10;

      $('c-times-out').textContent = `${t} ${plural(t, 'raz', 'razy', 'razy')}`;
      $('c-mins-out').textContent = `${m} min`;
      $('c-rate-out').textContent = `${r} zł`;
      times.setAttribute('aria-valuetext', timesText(t));
      mins.setAttribute('aria-valuetext', `${m} min`);
      rate.setAttribute('aria-valuetext', `${r} zł za godzinę`);

      const hText = `~${fmt(hours)} ${plural(hours, 'godzina', 'godziny', 'godzin')}`;
      const mText = `~${fmt(money)} zł`;
      $('c-hours').textContent = hText;
      $('c-money').textContent = mText;
      const wh = Math.floor(weekMin / 60), wm = weekMin % 60;
      $('c-how').textContent = `Tygodniowo: ${[wh && `${wh} godz.`, wm && `${wm} min`].filter(Boolean).join(' ')}`;

      // Czytnik ekranu: wynik ogłaszany dopiero po zatrzymaniu suwaka.
      clearTimeout(liveTimer);
      liveTimer = setTimeout(() => { live.textContent = `Rocznie do odzyskania ${hText} i ${mText}.`; }, 700);

      // Wypełnienie toru suwaka (zmienna CSS --fill).
      [times, mins, rate].forEach((el) => {
        el.style.setProperty('--fill', `${((el.value - el.min) / (el.max - el.min)) * 100}%`);
      });
    };

    [times, mins, rate].forEach((el) => el.addEventListener('input', update));
    update();
    live.textContent = '';

    // „Opisz to zadanie” — wstawia liczby do pustego pola wiadomości.
    const cta = $('c-cta');
    const msg = $('f-message');
    if (cta && msg) {
      cta.addEventListener('click', (e) => {
        e.preventDefault();
        if (!msg.value.trim()) {
          msg.value = `Zadanie powtarza się ok. ${timesText(+times.value)} i zajmuje ok. ${mins.value} min. Chodzi o: `;
        }
        msg.focus({ preventScroll: true });
        msg.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
        msg.setSelectionRange(msg.value.length, msg.value.length);
      });
    }
  }

  // ===== 3. Przykłady: kartki z pionowymi zakładkami (wzorzec tabs, aria-orientation="vertical") =====
  // Bez JS trzy sekcje są widoczne jedna pod drugą. Tu dokładamy kolumnę zakładek przy lewej
  // krawędzi kartki. Kolejność z góry na dół jak w kartotece: ostatnia kartka na górze, pierwsza
  // („Zapytania z formularza”, domyślnie aktywna) na dole — kolejność w DOM = kolejność wizualna.
  const tabsBox = document.querySelector('[data-tabs]');
  if (tabsBox) {
    const panels = [...tabsBox.querySelectorAll('.tabs__panel')].reverse();
    const list = document.createElement('div');
    list.className = 'tabs__list';
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', 'Przykłady');
    list.setAttribute('aria-orientation', 'vertical');
    const tabs = panels.map((panel) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'tabs__tab';
      tab.id = `${panel.id}-tab`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      tab.setAttribute('aria-label', panel.querySelector('.tabs__h').textContent);
      const full = document.createElement('span');
      full.className = 'tabs__full';
      full.innerHTML = panel.querySelector('.tabs__h').innerHTML;
      const short = document.createElement('span');
      short.className = 'tabs__short';
      short.textContent = panel.dataset.short;
      tab.append(full, short);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;
      list.append(tab);
      return tab;
    });
    const stack = document.createElement('div');
    stack.className = 'tabs__stack';
    const select = (idx, focus) => {
      tabs.forEach((tab, i) => {
        const on = i === idx;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
      });
      if (focus) tabs[idx].focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i, false));
      tab.addEventListener('keydown', (e) => {
        const n = tabs.length;
        let j = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (i + 1) % n;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (i - 1 + n) % n;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = n - 1;
        if (j === null) return;
        e.preventDefault();
        select(j, true);
      });
    });
    stack.append(...tabsBox.querySelectorAll('.tabs__panel'));
    tabsBox.append(list, stack);
    tabsBox.classList.add('is-enhanced');
    select(tabs.length - 1, false);
  }

  // ===== 4. Log przykładowej automatyzacji =====
  const tlog = document.querySelector('[data-tlog]');
  if (tlog) {
    const btn = tlog.querySelector('.tlog__btn');
    const list = tlog.querySelector('.tlog__lines');
    const lines = [...list.children];
    const LINE_MS = 550;
    let timer = null;

    const empty = document.createElement('li');
    empty.className = 'tlog__empty';
    empty.textContent = 'czekam na zgłoszenie…';
    list.replaceChildren(empty);

    btn.hidden = false;
    btn.addEventListener('click', () => {
      clearTimeout(timer);
      list.replaceChildren();
      if (reduced()) {
        list.append(...lines);
        btn.textContent = 'Odtwórz log jeszcze raz';
        return;
      }
      let i = 0;
      const tick = () => {
        list.append(lines[i]);
        i += 1;
        if (i < lines.length) timer = setTimeout(tick, LINE_MS);
        else btn.textContent = 'Odtwórz log jeszcze raz';
      };
      tick();
    });
  }

  // ===== 5a. Pasek postępu czytania w nawigacji =====
  const nav = document.querySelector('.nav');
  if (nav) {
    const bar = document.createElement('div');
    bar.className = 'nav__progress';
    bar.setAttribute('aria-hidden', 'true');
    nav.append(bar);
    let ticking = false;
    const draw = () => {
      ticking = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = `scaleX(${p})`;
      nav.classList.toggle('is-scrolled', window.scrollY > 8);   // tło z rozmyciem (styles.css)
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(draw); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    draw();
  }

  // ===== 5b. Łagodne ujawnianie sekcji — tylko opacity, tylko bez reduced motion =====
  if (!reduced() && 'IntersectionObserver' in window) {
    const sections = [...document.querySelectorAll('main > .section')];
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    sections.forEach((s) => {
      const r = s.getBoundingClientRect();
      if (r.top < window.innerHeight) return; // już widoczne przy wejściu — bez ukrywania
      s.classList.add('reveal');
      io.observe(s);
    });
    // Ukryta sekcja nie może zatrzymać fokusu klawiatury w „niewidocznym” miejscu.
    document.addEventListener('focusin', (e) => {
      const s = e.target.closest && e.target.closest('.reveal:not(.is-visible)');
      if (s) { s.classList.add('is-visible'); io.unobserve(s); }
    });
  }
  // ===== 6. Znaki wodne: hover i klik =====
  // Ikona ma pointer-events: none, więc zdarzenia łapie sekcja. Ikona reaguje tylko,
  // gdy kursor jest w jej obrysie (koło ~46% rozmiaru) I nad pustym tłem — nie nad tekstem,
  // polem formularza czy przyciskiem. Znak zostaje dekoracyjny (aria-hidden, bez fokusu).
  const EMPTY = '.wm, .container, .row, .row__label, .row__body, .hero__inner, .hero__text, .game-slot';
  document.querySelectorAll('.wm').forEach((sec) => {
    const icon = sec.querySelector('.wm__icon');
    if (!icon) return;
    const hit = (e) => {
      if (!(e.target instanceof Element) || !e.target.matches(EMPTY)) return false;
      const r = icon.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      return Math.hypot(dx, dy) <= r.width * 0.46;
    };
    sec.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      sec.classList.toggle('is-hot', hit(e));
    });
    sec.addEventListener('pointerleave', () => sec.classList.remove('is-hot'));
    let busy = false;
    const done = () => { busy = false; sec.classList.remove('is-pop'); };
    icon.addEventListener('animationend', (e) => {
      if (e.animationName.startsWith('wm-pop-')) done();
    });
    sec.addEventListener('click', (e) => {
      if (busy || !hit(e)) return;
      const sel = window.getSelection && window.getSelection();
      if (sel && !sel.isCollapsed) return;
      busy = true;
      sec.classList.add('is-pop');
      // Bez animacji (reduced motion) zostaje tylko krótkie pociemnienie; zabezpieczenie na wypadek braku animationend.
      setTimeout(() => { if (busy) done(); }, reduced() ? 400 : 1200);
    });
  });
  // ===== 7. Przebieg: trybik jadący po linii do wybranego kroku =====
  // Bez JS: cztery kroki z opisami pod spodem. Tu: kroki stają się przyciskami (aria-current="step"),
  // opis aktywnego kroku trafia do regionu aria-live, a trybik toczy się po linii — obrót
  // proporcjonalny do przebytej drogi (z przełożeniem, żeby nie wirował), na końcu krótki dobieg.
  const flow = document.querySelector('[data-flow]');
  if (flow) {
    const items = [...flow.querySelectorAll('.flow__step')];
    const live = document.createElement('p');
    live.className = 'flow__live';
    live.setAttribute('aria-live', 'polite');
    const gear = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    gear.setAttribute('class', 'flow__gear');
    gear.setAttribute('viewBox', '0 0 48 48');
    gear.setAttribute('aria-hidden', 'true');
    gear.setAttribute('focusable', 'false');
    gear.innerHTML = '<path d="M37.6 20.7 42.3 21.4v5.2l-4.7.7-1.6 3.9 2.8 3.9-3.6 3.6-3.9-2.8-3.9 1.6-.7 4.7h-5.2l-.7-4.7-3.9-1.6-3.9 2.8-3.6-3.6 2.8-3.9-1.6-3.9-4.7-.7v-5.2l4.7-.7 1.6-3.9-2.8-3.9 3.6-3.6 3.9 2.8 3.9-1.6.7-4.7h5.2l.7 4.7 3.9 1.6 3.9-2.8 3.6 3.6-2.8 3.9z"/><circle cx="24" cy="24" r="6"/>';
    const SIZE = 30;
    const btns = items.map((li, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'flow__btn';
      b.append(li.querySelector('.flow__n'), li.querySelector('.flow__t'));
      li.prepend(b);
      b.addEventListener('click', () => go(i));
      b.addEventListener('keydown', (e) => {
        let j = null;
        if (e.key === 'ArrowRight') j = Math.min(items.length - 1, i + 1);
        else if (e.key === 'ArrowLeft') j = Math.max(0, i - 1);
        if (j === null) return;
        e.preventDefault();
        btns[j].focus();
        go(j);
      });
      return b;
    });
    let cur = -1, angle = 0, pos = null, anim = null;
    const target = (i) => ({ x: items[i].offsetLeft + 8, y: items[i].offsetTop - SIZE - 1 });
    const tf = (p, a) => `translate(${p.x}px, ${p.y}px) rotate(${a}deg)`;
    const place = () => { if (cur >= 0) { pos = target(cur); gear.style.transform = tf(pos, angle); } };
    const go = (i) => {
      if (i === cur) return;
      items.forEach((li, k) => {
        li.classList.toggle('is-active', k === i);
        li.classList.toggle('is-done', k < i);
        if (k === i) btns[k].setAttribute('aria-current', 'step'); else btns[k].removeAttribute('aria-current');
      });
      live.textContent = items[i].querySelector('.flow__d').textContent;
      const from = pos, to = target(i);
      const first = cur < 0, prev = cur;
      cur = i;
      if (anim) anim.cancel();
      if (first || reduced() || !gear.animate) { pos = to; gear.style.transform = tf(pos, angle); return; }
      const a0 = angle;
      let frames, duration;
      if (Math.abs(to.y - from.y) < 2) {
        // ta sama linia: toczenie — obrót w stronę ruchu, proporcjonalny do drogi
        angle += ((to.x - from.x) / 330) * 360;   // przełożenie: ok. 1 obrót na 330 px (krok 1→3 na desktopie)
        frames = [{ transform: tf(from, a0) }, { transform: tf(to, angle) }];
        duration = Math.min(800, Math.max(600, Math.abs(to.x - from.x) * 1.2));
      } else {
        // inna linia (siatka 2×2): krótki przeskok — zniknięcie, pojawienie się z obrotem
        angle += 90 * Math.sign(i - prev);
        frames = [{ transform: tf(from, a0), opacity: 1 }, { transform: tf(from, a0), opacity: 0, offset: .35 },
          { transform: tf(to, angle - 45), opacity: 0, offset: .45 }, { transform: tf(to, angle), opacity: 1 }];
        duration = 500;
      }
      pos = to;
      gear.style.transform = tf(to, angle);
      anim = gear.animate(frames, { duration, easing: 'ease-in-out' });
      const dir = Math.sign(i - prev);
      anim.onfinish = () => {
        const a1 = angle; angle += 24 * dir;
        gear.style.transform = tf(to, angle);
        anim = gear.animate([{ transform: tf(to, a1) }, { transform: tf(to, angle) }], { duration: 320, easing: 'ease-out' });
      };
    };
    // Trybik w osobnym opakowaniu (w <ol> mogą być tylko <li>); opakowanie jest punktem odniesienia pozycji.
    const track = document.createElement('div');
    track.className = 'flow__track';
    flow.before(track);
    track.append(flow, gear);
    track.after(live);
    flow.classList.add('is-enhanced');
    go(0);
    window.addEventListener('resize', () => { if (anim) anim.cancel(); place(); });
  }
})();
