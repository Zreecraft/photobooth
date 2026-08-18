const API_BASE = "http://localhost:8000/api";

class ApiService {
  async request(path, options = {}) {
    const headers = { ...options.headers };
    if (options.body && !(options.body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(options.body);
    }

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Request gagal" }));
      throw new Error(err.detail || "Request gagal");
    }
    return res.json();
  }

  get(path) { return this.request(path, { method: "GET" }); }
  post(path, body) { return this.request(path, { method: "POST", body }); }
  put(path, body) { return this.request(path, { method: "PUT", body }); }
  del(path) { return this.request(path, { method: "DELETE" }); }

  async upload(path, file, fieldName = "file", extraFields = {}) {
    const form = new FormData();
    form.append(fieldName, file);
    Object.entries(extraFields).forEach(([k, v]) => form.append(k, v));
    return this.request(path, { method: "POST", body: form, headers: {} });
  }

  getUrl(path) {
    if (!path) return '';
    if (path.startsWith('data:') || path.startsWith('http')) return path;
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    if (cleanPath.startsWith('uploads/')) {
      return `http://localhost:8000/${cleanPath}`;
    }
    return `http://localhost:8000/uploads/${cleanPath}`;
  }
}

export const api = new ApiService();
