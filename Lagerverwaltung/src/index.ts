import fs from "node:fs";
import path from "node:path";

const JSON_PATH = path.join(__dirname, "Artikel.json");

const standartbestant: Record<string, number> = {
    "Taschen": 79,
    "Rucksack": 80,
    "Socken": 74,
    "Hüte": 58,
    "Sonnenbrillen": 76,
    "Ketten": 62,
    "Ohrringe": 17,
    "Uhren": 85,
    "Deos": 84,
    "Parfüm": 33,
    "T-Shirts": 57,
};

function leseJSON(): { artikel: { id: number; name: string; bestand: number }[] } {
    return JSON.parse(fs.readFileSync(JSON_PATH, "utf8"));
}

function schreibeJSON(data: { artikel: { id: number; name: string; bestand: number }[] }): void {
    fs.writeFileSync(JSON_PATH, JSON.stringify(data, null, 2));
}

// Alle 2 Sekunden: zufällige Bestände setzen
setInterval(() => {
    const data = leseJSON();
    for (const artikel of data.artikel) {
        artikel.bestand = Math.floor(Math.random() * 101);
    }
    schreibeJSON(data);
    console.log("[Simulator] Bestände aktualisiert.");
}, 2000);

// Jede Sekunde: prüfen ob Nachbestellung nötig
setInterval(() => {
    const data = leseJSON();
    for (const artikel of data.artikel) {
        const standardwert: number = standartbestant[artikel.name] ?? 0;

        if (artikel.bestand === 0) {
            console.log(`[Check] ${artikel.name} ist AUSVERKAUFT → wird nachbestellt.`);
            artikel.bestand = standardwert;
            schreibeJSON(data);
        } else if (artikel.bestand < 15) {
            const reorder = standardwert - artikel.bestand;
            console.log(`[Check] ${artikel.name} ist NIEDRIG (${artikel.bestand}) → +${reorder} nachbestellt.`);
            artikel.bestand = standardwert;
            schreibeJSON(data);
        }
    }
}, 1000);

console.log("Lagerverwaltung gestartet. CTRL+C zum Beenden.");

