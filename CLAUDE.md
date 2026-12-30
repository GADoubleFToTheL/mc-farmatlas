# Farmatlas – Hinweise für Claude

Web-App (PWA), um Minecraft-Farmen nachzuschlagen und Ebene für Ebene nachzubauen.
Rein statisch, gehostet auf GitHub Pages unter `/mc-farmatlas/`. Oberfläche, Texte,
Kommentare und Commit-Messages sind auf Deutsch.

Zielsystem des Nutzers: **Bedrock Edition 26.62** (Ende 2026 ist 26.71 aktuell). Der Katalog enthält
Farmen für Bedrock und Java, jeweils klar gekennzeichnet.

## Befehle

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver |
| `npm run typecheck` | TypeScript-Prüfung (strict) |
| `npm run validate` | alle `data/farms/*.json` gegen das Schema prüfen |
| `npm test` | Vitest |
| `npm run build` | Typprüfung + Produktions-Build nach `dist/` |
| `npm run check` | alles zusammen – muss vor jedem Commit grün sein |
| `npm run import -- <datei> --trocken` | Schematic lesen und zusammenfassen (siehe `--hilfe`) |
| `npm run pruefstand -- <farm-id> --server 26.71` | Farm auf dem echten Bedrock-Server messen (siehe „Prüfstand“) |
| `npm run preview` | gebauten Stand unter `http://localhost:4173/mc-farmatlas/` ansehen |

## Regeln für Inhalte (wichtiger als alles andere)

- **Niemals Baupläne erfinden.** Ein falscher Redstone-Plan ist schlimmer als keiner.
- Kein Bauplan aus Videos, Bildern oder Beschreibungstexten ableiten. Kein eindeutiger
  Fund → `"blueprint": null` (die App zeigt „Bauplan fehlt → Schematic importieren“).
- Neue Baupläne nur mit Messung (`test`): Genau dieser Plan ist auf dem offiziellen Bedrock-Server
  gelaufen und hat geliefert (siehe „Prüfstand“). Liefert er nicht, kommt er nicht in den Katalog.
- Jede Farm braucht mindestens eine Quelle mit Link. Texte in eigenen Worten, kurze Sätze, Du-Form.
- Raten nur mit Quelle (`rate.source` verweist auf `sources`); die App zeigt „laut Quelle“.
  Gemessenes steht in `test.measured` und geht in der Anzeige vor. Zahlen nie schönen.
- Block- und Item-Namen wie im deutschen Bedrock (Repeater, Komparator, Kompostierer, Blitzstab,
  Tageslicht-Detektor). Maßgeblich ist `de_DE.lang` aus Mojangs `bedrock-samples`.
- Versionsbereich bei Anleitungen ohne Bauplan: `from` = ab wann es laut Quelle läuft, `to` = Version,
  die beim Erscheinen aktuell war oder für die ein späterer Nachbau belegt ist – nicht die nachträglich
  erhöhte Zahl im Videotitel. Bekannte Fehler (bugs.mojang.com) und Zweifel in `editionNotes.bedrock`.
- Neue Farmen starten mit `"status": "ungeprueft"`. Nur der Nutzer setzt den Status hoch.
- Fremde Schematics kommen nur ins Repo, wenn der Ersteller die Weitergabe erlaubt.
- Keine Mojang-Texturen und keine fremden Bilder ins Repo – auch nicht in Tests oder `public/`.
  Original-Texturen lädt der Nutzer selbst zur Laufzeit aufs Gerät (siehe „Texturen“).

## Konventionen

- TypeScript strict, keine `any`. Kernlogik ohne UI liegt in `src/lib/` und hat Tests.
- Intern immer Block-IDs (`minecraft:observer`); deutsche Namen nur für die Anzeige.
- Versionen nur über `src/lib/version.ts` vergleichen – nie als Text. Es gibt zwei
  Schemata (1.21.x und jahresbasiert 26.x); verglichen wird nur innerhalb einer Edition.
