// Registros + canal cifrado (AES-256-GCM con la clave del QR)
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))), unb=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let records=get('records',[]), ws, aes, watch, lastGps=0;
const show=()=>$('#count').textContent=records.length+' registros guardados';
function merge(list){
 const k=list.find(r=>r.type==='bandkey');
 if(k&&window.pc&&/^[0-9a-f]{32}$/i.test(k.value)){$('#key').value=k.value;put('key',k.value);status('Clave recibida del teléfono. Cierra Vitaly en el teléfono y pulsa Conectar.',true)}
 list=list.filter(r=>r.type!=='bandkey');
 const have=new Set(records.map(r=>r.id));
 const nuevos=list.filter(r=>!have.has(r.id));
 records=records.concat(nuevos).slice(-20000);put('records',records);window.pc?.save?.(nuevos);show();
 const g=[...nuevos].reverse().find(r=>r.type==='gps');
 if(g)$('#pos').textContent=`${g.value.lat.toFixed(5)}, ${g.value.lon.toFixed(5)}`;
}
async function send(list){
 if(ws?.readyState!==1)return;
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},aes,new TextEncoder().encode(JSON.stringify(list)));
 ws.send(JSON.stringify({iv:b64(iv),data:b64(data)}));
}
function record(type,value){const r={id:crypto.randomUUID(),ts:Date.now(),type,value};merge([r]);send([r]);window.pc?.broadcast?.([r])}
async function pair(text){
 const q=JSON.parse(text);
 if(!get('key','')&&/^[0-9a-f]{32}$/i.test(q.b||'')){$('#key').value=q.b;put('key',q.b)}
 aes=await crypto.subtle.importKey('raw',unb(q.k),'AES-GCM',false,['encrypt','decrypt']);
 ws?.close();ws=new WebSocket(q.u);
 ws.onopen=()=>{$('#sync').textContent='Conectado al PC';send(mobile&&get('key','')?[...records,{id:'bandkey',type:'bandkey',value:get('key','')}]:records)};
 ws.onclose=()=>$('#sync').textContent='Sin conexión con el PC';
 ws.onmessage=async e=>{const m=JSON.parse(e.data);merge(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb(m.iv)},aes,unb(m.data)))))};
 put('pair',text);
}
async function scan(){
 const v=$('#cam');v.srcObject=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});v.hidden=false;await v.play();
 const c=document.createElement('canvas'),x=c.getContext('2d');
 const tick=async()=>{
  c.width=v.videoWidth;c.height=v.videoHeight;x.drawImage(v,0,0);
  const r=jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height);
  if(!r)return requestAnimationFrame(tick);
  v.srcObject.getTracks().forEach(t=>t.stop());v.hidden=true;
  try{await pair(r.data)}catch{$('#sync').textContent='QR no válido'}
 };tick();
}
const mobile=!!window.Capacitor?.isNativePlatform?.();
$('#scan').hidden=$('#gps').hidden=!mobile;$('#qr').hidden=!window.pc;
$('#scan').onclick=scan;
$('#qr').onclick=async()=>{$('#qrimg').src=await window.pc.pair($('#key').value.trim().replace(/^0x/i,''));$('#qrimg').hidden=false;$('#sync').textContent='Escanea desde el teléfono (misma red Wi-Fi)'};
$('#gps').onclick=()=>{
 if(watch!=null){navigator.geolocation.clearWatch(watch);watch=null;return $('#gps').textContent='Iniciar GPS'}
 watch=navigator.geolocation.watchPosition(p=>{if(Date.now()-lastGps<5000)return;lastGps=Date.now();record('gps',{lat:p.coords.latitude,lon:p.coords.longitude,speed:p.coords.speed})},e=>$('#sync').textContent='GPS: '+e.message,{enableHighAccuracy:true});
 $('#gps').textContent='Detener GPS';
};
$('#posband').onclick=()=>run(()=>Band.alert(1,$('#pos').textContent));
window.pc?.onRemote?.(merge);
const oldData=data;
data=(k,v)=>{oldData(k,v);record(k,k==='steps'?v.getUint16(1,true):v.getUint8(1))};
if(mobile&&get('pair',null))pair(get('pair'));
show();
