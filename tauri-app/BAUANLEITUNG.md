# Bauanleitung: NovaImage Windows Installer

Dieses Verzeichnis enthaelt das Tauri Projekt, das NovaImage als eigenstaendige Windows
Anwendung mit Installer (.exe und .msi) verpackt. Der Installer selbst kann nicht in
dieser Sandbox gebaut werden (Linux, kein Rust, keine Windows Build Werkzeuge, keine
Root Rechte), sondern nur auf einem Windows Rechner oder per GitHub Actions.

Hinweis zum Download-Fix: Seit der Version mit dem `save_bytes_as` Rust Command (native
Speichern-Dialoge via `rfd`) wurde der Rust Code hier nicht kompiliert, nur auf gueltige
Konfiguration (JSON/TOML) und Klammerbalance geprueft, da kein Rust Compiler in dieser
Umgebung verfuegbar ist. Der naechste Build (lokal oder per GitHub Actions) ist damit der
erste echte Kompilier-Test. Falls er fehlschlaegt, bitte die Fehlermeldung schicken, dann
wird gezielt nachgebessert.

## Weg 1: Auf dem eigenen Windows Rechner bauen

Einmalige Voraussetzungen:

1. Node.js (LTS Version): https://nodejs.org
2. Rust ueber https://rustup.rs
3. Waehrend/nach der Rust Installation: "Microsoft C++ Build Tools" (Komponente
   "Desktop development with C++" aus dem Visual Studio Installer).
4. WebView2 Runtime ist auf aktuellen Windows 10/11 Systemen normalerweise schon dabei.

```
cd tauri-app
npm install
npm run tauri build
```

Installer liegt danach unter:

```
src-tauri\target\release\bundle\nsis\NovaImage_0.1.0_x64-setup.exe
src-tauri\target\release\bundle\msi\NovaImage_0.1.0_x64_en-US.msi
```

Zum Testen ohne Installer, mit Live Neuladen: `npm run tauri dev`

## Weg 2: Automatisch in der Cloud bauen (GitHub Actions)

Ist bereits eingerichtet unter `.github/workflows/build.yml`. Laeuft automatisch bei
jedem Push, der `tauri-app/` veraendert, und kann jederzeit manuell ueber "Run workflow"
im Actions Tab gestartet werden. Ergebnis liegt dort als Artifact.

## Ein echtes Release veroeffentlichen (mit Versionsnummer)

Ohne Versions-Tag baut die Cloud nur ein Artifact, das nach 30 Tagen automatisch
verschwindet, das war der Punkt, den du zu Recht angesprochen hast. Fuer ein
dauerhaftes, versioniertes GitHub Release:

1. Versionsnummer an drei Stellen anheben (muss ueberall gleich sein), z.B. von 0.1.0
   auf 0.2.0:
   - `tauri-app/package.json` -> `"version"`
   - `tauri-app/src-tauri/Cargo.toml` -> `version = "..."`
   - `tauri-app/src-tauri/tauri.conf.json` -> `"version"`
2. Aenderungen committen wie gewohnt.
3. Einen Versions-Tag setzen und pushen:

```
git tag v0.2.0
git push origin v0.2.0
```

4. Der Tag-Push loest den Workflow erneut aus, baut den Installer und legt diesmal
   zusaetzlich automatisch ein GitHub Release mit dem Namen des Tags an, der Installer
   (.exe und .msi) haengt als Download-Datei direkt am Release, dauerhaft, nicht nur
   30 Tage. Zu finden im Repository unter dem Reiter "Releases" (rechte Seitenleiste
   auf der Hauptseite des Repos).

## Wie Updates beim Nutzer ankommen

Aktuell gibt es noch keinen automatischen In-App-Updater (siehe README, "Naechste
Schritte"), das braeuchte zusaetzliche Signierschluessel fuers Update-Manifest. Bis
dahin ist der Ablauf manuell:

1. Neues Release wie oben erzeugen (Tag pushen).
2. Neue Installer-Datei vom GitHub Release herunterladen.
3. Installer ausfuehren. Da Produktname und Identifier (`com.kiwerkepro.novaimage`)
   gleich bleiben, erkennt der NSIS/MSI Installer die vorhandene Installation und
   ersetzt sie durch die neue Version (Upgrade an Ort und Stelle), ein vorheriges
   Deinstallieren ist nicht noetig.

## Deinstallieren

Ganz normal wie jedes andere Windows Programm, ueber einen der folgenden Wege:

- Windows Einstellungen -> Apps -> Installierte Apps -> "NovaImage" suchen -> Deinstallieren
- Oder Systemsteuerung -> Programme -> Programm deinstallieren -> "NovaImage"
- Oder, falls per NSIS mit Startmenue-Eintrag installiert: Startmenue -> NovaImage
  Ordner -> "Uninstall NovaImage"

Das funktioniert automatisch, weil sowohl der NSIS- als auch der MSI-Installer von
Tauri einen regulaeren Windows Deinstallations-Eintrag anlegen, dafuer muss nichts
zusaetzlich konfiguriert werden.

## Warum ueberhaupt eine eigene App statt der HTML Datei

Die HTML Datei (`../app/index.html`) funktioniert weiterhin unabhaengig davon, einfach
im Browser oeffnen. Die Tauri App bietet zusaetzlich: ein eigenes Programm mit
Startmenue Eintrag und Symbol, kein sichtbarer Browser drumherum, und einen regulaeren
Windows Installer/Deinstaller Eintrag.
