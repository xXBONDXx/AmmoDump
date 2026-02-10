/// <reference types="vite/client" />

declare global {
  interface Window {
    ammodump?: { apiUrl?: string };
  }
}

export {};