- Routing über Hash (`#/…`), `base` ist `/mc-farmatlas/` (siehe `vite.config.ts`).
- Mobile first: Touch-Flächen mindestens 44 px, Prüfung bei 390 px Breite und am Desktop.
- Persönliche Daten (Favoriten, Fortschritt, Notizen, Importe) nur lokal in IndexedDB.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `data/farms/` | eine JSON-Datei pro Farm |
| `src/lib/` | Kernlogik ohne UI: `schema`, `version`, `blockstate`, `structure`, `traits`, `materials`, `catalog`, `userdata`, `names`, `blockstyle`, `bedrock`, `dataversion`, `localfarm`, `transform`, `nbt`, `scenery` |
| `src/lib/textures/` | Texturpaket-Index (`pack`), Item-Bilder (`items`), TGA-Leser (`tga`), Blockmodelle (`blockmodel`), Geometrie (`meshdata`) |
| `src/lib/exporters/` | Export als `.litematic` und `.mcstructure` |
| `src/lib/importers/` | Schematic-Parser (`schematic.ts`) und echte Testdateien (`fixtures/`) |
| `src/db/` | IndexedDB (`database.ts`) und Zustand im Speicher (`store.ts`) |
| `src/features/` | `catalog`, `farm`, `viewer` (mit `three/` für die 3D-Szene), `materials`, `build`, `import`, `settings`, `textures` |
| `src/ui/` | gemeinsame Bausteine (Knöpfe, Chips, Blatt, Icons) |
| `scripts/` | Node-Skripte (`validate.ts`, `import.ts`) |
| `pruefstand/` | Messung auf dem offiziellen Server: Starter (`lauf.ts`), Verhaltenspaket (`pack/`), je Farm ein Auftrag (`auftraege/`), Anleitung (`README.md`) |

Wichtige Zusammenhänge:

- `structure.ts` ist das gemeinsame Format für Baupläne (Palette + Index-Array). Zeichenraster
  aus Farm-Dateien und später importierte Schematics werden beide dorthin übersetzt.
- `traits.ts` macht aus einem Blockzustand das, was der Viewer zeigt (Pfeil, Verzögerung, Hälfte,
  Flüssigkeit). Achtung: Bei `repeater`/`comparator` ist der Pfeil die Signalrichtung, also
  entgegen `facing`; beim Beobachter zeigt `facing` auf die beobachtete Seite.
- `materials.ts` zählt Wasser- und Lavaquellen getrennt von Items; fließende Flüssigkeit kostet nichts.
- `catalog.ts` teilt die Übersicht in Gruppen (`groupFarms`: im Bau, mit Bauplan, Anleitung, andere
  Version) und liefert die Erträge (`yieldsOf`: gemessen vor „laut Quelle“). Der Teil des Namens in
  Klammern wird zur Unterzeile (`splitName`).
- `stepsOfLayer` (ebenfalls `catalog.ts`) sucht die Bauschritte einer Ebene, `viewer/LayerSteps.tsx` zeigt sie im
  Bauplan und im Bau-Modus. Liegt ein früherer Schritt weiter oben, steht dabei „erst nach Schritt n auf Ebene m“.
  Schritte ohne `layers` erscheinen, wenn alle Ebenen abgehakt sind.
  Die Texte beschreiben immer das Original. Wo Bauschritte stehen, gehört darum `OrientationHint` dazu.
- `app/ErrorBoundary.tsx` fängt Abstürze beim Zeichnen ab, etwa wenn ohne Netz ein Programmteil fehlt.
- `db/store.ts` übernimmt bei der Rückkehr ins Fenster, was ein zweites Fenster gespeichert hat (`catchUp`). Dabei gilt, was
  in der Datenbank steht; jede Änderung muss darum sofort auch dorthin. Ließ sich die Datenbank beim Start nicht öffnen,
  schreibt `database.ts` bis zum Neuladen nichts: Die App ist dann leer und überschriebe, was gespeichert ist.
