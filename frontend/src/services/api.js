import axios from 'axios';
import toast from 'react-hot-toast';

const BASE = 'http://localhost:8080/api';

const api = axios.create({ baseURL: BASE, timeout: 30000 });

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('accessToken');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.clear();
      window.location.href = '/login';
      return Promise.reject(err);
    }
    const msg = err.response?.data?.error || err.response?.data?.message || 'Something went wrong';
    toast.error(msg);
    return Promise.reject(err);
  }
);

export const authAPI = {
  login:         (data) => api.post('/auth/login', data),
  me:            ()     => api.get('/auth/me'),
  sendOtp:       (data) => api.post('/auth/send-otp', data),
  verifyOtp:     (data) => api.post('/auth/verify-otp', data),
  forgotPassword:(data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

export const storeAPI = {
  getAll:     ()           => api.get('/stores'),
  get:        (id)         => api.get(`/stores/${id}`),
  create:     (data)       => api.post('/stores', data),
  update:     (id, data)   => api.put(`/stores/${id}`, data),
  getUsers:   (id)         => api.get(`/stores/${id}/users`),
  createUser: (id, data)   => api.post(`/stores/${id}/users`, data),
};

export const productAPI = {
  getAll:       (storeId, params) => api.get(`/products/store/${storeId}`, { params }),
  get:          (id)              => api.get(`/products/${id}`),
  scan:         (code, storeId)   => api.get(`/products/scan/${code}`, { params: { storeId } }),
  create:       (data)            => api.post('/products', data),
  update:       (id, data)        => api.put(`/products/${id}`, data),
  regenerateQR: (id)              => api.post(`/products/${id}/regenerate-qr`),
  lowStock:     (storeId)         => api.get(`/products/store/${storeId}/low-stock`),
  expiring:     (storeId, days)   => api.get(`/products/store/${storeId}/expiring`, { params: { days } }),
};

export const billingAPI = {
  create:         (data)  => api.post('/billing/create', data),
  getAll:         (storeId, params) => api.get(`/billing/store/${storeId}`, { params }),
  get:            (id)    => api.get(`/billing/${id}`),
  getByInvoice:   (inv)   => api.get(`/billing/invoice/${inv}`),
  sendReceipt:    (id, data) => api.post(`/billing/${id}/send-receipt`, data),
  validateCoupon: (data)  => api.post('/billing/validate-coupon', data),
  dashboard:      (storeId) => api.get(`/billing/store/${storeId}/dashboard`),
};

export const customerAPI = {
  getAll:   (storeId, params) => api.get(`/customers/store/${storeId}`, { params }),
  getByPhone: (phone)         => api.get(`/customers/phone/${phone}`),
  save:     (data)            => api.post('/customers', data),
  getBills: (id)              => api.get(`/customers/${id}/bills`),
  getStats: (storeId)         => api.get(`/customers/store/${storeId}/stats`),
};

export const supplierAPI = {
  getAll:  (storeId)      => api.get(`/suppliers/store/${storeId}`),
  create:  (data)         => api.post('/suppliers', data),
  update:  (id, data)     => api.put(`/suppliers/${id}`, data),
};

export const inventoryAPI = {
  getAll:  (storeId, params) => api.get(`/inventory/store/${storeId}`, { params }),
  adjust:  (data)            => api.post('/inventory/adjust', data),
};

export const analyticsAPI = {
  summary:    (storeId, days) => api.get(`/analytics/store/${storeId}/summary`, { params: { days } }),
  salesTrend: (storeId, days) => api.get(`/analytics/store/${storeId}/sales-trend`, { params: { days } }),
};

export default api;
