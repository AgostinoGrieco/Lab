#!/bin/bash
# Apre l'app su un iPhone, un iPhone pieghevole e un iPad simulati; la prova che sta dentro la copia di prova gioca da sola, qui si fotografa.
# Uso (su un Mac): bash strumenti/telefono/prova-ios.sh <cartella per le foto> [iphone|pieghevole|ipad]   senza il secondo nome li prova tutti
D=${1:-foto}; SOLO=${2:-}; APP=com.rollburg.app; PACCO=ios/App/build/Build/Products/Debug-iphonesimulator/App.app; esito=0; mkdir -p "$D"
xcrun simctl list devices available > "$D/simulatori.txt"; grep -E 'iPhone|iPad|--' "$D/simulatori.txt" | head -40
ora() { python3 -c 'import time; print(int(time.time() * 1000))'; }
scatta() { # fotografa di continuo finché non le si dice basta: il registro dell'app arriva in ritardo, l'orologio invece è lo stesso
  local udid=$1 dove=$2 a; while [ ! -e "$dove/basta" ]; do a=$(ora); xcrun simctl io "$udid" screenshot "$dove/scatto.png" > /dev/null 2>&1 && mv "$dove/scatto.png" "$dove/$a-$(ora).png"; done
}
scegli() { # per ogni foto chiesta tiene lo scatto cominciato e finito nei sei secondi in cui la schermata era ferma
  python3 - "$1" "$2" "$3" <<'PY'
import os, re, shutil, sys
reg, grezze, fuori = sys.argv[1:4]
scatti = sorted(tuple(int(x) for x in f[:-4].split('-')) for f in os.listdir(grezze) if re.fullmatch(r'\d+-\d+\.png', f)); viste = set()
for nome, t in re.findall(r'PROVA FOTO ([a-z0-9-]+) (\d+)', open(reg, errors='replace').read()):
    if nome in viste: continue
    viste.add(nome); t = int(t); buoni = [s for s in scatti if s[0] >= t + 200 and s[1] <= t + 6000]
    if buoni: shutil.copy(f'{grezze}/{buoni[0][0]}-{buoni[0][1]}.png', f'{fuori}/{nome}.png')
    else: print('   senza foto:', nome)
print(f'   scatti {len(scatti)}, in media {sum(b - a for a, b in scatti) / max(1, len(scatti)) / 1000:.1f} s l\'uno')
PY
}
prova() { # nome della cartella, modello cercato
  [ -z "$SOLO" ] || [ "$SOLO" = "$1" ] || return 0; local cartella="$D/$1" udid t0=$SECONDS; mkdir -p "$cartella"
  udid=$(xcrun simctl list devices available --json | jq -r --arg n "$2" '[.devices | to_entries | sort_by(.key)[] | select(.key | contains(".iOS-")) | .value[] | select(.name | test($n))] | last.udid // empty')
  [ -n "$udid" ] || { echo "== $1: qui non c'è un simulatore «$2»"; esito=1; return 0; }
  xcrun simctl bootstatus "$udid" -b > /dev/null; xcrun simctl install "$udid" "$PACCO"; echo "== $1: acceso in $((SECONDS - t0)) s"
  for volta in 1 2; do
    local reg="$cartella/app-$volta.log" grezze="grezze-$1-$volta"; : > "$reg"; mkdir -p "$grezze"
    xcrun simctl io "$udid" screenshot "$grezze/riscaldo.png" > /dev/null 2>&1; scatta "$udid" "$grezze" & local fotografo=$!
    xcrun simctl launch --console-pty --terminate-running-process "$udid" "$APP" > "$reg" 2>&1 &
    for _ in $(seq 1 360); do sleep 1; if grep -qE 'PROVA (fine|prima parte finita)' "$reg"; then break; fi; done
    touch "$grezze/basta"; wait "$fotografo"; xcrun simctl terminate "$udid" "$APP" || true
    echo "== $1, apertura $volta"; grep PROVA "$reg" | sed 's/.*PROVA/PROVA/' || true; scegli "$reg" "$grezze" "$cartella"
    grep -qE 'PROVA (fine|prima parte finita): 0 problemi' "$reg" || { esito=1; tail -15 "$reg"; }
  done
  xcrun simctl shutdown "$udid" || true
}
prova iphone '^iPhone [0-9]+$'
prova pieghevole 'iPhone Duo'
prova ipad '^iPad Pro 13'
exit $esito
