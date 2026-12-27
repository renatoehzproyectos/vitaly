// En Android: imita Web Bluetooth sobre el plugin nativo
if(window.Capacitor?.isNativePlatform?.()){
 const {BleClient:ble}=capacitorCommunityBluetoothLe;
 const full=u=>typeof u==='number'?`0000${u.toString(16).padStart(4,'0')}-0000-1000-8000-00805f9b34fb`:u;
 Object.defineProperty(navigator,'bluetooth',{value:{async requestDevice(o){
  await ble.initialize();
  let id;try{id=JSON.parse(localStorage.getItem('devid'))}catch{}
  const known=id?(await ble.getDevices([id]))[0]:null;
  const d=known||await ble.requestDevice({namePrefix:'Mi Smart Band 4',optionalServices:o.optionalServices.map(full)});
  const dev={gatt:{disconnect:()=>ble.disconnect(d.deviceId),async connect(){
   try{await ble.connect(d.deviceId,()=>dev.ongattserverdisconnected?.())}catch(e){localStorage.removeItem('devid');throw e}
   localStorage.setItem('devid',JSON.stringify(d.deviceId));
   let props;
   return{getPrimaryService:async s=>({getCharacteristic:async c=>{
    const a=[d.deviceId,full(s),full(c)],t=new EventTarget();let on=false;
    t.startNotifications=async()=>{if(on)return;await ble.startNotifications(...a,v=>{t.value=v;t.dispatchEvent(new Event('characteristicvaluechanged'))});on=true};
    t.readValue=()=>ble.read(...a);
    // Como Web Bluetooth: usa el tipo de escritura que admita la característica
    t.writeValue=async u=>{
     props??=ble.getServices(d.deviceId);
     const p=(await props).find(x=>x.uuid.toLowerCase()===a[1])?.characteristics.find(x=>x.uuid.toLowerCase()===a[2])?.properties;
     const w=p&&!p.write&&p.writeWithoutResponse?ble.writeWithoutResponse:ble.write;
     await w.call(ble,...a,new DataView(u.buffer,u.byteOffset,u.byteLength));
    };
    t.writeValueWithoutResponse=u=>ble.writeWithoutResponse(...a,new DataView(u.buffer,u.byteOffset,u.byteLength));
    return t}})};
  }}};
  return dev;
 }}});
}
