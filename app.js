
const API_URL = const API_URL = 'https://script.google.com/macros/s/AKfycbzwNbhRufA3Wn8VahUqaY9fVp0yMIAQUI1ZXbI0pcs36weK4tDzqjIoQH1ig--mtpGa/exec';;

function initReviews() {
  const form = document.getElementById('reviewForm');
  const ratingInput = document.getElementById('rating');
  const stars = [...document.querySelectorAll('.star')];
  const message = document.getElementById('formMessage');
  const submitBtn = document.getElementById('submitBtn');
  const reviewsBox = document.getElementById('reviews');

  if (!form || !ratingInput || !message || !submitBtn || !reviewsBox) {
    console.error('Elementi recensioni non trovati');
    return;
  }

  // SELEZIONE STELLE
  function updateStars(value) {
    ratingInput.value = value;

    stars.forEach(star => {
      const selected = Number(star.dataset.value) <= value;
      star.classList.toggle('active', selected);
      star.setAttribute(
        'aria-pressed',
        String(Number(star.dataset.value) === value)
      );
    });
  }

  stars.forEach(star => {
    if (star.tagName === 'BUTTON') star.type = 'button';

    star.addEventListener('click', event => {
      event.preventDefault();
      updateStars(Number(star.dataset.value));
    });
  });

  function configured() {
    return API_URL.startsWith('https://script.google.com/macros/s/');
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, c =>
      ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])
    );
  }

  function formatDate(value) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? '' :
      new Intl.DateTimeFormat('it-IT', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      }).format(d);
  }

  // CARICAMENTO RECENSIONI
  async function loadReviews() {
    try {
      const response = await fetch(API_URL + '?action=list', {
        cache: 'no-store'
      });

      if (!response.ok) throw new Error('Errore di rete');

      const data = await response.json();
      if (!data.ok) throw new Error('Risposta non valida');

      const items = Array.isArray(data.reviews) ? data.reviews : [];

      const count = document.getElementById('count');
      const average = document.getElementById('average');

      if (count) {
        count.textContent = `${items.length} ${items.length === 1 ? 'recensione' : 'recensioni'}`;
      }

      if (average) {
        average.textContent = items.length
          ? (items.reduce((sum, r) => sum + Number(r.rating || 0), 0) / items.length).toFixed(1).replace('.', ',')
          : '–';
      }

      if (!items.length) {
        reviewsBox.innerHTML = '<p class="muted">Ancora nessuna recensione. Sii il primo!</p>';
        return;
      }

      reviewsBox.innerHTML = items.map(r => {
        const rating = Math.max(0, Math.min(5, Number(r.rating) || 0));

        return `
          <article class="review-card">
            <div class="review-top">
              <span class="review-stars">${'★'.repeat(rating)}${'☆'.repeat(5-rating)}</span>
              <time class="review-date">${escapeHTML(formatDate(r.date))}</time>
            </div>
            <p class="review-author">${escapeHTML(r.name || 'Cliente')}</p>
            <p class="review-comment">${escapeHTML(r.comment)}</p>
          </article>
        `;
      }).join('');

    } catch (error) {
      reviewsBox.innerHTML = '<p class="muted">Non è stato possibile caricare le recensioni.</p>';
      console.error(error);
    }
  }

  // INVIO RECENSIONE
  form.addEventListener('submit', async event => {
    event.preventDefault();
    message.textContent = '';

    if (!configured()) {
      message.textContent = 'Sistema recensioni non collegato.';
      return;
    }

    if (!ratingInput.value) {
      message.textContent = 'Seleziona da 1 a 5 stelle.';
      return;
    }

    if (!document.getElementById('consent')?.checked) {
      message.textContent = 'Devi dare il consenso alla pubblicazione.';
      return;
    }

    if (document.getElementById('website')?.value) return;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Invio in corso…';

    const payload = {
      rating: Number(ratingInput.value),
      comment: document.getElementById('comment').value.trim(),
      name: document.getElementById('display_name').value.trim(),
      website: ''
    };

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

      message.textContent = 'Grazie! La tua recensione è stata pubblicata.';

      form.reset();
      updateStars(0);

      await loadReviews();

    } catch (error) {
      message.textContent = 'Non siamo riusciti a inviare la recensione. Riprova.';
      console.error(error);

    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Invia la recensione';
    }
  });

  loadReviews();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initReviews);
} else {
  initReviews();
}
