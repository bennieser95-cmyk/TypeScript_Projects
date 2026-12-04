# Fokus – Task-Tracker

Ein lokaler Task-Tracker mit Angular und einer Express-API, vollständig in TypeScript. Aufgaben lassen sich erstellen, bearbeiten, löschen, nach Status filtern und durchsuchen. Status, Priorität und ein optionales Fälligkeitsdatum helfen beim Organisieren.

## Start

Voraussetzung: Node.js 20.19+ oder 22.12+ (für den direkten TypeScript-Start des Backends Node.js 22.18+). Empfohlen wird eine aktuelle Node.js-LTS-Version.

```powershell
cd task-tracker
npm install
npm run dev
```

Anschließend `http://localhost:4200` im Browser öffnen. Das Angular-Entwicklungstool leitet API-Anfragen an das Backend auf Port 3000 weiter.

`npm run build` erstellt beide Anwendungen; `npm test` führt die Backend-Tests aus. Das kompilierte Backend kann mit `npm run start -w backend` gestartet werden. Der Produktions-Build des Frontends benötigt einen Webserver, der `/api` an das Backend weiterleitet.

Die Daten werden lokal in `backend/data/tasks.json` gespeichert und bleiben nach einem Neustart erhalten. `TASKS_FILE` und `PORT` können beim separaten Backend-Start gesetzt werden; der Entwicklungs-Proxy erwartet standardmäßig Port 3000. Die Anwendung ist für lokale Nutzung gedacht: Sie bietet keine Benutzerverwaltung oder Authentifizierung und das Backend bindet nur an `127.0.0.1`.