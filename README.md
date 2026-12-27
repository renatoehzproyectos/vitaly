# Pulso Band (Mi Band 4)
- Web: Vercel o Chrome. App: push a `main` genera artifacts; un tag `v*` crea la release.
- Necesitas la clave de autenticación de tu pulsera (32 hex), obtenida tras vincularla en la app oficial. No desvincules la pulsera ahí después: la clave cambia.
- Desconecta la pulsera del teléfono (apaga su Bluetooth) antes de conectar aquí.
- Linux: música requiere `playerctl`; avisos requieren `dbus-monitor`.
- No incluido: firmware, llamadas reales, notificaciones de Windows.
- Protocolo basado en Gadgetbridge (AGPL-3.0).
