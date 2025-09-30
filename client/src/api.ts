import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';

const api = axios.create();

api.interceptors.request.use((cfg: InternalAxiosRequestConfig) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (token) {
    // Ensure cfg.headers is an AxiosHeaders instance
    if (!cfg.headers) {
      cfg.headers = new AxiosHeaders();
    } else if (!(cfg.headers instanceof AxiosHeaders)) {
      // wrap existing plain object (Axios sometimes gives a plain record here)
      cfg.headers = new AxiosHeaders(cfg.headers);
    }
    cfg.headers.set('Authorization', `Bearer ${token}`);
  }
  return cfg;
});

export default api;
