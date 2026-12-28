// Creador de temas: abre, edita y guarda esferas .bin de Mi Band 4
const Theme=(()=>{
 const u16=(b,i)=>b[i]|b[i+1]<<8,u32=(b,i)=>(u16(b,i)|u16(b,i+2)<<16)>>>0;
 const le=(n,l)=>Array.from({length:l},(_,i)=>n>>>8*i&255);
 function rv(b,i){let v=0n,s=0n,x;do{x=b[i++];v|=BigInt(x&127)<<s;s+=7n}while(x&128);return[Number(BigInt.asIntN(64,v)),i]}
 function wv(n){let v=BigInt.asUintN(64,BigInt(n)),o=[];do{let x=Number(v&127n);v>>=7n;o.push(v?x|128:x)}while(v);return o}
 function tree(b){let i=0,r=[],k,v,n;while(i<b.length){[k,i]=rv(b,i);if((k&7)===2){[n,i]=rv(b,i);v=tree(b.slice(i,i+n));i+=n}else if((k&7)===0)[v,i]=rv(b,i);else throw Error('Archivo no compatible');r.push([k>>3,v])}return r}
 const pack=t=>t.flatMap(([k,v])=>{if(typeof v==='number')return[...wv(k<<3),...wv(v)];const s=pack(v);return[...wv(k<<3|2),...wv(s.length),...s]});
 function parse(b){
  if(String.fromCharCode(...b.slice(0,6))!=='HMDIAL')throw Error('No es una esfera HMDIAL');
  const L=u32(b,36),main=tree(b.slice(40,40+L)),info=Object.fromEntries(main[0][1]),base=40+L,tb=base+info[1],n=info[2],d=tb+4*n;
  const params=main.slice(1).map(([k,v])=>{const p=Object.fromEntries(v);return[k,tree(b.slice(base+p[1],base+p[1]+p[2]))]});
  const imgs=Array.from({length:n},(_,i)=>b.slice(d+u32(b,tb+4*i),i+1<n?d+u32(b,tb+4*i+4):b.length));
  return{head:b.slice(0,36),params,imgs};
 }
 function build(t){
  let off=0;const blobs=t.params.map(([k,v])=>[k,pack(v)]);
  const entries=blobs.map(([k,s])=>{const e=[k,[[1,off],[2,s.length]]];off+=s.length;return e});
  const main=pack([[1,[[1,off],[2,t.imgs.length]]],...entries]);let o=0;
  const table=t.imgs.flatMap(i=>{const r=le(o,4);o+=i.length;return r});
  const parts=[t.head,le(main.length,4),main,...blobs.map(x=>x[1]),table,...t.imgs];
  const out=new Uint8Array(parts.reduce((a,p)=>a+p.length,0));let at=0;for(const p of parts){out.set(p,at);at+=p.length}return out;
 }
 function decode(b){
  const w=u16(b,4),h=u16(b,6),stride=u16(b,8),bpp=u16(b,10),nc=u16(b,12),tr=u16(b,14),px=new ImageData(w,h),start=16+nc*4;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const r=start+y*stride;let c;
   if(nc){const bit=x*bpp,i=b[r+(bit>>3)]>>(8-bpp-(bit&7))&((1<<bpp)-1),p=16+i*4;c=[b[p],b[p+1],b[p+2],tr&&i===0?0:255]}
   else if(bpp===16){const v=u16(b,r+x*2);c=[(v>>11)*255/31,(v>>5&63)*255/63,(v&31)*255/31,255]}
   else if(bpp===24)c=[b[r+x*3],b[r+x*3+1],b[r+x*3+2],255];
   else c=[b[r+x*4],b[r+x*4+1],b[r+x*4+2],255-b[r+x*4+3]];
   px.data.set(c,(y*w+x)*4);
  }
  return px;
 }
 // Imágenes nuevas: 32 bits si hay transparencia, 16 bits si es opaca
 function encode(px){
  const{width:w,height:h,data:d}=px;let alpha=false;for(let i=3;i<d.length;i+=4)if(d[i]<255)alpha=true;
  const n=alpha?4:2,out=[66,77,...le(alpha?16:8,2),...le(w,2),...le(h,2),...le(w*n,2),...le(n*8,2),0,0,0,0];
  for(let i=0;i<d.length;i+=4){
   if(alpha)out.push(d[i],d[i+1],d[i+2],255-d[i+3]);
   else{const v=(d[i]>>3)<<11|(d[i+1]>>2)<<5|d[i+2]>>3;out.push(v&255,v>>8)}
  }
  return new Uint8Array(out);
 }
 return{parse,build,decode,encode};
})();
