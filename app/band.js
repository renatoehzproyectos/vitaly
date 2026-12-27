// Protocolo Huami para Mi Band 4 (referencia: proyecto Gadgetbridge, AGPL-3.0)
const huami=n=>`0000000${n}-0000-3512-2118-0009af100700`;
const Band={c:{},
 async connect(key,onData,onLost){const nuevo=this.pairNew;this.pairNew=false; // válido para un solo intento
 
  this.dev=null;this.paso='buscar la pulsera';
  const dev=await navigator.bluetooth.requestDevice({filters:[{namePrefix:'Mi Smart Band 4'},{namePrefix:'Mi Band 4'},{services:[0xfee0]}],optionalServices:[0xfee0,0xfee1,0x180d,0x1802,0x1811,huami(0).replace(/^.{8}/,'00001530')]});
  dev.ongattserverdisconnected=onLost;this.dev=dev;
  this.paso='abrir la conexión Bluetooth';status('Pulsera encontrada. Abriendo conexión…');
  let g;
  for(let n=1;!g;n++){
   try{g=await dev.gatt.connect()}
   catch(e){if(n===4)throw e;status(`Reintentando conexión (${n} de 3)…`);dev.ongattserverdisconnected=null;dev.gatt.disconnect();await new Promise(r=>setTimeout(r,2000));dev.ongattserverdisconnected=onLost}
  }
  const ch=async(s,c)=>(await g.getPrimaryService(s)).getCharacteristic(c);
  this.paso='validar la clave';status('Validando la clave…');
  await this.auth(await ch(0xfee1,huami(9)),key,nuevo);
  this.paso='leer los servicios';status('Clave aceptada. Leyendo la pulsera…');
  const map={time:[0xfee0,0x2a2b],config:[0xfee0,huami(3)],batt:[0xfee0,huami(6)],steps:[0xfee0,huami(7)],user:[0xfee0,huami(8)],hr:[0x180d,0x2a37],hrc:[0x180d,0x2a39],find:[0x1802,0x2a06],alert:[0x1811,0x2a46]};
  for(const[k,[s,c]]of Object.entries(map))this.c[k]=await ch(s,c);
  for(const k of['batt','steps','hr']){this.c[k].addEventListener('characteristicvaluechanged',e=>onData(k,e.target.value));await this.c[k].startNotifications()}
  this.paso='activar clima, música y esferas';await this.extra(g);
  this.paso='leer batería y pasos';
  onData('batt',await this.c.batt.readValue());onData('steps',await this.c.steps.readValue());
 },
 async auth(ch,hex,nuevo){
  const key=await crypto.subtle.importKey('raw',Uint8Array.from(hex.match(/../g),h=>parseInt(h,16)),'AES-CBC',false,['encrypt']);
  await ch.startNotifications();
  let h,t;
  await new Promise((ok,fail)=>{
   t=setTimeout(()=>fail(Error(nuevo?'La pulsera no confirmó la vinculación. Puede que su firmware exija Zepp.':'La pulsera no respondió')),nuevo?30000:10000);
   const challenge=()=>ch.writeValueWithoutResponse(new Uint8Array([0x82,0,2,1,0]));
   h=async e=>{try{
    const v=new Uint8Array(e.target.value.buffer);
    if(v[0]!==0x10)return;
    if(v[2]!==1)return fail(Error(nuevo?'La pulsera rechazó la vinculación directa. Su firmware exige Zepp.':'Clave rechazada'));
    if(v[1]===1)return await challenge();
    if((v[1]&15)===2){ // AES-CBC con IV cero = ECB para un solo bloque
     const enc=new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv:new Uint8Array(16)},key,v.slice(3,19))).slice(0,16);
     await ch.writeValueWithoutResponse(new Uint8Array([0x83,0,...enc]));
    }else if((v[1]&15)===3)ok();
   }catch(x){fail(x)}};
   ch.addEventListener('characteristicvaluechanged',h);
   (nuevo?ch.writeValueWithoutResponse(new Uint8Array([1,0,...hex.match(/../g).map(h=>parseInt(h,16))])):challenge()).catch(fail);
  }).finally(()=>{clearTimeout(t);ch.removeEventListener('characteristicvaluechanged',h)});
 },
 write(k,bytes){return this.c[k].writeValue(new Uint8Array(bytes))},
 setTime(d=new Date()){const y=d.getFullYear();return this.write('time',[y&255,y>>8,d.getMonth()+1,d.getDate(),d.getHours(),d.getMinutes(),d.getSeconds(),d.getDay()||7,0,0,(-d.getTimezoneOffset()/15)&255])},
 alarm(i,a){const[h,m]=a.time.split(':').map(Number);return this.write('config',[2,(a.on?0x80:0)|0x40|i,h,m,a.days||128])},
 alert(type,text){return this.write('alert',[type,1,...new TextEncoder().encode(text).slice(0,18)])}
};
