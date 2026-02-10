import axios from 'axios';

const apiUrl = (window as Window & { ammodump?: { apiUrl?: string } }).ammodump?.apiUrl || 'http://localhost:3001';

export const api = axios.create({
  baseURL: apiUrl,
});
