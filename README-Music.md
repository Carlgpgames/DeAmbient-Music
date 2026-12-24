# DeAmbient Music für gserver

Die zweite App hat die ID `AmbMusic01.DeAmbientMusic`. Das Original
`AmbFrame01.Ambiente` bleibt mit eigenem Speicher erhalten. Die zweite App
startet auf Deutsch mit einer Landschaftsgalerie, Uhr oben links und Wetter
aus. Bei Bedarf unter Ort die Stadt einstellen und Wetter einschalten.
Bilder behalten das Seitenverhältnis. Die Galerie nutzt die volle Bildfläche
mit weichen Rändern, wenn das Format vom TV abweicht.

## Installation und Bedienung

1. Auf dem Smartphone in der Dateien-App über SMB mit `192.168.1.31` als
   `carlo` verbinden. In `carlo/Downloads` die Datei `DeAmbient-Music.wgt`
   lokal speichern. Das Paket enthält einen privaten Leseschlüssel. Bitte privat halten.
2. In [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung) den TV
   `192.168.1.141` und die eigene WGT wählen. Als Entwickler-IP am TV für
   diesen Weg die vom Smartphone angezeigte IP verwenden. Bei Updates dasselbe
   Signaturprofil behalten, falls Apps2Samsung selbst signiert.
3. DeAmbient Music starten. Rechts öffnet das Menü. Unter Einstellungen →
   Music Assistant mit OK einschalten. Der Player „Automatisch“ bevorzugt
   den Denon. OK schaltet die Werte weiter. Zurück schliesst das Menü.
4. Links schaltet die Anzeige im Bild um. OK blendet wie bisher die Uhr um.
   Die Anzeige ist beim ersten Start deaktiviert. Nach Aktivierung gelten
   automatisch zehn Sekunden, wählbar sind 5, 10, 15 und 30. Dauerhaft gilt
   während der Wiedergabe. Bei Pause läuft die Anzeigedauer ab. Bei Stopp
   oder Ausfall verschwindet die Leiste. Ohne Laufzeit erscheint LIVE.
5. Nach erfolgreichem Sichttest kann die gemeinsame HA-App-ID bei sichtbarer
   neuer App umgestellt werden. Vorher verweist der HA-Kunstmodus auf das
   Original und kann es wieder in den Vordergrund holen. Die Medienbibliothek
   wie gewohnt im HA-Kunstmodus benutzen. Die Anzeige liest ausschliesslich.
   Die vorhandene Musikfunktion für USB und Radio ist davon unabhängig.

## Befehle auf gserver

Im Verzeichnis `~/DeAmbient-Mode` auf `feature/music-assistant` ausführen.

```bash
tools/build-music.sh
~/.local/share/deambient/venv/bin/python tests/check.py
install -m 600 build/DeAmbient-Music.wgt ~/Downloads/DeAmbient-Music.wgt
tools/update-music.sh
```

Das Update legt einen Sicherungsbranch an, führt `origin/main` zusammen,
baut und prüft das Paket. Bei Konflikten auflösen oder `git merge --abort`.
Vorige Pakete liegen in `build/archive/`. Bei geänderter Bridge separat
`docker compose -f bridge/compose.yaml up -d --build` verwenden.

```bash
tools/ha-target.py music --check
tools/ha-target.py music
tools/ha-target.py original
```

Der erste Befehl ist eine Vorschau. Der zweite setzt nach dem TV-Test nur
`DEAMBIENT_ID` in `~/homeassistant/config/medien/skripte/samsung_app_request.py`.
Der Sensor `samsung_active_app.py` importiert dieselbe ID. Vor jeder Änderung
wird die Datei in `~/.local/share/deambient/ha-backups/` gesichert. Der dritte
Befehl stellt das Original als Ziel wieder her. Kein HA-Neustart nötig.

Alternativ zu Apps2Samsung bei Entwickler-IP 192.168.1.31 und passender
TV-Signatur per SDB installieren oder das Original starten.

```bash
tools/tv.sh deploy
tools/tv.sh original
```

Für den Rückfall die Original-App öffnen und ggf. das HA-Ziel zurücksetzen.
Ein älteres WGT aus dem Archiv kann mit demselben Signierer installiert werden,
soweit der TV die Version zulässt. Kein Skript deinstalliert Apps.

## Lokale Schnittstelle

HA 2026.12.2 verwendet für die Plex-Musikbibliothek
`media_player.wohnzimmer_plex_musik`, Music Assistant 2.10.14 den HEOS-Player
`587783247` (Denon AVR-X2800H, 192.168.1.115). Weitere registrierte MA-Player
erscheinen nach Verbindungsaufbau. Der Dienst liest Player und Warteschlangen
über 127.0.0.1:8095 und erhält Ereignisse über /ws. Er fordert nur kleine
JPEGs vom lokalen MA-Bilddienst an und hält maximal zwölf im Arbeitsspeicher.
Externe HEOS-Quellen hängen von den an MA gemeldeten Metadaten ab.
Der Dienst hat keine Funktionen für Wiedergabe, Lautstärke oder Quellenwahl.

Docker Compose liegt unter `bridge/`. Der Container lauscht ausschliesslich
auf 192.168.1.31:18765. UFW (ens2f1np1) und firewalld (Zone public)
lassen dafür TCP vom TV 192.168.1.141 zu. Beide Regeln sind dauerhaft. Zusätzlich prüft der Dienst Quell-IP, Origin und Leseschlüssel. Lokale
Selbsttests vom Server sind zugelassen. WS ist im LAN unverschlüsselt.
Keine Weiterleitung ins Internet einrichten. Bei IP-Wechsel Compose, UFW und firewalld
anpassen, die Server-IP ist am TV im selben Subnetz editierbar.

Unter `~/.local/share/deambient/` liegen geschützt `music.p12`, `author.pass`,
`keyring/`, `tv.key`, `ma.token` und die Testumgebung `venv/`. Nur der
Dienst erhält eine Kopie des MA-Zugangs der HA-Integration. Bei Tokenwechsel
die Datei erneuern und die Bridge neu erstellen. Kein HA-Token in der WGT.
Tizen Studio 6.1 Web-CLI liegt unter `~/tizen-studio`, das Profil DeAmbientMusic
unter `~/tizen-studio-data/profile/profiles.xml`. Signierung nutzt eine eigene
D-Bus-Sitzung mit lokal entpacktem GNOME-Schlüsselbund.

## Tests

Der Paketprüfer validiert App-ID, Dateiliste, SHA-512-Prüfsummen, Autor und
beide XML-Signaturen. Der Browserlauf verwendet das entpackte WGT, eine
echte Galerie und die lesende Verbindung. Für Wiedergabewechsel verwendet
er nur eine Kopie des letzten MA-Titels mit Cover. Der Test erwartet daher
einen vorhandenen Titel in der Denon-Warteschlange und Internet für die Galerie.

Noch am TV prüfen: Installation, Bild, Tasten, Lesbarkeit, erneuter Start,
Titel- und Pausenwechsel aus der HA-Medienbibliothek sowie längerer Betrieb.
Bei leerer Anzeige die feste TV-IP, den Player und den Verbindungsstatus im
Menü prüfen. Der Test in Chromium ersetzt keinen Test auf Tizen 6.5.