- `scenery.ts` legt den Boden unter die Farm (nicht im End und nicht bei `ground: 0`), nimmt fürs Bild
  geschlossene Dächer ab und wählt die Ecke, aus der man am meisten sieht; `viewer/three/pictures.ts`
  rendert daraus die Bilder für Übersicht und Detailseite (nur mit geladenen Texturen, Ablage in der
  Cache-API). Sehen fertige Bilder danach anders aus, die Nummer im Cache-Schlüssel dort erhöhen.
- Neue Blöcke: deutschen Namen in `names.ts`, Farbe in `blockstyle.ts` ergänzen.
  `npm run validate` gibt einen Hinweis, wenn einer Farm ein deutscher Name fehlt.

### Schematic-Import

- `importers/schematic.ts` läuft in Browser und Node. Java-Formate liest `minecraft-block-reader`
  (WebAssembly; in `vite.config.ts` aus `optimizeDeps` ausgeschlossen). `.mcstructure` lesen wir
  selbst, weil die Bibliothek Bedrock-Zustände nur lückenhaft übersetzt.
- `bedrock.ts` übersetzt Bedrock-Zustände in Java-Schreibweise. Die Zuordnung ist gegen das Wiki
  und die GeyserMC-Tabelle geprüft. Eigenheiten: Kolben zählen Richtungen anders (2 = Süden,
  3 = Norden), Wandfackeln speichern die Gegenrichtung, Türen sind um 90° gedreht. Was sich nicht
  übersetzen lässt, landet als Hinweis am Paletteneintrag – nie stillschweigend verwerfen.
- Seit 26.60 exportiert das Spiel `.mcstructure` in Version 2: `compression` = 1 heißt, `structure` ist
  ein Byte-Feld mit zlib-gepacktem NBT. Beide Fassungen liest `importSchematic`.
- Importierte Baupläne sind intern immer `stateSyntax: "java"`.
- Lokale Importe (`localfarm.ts`) liegen in IndexedDB (`userFarms`) und stecken im Backup. Ein
  Import ist entweder eine eigene Farm (`lokal-…`) oder hängt an einer Katalog-Farm ohne Bauplan
  (`import:<id>`); `data/farms.ts` führt beides zum Katalog zusammen.
- Testdateien: nur frei weitergebbare echte Dateien ins Repo (siehe `fixtures/README.md`).

### Drehen, Spiegeln, Export

- `transform.ts` dreht/spiegelt Positionen und Blockzustände (`facing`, `axis`, `rotation`,
  Seiten-Eigenschaften, Schienenformen, links/rechts bei Treppen, Türen, Truhen). Die gewählte
  Ausrichtung liegt je Farm in `farmState.orientation` (erst spiegeln, dann drehen); der Bauplan
  in der Farm-Datei bleibt unverändert.
- `exporters/litematic.ts` schreibt Litematica-Format 6 mit Datenversion 1.21 (liest jede
  aktuelle Mod-Version). Die Tests lesen jede exportierte Datei mit dem Importer zurück.
- `exporters/mcstructure.ts` nutzt `javaToBedrock` aus `bedrock.ts`. Auf dem offiziellen Server
  geprüft (26.62 und 26.71). Neue Blöcke dort nur mit belegter Zuordnung ergänzen.
- `Preview3D.tsx` (three.js) wird erst beim Öffnen der 3D-Ansicht geladen.

### Prüfstand

Einrichten, Aufträge schreiben und Ergebnisse lesen: `pruefstand/README.md`. Kurzfassung und Regeln:

- Server-Dateien und Welten nie ins Repo (`pruefstand/server/` und `ergebnisse/` sind in `.gitignore`). Der EULA muss
  der Nutzer zustimmen, bevor der Server geladen wird.
- Jede Farm mit Bauplan hat einen Auftrag `pruefstand/auftraege/<id>.js`, der auf 26.62 und auf der neuesten Version
  bestehen muss. `npm test` meldet, wenn er fehlt. `<id>.nachbau.js` prüft, ob sich
  knifflige Stellen von Hand setzen lassen.
- Zeitraffer über `libfaketime`: Pflanzen und Redstone bis 60-fach, alles mit Mobs oder Dorfbewohnern höchstens
  40-fach, sonst finden sie ihre Wege nicht mehr. Höchstens drei Server zugleich.
