const {ipcMain,app}=require('electron');
const {WebSocketServer}=require('ws'),QR=require('qrcode'),crypto=require('crypto'),os=require('os'),path=require('path');
const {DatabaseSync}=require('node:sqlite');
module.exports=win=>{
 const db=new DatabaseSync(path.join(app.getPath('userData'),'vitaly.db'));
 db.exec('CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY,ts INTEGER,type TEXT,value TEXT)');
 const ins=db.prepare('INSERT OR IGNORE INTO records VALUES(?,?,?,?)');
 const save=l=>l.forEach(r=>ins.run(String(r.id),Number(r.ts),String(r.type),JSON.stringify(r.value)));
 const all=()=>db.prepare('SELECT * FROM records ORDER BY ts DESC LIMIT 20000').all().reverse().map(r=>({...r,value:JSON.parse(r.value)}));
 let server,key;const peers=new Set();
 const send=(s,l)=>{const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv);
  s.send(JSON.stringify({iv:iv.toString('base64'),data:Buffer.concat([c.update(JSON.stringify(l)),c.final(),c.getAuthTag()]).toString('base64')}))};
 ipcMain.on('save',(e,l)=>save(l));
 ipcMain.on('broadcast',(e,l)=>peers.forEach(s=>send(s,l)));
 ipcMain.handle('pair',(e,b)=>{
  key??=crypto.randomBytes(32);
  server??=new WebSocketServer({port:47800,maxPayload:8e6}).on('connection',s=>{
   s.on('message',m=>{try{
    const j=JSON.parse(m),b=Buffer.from(j.data,'base64'),d=crypto.createDecipheriv('aes-256-gcm',key,Buffer.from(j.iv,'base64'));
    d.setAuthTag(b.subarray(-16));
    const list=JSON.parse(Buffer.concat([d.update(b.subarray(0,-16)),d.final()]));
    save(list.filter(r=>r.type!=='bandkey'));win.webContents.send('remote',list);
    if(!peers.has(s)){peers.add(s);send(s,all())}
   }catch{s.close()}});
   s.on('close',()=>peers.delete(s));
  });
  const ip=Object.values(os.networkInterfaces()).flat().find(i=>i.family==='IPv4'&&!i.internal)?.address;
  return QR.toDataURL(JSON.stringify({u:`ws://${ip}:47800`,k:key.toString('base64'),b}),{width:280});
 });
};
