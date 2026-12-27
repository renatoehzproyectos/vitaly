// En Android: imita Web Bluetooth sobre el plugin nativo
if(window.Capacitor?.isNativePlatform?.()){
 const {BleClient:ble}=capacitorCommunityBluetoothLe;
 const full=u=>typeof u==='number'?`0000${u.toString(16).padStart(4,'0')}-0000-1000-8000-00805f9b34fb`:u;
 Object.defineProperty(navigator,'bluetooth',{value:{async requestDevice(o){
  await ble.initialize();
  const d=await ble.requestDevice({namePrefix:'Mi Smart Band 4',optionalServices:o.optionalServices.map(full)});
  const dev={gatt:{disconnect:()=>ble.disconnect(d.deviceId),async connect(){
   await ble.connect(d.deviceId,()=>dev.ongattserverdisconnected?.());
   return{getPrimaryService:async s=>({getCharacteristic:async c=>{
    const a=[d.deviceId,full(s),full(c)],t=new EventTarget();let on=false;
    t.startNotifications=async()=>{if(on)return;await ble.startNotifications(...a,v=>{t.value=v;t.dispatchEvent(new Event('characteristicvaluechanged'))});on=true};
    t.readValue=()=>ble.read(...a);
    t.writeValue=u=>ble.write(...a,new DataView(u.buffer,u.byteOffset,u.byteLength));
    t.writeValueWithoutResponse=u=>ble.writeWithoutResponse(...a,new DataView(u.buffer,u.byteOffset,u.byteLength));
    return t}})};
  }}};
  return dev;
 }}});
}
