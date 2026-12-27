const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('pc',{media:k=>ipcRenderer.send('media',k),title:()=>ipcRenderer.invoke('title'),onSeen:f=>ipcRenderer.on('bt-seen',(e,n)=>f(n)),wipe:()=>ipcRenderer.invoke('wipe'),zepp:q=>ipcRenderer.invoke('zepp',q),pair:b=>ipcRenderer.invoke('pair',b),save:l=>ipcRenderer.send('save',l),broadcast:l=>ipcRenderer.send('broadcast',l),onRemote:f=>ipcRenderer.on('remote',(e,l)=>f(l)),onNotice:f=>ipcRenderer.on('notice',(e,t)=>f(t))});
contextBridge.exposeInMainWorld('pcSync',1);
