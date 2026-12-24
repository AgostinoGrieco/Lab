#!/bin/bash
# Apre l'app su un iPhone, un iPhone pieghevole e un iPad simulati; la prova che sta dentro la copia di prova gioca da sola e chiede le foto a fotografo.mjs.
# Uso (su un Mac): bash strumenti/telefono/prova-ios.sh <cartella per le foto> [iphone|pieghevole|ipad]   senza il secondo nome li prova tutti
D=${1:-foto}; SOLO=${2:-}; APP=com.rollburg.app; PACCO=ios/App/build/Build/Products/Debug-iphonesimulator/App.app; esito=0; mkdir -p "$D"
xcrun simctl list devices available > "$D/simulatori.txt"; grep -E 'iPhone|iPad|--' "$D/simulatori.txt" | head -40
# un comando del simulatore ogni tanto si blocca e non torna più: a tutti un tempo massimo
entro() { perl -e 'alarm shift; exec @ARGV or exit 127' "$@"; }
uno() { entro 240 xcrun simctl io "$1" screenshot ${SCHERMO:+--display="$SCHERMO"} "$2"; }
quale() { # il pieghevole ha due schermi: lo scatto normale viene rifiutato ed elenca i nomi. Si prende il principale, quello di quando è chiuso
  local udid=$1 foto="$2/quale.png" detto="$2/quale.txt"; SCHERMO=; if uno "$udid" "$foto" > "$detto" 2>&1; then return 0; fi
  SCHERMO=$(numero "$detto"); if [ -n "$SCHERMO" ] && uno "$udid" "$foto" >> "$detto" 2>&1; then echo "   due schermi: si fotografa il numero $SCHERMO"; return 0; fi
  SCHERMO=; echo "   nessuno schermo si lascia fotografare: $(tr '\n' ' ' < "$detto" | cut -c1-500)"; return 1
}
numero() { { grep -oE -- '--display=[0-9]+ +LCD \(primary\)' "$1"; grep -oE -- '--display=[0-9]+' "$1" | tail -1; } | head -1 | grep -oE '[0-9]+' | head -1; }
prova() { # nome della cartella, modello cercato
  [ -z "$SOLO" ] || [ "$SOLO" = "$1" ] || return 0; local cartella="$D/$1" udid t0=$SECONDS; mkdir -p "$cartella"
  udid=$(xcrun simctl list devices available --json | jq -r --arg n "$2" '[.devices | to_entries | sort_by(.key)[] | select(.key | contains(".iOS-")) | .value[] | select(.name | test($n))] | last.udid // empty')
  [ -n "$udid" ] || { echo "== $1: qui non c'è un simulatore «$2»"; esito=1; return 0; }
  for g in 1 2 3; do entro 420 xcrun simctl bootstatus "$udid" -b > /dev/null && break; echo "== $1: non si accende (tentativo $g), si spegne e si riprova"; entro 60 xcrun simctl shutdown "$udid" || true; done
  entro 240 xcrun simctl install "$udid" "$PACCO" || { echo "== $1: l'app non si installa"; esito=1; return 0; }; echo "== $1: acceso in $((SECONDS - t0)) s"; quale "$udid" "$cartella"
  node strumenti/telefono/fotografo.mjs "$udid" "$cartella" "$SCHERMO" > "$cartella/fotografo.log" 2>&1 & local fotografo=$!
  for volta in 1 2; do
    local reg="$cartella/app-$volta.log"; : > "$reg"
    xcrun simctl launch --console-pty --terminate-running-process "$udid" "$APP" > "$reg" 2>&1 &
    for _ in $(seq 1 600); do sleep 1; if grep -qE 'PROVA (fine|prima parte finita)' "$reg"; then break; fi; done
    entro 60 xcrun simctl terminate "$udid" "$APP" || true; echo "== $1, apertura $volta"; grep PROVA "$reg" | sed 's/.*PROVA/PROVA/' || true
    grep -qE 'PROVA (fine|prima parte finita): 0 problemi' "$reg" || { esito=1; tail -15 "$reg"; } # anche una foto mancata è un problema: senza, non è provato
  done
  kill "$fotografo"; cat "$cartella/fotografo.log"; entro 90 xcrun simctl shutdown "$udid" || true
}
prova iphone '^iPhone [0-9]+$'
prova pieghevole 'iPhone Duo'
# l'iPad da 13 pollici ha quasi il doppio dei punti di un iPhone e qui li disegna il processore: la macchina a noleggio si pianta e non risponde più. Il mini ne ha quanti un iPhone
prova ipad '^iPad mini'
exit $esito
