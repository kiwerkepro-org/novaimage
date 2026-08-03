# Bauanleitung: Windows Installer

Dieses Verzeichnis enthaelt ein fertiges Tauri Projekt, das den KI Kennzeichner als
eigenstaendige Windows Anwendung mit Installer (.exe und .msi) verpackt.

Wichtiger Hinweis: Der eigentliche Installer konnte hier nicht gebaut werden, da die
Baumgebung ein Linux System ohne Rust Toolchain, ohne Windows Build Werkzeuge und ohne
Root Rechte fuer Systempakete ist. Ein Windows Installer muss auf einem Windows Rechner
(oder per Cloud Build, siehe unten) erzeugt werden. Alle Konfigurationsdateien
(package.json, Cargo.toml, tauri.conf.json) wurden auf Gueltigkeit geprueft.

## Weg 1: Auf dem eigenen Windows Rechner bauen

Einmalige Voraussetzungen:

1. Node.js (LTS Version) installieren: https://nodejs.org
2. Rust installieren ueber https://rustup.rs (rustup-init.exe herunterladen und ausfuehren)
3. Waehrend der Rust Installation beziehungsweise danach: "Microsoft C++ Build Tools"
   installieren (Komponente "Desktop development with C++" aus dem Visual Studio
   Installer, wird fuer die Windows Kompilierung benoetigt).
4. WebView2 Runtime ist auf aktuellen Windows 10/11 Systemen normalerweise bereits
   vorinstalliert. Falls nicht: https://developer.microsoft.com/microsoft-edge/webview2

Danach in einer Eingabeaufforderung oder PowerShell in diesen Ordner wechseln:

```
cd tauri-app
npm install
npm run tauri build
```

Der Installer liegt danach unter:

```
src-tauri\target\release\bundle\nsis\KI Kennzeichner_0.1.0_x64-setup.exe
src-tauri\target\release\bundle\msi\KI Kennzeichner_0.1.0_x64_en-US.msi
```

Zum Testen ohne Installer, mit Live Neuladen waehrend der Entwicklung:

```
npm run tauri dev
```

## Weg 2: Automatisch in der Cloud bauen (ohne eigene Installation)

Falls das Projekt in ein GitHub Repository gelegt wird, kann der Installer automatisch
von GitHub Actions auf einem echten Windows Runner gebaut werden, ganz ohne dass Rust
oder Node lokal installiert werden muessen. Dafuer eine Datei
`.github/workflows/build.yml` mit der offiziellen Action `tauri-apps/tauri-action`
anlegen. Sag Bescheid, falls das gewuenscht ist, dann lege ich die Workflow Datei an.

## Warum ueberhaupt eine eigene App statt der HTML Datei

Die HTML Datei (`../ki-kennzeichner.html`) funktioniert weiterhin unabhaengig davon,
einfach im Browser oeffnen. Die Tauri App bietet zusaetzlich: ein eigenes Programm
mit Startmenue Eintrag und Symbol, kein sichtbarer Browser drumherum, und einen
regulaeren Windows Installer/Deinstaller Eintrag in der Systemsteuerung.
