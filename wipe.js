// Borra todo lo que creó Vitaly. Se ejecuta al cerrar la app.
const {app,ipcMain,dialog,BrowserWindow}=require('electron');
const {spawn}=require('child_process'),path=require('path'),fs=require('fs');
ipcMain.handle('wipe',async e=>{
 if(!app.isPackaged)return 'Solo funciona en la app instalada.';
 const r=await dialog.showMessageBox(BrowserWindow.fromWebContents(e.sender),{type:'warning',buttons:['Cancelar','Borrar todo'],cancelId:0,defaultId:0,message:'¿Desinstalar Vitaly y borrar todos sus datos?',detail:'No se puede deshacer.'});
 if(r.response!==1)return '';
 const detached={detached:true,stdio:'ignore'};
 if(process.platform==='win32'){
  const un=path.join(path.dirname(process.execPath),'Uninstall Vitaly.exe');
  if(!fs.existsSync(un))return 'No encontré el desinstalador.';
  spawn(un,['/currentuser','/S'],detached).unref();
 }else{
  const cfg=app.getPath('appData'),home=app.getPath('home');
  const dirs=[app.getPath('userData'),...['Vitaly','vitaly','pulso-band'].map(n=>path.join(cfg,n))];
  // Las rutas van como argumentos, nunca dentro del texto del script
  const script='sleep 2; app="$1"; home="$2"; shift 2; rm -rf -- "$@"; [ -n "$app" ] && rm -f -- "$app"; find "$home/.local/share/applications" "$home/.local/share/icons" "$home/.config/autostart" -iname "*vitaly*" -type f -delete 2>/dev/null';
  spawn('sh',['-c',script,'sh',process.env.APPIMAGE||'',home,...dirs],detached).unref();
 }
 app.quit();
 return '';
});
