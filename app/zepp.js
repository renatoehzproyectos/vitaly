// Inicia sesión en Zepp y trae la clave. La contraseña no se guarda.
(()=>{
 const native=!!window.Capacitor?.isNativePlatform?.();
 const form=o=>new URLSearchParams(o).toString();
 const b64=u=>btoa(String.fromCharCode(...u));
 async function http(req){
  if(window.pc?.zepp)return window.pc.zepp(req);
  if(!native)throw Error('El inicio de sesión solo funciona en la app, no en la web.');
  const r=await Capacitor.Plugins.CapacitorHttp.request({url:req.url,method:req.method,headers:req.headers,data:req.body,dataType:req.binary?'file':undefined,disableRedirects:true,responseType:'text'});
  const loc=Object.entries(r.headers).find(([k])=>k.toLowerCase()==='location')?.[1];
  return{status:r.status,location:loc,text:typeof r.data==='string'?r.data:JSON.stringify(r.data)};
 }
 const app={app_name:'com.huami.midong',appname:'com.huami.midong',cv:'151689_9.12.5',v:'2.0',appplatform:'android_phone',vn:'9.12.5',vb:'202509151347','user-agent':'Zepp/9.12.5 (Pixel 4; Android 12; Density/2.75)'};
 const type='application/x-www-form-urlencoded; charset=UTF-8';
 async function keys(email,password){
  const bytes=s=>new TextEncoder().encode(s);
  const k=await crypto.subtle.importKey('raw',bytes('xeNtBVqzDc6tuNTh'),'AES-CBC',false,['encrypt']);
  const plain=form([['emailOrPhone',email],['state','REDIRECTION'],['client_id','HuaMi'],['password',password],['redirect_uri','https://s3-us-west-2.amazonaws.com/hm-registration/successsignin.html'],['region','us-west-2'],['token','access'],['token','refresh'],['country_code','US']]);
  const body=b64(new Uint8Array(await crypto.subtle.encrypt({name:'AES-CBC',iv:bytes('MAAAYAAAAAAAAABg')},k,bytes(plain))));
  const a=await http({url:'https://api-user-us2.zepp.com/v2/registrations/tokens',method:'POST',headers:{...app,'x-hm-ekv':'1','content-type':type},body,binary:true});
  const code=a.location&&new URL(a.location).searchParams.get('access');
  if(!code)throw Error('Correo o contraseña no aceptados (respuesta '+a.status+')');
  const l=await http({url:'https://api-mifit-us2.zepp.com/v2/client/login',method:'POST',headers:{app_name:'com.huami.webapp',appname:'com.huami.webapp',origin:'https://user.zepp.com','content-type':type},
   body:form({code,device_id:crypto.randomUUID(),device_model:'android_phone',app_version:'9.12.5',dn:'api-mifit.zepp.com,api-user.zepp.com',third_name:'huami',source:'com.huami.watch.hmwatchmanager:9.12.5:151689',app_name:'com.huami.midong',country_code:'US',grant_type:'access_token',allow_registration:'false',lang:'en'})});
  const t=JSON.parse(l.text).token_info;
  if(!t?.app_token)throw Error('Zepp no permitió el inicio de sesión');
  const q=form({r:crypto.randomUUID(),userid:t.user_id,appid:String(Date.now()),channel:'a100900101016',country:'US',cv:'151689_9.12.5',device:'android_32',device_type:'android_phone',enableMultiDevice:'true',lang:'en_US',v:'2.0'});
  const d=await http({url:`https://api-mifit.zepp.com/users/${encodeURIComponent(t.user_id)}/devices?${q}`,method:'GET',headers:{...app,apptoken:t.app_token}});
  if(d.status!==200)throw Error('Zepp no entregó la lista de dispositivos (código '+d.status+')');
  const items=JSON.parse(d.text).items||[];
  if(!items.length)throw Error('Diagnóstico A: esta cuenta de Zepp no tiene ningún dispositivo.');
  const found=items.map(i=>{let x={};try{x=JSON.parse(i.additionalInfo)}catch{}return{mac:i.macAddress,active:+i.activeStatus===1,key:x.auth_key}}).filter(i=>/^[0-9a-f]{32}$/i.test(i.key));
  if(!found.length)throw Error(`Diagnóstico B: hay ${items.length} dispositivo(s), pero sin clave guardada.`);
  return found;
 }
 $('#login').onclick=async()=>{
  const b=$('#login');b.disabled=true;
  try{
   status('Entrando a tu cuenta…');
   const list=await keys($('#email').value.trim(),$('#pass').value);
   if(!list.length)throw Error('Tu cuenta no tiene pulseras con clave. Vincúlala primero en Zepp Life.');
   list.sort((x,y)=>y.active-x.active);
   const box=$('#found');box.textContent='';
   const pick=d=>{$('#key').value=d.key;put('key',d.key);localStorage.removeItem('devid');$('#connect').click()};
   if(list.length>1){status('Elige tu pulsera y después pulsa en ella.');list.forEach(d=>{const e=document.createElement('button');e.textContent=d.mac+(d.active?' (activa)':'');e.onclick=()=>pick(d);box.append(e)})}
   else{$('#key').value=list[0].key;put('key',list[0].key);localStorage.removeItem('devid');status('Clave obtenida. Pulsa Conectar.',true);if(native)pick(list[0])}
  }catch(e){status(e.message)}
  finally{$('#pass').value='';b.disabled=false}
 };
})();
