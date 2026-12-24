#!/bin/bash
# Apre l'app su un iPhone, un iPhone pieghevole e un iPad simulati; la prova che sta dentro la copia di prova gioca da sola, qui si fotografa.
# Uso (su un Mac): bash strumenti/telefono/prova-ios.sh <cartella per le foto>
D=${1:-foto}; APP=com.rollburg.app; PACCO=ios/App/build/Build/Products/Debug-iphonesimulator/App.app; esito=0; mkdir -p "$D"
xcrun simctl list devices available > "$D/simulatori.txt"; grep -E 'iPhone|iPad|--' "$D/simulatori.txt" | head -40
prova() { # nome della cartella, modello cercato
  local cartella="$D/$1" udid; mkdir -p "$cartella"
  udid=$(xcrun simctl list devices available --json | jq -r --arg n "$2" '[.devices | to_entries | sort_by(.key)[] | select(.key | contains(".iOS-")) | .value[] | select(.name | test($n))] | last.udid // empty')
  [ -n "$udid" ] || { echo "== $1: qui non c'è un simulatore «$2»"; return 0; }
  xcrun simctl bootstatus "$udid" -b > /dev/null; xcrun simctl install "$udid" "$PACCO"
  for volta in 1 2; do
    local reg="$cartella/app-$volta.log" fatte=0 n nome; : > "$reg"
    xcrun simctl launch --console-pty --terminate-running-process "$udid" "$APP" > "$reg" 2>&1 &
    for _ in $(seq 1 300); do
      sleep 1; n=$(grep -c 'PROVA FOTO' "$reg" || true)
      if [ "$n" -gt "$fatte" ]; then nome=$(grep 'PROVA FOTO' "$reg" | tail -1 | sed 's/.*FOTO //' | tr -cd 'a-z0-9-'); xcrun simctl io "$udid" screenshot "$cartella/$nome.png" > /dev/null 2>&1; fatte=$n; fi
      if grep -qE 'PROVA (fine|prima parte finita)' "$reg"; then break; fi
    done
    xcrun simctl terminate "$udid" "$APP" || true
    echo "== $1, apertura $volta"; grep PROVA "$reg" | sed 's/.*PROVA/PROVA/' || true
    grep -qE 'PROVA (fine|prima parte finita): 0 problemi' "$reg" || { esito=1; tail -15 "$reg"; }
  done
  xcrun simctl shutdown "$udid" || true
}
prova iphone '^iPhone [0-9]+$'
prova pieghevole 'iPhone Duo'
prova ipad '^iPad Pro 13'
exit $esito
