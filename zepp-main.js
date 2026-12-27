const {ipcMain}=require('electron');
ipcMain.handle('zepp',async(e,q)=>{
 const u=new URL(q.url);
 if(u.protocol!=='https:'||!u.hostname.endsWith('.zepp.com'))throw Error('Destino no permitido');
 const r=await fetch(u,{method:q.method,headers:q.headers,redirect:'manual',body:q.body&&(q.binary?Buffer.from(q.body,'base64'):q.body),signal:AbortSignal.timeout(20000)});
 return{status:r.status,location:r.headers.get('location'),text:await r.text()};
});
