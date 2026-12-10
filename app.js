
const API_URL = 'https://script.google.com/macros/s/AKfycby9g2eKJ7zJyN4LJgo_HL0Hxdp37C0pZCxtpGbO2eq1id3hl5eRBO5WWpVqw6TYnCGm/exec';

function initReviews() {
  const form = document.getElementById('reviewForm');
  const ratingInput = document.getElementById('rating');
  const message = document.getElementById('formMessage');
  const submitBtn = document.getElementById('submitBtn');
  const reviewsBox = document.getElementById('reviews');

  if (!form || !ratingInput || !message || !submitBtn || !reviewsBox) {
    console.error('Elementi recensioni non trovati');
    return;
  }

  // SELEZIONE STELLE
  function getStars() {
    return [...form.querySelectorAll('.star, [data-value]')];
  }

  function getStarValue(star) {
    return Number(star.dataset.value || star.dataset.star || 0);
  }

  function updateStars(value) {
    ratingInput.value = value || '';

    getStars().forEach(star => {
      const selected = getStarValue(star) <= value;

      star.classList.toggle('active', selected);
      star.setAttribute(
        'aria-pressed',
        String(getStarValue(star) === value)
      );
    });
  }

  // Gestione click anche sugli elementi interni alle stelle
  form.addEventListener('click', event => {
    const star = event.target.closest('.star, [data-value]');

    if (!star || !form.contains(star)) return;

    const value = getStarValue(star);

    if (value < 1 || value > 5) return;

    event.preventDefault();
    updateStars(value);
  });

  getStars().forEach(star => {
    if (star.tagName === 'BUTTON') {
      star.type = 'button';
    }
    star.style.cursor = 'pointer';
  });

  updateStars(Number(ratingInput.value) || 0);

  // SICUREZZA TESTI HTML
  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, c =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[c]
    );
  }

  // FORMATO DATA
  function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '';

    return new Intl.DateTimeFormat('it-IT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(date);
  }

  // CARICAMENTO RECENSIONI
  async function loadReviews() {
    try {
      const response = await fetch(API_URL + '?action=list&t=' + Date.now(), {
        cache: 'no-store'
      });

      if (!response.ok) {
        throw new Error('Errore di rete');
      }

      const data = await response.json();

      if (!data.ok) {
        throw new Error(data.error || 'Risposta non valida');
      }

      const items = Array.isArray(data.reviews)
        ? data.reviews
        : [];

      const count = document.getElementById('count');
      const average = document.getElementById('average');

      if (count) {
        count.textContent =
          items.length + (items.length === 1
            ? ' recensione'
            : ' recensioni');
      }

      if (average) {
        const media = items.length
          ? items.reduce((sum, r) =>
              sum + Number(r.rating || 0), 0) / items.length
          : 0;

        average.textContent = items.length
          ? media.toFixed(1).replace('.', ',')
          : '–';
      }

      if (!items.length) {
        reviewsBox.innerHTML =
          '<p class="muted">Ancora nessuna recensione. Sii il primo!</p>';
        return;
      }

      reviewsBox.innerHTML = items.map(r => {
        const rating = Math.max(
          0,
          Math.min(5, Number(r.rating) || 0)
        );

        return `
          <article class="review-card">
            <div class="review-top">
              <span class="review-stars">
                ${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}
              </span>
              <time class="review-date">
                ${escapeHTML(formatDate(r.date))}
              </time>
            </div>
            <p class="review-author">
              ${escapeHTML(r.name || 'Cliente')}
            </p>
            <p class="review-comment">
              ${escapeHTML(r.comment)}
            </p>
          </article>
        `;
      }).join('');

    } catch (error) {
      console.error('Errore caricamento:', error);

      reviewsBox.innerHTML =
        '<p class="muted">Non è stato possibile caricare le recensioni.</p>';
    }
  }

  // INVIO RECENSIONE
  form.addEventListener('submit', async event => {
    event.preventDefault();

    message.textContent = '';

    const rating = Number(ratingInput.value);

    if (!rating || rating < 1 || rating > 5) {
      message.textContent = 'Seleziona da 1 a 5 stelle.';
      return;
    }

    const consent = document.getElementById('consent');

    if (consent && !consent.checked) {
      message.textContent =
        'Devi dare il consenso alla pubblicazione.';
      return;
    }

    const honeypot = document.getElementById('website');

    if (honeypot && honeypot.value) return;

    const commentField = document.getElementById('comment');
    const nameField = document.getElementById('display_name');

    if (!commentField || !commentField.value.trim()) {
      message.textContent = 'Scrivi la tua recensione.';
      return;
    }

    const payload = {
      rating: rating,
      comment: commentField.value.trim(),
      name: nameField ? nameField.value.trim() : '',
      website: ''
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Invio in corso…';

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.error || 'Invio non riuscito');
      }

      message.textContent =
        'Grazie! La tua recensione è stata pubblicata.';

      form.reset();
      updateStars(0);

      await loadReviews();

    } catch (error) {
      console.error('Errore invio recensione:', error);

      message.textContent =
        'Non siamo riusciti a inviare la recensione. Riprova.';

    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Invia la recensione';
    }
  });

  loadReviews();
}

// AVVIO
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initReviews);
} else {
  initReviews();
}
