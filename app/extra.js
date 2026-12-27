// Clima, música, esfera y avisos del PC
let chunk, fw, fwData, busy=false;
const enc=s=>[...new TextEncoder().encode(s)];
async function chunked(type,data){
 for(let i=0,n=0;i<data.length;i+=17,n++){
  const flags=i+17>=data.length?(n?0x80:0xc0):(n?0x40:0);
  await chunk.writeValueWithoutResponse(new Uint8Array([0,flags|type,n,...data.slice(i,i+17)]));
 }
}
Band.extra=async g=>{
 const s=await g.getPrimaryService(0xfee0);
 chunk=await s.getCharacteristic(huami(0).replace(/^.{8}/,'00000020'));
 const ev=await s.getCharacteristic(huami(0).replace(/^.{8}/,'00000010'));
 ev.addEventListener('characteristicvaluechanged',e=>{
  const v=new Uint8Array(e.target.value.buffer);
  if(v[0]!==0xfe)return;
  if(v[1]===0xe0)return run(music);
  const k={0:'play',1:'play',3:'next',4:'prev',5:'up',6:'down'}[v[1]];
  if(k)window.pc?.media(k);
 });
 await ev.startNotifications();
 const f=await g.getPrimaryService(huami(0).replace(/^.{8}/,'00001530'));
 fw=await f.getCharacteristic(huami(0).replace(/^.{8}/,'00001531'));
 fwData=await f.getCharacteristic(huami(0).replace(/^.{8}/,'00001532'));
 await fw.startNotifications();
};
async function music(){
 const title=(await window.pc?.title())||'PC';
 await chunked(3,[9,1,0,0,0,...enc(title.slice(0,40)),0]);
}
async function weather(){
 const q=encodeURIComponent($('#city').value.trim());
 const geo=await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=es&name=${q}`)).json();
 const p=geo.results?.[0]; if(!p)throw Error('Ciudad no encontrada');
 const w=(await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}&current=temperature_2m,weather_code`)).json()).current;
 const c=w.weather_code, cond=c<2?0:c<50?2:8, text=c<2?'Despejado':c<50?'Nublado':'Lluvia';
 const t=Math.floor(Date.now()/1000);
 await chunked(1,[2,t&255,t>>8&255,t>>16&255,t>>>24,(-new Date().getTimezoneOffset()/15)&255,cond,Math.round(w.temperature_2m)&255,...enc(text),0]);
 put('city',$('#city').value);
}
function crc16(b){let c=0xffff;for(const x of b){c=((c>>>8)|(c<<8))&0xffff;c^=x;c^=(c&255)>>4;c^=(c<<12)&0xffff;c^=((c&255)<<5)&0xffff}return c}
async function command(bytes,cmd){
 let h,t;
 const reply=new Promise((ok,fail)=>{
  t=setTimeout(()=>fail(Error('Sin respuesta al transferir')),15000);
  h=e=>{const v=new Uint8Array(e.target.value.buffer);if(v[0]===0x10&&v[1]===cmd)v[2]===1?ok():fail(Error('La pulsera rechazó el archivo'))};
  fw.addEventListener('characteristicvaluechanged',h);
 });
 try{await Promise.all([reply,fw.writeValue(new Uint8Array(bytes))])}
 finally{clearTimeout(t);fw.removeEventListener('characteristicvaluechanged',h)}
}
async function face(){
 const file=$('#face').files[0]; if(!file)throw Error('Elige un archivo .bin');
 const b=new Uint8Array(await file.arrayBuffer());
 // Solo esferas: nunca se acepta firmware
 if(String.fromCharCode(...b.slice(0,6))!=='HMDIAL'||b.length>4e6)throw Error('No es una esfera válida (HMDIAL)');
 if(busy)throw Error('Ya hay una transferencia'); busy=true;
 try{
  const n=b.length, c=crc16(b);
  await command([1,n&255,n>>8&255,n>>16&255,8],1);
  await command([3],3);
  for(let i=0,p=0;i<n;i+=20){
   await fwData.writeValueWithoutResponse(b.slice(i,i+20));
   if(++p%100===0){await fw.writeValue(new Uint8Array([0]));$('#progress').value=i/n}
  }
  await fw.writeValue(new Uint8Array([0]));
  await command([4,c&255,c>>8],4);
  $('#progress').value=1;
 }finally{busy=false}
}
$('#weather').onclick=()=>run(weather);
$('#music').onclick=()=>run(music);
$('#upload').onclick=()=>run(face);
$('#goal').onclick=()=>run(()=>{const g=+$('#goalv').value;if(!(g>=1000&&g<=30000))throw Error('Meta entre 1000 y 30000');return Band.write('user',[0x10,0,0,g&255,g>>8,0,0])});
$('#city').value=get('city','');
window.pc?.onNotice(text=>{if($('#mirror').checked&&!$('#fs').disabled)run(()=>Band.alert(1,text))});
