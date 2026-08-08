const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');
function createWindow () {
  const win = new BrowserWindow({
    width: 1320, height: 860, minWidth: 960, minHeight: 640,
    backgroundColor: '#eaf4ff',
    icon: path.join(__dirname, 'icon.ico'),
    title: 'Vista.app',
    webPreferences: { preload: path.join(__dirname, 'preload.js') }
  });
  win.setMenuBarVisibility(false);
  win.loadFile('index.html');
}
app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
ipcMain.handle('set-wallpaper', async (_e, dataUrl) => {
  try {
    const b64 = String(dataUrl).replace(/^data:image\/png;base64,/, '');
    const file = path.join(app.getPath('pictures'), 'Vista-Wallpaper.png');
    fs.writeFileSync(file, Buffer.from(b64, 'base64'));
    return await apply(file);
  } catch (err) { return { ok: false, err: err.message }; }
});
function apply (file) {
  return new Promise((res) => {
    const p = process.platform;
    if (p === 'win32') {
      const ps = "Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class W{[DllImport(\"user32.dll\",CharSet=CharSet.Unicode)]public static extern int SystemParametersInfo(int a,int b,string c,int d);}';[void][W]::SystemParametersInfo(20,0,'" + file + "',3)";
      execFile('powershell', ['-NoProfile','-ExecutionPolicy','Bypass','-Command', ps], (err) => res({ ok: !err, file, err: err && err.message }));
    } else if (p === 'darwin') {
      execFile('osascript', ['-e', 'tell application "System Events" to set picture of every desktop to "' + file + '"'], (err) => res({ ok: !err, file, err: err && err.message }));
    } else {
      const uri = 'file://' + file;
      execFile('gsettings', ['set','org.gnome.desktop.background','picture-uri', uri], (err) => {
        execFile('gsettings', ['set','org.gnome.desktop.background','picture-uri-dark', uri], () => {});
        res({ ok: !err, file, err: err && err.message });
      });
    }
  });
}
