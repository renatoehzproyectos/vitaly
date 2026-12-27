const {app,BrowserWindow}=require('electron');
if(process.platform==='linux')app.commandLine.appendSwitch('enable-experimental-web-platform-features');
app.whenReady().then(()=>{
 const w=new BrowserWindow({width:1100,height:760,backgroundColor:'#18181b',autoHideMenuBar:true,webPreferences:{preload:__dirname+'/preload.js',backgroundThrottling:false}});
 require('./pc')(w);require('./sync')(w);require('./zepp-main');require('./wipe');
 let done,timer;
 w.webContents.on('select-bluetooth-device',(e,list,cb)=>{
  e.preventDefault();done=cb;w.webContents.send('bt-seen',list.length);
  timer??=setTimeout(()=>{done('');timer=null},60000);
  const band=list.find(d=>/Mi (Smart )?Band 4/.test(d.deviceName))||list[0];
  if(band){clearTimeout(timer);timer=null;cb(band.deviceId)}
 });
 w.loadFile('app/index.html');
});
app.on('window-all-closed',()=>app.quit());
