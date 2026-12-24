# DeAmbient Music

**Kunst und Musik auf dem Samsung-TV** · [Version 1.10.1](ambiente/config.xml) · [MIT-Lizenz](LICENSE)

DeAmbient Music zeigt Kunstwerke, eigene Fotos oder Videos bildschirmfüllend an. Wenn du in der Medienbibliothek von Home Assistant Musik startest, kann die App am unteren Bildrand den aktuellen Titel aus Music Assistant einblenden. Die Wiedergabe läuft auf dem gewählten Player weiter.

Diese eigenständige Weiterentwicklung basiert auf **[DeAmbient Mode](https://github.com/dropdream/DeAmbient-Mode) von [ECEDO (@dropdream)](https://github.com/dropdream)**. Vielen Dank an ECEDO für die ursprüngliche Tizen-App und die offene Lizenz, die diese Erweiterung ermöglicht.

![Die Szene Polarlicht mit Uhr und einer eingeblendeten Wiedergabeleiste für das Wohnzimmer](docs/screenshots/deambient-music.jpg)

*DeAmbient Music 1.10.1 in der Browser-Vorschau mit Beispieldaten.*

## Erste Schritte

Für die Wiedergabeleiste muss die [lokale Bridge](README-Music.md#lokale-schnittstelle) laufen. Auf gserver ist sie bereits eingerichtet. Das WGT liegt dort im Ordner `~/Downloads/`.

1. **Installieren.** Das signierte Paket `DeAmbient-Music-1.10.1.wgt` mit [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung) installieren. Die eigene App-ID `AmbMusic01.DeAmbientMusic` ermöglicht den Parallelbetrieb mit dem Original. Bei Updates dasselbe Signaturprofil verwenden und die bestehende App installiert lassen.
2. **Szene wählen.** Auf der Fernbedienung **Rechts** drücken und **Szenen** öffnen. Zur Auswahl stehen unter anderem Kunstgalerien, Weltraumbilder, animierte Hintergründe und eigene USB-Medien.
3. **Anzeige einschalten.** Unter **Nur für diese Szene → Music Assistant** die Anzeige aktivieren und den Player wählen. Die automatische Auswahl bevorzugt im eingerichteten Wohnzimmer den Denon AVR-X2800H.
4. **Musik wie gewohnt starten.** Die Leiste zeigt Titel, Interpret, Album, Cover und Fortschritt, soweit der Player diese Daten liefert. Mit **Links** lässt sie sich im Bild ein- und ausblenden.

Bei der ersten Installation sind beide Musikfunktionen ausgeschaltet. Für die Wiedergabeleiste kannst du **Interne Musik** ausgeschaltet lassen. Diese Option ist für Radio und USB-Wiedergabe am TV vorgesehen.

## Einstellungen je Szene

Der Szenenname bleibt im Menü sichtbar. So kannst du zum Beispiel bei einer Galerie die Wiedergabeleiste dauerhaft anzeigen und sie bei einer zweiten Galerie ganz ausschalten. Alle Bilder derselben Galerie teilen sich ein Profil.

| Menü | Gespeicherte Einstellungen |
| --- | --- |
| **Music Assistant** | Aktivierung, Player, Serveradresse, Aus / Dauerhaft / Automatisch, Einblenden bei Titelwechsel, Anzeigedauer (5, 10, 15 oder 30 Sekunden), Cover, Fortschritt, Transparenz und Grösse |
| **Bild je Szene** | Bildwechsel, Helligkeit, Farbton, Sättigung, Kontrast, Nacht- und Ruhedimmung, Verlauf am unteren Bildrand und Lichtsensor |

Bei Fotos und Galerien lässt sich unter **Bild je Szene → Bildwechsel** ein Intervall von 10 Sekunden bis 60 Minuten wählen. **Aus** hält das aktuelle Bild fest. Videos laufen bis zum Ende. Uhr, Wetter, Ort, Sprache und interne Musik gelten für die gesamte App.

### Lichtsensor am Samsung QN800B

Auf dem getesteten **QE65QN800BTXXH (2022)** meldet die TV-App unter **Bild je Szene → Lichtsensor → Sensordetails** beim Photometer „Nein“. Tizen LIGHT, AmbientLightSensor und devicelight liefern keinen Lux-Wert. Die automatische Anpassung an das Raumlicht ist damit auf diesem Gerät derzeit nicht verfügbar.

Die manuelle Helligkeit und die zeitgesteuerte Dimmung funktionieren unabhängig davon. Die App dimmt die Darstellung innerhalb der Szene und lässt die Bildeinstellungen des Fernsehers unverändert.

## Fernbedienung

| Taste | Im Kunstbild | Im Menü |
| --- | --- | --- |
| Rechts | Menü öffnen | Untermenü öffnen |
| Links | Wiedergabeleiste bei aktiver Anzeige umschalten | Eine Ebene zurück |
| Hoch / Runter | Helligkeit der Szene anpassen | Auswahl bewegen und Bildwerte vorab ansehen |
| OK | Uhr ein- oder ausblenden | Auswahl bestätigen oder Einstellung umschalten |
| Zurück | App verlassen | Vorschau verwerfen, zurückgehen oder Menü schliessen |

## Installation, Betrieb und Entwicklung

Die [lokale Bridge](bridge/server.py) liest Player und Warteschlangen aus Music Assistant. Sie übermittelt die Metadaten über eine authentifizierte WebSocket-Verbindung an den TV. Die Anzeige sendet keine Wiedergabe-, Lautstärke- oder Quellenbefehle. Bei einem Verbindungsabbruch bleibt das Kunstbild sichtbar.

Das Repository enthält den Quellcode. Das signierte WGT wird lokal gebaut und enthält einen privaten Leseschlüssel. **Das Paket, die Zugangsdaten und die Signaturzertifikate bitte privat halten.**

- [Anleitung für gserver](README-Music.md) mit Installationspfaden, Home Assistant, Build, Updates und Rückkehr zur Original-App
- [Tizen-App](ambiente/) und [Docker-Konfiguration der Bridge](bridge/compose.yaml)
- [Build und Signierung](tools/build-music.sh), [Paketprüfung](tools/verify-wgt.py) und [automatisierte Tests](tests/)

## Ursprung und Lizenzen

Die Grundlage ist [DeAmbient Mode 1.8.1 von ECEDO](https://github.com/dropdream/DeAmbient-Mode/tree/b1750d390dd19dce7d3665532b92b3c185afeddf). Aus dem Original stammen unter anderem die Galerien, USB-Szenen, Uhren, Wetteransichten und die Bedienung per Fernbedienung. DeAmbient Music ergänzt die Music-Assistant-Anzeige, getrennte Szenenprofile, weitere Bildregler, die deutsche Oberfläche und die Sensordiagnose.

Der Code steht unter der [MIT-Lizenz](LICENSE). Copyright © 2026 ECEDO and DeAmbient Mode contributors. Für eingebundene Inhalte gelten die jeweiligen Nutzungsbedingungen.

- **Kunst und Weltraum** · [National Gallery of Art](https://www.nga.gov/open-access-images.html), [Cleveland Museum of Art](https://www.clevelandart.org/open-access) und [NASA Image and Video Library](https://images.nasa.gov/)
- **Hintergrundvideos** · [Pixabay](https://pixabay.com/videos/) mit den Urhebern favorisxp, tommyvideo, mario_krimer, amit_artios, olenchic und motionvision. Die einzelnen Quellen stehen im [Videokatalog](ambiente/data/catalogo.js).
- **Schriften** · Josefin Sans, Cormorant Garamond, Playfair Display, Quicksand, Bebas Neue und Space Mono unter der [SIL Open Font License](ambiente/fonts/OFL.txt)
- **Wetter und Radio** · [Open-Meteo](https://open-meteo.com/) und [Radio Browser](https://www.radio-browser.info/)

DeAmbient Music ist ein unabhängiges Community-Projekt ohne offizielle Verbindung zu Samsung oder der NASA.
