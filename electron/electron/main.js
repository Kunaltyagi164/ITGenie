const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

// Keep references to prevent garbage collection
let mainWindow = null;
let tray = null;
let backendProcess = null;

// Configuration
const isDev = process.env.NODE_ENV === 'development';
const BACKEND_PORT = 8001;
const FRONTEND_PORT = isDev ? 3000 : 8001;

// Get the correct path for resources
function getResourcePath(relativePath) {
    if (isDev) {
        return path.join(__dirname, '..', relativePath);
    }
    return path.join(process.resourcesPath, relativePath);
}

// Start the Python backend
async function startBackend() {
    return new Promise((resolve, reject) => {
        const backendPath = getResourcePath('backend');
        const pythonPath = process.platform === 'win32' ? 'python' : 'python3';
        
        // Check if backend exists
        if (!fs.existsSync(backendPath)) {
            console.log('Backend not bundled, running in development mode');
            resolve(true);
            return;
        }

        console.log(`Starting backend from: ${backendPath}`);

        // Set environment variables
        const env = {
            ...process.env,
            PYTHONUNBUFFERED: '1'
        };

        backendProcess = spawn(pythonPath, ['-m', 'uvicorn', 'server:app', '--host', '0.0.0.0', '--port', BACKEND_PORT.toString()], {
            cwd: backendPath,
            env: env,
            stdio: 'pipe'
        });

        backendProcess.stdout.on('data', (data) => {
            console.log(`Backend: ${data}`);
            if (data.toString().includes('Uvicorn running')) {
                resolve(true);
            }
        });

        backendProcess.stderr.on('data', (data) => {
            console.error(`Backend Error: ${data}`);
        });

        backendProcess.on('error', (error) => {
            console.error('Failed to start backend:', error);
            reject(error);
        });

        backendProcess.on('close', (code) => {
            console.log(`Backend process exited with code ${code}`);
            backendProcess = null;
        });

        // Timeout after 30 seconds
        setTimeout(() => resolve(true), 30000);
    });
}

// Stop the backend
function stopBackend() {
    if (backendProcess) {
        console.log('Stopping backend...');
        if (process.platform === 'win32') {
            spawn('taskkill', ['/pid', backendProcess.pid.toString(), '/f', '/t']);
        } else {
            backendProcess.kill('SIGTERM');
        }
        backendProcess = null;
    }
}

// Create the main window
function createWindow() {
    // Create a custom icon
    const iconPath = path.join(__dirname, 'resources', process.platform === 'win32' ? 'icon.ico' : 'icon.png');
    
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 800,
        minHeight: 600,
        icon: fs.existsSync(iconPath) ? iconPath : undefined,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        titleBarStyle: 'default',
        backgroundColor: '#0f172a',
        show: false
    });

    // Load the app
    const startUrl = isDev 
        ? `http://localhost:${FRONTEND_PORT}`
        : `file://${path.join(__dirname, '../build/index.html')}`;
    
    console.log(`Loading: ${startUrl}`);
    mainWindow.loadURL(startUrl);

    // Show window when ready
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
        if (isDev) {
            mainWindow.webContents.openDevTools();
        }
    });

    // Handle window close
    mainWindow.on('close', (event) => {
        if (process.platform === 'darwin') {
            event.preventDefault();
            mainWindow.hide();
        }
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

// Create system tray
function createTray() {
    const iconPath = path.join(__dirname, 'resources', 'tray-icon.png');
    
    if (fs.existsSync(iconPath)) {
        const icon = nativeImage.createFromPath(iconPath);
        tray = new Tray(icon.resize({ width: 16, height: 16 }));
    } else {
        // Create a simple colored square as fallback
        tray = new Tray(nativeImage.createEmpty());
    }

    const contextMenu = Menu.buildFromTemplate([
        {
            label: 'Open ITGenie',
            click: () => {
                if (mainWindow) {
                    mainWindow.show();
                } else {
                    createWindow();
                }
            }
        },
        { type: 'separator' },
        {
            label: 'System Status',
            click: () => {
                if (mainWindow) {
                    mainWindow.webContents.send('show-system-status');
                }
            }
        },
        {
            label: 'Create Ticket',
            click: () => {
                if (mainWindow) {
                    mainWindow.webContents.send('create-ticket');
                }
            }
        },
        { type: 'separator' },
        {
            label: 'Quit',
            click: () => {
                app.quit();
            }
        }
    ]);

    tray.setToolTip('ITGenie - IT Support Assistant');
    tray.setContextMenu(contextMenu);

    tray.on('double-click', () => {
        if (mainWindow) {
            mainWindow.show();
        }
    });
}

// App ready
app.whenReady().then(async () => {
    console.log('ITGenie Desktop starting...');
    
    // Start backend first (if bundled)
    try {
        await startBackend();
    } catch (error) {
        console.error('Backend start failed:', error);
    }

    createWindow();
    createTray();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        } else if (mainWindow) {
            mainWindow.show();
        }
    });
});

// Quit when all windows are closed (except on macOS)
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// Cleanup on quit
app.on('before-quit', () => {
    stopBackend();
});

app.on('quit', () => {
    stopBackend();
});

// IPC handlers for system information
ipcMain.handle('get-system-info', async () => {
    const os = require('os');
    return {
        platform: process.platform,
        arch: process.arch,
        hostname: os.hostname(),
        cpus: os.cpus().length,
        totalMemory: os.totalmem(),
        freeMemory: os.freemem(),
        uptime: os.uptime()
    };
});

ipcMain.handle('get-app-version', () => {
    return app.getVersion();
});
