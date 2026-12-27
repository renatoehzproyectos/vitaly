// Creador de temas: lee, edita y genera esferas HMDIAL de Mi Band 4 (120x240)
const Tema={
 load(d){
  const v=new DataView(d.buffer,d.byteOffset,d.length),n=v.getUint32(36,true),root=this.dec(d.subarray(40,40+n)),base=40+n;
  const size=Number(root[0][1][0][1]),count=Number(root[0][1][1][1]);
  const parts=root.slice(1).map(([k,m])=>{const o=Object.fromEntries(m),a=base+Number(o[1]||0);return[k,this.dec(d.subarray(a,a+Number(o[2])))]});
  const t=base+size,st=t+4*count,off=i=>i<count?st+v.getUint32(t+4*i,true):d.length;
  return{head:d.slice(0,36),parts,imgs:Array.from({length:count},(_,i)=>d.slice(off(i),off(i+1)))};
 },
 dec(b){let i=0;const vi=()=>{let r=0n,s=0n,x;do{x=b[i++];r|=BigInt(x&127)<<s;s+=7n}while(x&128);return r},o=[];
  while(i<b.length){const k=Number(vi());if(k&7){const l=Number(vi());o.push([k>>3,this.dec(b.subarray(i,i+=l))])}else o.push([k>>3,vi()])}return o},
 enc(m){const o=[],vi=x=>{x=BigInt.asUintN(64,BigInt(x));do{o.push(Number(x&127n)|(x>127n?128:0));x>>=7n}while(x)};
  for(const[k,v]of m){if(Array.isArray(v)){const s=this.enc(v);vi(k<<3|2);vi(s.length);o.push(...s)}else{vi(k<<3);vi(v)}}return o},
 save(t){
  let off=0;const info=[],body=[];
  for(const[k,m]of t.parts){const e=this.enc(m);info.push([k,[[1,off],[2,e.length]]]);off+=e.length;body.push(...e)}
  const root=this.enc([[1,[[1,off],[2,t.imgs.length]]],...info]);
  const len=40+root.length+off+4*t.imgs.length+t.imgs.reduce((s,i)=>s+i.length,0),d=new Uint8Array(len),v=new DataView(d.buffer);
  d.set(t.head);v.setUint32(36,root.length,true);d.set(root,40);d.set(body,40+root.length);
  let p=40+root.length+off,q=p+4*t.imgs.length,r=0;
  for(const i of t.imgs){v.setUint32(p,r,true);p+=4;d.set(i,q+r);r+=i.length}
  return d;
 },
 image(b){
  const u=o=>b[o]|b[o+1]<<8,w=u(4),h=u(6),row=u(8),bpp=u(10),n=u(12),tr=u(14),p=new Uint8ClampedArray(w*h*4),s=16+4*n;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=(y*w+x)*4,a=s+y*row;
   if(n){const i=b[a+(x*bpp>>3)]>>(8-bpp-x*bpp%8)&((1<<bpp)-1),c=16+4*i;p.set([b[c],b[c+1],b[c+2],tr&&!i?0:255],o)}
   else if(bpp===32){const c=a+4*x;p.set([b[c],b[c+1],b[c+2],255-b[c+3]],o)}
   else{const c=u(a+2*x);p.set([(c&31)*255/31,(c>>5&63)*255/63,(c>>11)*255/31,255],o)}}
  return{w,h,p};
 },
 pack({w,h,p},alpha){
  const bpp=alpha?32:16,row=w*bpp/8,b=new Uint8Array(16+row*h);
  b.set([66,77,alpha?16:8,0,w&255,w>>8,h&255,h>>8,row&255,row>>8,bpp,0,0,0,0,0]);
  for(let i=0;i<w*h;i++){const[r,g,bl,a]=p.slice(i*4,i*4+4);
   if(alpha)b.set([r,g,bl,255-a],16+i*4);else{const c=r>>3|(g>>2)<<5|(bl>>3)<<11;b.set([c&255,c>>8],16+i*2)}}
  return b;
 },
 // Cada capa es un elemento movible: hora, fecha, pasos, iconos…
 layers(t){
  const names={'3.1':'Horas','3.2':'Minutos','3.3':'Segundos','4.1':'Pasos','4.2':'Pulso','4.3':'Distancia','4.4':'Calorías','5.1':'Fecha','5.2':'Día de la semana','5.3':'AM / PM','8.1':'Bluetooth','8.2':'Alarma','8.3':'Candado','8.4':'Batería'};
  return t.parts.filter(([k])=>[3,4,5,8].includes(k)).flatMap(([k,m])=>m.filter(e=>Array.isArray(e[1])).map(([f,v])=>({id:k+'.'+f,name:names[k+'.'+f]||'Adorno '+k+'.'+f,node:v,part:k})));
 },
 leaves(m,parent,out=[]){
  const g=k=>m.find(e=>e[0]===k&&!Array.isArray(e[1]))?.[1];
  if(g(1)!==undefined&&g(2)!==undefined)out.push({m,g,parent});
  for(const e of m)if(Array.isArray(e[1]))this.leaves(e[1],m,out);
  return out;
 },
 move(layer,dx,dy){for(const{m,g}of this.leaves(layer.node))for(const e of m){
  const box=g(7)!==undefined;
  if(e[0]===1||(box&&e[0]===3))e[1]=BigInt.asIntN(64,e[1])+BigInt(dx);
  if(e[0]===2||(box&&e[0]===4))e[1]=BigInt.asIntN(64,e[1])+BigInt(dy);
 }},
 // Imágenes que usa una capa y dónde se dibujan con una hora de ejemplo (10:09)
 sprites(t,l){
  const out=[],sample={'3.1':[1,0],'3.2':[0,9],'3.3':[3,6]}[l.id];let d=0;
  for(const{g,parent}of this.leaves(l.node)){
   const x=Number(BigInt.asIntN(64,g(1))),y=Number(BigInt.asIntN(64,g(2)));
   let first,n=1,show=0;
   if(g(7)!==undefined){first=Number(g(7));n=Number(g(8));show=n>2?2:0}
   else if(l.part===3||(g(4)!==undefined&&l.part!==8&&g(5)===undefined)){first=Number(g(3));n=Number(g(4));show=sample?sample[d++%2]:Math.min(1,n-1)}
   else{const r=parent?.find(e=>(e[0]===2||e[0]===3)&&!Array.isArray(e[1]));if(!r)continue;first=Number(r[1])}
   if(first+n<=t.imgs.length)out.push({x,y,first,n,show});
  }
  return out;
 },
 blank(){
  const img=(w,h,f)=>{const p=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++)p.set(f(i%w,i/w|0),i*4);return{w,h,p}};
  const seg=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abfgcd'];
  const digit=(w,h,s,n)=>img(w,h,(x,y)=>{const m=h>>1,up=y<m,on={a:y<s,d:y>=h-s,g:Math.abs(y-m)<s/2,f:x<s&&up,b:x>=w-s&&up,e:x<s&&!up,c:x>=w-s&&!up};return[255,255,255,[...seg[n]].some(k=>on[k])?255:0]});
  const imgs=[this.pack(img(120,240,()=>[0,0,0,255]))];
  for(let n=0;n<10;n++)imgs.push(this.pack(digit(40,68,8,n),true));
  for(let n=0;n<10;n++)imgs.push(this.pack(digit(14,24,3,n),true));
  const F=(...a)=>a.map((v,i)=>[i+1,Array.isArray(v)?v:BigInt(v)]),two=(x,y)=>F(F(x,y,1,10),F(x+46,y,1,10));
  return{head:Uint8Array.from([72,77,68,73,65,76,0,255,255,255,255,255,255,255,255,255,255,36,0,208,3,0,0,61,120,255,255,255,255,255,255,255,255,89,1,0]),
   parts:[[2,F(F(0,0,0))],[3,F(two(17,30),two(17,110))],[4,F(F(F(20,200,100,224,2,2,11,10)))]],imgs};
 }
};
if(typeof module!=='undefined')module.exports=Tema;
else(()=>{
 $('nav [data-v="sync"]').insertAdjacentHTML('beforebegin','<button data-v="temas"><svg viewBox="0 0 24 24"><path d="M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3"/></svg>Temas</button>');
 $('#fs').insertAdjacentHTML('beforebegin',`<div data-p="temas" hidden><section><h2>Crea tu tema</h2>
 <p class="mute">1. Elige una plantilla. 2. Toca y arrastra. 3. Instala.</p><div id="tpl"></div>
 <label class="filebtn">Abrir otra esfera (.bin)<input type="file" id="topen" accept=".bin"></label>
 <canvas id="tc" width="120" height="240" style="display:block;margin:12px auto;width:240px;height:480px;image-rendering:pixelated;touch-action:none;border-radius:40px;background:#000"></canvas>
 <label>Elemento<select id="tl"></select></label>
 <label>Color<input type="color" id="tcol" value="#ffffff"></label><button id="tpaint">Pintar elemento</button>
 <label>Letra de los números<select id="tfont"><option value="sans-serif">Normal</option><option value="serif">Elegante</option><option value="monospace">Digital</option><option value="cursive">Manuscrita</option></select></label><button id="tnum">Cambiar letra</button>
 <label>Foto de fondo<input type="file" id="tbg" accept="image/*"></label><button id="tfill">Fondo de un color</button>
 <button id="tundo">Deshacer</button><button id="tkeep">Guardar borrador</button><button class="primary" id="tsend">Instalar en la pulsera</button></section></div>`);
 let t,layers,cache,sel,drag,history=[];
 const c=$('#tc'),x=c.getContext('2d');
 const bmp=i=>cache[i]??=(()=>{const{w,h,p}=Tema.image(t.imgs[i]),o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').putImageData(new ImageData(p,w,h),0,0);return o})();
 function draw(){
  x.clearRect(0,0,120,240);x.drawImage(bmp(0),0,0);
  for(const l of layers){let b;
   for(const s of Tema.sprites(t,l)){const im=bmp(s.first+s.show);x.drawImage(im,s.x,s.y);
    b=b?[Math.min(b[0],s.x),Math.min(b[1],s.y),Math.max(b[2],s.x+im.width),Math.max(b[3],s.y+im.height)]:[s.x,s.y,s.x+im.width,s.y+im.height]}
   l.box=b;if(b&&l.id===sel){x.strokeStyle='#3b82f6';x.strokeRect(b[0]-.5,b[1]-.5,b[2]-b[0]+1,b[3]-b[1]+1)}}
 }
 function open(n,keep){
  t=n;cache=[];layers=Tema.layers(t);if(!keep){history=[];sel=layers[0]?.id}
  $('#tl').replaceChildren(...layers.map(l=>new Option(l.name,l.id)));$('#tl').value=sel;draw();
 }
 const snap=()=>{history.push(Tema.save(t));if(history.length>10)history.shift()};
 const layer=()=>layers.find(l=>l.id===sel);
 const used=()=>[...new Set(Tema.sprites(t,layer()).flatMap(s=>Array.from({length:s.n},(_,i)=>s.first+i)))];
 const change=f=>{if(!t)return;snap();f();cache=[];draw()};
 const rgb=()=>$('#tcol').value.match(/\w\w/g).map(h=>parseInt(h,16));
 $('#tpaint').onclick=()=>change(()=>{const col=rgb();for(const i of used()){const im=Tema.image(t.imgs[i]),alpha=t.imgs[i][10]!==16||t.imgs[i][12]>0;
  for(let j=0;j<im.p.length;j+=4){const l=Math.max(im.p[j],im.p[j+1],im.p[j+2])/255;for(let k=0;k<3;k++)im.p[j+k]=col[k]*l}
  t.imgs[i]=Tema.pack(im,alpha)}});
 $('#tnum').onclick=()=>{
  if(!t)return;const sets=Tema.sprites(t,layer()).filter(s=>s.n===10);
  if(!sets.length)return status('Ese elemento no tiene números.');
  change(()=>{for(const s of sets)for(let n=0;n<10;n++){const{w,h}=Tema.image(t.imgs[s.first+n]),o=document.createElement('canvas');o.width=w;o.height=h;const g=o.getContext('2d');
   g.font=`bold ${h}px ${$('#tfont').value}`;g.fillStyle=$('#tcol').value;g.textAlign='center';g.textBaseline='middle';g.fillText(n,w/2,h/2+1,w);
   t.imgs[s.first+n]=Tema.pack({w,h,p:g.getImageData(0,0,w,h).data},true)}});
 };
 const background=paint=>change(()=>{const o=document.createElement('canvas');o.width=120;o.height=240;const g=o.getContext('2d');paint(g);t.imgs[0]=Tema.pack({w:120,h:240,p:g.getImageData(0,0,120,240).data})});
 $('#tfill').onclick=()=>background(g=>{g.fillStyle=$('#tcol').value;g.fillRect(0,0,120,240)});
 $('#tbg').onchange=async e=>{const f=e.target.files[0];if(!f)return;const i=await createImageBitmap(f),k=Math.max(120/i.width,240/i.height);
  background(g=>g.drawImage(i,(120-i.width*k)/2,(240-i.height*k)/2,i.width*k,i.height*k));e.target.value=''};
 const at=e=>{const r=c.getBoundingClientRect();return[Math.round((e.clientX-r.left)*120/r.width),Math.round((e.clientY-r.top)*240/r.height)]};
 c.onpointerdown=e=>{if(!t)return;const[px,py]=at(e),l=[...layers].reverse().find(l=>l.box&&px>=l.box[0]-3&&px<=l.box[2]+3&&py>=l.box[1]-3&&py<=l.box[3]+3);
  if(!l)return;sel=l.id;$('#tl').value=sel;snap();drag=[px,py];c.setPointerCapture(e.pointerId);draw()};
 c.onpointermove=e=>{if(!drag)return;const[px,py]=at(e);Tema.move(layer(),px-drag[0],py-drag[1]);drag=[px,py];draw()};
 c.onpointerup=c.onpointercancel=()=>drag=null;
 $('#tl').onchange=e=>{sel=e.target.value;draw()};
 $('#tundo').onclick=()=>{if(history.length)open(Tema.load(history.pop()),true)};
 $('#tkeep').onclick=()=>{if(!t)return;try{const d=Tema.save(t);let s='';for(const b of d)s+=String.fromCharCode(b);put('borrador',btoa(s));status('Borrador guardado.')}catch{status('No hay espacio para guardar el borrador.')}};
 $('#tsend').onclick=()=>{if(!t)return;if($('#fs').disabled)return status('Conecta la pulsera para instalar.');status('Instalando tema…');run(()=>face(new Blob([Tema.save(t)])))};
 $('#topen').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=new Uint8Array(await f.arrayBuffer());if(String.fromCharCode(...d.slice(0,6))!=='HMDIAL')throw 0;open(Tema.load(d))}catch{status('No pude abrir esa esfera.')}e.target.value=''};
 const add=(name,get_)=>{const b=document.createElement('button');b.textContent=name;b.onclick=async()=>{try{open(await get_())}catch{status('No pude abrir esa plantilla.')}};$('#tpl').append(b)};
 add('En blanco',()=>Tema.blank());
 for(const[n,f]of[['SpaceX','spacex'],['Marte','marte'],['Minimal','minimal'],['Amarillo','amarillo'],['Clásico','clasico']])add(n,async()=>Tema.load(new Uint8Array(await(await fetch(`temas/${f}.bin`)).arrayBuffer())));
 add('Mi borrador',()=>{const s=get('borrador','');if(!s)throw 0;return Tema.load(Uint8Array.from(atob(s),a=>a.charCodeAt(0)))});
})();
