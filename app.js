const KEY='pulso-v1', $=s=>document.querySelector(s);
const blank=()=>({steps:[],sleep:[],heart:[],workout:[],weight:[],cycle:[]});
let db=blank();
try{db={...db,...JSON.parse(localStorage.getItem(KEY))}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch{alert('No se pudo guardar.')}};
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const types={
 steps:['Pasos',[['n','Pasos'],['km','Distancia (km)'],['kcal','Calorías']]],
 sleep:['Sueño',[['light','Sueño ligero (min)'],['deep','Sueño profundo (min)']]],
 heart:['Ritmo cardíaco',[['bpm','Latidos por minuto']]],
 workout:['Entrenamiento',[['name','Actividad','text'],['min','Duración (min)'],['km','Distancia (km)']]],
 weight:['Peso',[['kg','Peso (kg)']]],
 cycle:['Salud de la mujer',[['start','Inicio del periodo','date']]]
};
const esc=s=>String(s).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
const sum=(a,k)=>a.reduce((t,e)=>t+(+e[k]||0),0);
const hm=m=>`${Math.floor(m/60)} h ${m%60} min`;
const card=(title,body,cls='')=>`<section class="${cls}"><h2>${title}</h2>${body}</section>`;
function render(){
  const t=db.steps.filter(e=>e.date===today()), steps=sum(t,'n');
  const s=db.sleep.at(-1)||{light:0,deep:0}, total=+s.light + +s.deep;
  const bpm=db.heart.slice(-30).map(e=>+e.bpm);
  const pts=bpm.map((v,i)=>`${i/Math.max(bpm.length-1,1)*300},${70-Math.min(v,220)/220*70}`).join(' ');
  const mins=sum(db.workout.filter(e=>e.date===today()),'min');
  const weekAgo=Date.now()-7*864e5, week=db.workout.filter(e=>Date.parse(e.date)>weekAgo);
  // Sleep blocks alternate light/deep in 4 cycles from the logged totals (illustrative, not measured stages)
  const blocks=total?Array.from({length:8},(_,i)=>`<i class="${i%2?'deep':''}" style="flex:${(i%2?s.deep:s.light)/4}"></i>`).join(''):'';
  const w=db.weight.at(-1), c=db.cycle.at(-1);
  $('#grid').innerHTML=
   card('Pasos',`<div class="big">${steps}</div><div class="bar"><i style="width:${Math.min(steps/80,100)}%"></i></div><small>Meta 8000. ${sum(t,'km').toFixed(1)} km, ${sum(t,'kcal')} kcal</small>`)+
   card('Sueño',`<div class="big">${hm(total)}</div><small>Profundo: ${hm(+s.deep)}. Gráfico orientativo.</small><div class="sleep">${blocks}</div>`,'wide')+
   card('Ritmo cardíaco',`<div class="big">${bpm.at(-1)||'--'} <small>lpm</small></div><svg class="spark" viewBox="0 0 300 70" preserveAspectRatio="none"><polyline points="${pts||'0,69 300,69'}"/></svg>`,'half')+
   card('Puntos de actividad',`<div class="big">${mins}</div><div class="bar"><i style="width:${Math.min(mins,100)}%"></i></div><small>Un punto por minuto de ejercicio hoy (meta 100)</small>`,'half')+
   card('Historial de entrenamiento',`<p class="mute">Esta semana: ${week.length} sesiones, ${sum(week,'min')} min</p><ul>${db.workout.slice(-5).reverse().map(e=>`<li><span>${esc(e.name)}</span><small>${e.date}, ${+e.min} min, ${+e.km} km</small></li>`).join('')||'<li class="mute">Añade tu primer entrenamiento.</li>'}</ul>`,'wide')+
   card('Peso',`<div class="big">${w?+w.kg:0} <small>kg</small></div><small>${w?w.date:'Sin datos'}</small>`)+
   card('Salud de la mujer',`<p class="mute">${c?'Último inicio: '+esc(c.start):'Sin datos'}</p>`,'wide');
}
const type=$('#type');
type.innerHTML=Object.entries(types).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
const fields=()=>$('#fields').innerHTML=types[type.value][1].map(([n,l,k='number'])=>`<label>${l}<input name="${n}" type="${k}" required ${k==='number'?'min="0" step="any"':''}></label>`).join('');
type.onchange=fields;
$('#add').onclick=()=>{$('#form').reset();fields();$('#dlg').returnValue='';$('#dlg').showModal()};
$('#dlg').onclose=()=>{
  if($('#dlg').returnValue!=='save')return;
  const e={date:today()};
  for(const i of $('#fields').querySelectorAll('input'))e[i.name]=i.type==='number'?+i.value:i.value;
  db[type.value].push(e);save();render();
};
$('#reset').onclick=()=>{if(confirm('¿Borrar todos los datos?')){db=blank();save();render()}};
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('nav button').forEach(x=>x.removeAttribute('aria-current'));
  b.setAttribute('aria-current','page');
  for(const id of ['home','watch'])$('#'+id).hidden=id!==b.dataset.view;
});
render();
// Atajo: N abre un registro nuevo
addEventListener('keydown',e=>{if(e.key.toLowerCase()==='n'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!$('#dlg').open&&!$('#home').hidden){e.preventDefault();$('#add').click()}});
