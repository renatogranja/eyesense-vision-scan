import React, { useRef, useState } from "react";
import { View, Button, Image } from "react-native";
import { Camera, CameraType } from "expo-camera";
import * as ImageManipulator from "expo-image-manipulator";
import api from "../src/api";

export default function Capture() {
  const [perm, requestPerm] = Camera.useCameraPermissions();
  const [photo, setPhoto] = useState<any>();
  const camRef = useRef<Camera>(null);

  if (!perm) return <View/>;
  if (!perm.granted) return <Button title="Permitir câmera" onPress={requestPerm}/> as any;

  const take = async () => {
    const p = await camRef.current!.takePictureAsync({ skipProcessing: true, quality: 0.6 });
    const img = await ImageManipulator.manipulateAsync(p.uri, [{ resize: { width: 1280 } }], { compress: 0.7 });
    setPhoto(img);
  };

  const upload = async () => {
    const { data } = await api.post("/captures", { visitId: "VISIT_ID", category: "Cervejas", imageUrl: photo.uri });
    console.log(data);
  };

  return (
    <View style={{ flex:1, padding: 12 }}>
      {!photo && <Camera style={{ flex: 1 }} type={CameraType.back} ref={camRef} />}
      {!!photo && <Image source={{ uri: photo.uri }} style={{ flex:1 }} />}
      <Button title={!photo? "Fotografar" : "Enviar"} onPress={!photo? take : upload} />
      {!!photo && <Button title="Refazer" onPress={() => setPhoto(null)} />}
    </View>
  );
}
