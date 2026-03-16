const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
    // System information
    getSystemInfo: () => ipcRenderer.invoke('get-system-info'),
    getAppVersion: () => ipcRenderer.invoke('get-app-version'),
    
    // Event listeners
    onShowSystemStatus: (callback) => {
        ipcRenderer.on('show-system-status', callback);
    },
    onCreateTicket: (callback) => {
        ipcRenderer.on('create-ticket', callback);
    },
    
    // Remove listeners
    removeAllListeners: (channel) => {
        ipcRenderer.removeAllListeners(channel);
    }
});

// Log when preload is ready
console.log('ITGenie preload script loaded');
