import { Stack } from "expo-router";
import { useEffect } from "react";
import { bootstrapAuth } from "../src/auth";

export default function RootLayout() {
  useEffect(() => { bootstrapAuth(); }, []);
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="visit" />
      <Stack.Screen name="capture" />
      <Stack.Screen name="review" />
    </Stack>
  );
}
