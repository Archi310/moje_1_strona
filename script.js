// =====================================================================
// KONFIGURACJA — jedyne miejsce, w którym jest adres kontaktowy.
// Strona ćwiczeniowa: example.com to domena zarezerwowana do przykładów
// (RFC 2606), więc wiadomości nigdzie nie dotrą. W prawdziwym wdrożeniu
// wpisz tu własny adres.
// =====================================================================
const CONTACT_EMAIL = 'kontakt@example.com';

// Opcjonalnie: adres endpointu Formspree / webhooka Make / n8n.
// Gdy jest pusty, formularz otwiera program pocztowy (mailto).
// Opis podpięcia: komentarz nad <form> w index.html.
const FORM_ENDPOINT = '';

// ===== Adres e-mail w treści strony =====
document.querySelectorAll('[data-contact-email]').forEach((el) => {
  el.href = `mailto:${CONTACT_EMAIL}`;
  el.textContent = CONTACT_EMAIL;
});

// ===== Rok w stopce =====
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ===== Menu mobilne =====
const toggle = document.querySelector('.nav__toggle');
const menu = document.querySelector('.nav__menu');

if (toggle && menu) {
  const setMenu = (open, { returnFocus = false } = {}) => {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Zamknij menu' : 'Otwórz menu');
    if (!open && returnFocus) toggle.focus();
  };

  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) setMenu(false, { returnFocus: true });
  });
  document.addEventListener('click', (e) => {
    if (menu.classList.contains('is-open') && !menu.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
  });
}

// ===== Nawigacja: obramowanie po przewinięciu =====
const nav = document.querySelector('.nav');
if (nav) {
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// ===== Animacja pojawiania się sekcji =====
// Elementy .reveal są ukryte tylko przy klasie .js na <html> (ustawiana w <head>),
// więc bez JavaScriptu cała treść jest widoczna.
const revealEls = document.querySelectorAll('.reveal');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if ('IntersectionObserver' in window && !reduceMotion) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-visible'));
}

// ===== Formularz kontaktowy =====
const form = document.getElementById('contact-form');

if (form) {
  const status = form.querySelector('.form__status');
  const fallback = form.querySelector('.form__fallback');
  const copyBtn = document.getElementById('copy-message');
  const preview = document.getElementById('message-preview');

  const messages = {
    name: { valueMissing: 'Podaj imię.' },
    email: { valueMissing: 'Podaj adres e-mail.', typeMismatch: 'Ten adres e-mail wygląda na niepełny (np. jan@firma.pl).' },
    message: { valueMissing: 'Napisz kilka słów o tym, w czym mogę pomóc.' },
    consent: { valueMissing: 'Zaznacz zgodę — bez niej nie mogę odpowiedzieć na wiadomość.' },
  };

  const errorFor = (field) => {
    const v = field.validity;
    const m = messages[field.name] || {};
    if (field.type !== 'checkbox' && field.value.trim() === '') return m.valueMissing || 'To pole jest wymagane.';
    if (v.valueMissing) return m.valueMissing || 'To pole jest wymagane.';
    if (v.typeMismatch) return m.typeMismatch || 'Nieprawidłowa wartość.';
    return '';
  };

  const showError = (field, msg) => {
    const err = document.getElementById(`${field.id}-err`);
    field.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) err.textContent = msg;
  };

  // Po pierwszej próbie wysłania błędy aktualizują się na bieżąco.
  form.querySelectorAll('[required]').forEach((field) => {
    const evt = field.type === 'checkbox' ? 'change' : 'input';
    field.addEventListener(evt, () => {
      if (field.getAttribute('aria-invalid') === 'true') showError(field, errorFor(field));
    });
  });

  const buildMessage = (data) => ({
    subject: `Zapytanie: ${data.get('topic')}`,
    body: `Imię: ${data.get('name').trim()}\nE-mail: ${data.get('email').trim()}\nTemat: ${data.get('topic')}\n\n${data.get('message').trim()}`,
  });

  let lastText = '';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    let firstInvalid = null;
    form.querySelectorAll('[required]').forEach((field) => {
      const msg = errorFor(field);
      showError(field, msg);
      if (msg && !firstInvalid) firstInvalid = field;
    });

    if (firstInvalid) {
      status.textContent = 'Popraw zaznaczone pola.';
      status.className = 'form__status is-error';
      firstInvalid.focus();
      return;
    }

    const { subject, body } = buildMessage(new FormData(form));
    lastText = `Do: ${CONTACT_EMAIL}\nTemat: ${subject}\n\n${body}`;

    if (FORM_ENDPOINT) {
      // Wariant z prawdziwą wysyłką (Formspree / Make / n8n).
      try {
        const res = await fetch(FORM_ENDPOINT, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(form),
        });
        if (!res.ok) throw new Error(String(res.status));
        status.textContent = 'Wiadomość została wysłana. Odpiszę na podany adres e-mail.';
        status.className = 'form__status is-ok';
        form.reset();
        return;
      } catch {
        status.textContent = 'Nie udało się wysłać wiadomości. Skopiuj ją i wyślij mailem.';
        status.className = 'form__status is-error';
        fallback.hidden = false;
        return;
      }
    }

    // Wariant domyślny: mailto. NIE czyścimy formularza — nic jeszcze nie zostało wysłane.
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Próbuję otworzyć Twój program pocztowy z gotową wiadomością. Wiadomość wyślesz dopiero tam.';
    status.className = 'form__status is-info';
    fallback.hidden = false;
  });

  copyBtn.addEventListener('click', async () => {
    if (!lastText) return;
    try {
      await navigator.clipboard.writeText(lastText);
      copyBtn.textContent = 'Skopiowano ✓';
      setTimeout(() => { copyBtn.textContent = 'Kopiuj wiadomość'; }, 2500);
    } catch {
      // Brak dostępu do schowka (np. strona otwarta z pliku) — pokaż tekst do ręcznego skopiowania.
      preview.value = lastText;
      preview.hidden = false;
      preview.focus();
      preview.select();
    }
  });
}
