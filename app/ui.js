const $=s=>document.querySelector(s), all=s=>document.querySelectorAll(s);
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const status=(t,on)=>{$('#status').textContent=t;$('#status').className=on?'on':'mute'};
const run=async f=>{try{await f();status('Conectada. Orden enviada.',true)}catch(e){status('Error: '+e.message)}};
function reset(){$('#fs').disabled=true;$('#batt').textContent='0%';$('#steps').textContent=0;$('#hr').textContent=0}
function data(k,v){
 if(k==='batt')$('#batt').textContent=v.getUint8(1)+'%';
 if(k==='steps')$('#steps').textContent=v.getUint16(1,true);
 if(k==='hr')$('#hr').textContent=v.getUint8(1);
}
$('#key').value=get('key','');
$('#connect').onclick=async()=>{
 const key=$('#key').value.trim().replace(/^0x/i,'');
 if(!/^[0-9a-f]{32}$/i.test(key))return status('La clave debe tener 32 caracteres hexadecimales.');
 if(!navigator.bluetooth)return status('Este navegador no admite Web Bluetooth. Usa Chrome o la app.');
 status('Buscando pulsera… enciende su pantalla (hasta 1 minuto).');
 const inicio=Date.now();window.btVistos=0;
 try{await Band.connect(key,data,()=>{reset();status('Desconectada')});put('key',key);$('#fs').disabled=false;status('Conectada',true)}
 catch(e){const paso=Band.paso||'buscar la pulsera';if(Band.dev){Band.dev.ongattserverdisconnected=null;Band.dev.gatt.disconnect()}reset();const seg=((Date.now()-inicio)/1000).toFixed(1);navigator.bluetooth.getAvailability?.().then(hay=>status(hay?`Falló al ${paso} tras ${seg} s (equipos vistos: ${window.btVistos}): ${e?.message||e}`:'El sistema indica que no hay un adaptador Bluetooth disponible. Actívalo o revisa su controlador.'))??status(`Falló al ${paso}: ${e?.message||e}`)}
};
all('nav button').forEach(b=>b.onclick=()=>{all('nav button').forEach(x=>x.removeAttribute('aria-current'));b.setAttribute('aria-current','page');$('#keybox').hidden=b.dataset.v!=='band';scrollTo(0,0);all('[data-p]').forEach(p=>p.hidden=p.dataset.p!==b.dataset.v)});
$('#measure').onclick=()=>run(async()=>{await Band.write('hrc',[0x15,2,0]);await Band.write('hrc',[0x15,2,1])});
$('#notify').onclick=()=>run(()=>Band.alert(1,$('#msg').value||'Hola'));
$('#call').onclick=()=>run(()=>Band.alert(3,$('#msg').value||'Llamada'));
$('#find').onclick=()=>run(()=>Band.write('find',[2]));
$('#stop').onclick=()=>run(()=>Band.write('find',[0]));
$('#time').onclick=()=>run(()=>Band.setTime());
all('[data-cfg]').forEach(s=>s.onchange=()=>s.value&&run(()=>Band.write(s.dataset.cfg==='wrist'?'user':'config',s.value.split(',').map(Number))));
const alarms=get('alarms',Array.from({length:3},()=>({time:'07:00',on:false,days:0})));
alarms.forEach((a,i)=>{
 const li=document.createElement('li');
 li.innerHTML=`<input type="time" aria-label="Hora"><span>${[...'LMXJVSD'].map((d,n)=>`<label style="display:inline-flex">${d}<input type="checkbox" data-d="${1<<n}"></label> `).join('')}</span><span><input type="checkbox" data-on aria-label="Activa"> Activa</span><button>Guardar</button>`;
 const t=li.querySelector('[type=time]'),on=li.querySelector('[data-on]'),days=li.querySelectorAll('[data-d]');
 t.value=a.time;on.checked=a.on;days.forEach(c=>c.checked=a.days&c.dataset.d);
 li.querySelector('button').onclick=()=>run(async()=>{if(!t.value)throw Error('Falta la hora');Object.assign(a,{time:t.value,on:on.checked,days:[...days].reduce((m,c)=>m|(c.checked?+c.dataset.d:0),0)});await Band.alarm(i,a);put('alarms',alarms)});
 $('#alarms').append(li);
});
