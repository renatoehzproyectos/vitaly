p='android/app/src/main/AndroidManifest.xml';s=open(p).read()
x=''.join(f'<uses-permission android:name="android.permission.{n}"/>' for n in ['BLUETOOTH_SCAN','BLUETOOTH_CONNECT','ACCESS_FINE_LOCATION','ACCESS_COARSE_LOCATION','CAMERA'])
s=s.replace('<activity','<activity android:screenOrientation="sensorLandscape"',1)
open(p,'w').write(s.replace('<application',x+'<application android:usesCleartextTraffic="true"',1))
