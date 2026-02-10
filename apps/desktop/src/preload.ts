import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('ammodump', {
  apiUrl: process.env.API_URL || 'http://localhost:3001',
});
