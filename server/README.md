# Alarm bei gesperrtem iPhone

`alarm.mjs` ist ein kleiner Dienst ohne Abhängigkeiten. Kraftlog meldet ihm, wie lange die Pause noch dauert. Am Ende schickt er „Pause vorbei“ über [ntfy](https://ntfy.sh) aufs iPhone. Mehr als dieser Text verlässt das Tailnet nicht.

**Voraussetzungen:** ein Rechner, der immer läuft, mit Node ab Version 20 und Tailscale, dazu auf dem iPhone die Apps Tailscale und ntfy. Der Cloud-Sync in Kraftlog muss eingerichtet sein.

## Einrichten

1. Thema würfeln. Es wirkt wie ein Passwort und gehört in kein Repo:

   ```sh
   mkdir -p -m 700 ~/.config/kraftlog-alarm
   (umask 077; echo "KRAFTLOG_TOPIC=kraftlog-$(openssl rand -hex 16)" > ~/.config/kraftlog-alarm/env)
   ```

   Liegt Kraftlog unter einer anderen Adresse, kommt dort `KRAFTLOG_ORIGIN=https://name.github.io` dazu.

2. Dienst starten. Die Unit erwartet das Repo unter `~/VSC/kraftlog`:

   ```sh
   cp server/kraftlog-alarm.service ~/.config/systemd/user/
   systemctl --user daemon-reload
   systemctl --user enable --now kraftlog-alarm
   loginctl enable-linger
   ```

3. Im Tailnet freigeben: `tailscale serve --bg --https=443 http://127.0.0.1:8790`. Sind HTTPS-Zertifikate im Tailnet noch aus, zeigt der Befehl einen Link zum Einschalten.

4. Adresse in die `coach.json` im privaten Daten-Repo schreiben, als Feld `"alarm": "https://rechner.tailnet.ts.net"` neben `posts`. Beim nächsten Abgleich erscheint in den Einstellungen der Schalter „Alarm bei gesperrtem iPhone“. Er zeigt auch das Thema für ntfy.

## Schutz

- Der Dienst lauscht nur auf `127.0.0.1`. Er antwortet nur, wenn Tailscale Serve den Aufrufer ausweist und die Anfrage von der Adresse der App kommt. Nicht mit Funnel veröffentlichen.
- Höchstens 150 Mitteilungen am Tag, ntfy.sh erlaubt 250 je Adresse.
- Ist Kraftlog am Ende der Pause offen, sagt die App den Alarm ab.
