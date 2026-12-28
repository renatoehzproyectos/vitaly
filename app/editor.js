(()=>{
 const names={2:'Fondo',3:'Hora',4:'Actividad',5:'Fecha',6:'Clima',7:'Progreso',8:'Estado'};
 const cv=$('#tcanvas'),cx=cv.getContext('2d'),sel=$('#tel');
 let t,parts=[],boxes=[],drag;
 const obj=n=>Object.fromEntries(n);
 // Hojas del árbol: imágenes {x,y,índice} o cajas de números {izq,arr,der,aba,...,índice,cantidad}
 function leaves(n,path=[],out=[]){
  const o=obj(n),nums=n.every(e=>typeof e[1]==='number');
  if(nums&&1 in o&&2 in o&&3 in o){if(8 in o)out.push({n,box:true,img:o[7],count:o[8],path});else if(o[3]<t.imgs.length)out.push({n,img:o[3],count:o[4]||1,path})}
  else n.forEach(([k,v])=>{if(typeof v!=='number')leaves(v,[...path,k],out)});
  return out;
 }
 const bmp=i=>{const c=document.createElement('canvas'),p=Theme.decode(t.imgs[i]);c.width=p.width;c.height=p.height;c.getContext('2d').putImageData(p,0,0);return c};
 function draw(){
  cx.fillStyle='#000';cx.fillRect(0,0,120,240);boxes=[];
  parts.forEach((p,pi)=>p.leaves.forEach((l,li)=>{
   if(p.id!==2&&l.img===0)return; // referencia vacía al fondo: no se dibuja
   const o=obj(l.n),digit=l.count>=10?[1,0,0,9,2,8,3,6][(pi+li)%8]:0,im=bmp(Math.min(l.img+digit,t.imgs.length-1));
   let x=o[1],y=o[2];
   if(l.box){x=o[1]+Math.max(0,(o[3]-o[1]-im.width)/2);y=o[2]}
   cx.drawImage(im,x,y);boxes.push({pi,x,y,w:im.width,h:im.height});
   if(pi===+sel.value&&p.id!==2){cx.strokeStyle='#3b82f6';cx.strokeRect(x-.5,y-.5,im.width+1,im.height+1)}
  }));
 }
 function load(theme){
  t=theme;
  parts=t.params.flatMap(([id,n])=>(id===2?[[0,n]]:n).filter(e=>typeof e[1]!=='number').map(([k,v],i)=>({id,name:`${names[id]||'Elemento '+id} ${id===2?'':i+1}`,leaves:leaves(v)}))).filter(p=>p.leaves.length);
  sel.innerHTML=parts.map((p,i)=>`<option value="${i}">${p.name}</option>`).join('');
  $('#editor').hidden=false;draw();
 }
 function move(pi,dx,dy){parts[pi].leaves.forEach(l=>l.n.forEach(e=>{if(e[0]===1||(l.box&&e[0]===3))e[1]+=dx;if(e[0]===2||(l.box&&e[0]===4))e[1]+=dy}));draw()}
 const point=e=>{const r=cv.getBoundingClientRect();return[Math.round((e.clientX-r.left)*120/r.width),Math.round((e.clientY-r.top)*240/r.height)]};
 cv.onpointerdown=e=>{const[x,y]=point(e),h=[...boxes].reverse().find(b=>parts[b.pi].id!==2&&x>=b.x&&y>=b.y&&x<b.x+b.w&&y<b.y+b.h);if(!h)return;sel.value=h.pi;drag=[x,y];cv.setPointerCapture(e.pointerId);draw()};
 cv.onpointermove=e=>{if(!drag)return;const[x,y]=point(e);move(+sel.value,x-drag[0],y-drag[1]);drag=[x,y]};
 cv.onpointerup=cv.onpointercancel=()=>drag=null;
 sel.onchange=draw;
 // Imágenes de la parte elegida
 const used=()=>[...new Set(parts[+sel.value].leaves.flatMap(l=>Array.from({length:l.count},(_,i)=>l.img+i)))].filter(i=>i<t.imgs.length);
 $('#tcolor').onchange=e=>{const rgb=e.target.value.match(/\w\w/g).map(h=>parseInt(h,16));used().forEach(i=>{const p=Theme.decode(t.imgs[i]);for(let j=0;j<p.data.length;j+=4)if(p.data[j+3]&&p.data[j]+p.data[j+1]+p.data[j+2]>60)p.data.set(rgb,j);t.imgs[i]=Theme.encode(p)});draw()};
 $('#tbg').onchange=async e=>{const f=e.target.files[0];if(!f)return;const im=await createImageBitmap(f),c=document.createElement('canvas');c.width=120;c.height=240;const s=Math.max(120/im.width,240/im.height);c.getContext('2d').drawImage(im,(120-im.width*s)/2,(240-im.height*s)/2,im.width*s,im.height*s);
  const bg=parts.find(p=>p.id===2);if(bg){t.imgs[bg.leaves[0].img]=Theme.encode(c.getContext('2d').getImageData(0,0,120,240));draw()}};
 // Plantillas propias de Vitaly
 function template(color,bg){
  const c=document.createElement('canvas'),g=c.getContext('2d');
  const img=(w,h,paint)=>{c.width=w;c.height=h;paint();return Theme.encode(g.getImageData(0,0,w,h))};
  const imgs=[img(120,240,()=>{g.fillStyle=bg;g.fillRect(0,0,120,240);g.fillStyle=color;g.fillRect(30,119,60,2)})];
  for(let d=0;d<10;d++)imgs.push(img(44,72,()=>{g.fillStyle=color;g.font='bold 68px system-ui';g.textAlign='center';g.fillText(d,22,62)}));
  const at=(x,y)=>[[1,x],[2,y],[3,1],[4,10]],pair=y=>[[1,at(14,y)],[2,at(62,y)]];
  const head=new Uint8Array(36).fill(255);head.set([72,77,68,73,65,76,0]);head.set([0x59,1,0,0],32);
  return{head,params:[[2,[[1,[[1,0],[2,0],[3,0]]]]],[3,[[1,pair(36)],[2,pair(132)]]]],imgs};
 }
 $('#tpl').onchange=e=>{const v=e.target.value;if(v)load(template(...v.split(',')))};
 $('#topen').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{load(Theme.parse(new Uint8Array(await f.arrayBuffer())))}catch(x){status('No pude abrir el tema: '+x.message)}e.target.value=''};
 $('#tsave').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([Theme.build(t)]));a.download='tema-vitaly.bin';a.click()};
 $('#tsave').hidden=!!window.Capacitor?.isNativePlatform?.();
 $('#tsend').onclick=()=>{if($('#fs').disabled)return status('Conecta la pulsera para instalar el tema.');run(()=>face(Theme.build(t)))};
})();
