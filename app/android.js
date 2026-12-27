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
