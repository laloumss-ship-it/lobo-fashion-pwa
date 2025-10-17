// main PWA app logic: dual map (Google Maps when available + local 2D), camera upload, points storage, PWA install prompt.

// Simple points service using localStorage
const Points = {
  key: 'lf_points',
  get(){ return parseInt(localStorage.getItem(this.key) || '0',10); },
  add(n){ const v = this.get()+n; localStorage.setItem(this.key, v); return v; },
  reset(){ localStorage.setItem(this.key, '0'); }
};

// Elements
const pages = { home:document.getElementById('home'), map:document.getElementById('map'), profile:document.getElementById('profile'), rewards:document.getElementById('rewards') };
const btnGoMap = document.getElementById('btnGoMap');
const btnProfile = document.getElementById('btnProfile');
const btnRewards = document.getElementById('btnRewards');
const btnBackFromMap = document.getElementById('btnBackFromMap');
const btnBackFromProfile = document.getElementById('btnBackFromProfile');
const btnBackFromRewards = document.getElementById('btnBackFromRewards');
const btnToggleMap = document.getElementById('btnToggleMap');
const pointsEl = document.getElementById('points');
const rewardsPointsEl = document.getElementById('rewardsPoints');
const statusStorage = document.getElementById('statusStorage');

// Navigation
function show(page){ Object.values(pages).forEach(p=>p.classList.remove('active')); pages[page].classList.add('active'); }
btnGoMap.addEventListener('click', ()=> show('map'));
btnProfile.addEventListener('click', ()=> show('profile'));
btnRewards.addEventListener('click', ()=> show('rewards'));
btnBackFromMap.addEventListener('click', ()=> show('home'));
btnBackFromProfile.addEventListener('click', ()=> show('home'));
btnBackFromRewards.addEventListener('click', ()=> show('home'));

// Update points display
function refreshPoints(){ pointsEl.textContent = Points.get(); rewardsPointsEl.textContent = Points.get(); }
refreshPoints();

// File upload and camera capture handling
const fileInput = document.getElementById('fileInput');
const previewWrap = document.getElementById('previewWrap');
const btnUpload = document.getElementById('btnUpload');
let currentFile = null;

fileInput.addEventListener('change', async (e)=>{
  const f = e.target.files && e.target.files[0];
  if(!f) return;
  currentFile = f;
  const url = URL.createObjectURL(f);
  previewWrap.innerHTML = `<img src="${url}" alt="preview"/>`;
  btnUpload.disabled = false;
});

btnUpload.addEventListener('click', async ()=>{
  if(!currentFile) return alert('Selecciona o toma una foto primero');
  // Try to upload to Firebase if config exists (we won't include firebase libs here). For PWA, we simulate saving local.
  const reader = new FileReader();
  reader.onload = function(ev){
    const dataUrl = ev.target.result;
    // save in localStorage tickets
    const tickets = JSON.parse(localStorage.getItem('lf_tickets') || '[]');
    tickets.push({ image: dataUrl, date: new Date().toISOString() });
    localStorage.setItem('lf_tickets', JSON.stringify(tickets));
    const newPoints = Points.add(50);
    refreshPoints();
    alert('Foto guardada localmente. +50 pts');
    previewWrap.innerHTML = '';
    btnUpload.disabled = true;
    currentFile = null;
  };
  reader.readAsDataURL(currentFile);
});

document.getElementById('btnRedeem').addEventListener('click', ()=>{
  const pts = Points.get();
  if(pts>=100){ Points.add(-100); refreshPoints(); alert('Canjeado: Cupón 10% generado (simulado).'); }
  else alert('No tienes suficientes puntos');
});

// PWA install prompt handling
let deferredPrompt;
const btnAddToHome = document.getElementById('btnAddToHome');
window.addEventListener('beforeinstallprompt', (e)=>{
  e.preventDefault(); deferredPrompt = e; btnAddToHome.style.display = 'inline-block';
  btnAddToHome.addEventListener('click', async ()=>{ deferredPrompt.prompt(); const choice = await deferredPrompt.userChoice; btnAddToHome.style.display='none'; deferredPrompt = null; });
});

// Dual map: try to load Google Maps if online and API key provided in config
const googleMapEl = document.getElementById('googleMap');
const localCanvas = document.getElementById('localMap');
const localCtx = localCanvas.getContext('2d');
localCanvas.width = 360; localCanvas.height = 520;

const stores = [
  {id:1,name:'Tienda A - La Cancha', x:50, y:80, promo:'-10% canje 100pts'},
  {id:2,name:'Boutique B - El Prado', x:220, y:120, promo:'Obsequio 150pts'},
  {id:3,name:'Store C - Equipetrol', x:140, y:350, promo:'Envío gratis 80pts'}
];

