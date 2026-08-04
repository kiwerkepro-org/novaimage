# NovaImage auf GitHub einrichten

Ich habe hier keinen GitHub Zugriff (keine Zugangsdaten, kein verbundenes GitHub Konto),
das Repository muss deshalb einmalig von dir selbst angelegt und gepusht werden. Der
GitHub Actions Workflow, der danach automatisch den Windows Installer baut, liegt bereits
fertig unter `.github/workflows/build.yml`.

Hinweis: Beim Versuch, hier lokal schon ein Git Repository anzulegen, hat die
Sandbox Umgebung einen unvollständigen `.git` Ordner in diesem Verzeichnis hinterlassen
(das Löschen von Dateien war in dieser Umgebung nicht möglich). Das ist unproblematisch,
der Befehl `git init` weiter unten funktioniert trotzdem einwandfrei und überschreibt ihn
sauber auf deinem eigenen Rechner.

## Schritte

1. Repository ist bereits angelegt: `https://github.com/kiwerkepro-org/novaimage`

2. Eingabeaufforderung oder PowerShell öffnen (Ordner muss nicht vorher geöffnet sein,
   das cd am Anfang erledigt das) und diesen kompletten Block ausführen:

```
cd "C:\KIW-SCHMIEDE\KI-KENNZEICHNUNG" && git init && git add . && git commit -m "Initial commit: KI Kennzeichner Tool und Tauri App" && git branch -M main && git remote add origin https://github.com/kiwerkepro-org/novaimage.git && git push -u origin main
```

   Falls das Repository bereits eine README oder Lizenz enthält und der Push deswegen
   abgelehnt wird, hilft `git push -u origin main --force` (nur beim allerersten Push
   unbedenklich, da das Repo sonst leer ist), oder vorher `git pull origin main --allow-unrelated-histories`.

3. Danach im Repository auf GitHub den Reiter **Actions** öffnen. Der Workflow
   "Windows Installer bauen" startet automatisch nach dem Push (weil Dateien unter
   `tauri-app/` enthalten sind) und kann zusätzlich jederzeit manuell über den Button
   **Run workflow** gestartet werden.

4. Nach erfolgreichem Lauf (ein paar Minuten, da Rust auf dem Runner kompiliert wird)
   findest du im jeweiligen Workflow Lauf unter **Artifacts** die Datei
   `ki-kennzeichner-windows-installer` zum Herunterladen, darin enthalten die fertigen
   `.exe` (NSIS) und `.msi` Installer.

## Später: automatische GitHub Releases

Aktuell lädt der Workflow den Installer nur als Artifact hoch (30 Tage verfügbar,
Standard GitHub Einstellung). Falls gewünscht, kann ich den Workflow so erweitern,
dass bei einem Versions Tag automatisch ein GitHub Release mit dem Installer als
Anhang erstellt wird. Einfach Bescheid geben.
