const API_URL = 'https://script.google.com/macros/s/AKfycbyYcJFNQp33mOr0RJDNU3z5-B_wJmW2Wiypf10MO8E8ixNYg0HTTEt3xBV1UDJhIS9Z/exec';
const API_URL = ‘https://script.google.com/macros/s/AKfycbyYcJFNQp33mOr0RJDNU3z5-B_wJmW2Wiypf10MO8E8ixNYg0HTTEt3xBV1UDJhIS9Z/exec’;
const form = document.getElementById('reviewForm');
const ratingInput = document.getElementById('rating');
const stars = [...document.querySelectorAll('.star')];
const message = document.getElementById('formMessage');
const submitBtn = document.getElementById('submitBtn');
const reviewsBox = document.getElementById('reviews');

stars.forEach((star) => star.addEventListener('click', () => {
  ratingInput.value = star.dataset.value;
  stars.forEach((item) => {
    const selected = Number(item.dataset.value) <= Number(ratingInput.value);
    item.classList.toggle('active', selected);
    item.setAttribute('aria-pressed', String(selected && Number(item.dataset.value) === Number(ratingInput.value)));
  });
}));

function configured(){return API_URL.startsWith('https://script.google.com/macros/s/');}
function escapeHTML(value){return String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function formatDate(value){const d=new Date(value);return Number.isNaN(d.getTime())?'':new Intl.DateTimeFormat('it-IT',{day:'2-digit',month:'2-digit',year:'numeric'}).format(d);}

async function loadReviews(){
  if(!configured()){reviewsBox.innerHTML='<p class="muted">Le recensioni appariranno qui dopo aver collegato il foglio Google.</p>';return;}
  try{
    const response=await fetch(API_URL+'?action=list',{cache:'no-store'});
    if(!response.ok) throw new Error('Errore di rete');
    const data=await response.json();
    if(!data.ok) throw new Error(data.error||'Risposta non valida');
    const items=Array.isArray(data.reviews)?data.reviews:[];
    document.getElementById('count').textContent=`${items.length} ${items.length===1?'recensione':'recensioni'}`;
    document.getElementById('average').textContent=items.length?(items.reduce((sum,r)=>sum+Number(r.rating||0),0)/items.length).toFixed(1).replace('.',','):'–';
    if(!items.length){reviewsBox.innerHTML='<p class="muted">Ancora nessuna recensione. Sii il primo!</p>';return;}
    reviewsBox.innerHTML=items.map(r=>`<article class="review-card"><div class="review-top"><span class="review-stars" aria-label="${Number(r.rating)} stelle">${'★'.repeat(Math.max(0,Math.min(5,Number(r.rating))))}${'☆'.repeat(5-Math.max(0,Math.min(5,Number(r.rating))))}</span><time class="review-date">${escapeHTML(formatDate(r.date))}</time></div><p class="review-author">${escapeHTML(r.name||'Cliente')}</p><p class="review-comment">${escapeHTML(r.comment)}</p></article>`).join('');
  }catch(error){reviewsBox.innerHTML='<p class="muted">Non è stato possibile caricare le recensioni. Riprova più tardi.</p>';}
}

form.addEventListener('submit',async(event)=>{
  event.preventDefault();message.textContent='';
  if(!configured()){message.textContent='Il sistema recensioni non è ancora collegato. Completa prima la configurazione Google.';return;}
  if(!ratingInput.value){message.textContent='Seleziona da 1 a 5 stelle.';return;}
  if(!document.getElementById('consent').checked){message.textContent='Per inviare la recensione devi dare il consenso alla pubblicazione.';return;}
  if(document.getElementById('website').value)return;
  submitBtn.disabled=true;submitBtn.textContent='Invio in corso…';
  const payload={rating:Number(ratingInput.value),comment:document.getElementById('comment').value.trim(),name:document.getElementById('display_name').value.trim(),website:''};
  try{
    const response=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)});
    const data=await response.json();if(!response.ok||!data.ok)throw new Error(data.error||'Invio non riuscito');
    message.textContent='Grazie! La tua recensione è stata pubblicata.';form.reset();ratingInput.value='';stars.forEach(s=>s.classList.remove('active'));await loadReviews();
  }catch(error){message.textContent='Non siamo riusciti a inviare la recensione. Riprova tra poco.';}
  finally{submitBtn.disabled=false;submitBtn.textContent='Invia la recensione';}
});
loadReviews();
