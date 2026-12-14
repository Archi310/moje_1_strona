// ===== Menu mobilne =====
const toggle = document.querySelector('.nav__toggle');
const menu = document.querySelector('.nav__menu');

toggle.addEventListener('click', () => {
  const open = menu.classList.toggle('is-open');
  toggle.setAttribute('aria-expanded', open);
  toggle.setAttribute('aria-label', open ? 'Zamknij menu' : 'Otwórz menu');
});

// Zamknij menu po kliknięciu w link
menu.querySelectorAll('a').forEach((link) =>
  link.addEventListener('click', () => {
    menu.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  })
);

// ===== Obramowanie nawigacji po przewinięciu =====
const nav = document.querySelector('.nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('is-scrolled', window.scrollY > 10);
}, { passive: true });

// ===== Animacja pojawiania się sekcji =====
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-visible'));
}

// ===== Formularz kontaktowy =====
// Strona nie ma serwera, więc formularz otwiera program pocztowy z gotową wiadomością.
// Później można go podpiąć np. pod Formspree, Make albo n8n.
const CONTACT_EMAIL = 'kontakt@iskra-ai.pl';
const form = document.getElementById('contact-form');
const status = form.querySelector('.form__status');

form.addEventListener('submit', (e) => {
  e.preventDefault();
  let valid = true;

  form.querySelectorAll('[required]').forEach((field) => {
    const ok = field.value.trim() !== '' && field.checkValidity();
    field.classList.toggle('is-invalid', !ok);
    if (!ok) valid = false;
  });

  if (!valid) {
    status.textContent = 'Uzupełnij poprawnie wszystkie pola.';
    status.className = 'form__status is-error';
    return;
  }

  const data = new FormData(form);
  const subject = `Zapytanie: ${data.get('topic')}`;
  const body = `Imię: ${data.get('name')}\nE-mail: ${data.get('email')}\n\n${data.get('message')}`;
  window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  status.textContent = 'Dziękujemy! Otwieramy Twój program pocztowy…';
  status.className = 'form__status is-ok';
  form.reset();
});

// ===== Rok w stopce =====
document.getElementById('year').textContent = new Date().getFullYear();
