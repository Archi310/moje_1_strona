// =====================================================================
// KONFIGURACJA — źródło prawdy dla adresu kontaktowego.
// Skrypt nadpisuje nim wszystkie elementy [data-contact-email]. W HTML adres
// jest też wpisany wprost (żeby był widoczny bez JS) — przy zmianie wyszukaj
// „data-contact-email” w index.html i polityka-prywatnosci.html.
// Strona ćwiczeniowa: example.com to domena zarezerwowana do przykładów
// (RFC 2606), więc wiadomości nigdzie nie dotrą. W prawdziwym wdrożeniu
// wpisz tu własny adres.
// =====================================================================
const CONTACT_EMAIL = 'kontakt@example.com';

// WAŻNE PRZED UŻYCIEM PRODUKCYJNYM: ustaw FORM_ENDPOINT (Formspree, webhook
// Make lub węzeł Webhook w n8n). Wariant mailto zależy od programu pocztowego
// odwiedzającego i nie daje pewności, że wiadomość dotrze — to rozwiązanie
// tylko na wersję ćwiczeniową. Gdy FORM_ENDPOINT jest pusty, formularz
// otwiera program pocztowy (mailto). Opis podpięcia: komentarz nad <form> w index.html.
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
    message: { valueMissing: 'Opisz krótko, co robicie ręcznie.' },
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
    status.textContent = 'Otwieram program pocztowy z gotową wiadomością. Wyślesz ją dopiero tam.';
    status.className = 'form__status is-info';
    fallback.hidden = false;
  });

  copyBtn.addEventListener('click', async () => {
    if (!lastText) return;
    try {
      await navigator.clipboard.writeText(lastText);
      copyBtn.textContent = 'Skopiowano';
      setTimeout(() => { copyBtn.textContent = 'Kopiuj wiadomość'; }, 2500);
    } catch {
      // Brak dostępu do schowka (np. strona otwarta z pliku) — pokaż tekst do ręcznego skopiowania.
      preview.value = lastText;
      preview.hidden = false;
      status.textContent = 'Nie mam dostępu do schowka. Zaznaczyłem tekst poniżej — skopiuj go skrótem Ctrl+C.';
      status.className = 'form__status is-info';
      preview.focus();
      preview.select();
    }
  });
}
