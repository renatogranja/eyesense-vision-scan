import React, { useState } from "react";
import { View, Text, Button } from "react-native";
import * as Location from "expo-location";
import api from "../src/api";

export default function Visit() {
  const [status, setStatus] = useState("");
  const [visit, setVisit] = useState<any>();

  const checkin = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return setStatus("Permissão negada");
    const loc = await Location.getCurrentPositionAsync({});
    const { data } = await api.post("/visits", { storeId: "STORE_ID", lat: loc.coords.latitude, lng: loc.coords.longitude });
    setVisit(data); setStatus("Check-in OK");
  };

  return (
    <View style={{ padding:16, gap:12 }}>
      <Text style={{ fontSize: 18 }}>Visita</Text>
      <Button title="Fazer check-in" onPress={checkin} />
      {!!status && <Text>{status}</Text>}
      {!!visit && <Text>Visita: {visit.id}</Text>}
    </View>
  );
}
