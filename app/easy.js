// Clave sin errores (pegar o importar) y reconexión automática
const findKeys=t=>[...new Set((t.match(/(?<![0-9a-f])[0-9a-f]{32}(?![0-9a-f])/gi)||[]).map(k=>k.toLowerCase()))];
function useText(text){
 const keys=findKeys(text), box=$('#found');box.textContent='';
 if(!keys.length)return status('No encontré ninguna clave en ese texto.');
 const pick=k=>{$('#key').value=k;put('key',k);box.textContent='';status('Clave lista. Pulsa Conectar.',true)};
 if(keys.length===1)return pick(keys[0]);
 status('Hay varias claves. Elige la de tu pulsera.');
 keys.forEach(k=>{const b=document.createElement('button');b.textContent='…'+k.slice(-6);b.onclick=()=>pick(k);box.append(b)});
}
$('#key').addEventListener('paste',e=>{e.preventDefault();useText(e.clipboardData.getData('text'))});
$('#paste').onclick=async()=>{try{useText(await navigator.clipboard.readText())}catch{status('Mantén pulsado el campo y elige Pegar.')}};
$('#file').onchange=async e=>{const f=e.target.files[0];if(f)useText(await f.text());e.target.value=''};
$('#keybox').open=!get('key','');
if(window.Capacitor?.isNativePlatform?.()){
 document.body.classList.add('android');
 if(get('key','')&&get('devid',null))setTimeout(()=>$('#connect').click(),600);
}
if(window.pc?.wipe){$('#danger').hidden=false;$('#wipe').onclick=async()=>{const m=await window.pc.wipe();if(m)status(m)}}
window.pc?.onSeen?.(n=>{window.btVistos=n});
