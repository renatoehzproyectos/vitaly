!macro customUnInstall
  ${ifNot} ${isUpdated}
    SetShellVarContext current
    RMDir /r "$APPDATA\Vitaly"
    RMDir /r "$APPDATA\vitaly"
    RMDir /r "$APPDATA\pulso-band"
  ${endIf}
!macroend
