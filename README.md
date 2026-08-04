# NovaImage

Ein Tool von KI-WERKE zur Kennzeichnung KI generierter oder KI bearbeiteter Bilder,
gemäß Art. 50 EU KI Verordnung.

> **Kostenlos, und das bleibt so.** NovaImage kostet dich nichts, Entwicklung und
> Weiterbau aber schon. Wenn dir das Tool hilft, freue ich mich über eine Spende:
> [PayPal Spende](https://www.paypal.com/donate/?hosted_button_id=FLPZ7XCCJNS52)

> **Mehr als nur dieses Tool.** NovaImage ist der Anfang, es sind noch weitere Tools
> angedacht. Wer sehen will, was als Nächstes kommt, oder mitreden möchte: die
> [KIW Schmiede Community auf Skool](https://www.skool.com/kiw-schmiede-9100)

## Hintergrund

Artikel 50 der EU KI Verordnung (KI VO) verlangt seit dem 2. August 2026, dass bestimmte KI generierte Inhalte maschinenlesbar gekennzeichnet werden, vorrangig durch Wasserzeichen oder Metadaten. Betroffen sind unter anderem Personen und Unternehmen, die KI generierte Bilder etwa im Marketing einsetzen. Bei Verstößen drohen Bußgelder bis zu 15 Millionen Euro oder 3 Prozent des Jahresumsatzes.

Wichtig: NovaImage stellt keine Rechtsberatung dar. Ein Label allein ersetzt keine rechtliche Prüfung im Einzelfall. Satirische, redaktionell kontrollierte oder künstlerische Inhalte können unter Umständen ausgenommen sein. Im Zweifel rechtlichen Rat einholen.

## Ordnerstruktur

```
app/               <- einzige Quelle für die Oberfläche (Standalone und Tauri App nutzen dieselben Dateien)
  index.html
  style.css
  core.js          <- reine Logik: CRC32, PNG Metadaten, ZIP (mit Node testbar, kein DOM)
  app.js           <- UI: Theme, Upload, Vorschau, Verarbeitung
  assets/          <- KI-WERKE Logo (SVG/ICO/PNG)
tauri-app/         <- Desktop App Gerüst (Windows Installer), lädt aus ../app
GITHUB_SETUP.md
BAUANLEITUNG.md (in tauri-app/)
```

## Nutzung

1. Datei `app/index.html` doppelt anklicken, sie öffnet sich im Standardbrowser. Kein Server, keine Installation nötig.
2. Im linken Bereich Label und Branding festlegen: Text oder eigenes Logo, Position, Größe, Randabstand, Deckkraft, optional transparenter Hintergrund für ein dezenteres Label.
3. Bei Bedarf zusätzliche Metadaten aktivieren und Art der KI Beteiligung sowie Beschreibungstext wählen.
4. Bilder per Drag and Drop oder Dateiauswahl hinzufügen, mehrere gleichzeitig möglich. Die Warteschlange zeigt sofort an, welche Bilder geladen sind.
5. In der Vorschau live prüfen, wo das Label sitzt und wie es aussieht, noch bevor verarbeitet wird.
6. Auf "Alle Bilder verarbeiten" klicken.
7. Einzelne Ergebnisse herunterladen oder alle zusammen als ZIP.

Dunkel/Hell lässt sich oben rechts umschalten, Standard ist Dunkel. Die Einstellung wird im Browser gemerkt.

## Technische Details

- Verarbeitung ausschließlich lokal (Canvas API), es werden keine Bilder irgendwohin hochgeladen.
- Ausgabeformat ist immer PNG, damit die Metadaten zuverlässig eingebettet werden können.
- Zusätzliche Metadaten werden als iTXt Chunks in die PNG Datei geschrieben: ein Beschreibungstext sowie ein XMP Paket mit IPTC `DigitalSourceType` (`trainedAlgorithmicMedia` für vollständig KI generiert, `compositeWithTrainedAlgorithmicMedia` für KI unterstützt bearbeitet). Bewusst unsigniert, kein C2PA Zertifikat.
- Der ZIP Download wird ohne externe Bibliothek erzeugt (Store Format, unkomprimiert).
- Farben/Schriften (Space Grotesk, Inter, JetBrains Mono) nach KI-WERKE Brand Guide. Schriften werden online von Google Fonts geladen, offline greift ein Systemschrift Fallback, die Bildverarbeitung selbst bleibt davon unberührt und funktioniert immer offline.
- Barrierefreiheit gegen WCAG 2.1 AA geprüft (Kontraste gerechnet, Tastaturbedienung, Label-Verknüpfungen, Alt-Texte). Details siehe Audit vom 2026-08-04 im Gesprächsverlauf, offene Punkte: keine.
- Die installierte Windows App prüft beim Start automatisch auf neue Versionen (Tauri Updater Plugin,
  signierte Update-Manifeste, kryptografisch abgesichert über Minisign). Erscheint ein Update, zeigt
  die App ein Banner, ein Klick installiert es und startet neu. Details zur Einrichtung siehe
  `tauri-app/BAUANLEITUNG.md`.

## Grenzen

- Kein Ersatz für eine rechtliche Einzelfallprüfung.
- Metadaten können beim Weiterverarbeiten des Bildes (z.B. erneutes Speichern in einem anderen Programm) verloren gehen. Das sichtbare Label bleibt in diesem Fall trotzdem erhalten.
- Erkennt nicht automatisch, ob ein Bild tatsächlich KI generiert wurde. Das muss vorher bekannt sein beziehungsweise vom Nutzer festgelegt werden.
- Keine kryptographisch signierten C2PA Content Credentials, nur unsigniertes IPTC/XMP.

## Nächste Schritte (geplant)

- Videokennzeichnung als spätere Erweiterung.
- Code Signing des Windows Installers über SignPath Foundation (kostenlos für Open Source Projekte),
  damit die SmartScreen Warnung beim ersten Start verschwindet. Voraussetzung (MIT Lizenz) ist erfüllt,
  Bewerbung bei signpath.org ist eingereicht, Rückmeldung steht noch aus.

## Lizenz

MIT, siehe [LICENSE](LICENSE).
