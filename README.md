# KI Kennzeichner

Lokales Tool zur Kennzeichnung KI generierter oder KI bearbeiteter Bilder, als Ergaenzung zum DSGVO Scanner im Projekt NOVA COMPLIANCE.

## Hintergrund

Artikel 50 der EU KI Verordnung (KI VO) verlangt seit dem 2. August 2026, dass bestimmte KI generierte Inhalte maschinenlesbar gekennzeichnet werden, vorrangig durch Wasserzeichen oder Metadaten. Betroffen sind unter anderem Personen und Unternehmen, die KI generierte Bilder etwa im Marketing einsetzen. Bei Verstoessen drohen Bussgelder bis zu 15 Millionen Euro oder 3 Prozent des Jahresumsatzes.

Wichtig: Ein Label allein ersetzt keine rechtliche Pruefung im Einzelfall. Satirische, redaktionell kontrollierte oder kuenstlerische Inhalte koennen unter Umstaenden ausgenommen sein.

## Nutzung

1. Datei `ki-kennzeichner.html` doppelt anklicken, sie oeffnet sich im Standardbrowser. Kein Server, keine Installation, keine Internetverbindung noetig.
2. Im linken Bereich Label und Branding festlegen: Text oder eigenes Logo, Position, Groesse, Randabstand, Deckkraft.
3. Bei Bedarf zusaetzliche Metadaten aktivieren und Art der KI Beteiligung sowie Beschreibungstext waehlen.
4. Bilder per Drag and Drop oder Dateiauswahl hinzufuegen, mehrere gleichzeitig moeglich.
5. Auf "Alle Bilder verarbeiten" klicken.
6. Einzelne Ergebnisse herunterladen oder alle zusammen als ZIP.

## Technische Details

- Verarbeitung ausschliesslich lokal im Browser (Canvas API), es werden keine Bilder irgendwohin hochgeladen.
- Ausgabeformat ist immer PNG, damit die Metadaten zuverlaessig eingebettet werden koennen.
- Sichtbares Label wird per Canvas in das Bild eingezeichnet.
- Zusaetzliche Metadaten werden als iTXt Chunks in die PNG Datei geschrieben: ein Beschreibungstext sowie ein XMP Paket mit IPTC `DigitalSourceType` (`trainedAlgorithmicMedia` fuer vollstaendig KI generiert, `compositeWithTrainedAlgorithmicMedia` fuer KI unterstuetzt bearbeitet).
- Der ZIP Download wird ohne externe Bibliothek erzeugt (Store Format, unkomprimiert).
- Keine externen Abhaengigkeiten, keine CDN Aufrufe, eine einzige HTML Datei.

## Grenzen

- Kein Ersatz fuer eine rechtliche Einzelfallpruefung.
- Metadaten koennen beim Weiterverarbeiten des Bildes (z.B. erneutes Speichern in einem anderen Programm) verloren gehen. Das sichtbare Label bleibt in diesem Fall trotzdem erhalten.
- Erkennt nicht automatisch, ob ein Bild tatsaechlich KI generiert wurde. Das muss vorher bekannt sein beziehungsweise vom Nutzer festgelegt werden.
