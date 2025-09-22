import React, { useState } from "react";
import { View, Text, TextInput, Button } from "react-native";
import { login } from "../src/auth";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string|undefined>();

  const onLogin = async () => {
    try { await login(email, password); setMsg("OK"); } catch (e: any) { setMsg("Erro de login"); }
  };

  return (
    <View style={{ padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 24, fontWeight: "600" }}>Entrar</Text>
      <TextInput placeholder="email" value={email} onChangeText={setEmail} style={{ borderWidth:1, padding:8 }} />
      <TextInput placeholder="senha" secureTextEntry value={password} onChangeText={setPassword} style={{ borderWidth:1, padding:8 }} />
      <Button title="Entrar" onPress={onLogin} />
      {!!msg && <Text>{msg}</Text>}
    </View>
  );
}
