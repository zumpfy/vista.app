const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('vista', {
  setWallpaper: (dataUrl) => ipcRenderer.invoke('set-wallpaper', dataUrl)
});
