// Nemesis — a app: uma janela com o motor do Chrome que abre o jogo do site.
// Assim corre igual em todos os computadores, usa sempre a placa gráfica e cada atualização do site chega sozinha.
const { app, BrowserWindow, shell, Menu } = require('electron');
const path = require('path');
const GAME = 'https://nemesis.yuzzidesigns.workers.dev/';

// usar a placa gráfica mesmo quando o Chrome a põe de parte, e a mais forte nos portáteis com duas
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('force_high_performance_gpu');
// o jogo nunca pára por estar noutra janela (o coop continua a correr)
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');

let win = null;
function create() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 960, minHeight: 600, backgroundColor: '#0b0d14', title: 'Nemesis',
    icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true, show: false,
    webPreferences: { backgroundThrottling: false, contextIsolation: true, sandbox: true },
  });
  win.once('ready-to-show', () => { win.show(); });
  win.loadURL(GAME);
  // sem internet: página com "tentar outra vez"
  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => { if (isMain && code !== -3) win.loadFile(path.join(__dirname, 'offline.html')); });
  // ligações para fora do jogo abrem no browser
  win.webContents.setWindowOpenHandler(({ url }) => { if (!url.startsWith(GAME)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(GAME) && !url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); } });
  // F11 = ecrã inteiro (no Mac também Ctrl+Cmd+F)
  win.webContents.on('before-input-event', (e, input) => { if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
}

const isMac = process.platform === 'darwin';
Menu.setApplicationMenu(isMac ? Menu.buildFromTemplate([
  { label: 'Nemesis', submenu: [{ role: 'about', label: 'Sobre o Nemesis' }, { type: 'separator' }, { role: 'hide', label: 'Esconder' }, { type: 'separator' }, { role: 'quit', label: 'Sair do Nemesis' }] },
  { label: 'Editar', submenu: [{ role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Colar' }, { role: 'selectAll', label: 'Selecionar tudo' }] },
  { label: 'Ver', submenu: [{ role: 'reload', label: 'Recarregar' }, { role: 'togglefullscreen', label: 'Ecrã inteiro' }] },
]) : null);

app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());
app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) create(); });
