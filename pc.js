const {ipcMain}=require('electron');
const {execFile,spawn}=require('child_process');
const linux=process.platform==='linux';
const keys={play:0xB3,next:0xB0,prev:0xB1,up:0xAF,down:0xAE};
const cmds={play:['play-pause'],next:['next'],prev:['previous'],up:['volume','0.05+'],down:['volume','0.05-']};
module.exports=win=>{
 ipcMain.on('media',(e,k)=>{
  if(!Object.hasOwn(keys,k))return;
  if(linux)execFile('playerctl',cmds[k],()=>{});
  else execFile('powershell',['-NoProfile','-Command',`$t=Add-Type -PassThru -Name K -Namespace P -MemberDefinition '[DllImport("user32.dll")] public static extern void keybd_event(byte a,byte b,uint c,int d);';$t::keybd_event(${keys[k]},0,0,0);$t::keybd_event(${keys[k]},0,2,0)`],()=>{});
 });
 ipcMain.handle('title',()=>new Promise(ok=>linux?execFile('playerctl',['metadata','title'],(e,o)=>ok(e?'':o.trim())):ok('')));
 if(!linux)return;
 const m=spawn('dbus-monitor',["interface='org.freedesktop.Notifications',member='Notify'"]);
 m.on('error',()=>{});
 let s=null;
 require('readline').createInterface({input:m.stdout}).on('line',l=>{
  if(l.includes('member=Notify')){s=[];return}
  const x=s&&l.match(/^\s*string "(.*)/);
  if(!x)return;
  s.push(x[1].replace(/"$/,''));
  if(s.length===4){win.webContents.send('notice',s[2]||s[0]);s=null} // app, icono, título, texto
 });
 win.on('closed',()=>m.kill());
};
