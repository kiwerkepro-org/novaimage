# NovaImage auf GitHub einrichten

Ich habe hier keinen GitHub Zugriff (keine Zugangsdaten, kein verbundenes GitHub Konto),
das Repository muss deshalb einmalig von dir selbst angelegt und gepusht werden. Der
GitHub Actions Workflow, der danach automatisch den Windows Installer baut, liegt bereits
fertig unter `.github/workflows/build.yml`.

Hinweis: Beim Versuch, hier lokal schon ein Git Repository anzulegen, hat die
Sandbox Umgebung einen unvollstaendigen `.git` Ordner in diesem Verzeichnis hinterlassen
(das Loeschen von Dateien war in dieser Umgebung nicht moeglich). Das ist unproblematisch,
der Befehl `git init` weiter unten funktioniert trotzdem einwandfrei und ueberschreibt ihn
sauber auf deinem eigenen Rechner.

## Schritte

1. Repository ist bereits angelegt: `https://github.com/kiwerkepro-org/novaimage`

2. Eingabeaufforderung oder PowerShell oeffnen (Ordner muss nicht vorher geoeffnet sein,
   das cd am Anfang erledigt das) und diesen kompletten Block ausfuehren:

```
cd "C:\KIW-SCHMIEDE\KI-KENNZEICHNUNG" && git init && git add . && git commit -m "Initial commit: KI Kennzeichner Tool und Tauri App" && git branch -M main && git remote add origin https://github.com/kiwerkepro-org/novaimage.git && git push -u origin main
```

   Falls das Repository bereits eine README oder Lizenz enthaelt und der Push deswegen
   abgelehnt wird, hilft `git push -u origin main --force` (nur beim allerersten Push
   unbedenklich, da das Repo sonst leer ist), oder vorher `git pull origin main --allow-unrelated-histories`.

3. Danach im Repository auf GitHub den Reiter **Actions** oeffnen. Der Workflow
   "Windows Installer bauen" startet automatisch nach dem Push (weil Dateien unter
   `tauri-app/` enthalten sind) und kann zusaetzlich jederzeit manuell ueber den Button
   **Run workflow** gestartet werden.

4. Nach erfolgreichem Lauf (ein paar Minuten, da Rust auf dem Runner kompiliert wird)
   findest du im jeweiligen Workflow Lauf unter **Artifacts** die Datei
   `ki-kennzeichner-windows-installer` zum Herunterladen, darin enthalten die fertigen
   `.exe` (NSIS) und `.msi` Installer.

## Spaeter: automatische GitHub Releases

Aktuell laedt der Workflow den Installer nur als Artifact hoch (30 Tage verfuegbar,
Standard GitHub Einstellung). Falls gewuenscht, kann ich den Workflow so erweitern,
dass bei einem Versions Tag automatisch ein GitHub Release mit dem Installer als
Anhang erstellt wird. Einfach Bescheid geben.
