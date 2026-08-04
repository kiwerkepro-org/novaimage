# Bauanleitung: NovaImage Windows Installer

Dieses Verzeichnis enthält das Tauri Projekt, das NovaImage als eigenständige Windows
Anwendung mit NSIS Installer (.exe) verpackt. Bewusst nur NSIS, kein MSI mehr, siehe
Hinweis weiter unten. Der Installer selbst kann nicht in dieser Sandbox gebaut werden
(Linux, kein Rust, keine Windows Build Werkzeuge, keine Root Rechte), sondern nur auf
einem Windows Rechner oder per GitHub Actions.

Hinweis zu doppelten Installationen: Bis Version 0.1.3 wurden testweise sowohl NSIS
als auch MSI gebaut, das Update-System von `tauri-action` bevorzugt dabei intern MSI,
auch wenn ursprünglich per NSIS installiert wurde. Das führt zu zwei getrennten
Einträgen unter "Installierte Apps" (ein NSIS-Eintrag benutzerbezogen, ein MSI-Eintrag
maschinenweit), ein bekanntes Tauri Verhalten, kein Fehler unsererseits. Ab Version
0.1.4 wird nur noch NSIS gebaut, dadurch kann das nicht mehr passieren. Bereits
vorhandene doppelte Installationen müssen einmalig manuell über Windows Einstellungen
-> Apps -> Installierte Apps entfernt werden (beide NovaImage Einträge deinstallieren),
danach die aktuelle NSIS Version sauber neu installieren.

Hinweis zum Download-Fix: Seit der Version mit dem `save_bytes_as` Rust Command (native
Speichern-Dialoge via `rfd`) wurde der Rust Code hier nicht kompiliert, nur auf gültige
Konfiguration (JSON/TOML) und Klammerbalance geprüft, da kein Rust Compiler in dieser
Umgebung verfügbar ist. Der nächste Build (lokal oder per GitHub Actions) ist damit der
erste echte Kompilier-Test. Falls er fehlschlägt, bitte die Fehlermeldung schicken, dann
wird gezielt nachgebessert.

## Weg 1: Auf dem eigenen Windows Rechner bauen

Einmalige Voraussetzungen:

1. Node.js (LTS Version): https://nodejs.org
2. Rust über https://rustup.rs
3. Während/nach der Rust Installation: "Microsoft C++ Build Tools" (Komponente
   "Desktop development with C++" aus dem Visual Studio Installer).
4. WebView2 Runtime ist auf aktuellen Windows 10/11 Systemen normalerweise schon dabei.

```
cd tauri-app
npm install
npm run tauri build
```

Installer liegt danach unter:

```
src-tauri\target\release\bundle\nsis\NovaImage_<Version>_x64-setup.exe
```

Zum Testen ohne Installer, mit Live Neuladen: `npm run tauri dev`

## Weg 2: Automatisch in der Cloud bauen (GitHub Actions)

Ist bereits eingerichtet unter `.github/workflows/build.yml`. Läuft automatisch bei
jedem Push, der `tauri-app/` verändert, und kann jederzeit manuell über "Run workflow"
im Actions Tab gestartet werden. Ergebnis liegt dort als Artifact.

## Ein echtes Release veröffentlichen (mit Versionsnummer)

Ohne Versions-Tag baut die Cloud nur ein Artifact, das nach 30 Tagen automatisch
verschwindet, das war der Punkt, den du zu Recht angesprochen hast. Für ein
dauerhaftes, versioniertes GitHub Release:

1. Versionsnummer an vier Stellen anheben (muss überall gleich sein), z.B. von 0.1.0
   auf 0.2.0:
   - `tauri-app/package.json` -> `"version"`
   - `tauri-app/src-tauri/Cargo.toml` -> `version = "..."`
   - `tauri-app/src-tauri/tauri.conf.json` -> `"version"`
   - `app/index.html` -> `<span id="versionTag">` (sichtbare Versionsanzeige in der App)
