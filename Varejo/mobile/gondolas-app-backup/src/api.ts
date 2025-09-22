import axios from "axios";
const api = axios.create({ baseURL: "http://localhost:4000" });
export function setToken(t?: string) { if (t) api.defaults.headers.common.Authorization = `Bearer ${t}`; }
export default api;