let wolf = {x:100,y:200};

function drawLocalMap(){
  const ctx = localCtx; ctx.clearRect(0,0,localCanvas.width,localCanvas.height);
  // background
  ctx.fillStyle = '#e6f2ff'; ctx.fillRect(0,0,localCanvas.width,localCanvas.height);
  // draw stores
  stores.forEach(s=>{
    ctx.fillStyle='#fff'; ctx.strokeStyle='#ddd'; ctx.lineWidth=1;
    ctx.fillRect(s.x-35,s.y-14,70,28); ctx.strokeRect(s.x-35,s.y-14,70,28);
    ctx.fillStyle='#111'; ctx.font='12px sans-serif'; ctx.textAlign='center'; ctx.fillText(s.name, s.x, s.y+4);
  });
  // draw wolf
  ctx.font='28px sans-serif'; ctx.textAlign='center'; ctx.fillText('🐺', wolf.x, wolf.y);
}

drawLocalMap();

function moveWolf(dx,dy){ wolf.x = Math.max(20, Math.min(localCanvas.width-20, wolf.x+dx)); wolf.y = Math.max(20, Math.min(localCanvas.height-20, wolf.y+dy)); drawLocalMap(); checkNearbyStore(); }

document.querySelectorAll('.movement button').forEach(btn=> btn.addEventListener('click', ()=>{ const dir = btn.dataset.dir; if(dir==='up') moveWolf(0,-20); if(dir==='down') moveWolf(0,20); if(dir==='left') moveWolf(-20,0); if(dir==='right') moveWolf(20,0); }));

function checkNearbyStore(){
  const near = stores.find(s=> Math.hypot(s.x-wolf.x,s.y-wolf.y) < 36);
  if(near){ if(confirm(`Estás cerca de ${near.name}. Abrir tienda y subir comprobante?`)){ show('profile'); } }
}

// Toggle map mode (auto-detect online & API key via global window.__GMAP_API_KEY)
async function tryEnableGoogleMap(){
  const apiKey = window.__GMAP_API_KEY || null;
  if(navigator.onLine && apiKey){ // load google maps script dynamically
    try{
      await loadGoogleMaps(apiKey);
      showGoogleMap();
      btnToggleMap.textContent = 'Mapa: Google Maps (online)';
      statusStorage.textContent = 'Almacenamiento: local (Firebase opcional)';
      return true;
    }catch(e){ console.warn('GMAP failed', e); }
  }
  showLocalMap(); btnToggleMap.textContent = 'Mapa: Offline 2D'; return false;
}

function loadGoogleMaps(key){
  return new Promise((resolve,reject)=>{
    if(window.google && window.google.maps) return resolve(window.google.maps);
    const s = document.createElement('script'); s.src = `https://maps.googleapis.com/maps/api/js?key=${key}`; s.async=true; s.defer=true;
    s.onload = ()=> resolve(window.google.maps); s.onerror = reject; document.head.appendChild(s);
  });
}

function showGoogleMap(){ googleMapEl.style.display='block'; localCanvas.style.display='none'; // initialize simple map centering Cochabamba coords
  const map = new google.maps.Map(googleMapEl, { center:{lat:-17.389, lng:-66.1568}, zoom:13 });
  stores.forEach(s=> new google.maps.Marker({ position: {lat: -17.39 + (Math.random()-0.5)*0.02, lng:-66.15 + (Math.random()-0.5)*0.03}, map, title: s.name }));
}
function showLocalMap(){ googleMapEl.style.display='none'; localCanvas.style.display='block'; drawLocalMap(); }

btnToggleMap.addEventListener('click', ()=>{ if(localCanvas.style.display==='none') { showLocalMap(); btnToggleMap.textContent='Mapa: Offline 2D'} else { tryEnableGoogleMap(); } });

// auto-try at start
tryEnableGoogleMap();

// show initial status
document.getElementById('btnToggleMap').textContent = 'Mapa: detectando...';

// Simple store click on canvas (open profile to upload)
localCanvas.addEventListener('click', (e)=>{
  const rect = localCanvas.getBoundingClientRect(); const x = e.clientX - rect.left; const y = e.clientY - rect.top;
  const clicked = stores.find(s => Math.abs(s.x - x) < 40 && Math.abs(s.y - y) < 20);
  if(clicked){ if(confirm(`Abrir ${clicked.name}?`)) show('profile'); }
});

// On load, refreshPoints
window.addEventListener('load', ()=> refreshPoints());
