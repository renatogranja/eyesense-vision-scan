import AsyncStorage from "@react-native-async-storage/async-storage";
import api, { setToken } from "./api";

export async function login(email: string, password: string) {
  const { data } = await api.post("/auth/login", { email, password });
  await AsyncStorage.setItem("token", data.token);
  setToken(data.token);
  return data;
}
export async function bootstrapAuth() {
  const t = await AsyncStorage.getItem("token");
  if (t) setToken(t);
}
