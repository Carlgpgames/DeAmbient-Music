# DeAmbient Music für gserver

Die zweite App hat die ID `AmbMusic01.DeAmbientMusic`. Das Original
`AmbFrame01.Ambiente` bleibt mit eigenem Speicher erhalten. Die zweite App
startet auf Deutsch mit einer Landschaftsgalerie, Uhr oben links und Wetter
aus. Bei Bedarf unter Ort die Stadt einstellen und Wetter einschalten.
Bilder behalten das Seitenverhältnis. Die Galerie nutzt die volle Bildfläche
mit weichen Rändern, wenn das Format vom TV abweicht.

## Version 1.10.1

Mit Apps2Samsung die Datei `DeAmbient-Music-1.10.1.wgt` als Update installieren.
Falls Apps2Samsung selbst signiert, dasselbe Profil wie bei 1.10.0 verwenden.
Die bisherige Installation beibehalten, damit der lokale Speicher erhalten bleibt.
Die vorige Version liegt unter `build/archive/DeAmbient-Music-1.10.0.wgt`.

### Einstellungen je Szene

Mit Rechts das Menü öffnen und unter **Szenen** die gewünschte Szene auswählen.
Unter **Nur für diese Szene** stehen der Szenenname, Music Assistant und Bild je
Szene. Die Zuordnung bleibt auch in Untermenüs sichtbar. Alle Werke derselben
Galerie teilen sich die Einstellungen.

* Music Assistant speichert Ein/Aus, Modus, Player, Anzeige bei Titelwechsel,
  Dauer, Cover, Fortschritt, Transparenz, Grösse und Serveradresse unter
  `ambiente.nowPlaying.<Szenen-ID>`. Ohne eigenen Eintrag gelten die bisherigen
  Werte aus `ambiente.nowPlaying`. Auf neuen Installationen ist die Anzeige aus.
  Ein Szenenwechsel sendet keine Wiedergabebefehle.
* Die Bildwerte einschliesslich Lichtsensor stehen in `ambiente.imagen.<Szenen-ID>`.
  Bildwerte zurücksetzen berührt Music Assistant nicht. Das Löschen einer eigenen
  Szene entfernt beide Einträge. Uhr, Wetter, Ort, Sprache und interne Musik
  gelten weiterhin für die ganze App.

### Lichtsensor am TV prüfen

1. **Bild je Szene → Lichtsensor → Sensordetails** öffnen. Die Messung
   beginnt auch bei ausgeschalteter Automatik. Die App prüft Tizen LIGHT,
   AmbientLightSensor und devicelight gleichzeitig. Seit 1.10.1 bleiben
   die Listener nach der ersten Wartezeit aktiv, solange das Sensormenü offen
   oder die Automatik aktiv und die App im Vordergrund ist.
2. Die Raumbeleuchtung deutlich verändern und etwa 20 Sekunden beobachten.
   Die Angabe zum Photometer ist eine Geräteinformation. Entscheidend ist ein
   Lux-Wert, der auf Lichtänderungen reagiert. „Nicht gemeldet“ bedeutet,
   dass die Schnittstelle für die App nicht erkennbar ist. „Wartet auf Wert“
   bedeutet, dass noch kein Messwert vorliegt. Bei ausbleibenden Messwerten
   bleibt die manuelle Helligkeit aktiv. Keine externe Lichtquelle wird abgefragt.
3. Bei funktionierender Messung **Automatische Helligkeit** für die Szene
   einschalten. Die Voreinstellung reicht von 15 % bei 0 lx bis 100 % bei
   500 lx. Mit OK lassen sich Minimum, Maximum und die Lux-Schwelle anpassen.
   Hoch und runter im Bild korrigieren bei aktiver Messung den Zielwert um
   zehn Prozentpunkte pro Schritt, bis maximal ±30 innerhalb der Grenzen.
   Bei manueller Steuerung verändern sie die gespeicherte Helligkeit.
4. Sensoränderungen wirken über eine zehnsekündige Überblendung in der App.
   Nacht- und Ruhedimmung gelten anschliessend. Die TV-Hintergrundbeleuchtung
   und die Einstellungen des Receivers bleiben unberührt. Die App überträgt
   keine Messwerte. Es ist keine Aussenhelligkeit als Ersatz hinterlegt.