2. Aenderungen committen wie gewohnt.
3. Einen Versions-Tag setzen und pushen:

```
git tag v0.2.0
git push origin v0.2.0
```

4. Der Tag-Push löst den Workflow erneut aus, baut den Installer und legt diesmal
   zusätzlich automatisch ein GitHub Release mit dem Namen des Tags an, der NSIS
   Installer (.exe) hängt als Download-Datei direkt am Release, dauerhaft, nicht nur
   30 Tage. Zu finden im Repository unter dem Reiter "Releases" (rechte Seitenleiste
   auf der Hauptseite des Repos).

## Wie Updates beim Nutzer ankommen

Seit Einbau des Tauri Updater Plugins prüft NovaImage beim Start automatisch, ob eine
neue Version auf GitHub Releases liegt. Falls ja, erscheint ein Banner oben im Fenster
("Update verfügbar"), ein Klick auf "Jetzt installieren" lädt das Update herunter,
installiert es und startet die App neu. Kein manuelles Herunterladen mehr nötig.

Voraussetzung, damit das funktioniert:

1. Ein Signierschlüsselpaar wurde einmalig erzeugt (Minisign, über
   `npx @tauri-apps/cli signer generate`). Der öffentliche Schlüssel steckt bereits
   in `tauri-app/src-tauri/tauri.conf.json` unter `plugins.updater.pubkey`.
2. Der private Schlüssel darf niemals ins Repository, sondern muss als GitHub Actions
   Secret hinterlegt sein: Repository -> Settings -> Secrets and variables -> Actions ->
   "New repository secret":
   - `TAURI_SIGNING_PRIVATE_KEY`: Inhalt der privaten Schlüsseldatei.
   - `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`: Passwort des Schlüssels (leer lassen, wenn
     der Schlüssel ohne Passwort erzeugt wurde, das Secret dann mit leerem Wert anlegen).
   Ohne diese beiden Secrets schlägt der Release-Build bei einem Versions-Tag fehl,
   weil `createUpdaterArtifacts` in der `tauri.conf.json` signierte Artefakte verlangt.
3. Ablauf für ein neues Release bleibt wie oben beschrieben (Versionsnummer anheben,
   Tag pushen), der Workflow nutzt bei einem Versions-Tag automatisch
   `tauri-apps/tauri-action`, das den Installer signiert und zusätzlich eine
   `latest.json` (Update-Manifest) mit an das Release hängt. Der Updater im Programm
   liest genau diese Datei über `https://github.com/kiwerkepro-org/novaimage/releases/latest/download/latest.json`.

Wichtig: Ein bereits installiertes NovaImage ohne Updater (Version 0.1.0) findet dieses
Update-System nicht automatisch, dafür müsste die 0.1.0 einmal manuell neu installiert
werden. Ab der ersten Version mit Updater greift die automatische Aktualisierung dann
für alle folgenden Releases.

## Deinstallieren

Ganz normal wie jedes andere Windows Programm, über einen der folgenden Wege:

- Windows Einstellungen -> Apps -> Installierte Apps -> "NovaImage" suchen -> Deinstallieren
- Oder Systemsteuerung -> Programme -> Programm deinstallieren -> "NovaImage"
- Oder, falls per NSIS mit Startmenü-Eintrag installiert: Startmenü -> NovaImage
  Ordner -> "Uninstall NovaImage"

Das funktioniert automatisch, weil der NSIS-Installer von Tauri einen regulären
Windows Deinstallations-Eintrag anlegt, dafür muss nichts zusätzlich konfiguriert
werden.

## Warum überhaupt eine eigene App statt der HTML Datei

Die HTML Datei (`../app/index.html`) funktioniert weiterhin unabhängig davon, einfach
im Browser öffnen. Die Tauri App bietet zusätzlich: ein eigenes Programm mit
Startmenü Eintrag und Symbol, kein sichtbarer Browser drumherum, und einen regulären
Windows Installer/Deinstaller Eintrag.