- Ohne Testspieler in der Nähe erscheint nichts: Monster nur in 24 bis 44 Blöcken Abstand, Eisengolems auch direkt neben
  ihm und bis etwa 55 Blöcke weit, am Spawner höchstens 16 Blöcke entfernt.
- Jede Farm mit Tieren, Monstern oder fließenden Items an mindestens vier Orten der Welt messen und dabei auch die Höhe
  wechseln: Bedrock rundet Positionen je nach Koordinate anders. Pläne, die an einem Ort perfekt liefen, fielen am
  nächsten ganz aus. Auch gedreht und gespiegelt messen, denn die App bietet beides an. Die vier Standardorte tun das.
- Wo der Spieler zuschlägt, mit `t.fight` vom echten Platz aus messen und Plätze durchprobieren. In der Lohenfarm
  entschied ein halber Block über 200 oder 50 Ruten pro Stunde.
- Wo Tiere gefüttert werden, `t.feed` nehmen: Es klickt wie ein Mensch. Tiere in einer engen Zelle stehen ineinander, und
  jeder Klick trifft nur das vorderste. Eine Rinderfarm, die das Skript direkt fütterte, wäre für Menschen wertlos gewesen.
- Die Zuchtpause dauert auf Bedrock gut eine Minute (gemessen), nicht fünf wie in Java.
- Wo Kinder oder Jungtiere groß werden, über das Erwachsenwerden hinaus messen (nach 24.000 Ticks) und kein Zauntor in
  die Wand setzen: Wer direkt am Tor steht, den schiebt Bedrock beim Wachsen nach draußen (so gemessen). Ein Zaun hält.
- Farmen im Nether in echtem Gelände messen, nicht nur im leeren Raum: Höhlen, Ufer und Lava in der Nähe
  belegen die Obergrenze von 16 Monstern.
- In Bedrock wachsen Pflanzen langsamer als in Java (Zufallstakt 1 statt 3). Java-Raten nie übernehmen.

### Texturen („Wie im Spiel“)

- Einstellung `settings.textures`: `aus` (eigene Farben, Standard) oder `original`. Bei `original`
  lädt `features/textures/textureStore.ts` die Bilder aus Mojangs `bedrock-samples`
  (feste Version `PACK_VERSION` in `lib/textures/pack.ts`) und legt sie in der Cache-API des
  Geräts ab. Geladen wird nur, was die Baupläne brauchen; nichts davon kommt ins Repo.
  Nach einem App-Update lädt `usePack.ts` im Hintergrund nach, was für neue Farmen fehlt (`isPackComplete`).
- `TexturePrompt.tsx` bietet das Laden direkt am Bauplan und im Bau-Modus an (ein Tipp);
  `install.ts` ist der gemeinsame Ablauf für Prompt und Einstellungen. Er schaltet erst um, wenn alles geladen ist,
  denn fehlende Texturen zeichnet die App rosa.
- `pack.ts` liest `blocks.json` und `terrain_texture.json` (Block → Texturschlüssel → Pfad).
  Java-IDs, die in Bedrock anders heißen, stehen dort in der Alias-Tabelle.
- `blockmodel.ts` baut je Blockzustand ein Modell aus Quadern/Kreuzen in 1/16-Einheiten, erst
  `rotX`, dann `rotY`. Standardlage ist „zeigt nach Süden“ bzw. wie im Java-Modell. Neue Formen
  hier ergänzen und in `blockmodel.test.ts` die Ausrichtung prüfen (Kolbenkopf, Beobachter-Gesicht).
  Ohne Paketeintrag gibt es einen farbigen Würfel (`three/models.ts`).
- `three/blockScene.ts` zeichnet instanziert, mit blassen „Geister“-Ebenen über der aktuellen;
  `three/tiles.ts` rendert daraus die Kacheln für die Ebenen-Ansicht und die Legende.
