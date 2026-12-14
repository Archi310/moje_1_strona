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

  // ===== 3. Przykłady: przycisk „Porównaj wersje” =====
  // Bez JS obie kolumny są po prostu widoczne. Przycisk tylko wyróżnia różnice:
  // przekreśla kroki ręczne, które znikają ([data-gone]), i podświetla kroki AI.
  document.querySelectorAll('[data-example]').forEach((ex) => {
    const foot = ex.querySelector('.example__foot');
    const cols = ex.querySelector('.example__cols');
    if (!foot || !cols) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn--quiet example__cmp';
    b.textContent = 'Porównaj wersje';
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-controls', cols.id);
    b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      ex.classList.toggle('is-compare', on);
      ex.querySelectorAll('[data-gone]').forEach((li) => {
        const note = li.querySelector('.step__note');
        if (on && !note) {
          const s = document.createElement('span');
          s.className = 'visually-hidden step__note';
          s.textContent = ' (znika po automatyzacji)';
          li.append(s);
        } else if (!on && note) note.remove();
      });
    });
    foot.append(b);
  });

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
})();
