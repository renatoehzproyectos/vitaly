const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('pc',{media:k=>ipcRenderer.send('media',k),title:()=>ipcRenderer.invoke('title'),pair:()=>ipcRenderer.invoke('pair'),save:l=>ipcRenderer.send('save',l),broadcast:l=>ipcRenderer.send('broadcast',l),onRemote:f=>ipcRenderer.on('remote',(e,l)=>f(l)),onNotice:f=>ipcRenderer.on('notice',(e,t)=>f(t))});
contextBridge.exposeInMainWorld('pcSync',1);