- Sichtprüfung nur mit echtem Paket möglich: `npm run build`, `npm run preview`, in den
  Einstellungen laden, dann 3D-Ansicht und Bau-Modus bei 390 px ansehen.

## Datenschema

Quelle der Wahrheit ist `src/lib/schema.ts` (zod). Kurzfassung:

- Steckbrief: `id` (= Dateiname), `name`, `category`, `outputs` (Item-IDs, XP = `farmatlas:xp`),
  `editions` (`java`/`bedrock` je `{from, to}`), `difficulty` 1–5, `rate`, `status`
- `requirements`: Dimension, Biom, Y-Höhe, Sonderort, AFK, Mobs, Simulationsdistanz, Chunk-Grenzen
- Texte: `principle`, `steps` (mit `layers`, 1 = unterste Ebene), `pitfalls`, `editionNotes`.
  Schritte in der Reihenfolge, in der gebaut wird. Was nach dem letzten Block kommt (Wasser, Tiere,
  Warteplatz), gehört zur obersten Ebene oder bekommt keine `layers`.
- `blueprint` (oder `null`):
  - `palette`: ein Zeichen → Blockzustand, `.` ist immer Luft
  - `layers[y][z]`: eine Zeile als Text, ein Zeichen pro Block
  - Achsen: x = Spalte (Westen → Osten), z = Zeile (Norden oben), y = Ebene (unten → oben)
  - `start`: nullbasierter Startblock, darf nicht Luft sein
  - `stateSyntax`: `java` (`minecraft:repeater[facing=north,delay=2]`) oder `bedrock`
  - zweites Format `"format": "indexed"` für große Importe: `size`, `palette` als Liste
    (Index 0 = Luft) und `runs` (Paare aus Palettenindex und Anzahl, Reihenfolge y → z → x)
  - optional `containers`: Inhalt von Behältern je Position (z. B. Filter-Items)
  - optional `ground`: so viele der untersten Ebenen liegen im Boden, 0 = schwebt frei (für Bild, Hinweis und
    die Angabe „im Boden, 3 tief“ unter der Ebene)
- `blueprintOrigin` (Pflicht bei Bauplan): `quelle` (aus der Quelle übernommen),
  `standarddesign` (eigene Umsetzung eines Standarddesigns) oder `import`, jeweils mit Erklärung
- `test` (nur mit Bauplan): `edition`, `versions`, `date`, `hours` (Laufzeit je Version mal Anzahl der
  Versionen), `measured` (`{item, perHour}`, leer bei reiner Funktionsprüfung) und `conditions`
- `icon`: Symbol in der Übersicht für Farmen ohne `outputs` (Lager, Zucht, Werkstatt)
- `extras`: was nicht im Bauplan steht (Wassereimer, Mobs, Werkzeug)
- `sources`, optional `schematics` (bekannte Downloads samt Zugangsart)

Maße und Materialliste werden aus dem Bauplan berechnet und stehen nicht in der Datei.
Nur Farmen ohne Bauplan dürfen `size` (laut Quelle) angeben.

## So fügst du eine neue Farm hinzu

1. Quelle prüfen: Ist das Design eindeutig und passt es zu Edition und Version?
2. Datei `data/farms/<id>.json` anlegen; `id` in Kleinbuchstaben mit Bindestrichen.
3. Steckbrief, Voraussetzungen und Texte ausfüllen (eigene Worte, Quelle verlinken).
4. Bauplan nur eintragen, wenn er gesichert ist und auf dem Server geliefert hat (`test`, samt Auftrag in
   `pruefstand/auftraege/`) – sonst `"blueprint": null`. Ebene 1 ist die unterste, Norden ist oben, jede Zeile gleich lang.
5. `"status": "ungeprueft"` setzen.
6. `npm run validate` – meldet Tippfehler im Raster, unbekannte Kürzel und falsche Zustände.
7. In der App ansehen (`npm run dev`), dann `npm run check` und committen.

## Deployment

`.github/workflows/deploy.yml` prüft jeden Push (Typen, Daten, Tests, Build) und
veröffentlicht nur von `main` und nur bei grünem Ergebnis.