### Weitere Bildfunktionen

* **Einstellungen → Bild je Szene → Bildwechsel** ist bei Galerien und
  Fotoszenen sichtbar. Hoch und runter wählen, OK speichert. Zur Wahl stehen
  10, 15, 30, 60 und 90 Sekunden, 2, 3, 5, 10, 15, 30 und 60 Minuten sowie
  Aus. Die Zeit beginnt nach dem Laden. Aus hält das Bild bis zum Verlassen
  der Szene fest. Videos behalten ihre eigene Laufzeit. Bei mehreren Rahmen
  wechselt jeweils ein Bild, wenn weitere Bilder vorhanden sind.
* Der Farbtest mit **Sättigung 0 %** sollte ein farbiges Bild schwarzweiss
  zeigen. Zum Testen des Farbtons die Sättigung wieder auf 100 % stellen
  und beispielsweise +120° wählen. Neutral sind 0° und 100 %.
  Die App zeichnet die Farben in die Bildfläche. Für Fotos gibt es eine
  alternative Pixelberechnung. Ohne Canvas-Filter bei Videos oder bei
  geschützten Bilddaten bleibt die direkte Filterung des Elements.
* Das Symbol ist als PNG in 117 × 117 Pixeln mit neuem Namen im Manifest
  hinterlegt. Das bisherige 1.9.0-Paket liegt im Build-Archiv.
* **Interne Musik** schaltet Radio und USB am TV separat frei. Nach dem Update
  bleibt diese Funktion auch bei einem zuvor gespeicherten Sender zunächst aus.
  Die Music-Assistant-Anzeige arbeitet unabhängig davon.
* **Einstellungen → Bild je Szene** zeigt die aktive Szene. Hoch und runter
  zeigen eine Vorschau, OK speichert, Zurück verwirft die Vorschau.
  Helligkeit (20–100 %), Farbton (−180° bis +180°), Sättigung (0–200 %),
  Kontrast (50–150 %), Dimmung mit Nacht- und Ruhezeiten sowie der Verlauf
  werden unter `ambiente.imagen.<Szenen-ID>` im TV gespeichert.
* **Verlauf unten** ist zunächst aus. Stärke und Höhe sind von 5 bis 100 %
  wählbar. 55 % Stärke und 60 % Höhe entsprechen dem alten Verlauf.
* Die Helligkeitstasten im Bild gelten ebenfalls für die aktuelle Szene.
  Die bisherigen globalen Helligkeits- und Dimmwerte aus 1.8.1 dienen als
  Startwerte. Eine Galerie teilt sich ein Profil für alle ihre Bilder.
  **Bildwerte zurücksetzen** betrifft nur die aktive Szene.
* Für das Symbol bei Bedarf `node tools/make-icon.js` ausführen.
  Das bisherige Paket liegt in `build/archive/DeAmbient-Music-1.8.1.wgt`.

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
5. Der HA-Kunstmodus startet bereits DeAmbient Music. Die Medienbibliothek
   wie gewohnt benutzen. Die Anzeige liest ausschliesslich. Die vorhandene
   Musikfunktion für USB und Radio ist davon unabhängig.

## Befehle auf gserver

Im Verzeichnis `~/DeAmbient-Mode` auf `feature/music-assistant` ausführen.

```bash
tools/build-music.sh
~/.local/share/deambient/venv/bin/python tests/scenes.py
~/.local/share/deambient/venv/bin/python tests/picture.py
~/.local/share/deambient/venv/bin/python tests/colors.py
~/.local/share/deambient/venv/bin/python tests/check.py --isolated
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

Am TV bleiben der echte Sensorzugriff, die Installation, Bild, Tasten, Lesbarkeit, erneuter Start,
Titel- und Pausenwechsel aus der HA-Medienbibliothek sowie längerer Betrieb zu prüfen.
Bei leerer Anzeige die feste TV-IP, den Player und den Verbindungsstatus im
Menü prüfen. Der Test in Chromium ersetzt keinen Test auf Tizen 6.5.
