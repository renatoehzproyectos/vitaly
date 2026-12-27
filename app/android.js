// Navegación de celular: 4 pestañas y una hoja "Más"
if(window.Capacitor?.isNativePlatform?.()){
 const nav=$('nav'),tab=v=>nav.querySelector(`[data-v="${v}"]`);
 const extras=['more','faces','config'];
 extras.forEach(v=>tab(v).classList.add('extra'));
 tab('band').lastChild.textContent='Inicio';
 nav.insertAdjacentHTML('beforeend','<button id="more"><svg viewBox="0 0 24 24"><path d="M5 12h.1M12 12h.1M19 12h.1"/></svg>Más</button>');
 document.body.insertAdjacentHTML('beforeend','<div id="sheetbg"><div id="sheet" role="dialog" aria-label="Más opciones"></div></div>');
 const bg=$('#sheetbg');
 extras.forEach(v=>{
  const b=document.createElement('button');b.textContent=tab(v).textContent;
  b.onclick=()=>{tab(v).click();$('#more').setAttribute('aria-current','page');bg.classList.remove('open')};
  $('#sheet').append(b);
 });
 $('#more').onclick=()=>bg.classList.add('open');
 bg.onclick=e=>{if(e.target===bg)bg.classList.remove('open')};
 nav.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.id!=='more')$('#more').removeAttribute('aria-current');scrollTo(0,0)});
}
// Vinculación directa: clave propia, confirmada con un toque en la pulsera
if(window.Capacitor?.isNativePlatform?.()){
 $('#keybox section').insertAdjacentHTML('afterbegin','<button class="primary" id="direct">Vincular sin Zepp</button><p class="mute">Restablece antes la pulsera de fábrica. Cuando vibre, tócala para confirmar.</p><hr>');
 $('#direct').onclick=()=>{
  if($('#connect').disabled)return;
  if(!confirm('Si la vinculación funciona, Zepp Life dejará de controlar esta pulsera. ¿Continuar?'))return;
  $('#key').value=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
  localStorage.removeItem('devid');Band.pairNew=true;$('#connect').click();
 };
}
