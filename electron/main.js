// electron/main.js
const { app, BrowserWindow } = require('electron');
const path = require('path');

const isDev = process.env.VITE_DEV === 'true';
const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

function createWindow() {
  const win = new BrowserWindow({
    width: 220,
    height: 420,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      sandbox: true
    }
  });

  if (isDev) {
    win.loadURL(devUrl);
  } else {
    // load built React app
    const indexHtml = path.join(__dirname, '..', 'client', 'dist', 'index.html');
    win.loadFile(indexHtml);
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  // quit on all OSes except macOS style behavior if you prefer
  app.quit();
});

app.on('second-instance', () => {
  // focus the existing window if user tries to run another instance
  const wins = BrowserWindow.getAllWindows();
  if (wins.length) {
    if (wins[0].isMinimized()) wins[0].restore();
    wins[0].focus();
  }
});
