# Prüfstand

Der Prüfstand baut eine Farm aus dem Katalog auf dem offiziellen Bedrock-Server auf, lässt sie im Zeitraffer laufen
und zählt, was in ihren Behältern und beim Testspieler landet. So zeigt sich, ob ein Bauplan wirklich funktioniert.

Hier liegen nur unsere eigenen Skripte. Der Server gehört Mojang. Du lädst ihn selbst herunter, und er kommt nie ins
Projekt: Die Ordner `server/` und `ergebnisse/` lässt Git aus.

Die App braucht den Prüfstand nicht. Du kannst auch Claude Code bitten, eine Farm damit zu prüfen. Nur der EULA musst
du selbst zustimmen.

## Einrichten

Nötig sind Linux, [Node.js](https://nodejs.org/) 22 oder neuer und einmal `npm install`. Erprobt ist Ubuntu 24.04.
Unter Windows könnte es mit WSL gehen, das ist aber nicht ausprobiert.

1. Den Zeitraffer installieren:

   ```bash
   sudo apt install faketime unzip
   ```

2. Die [Minecraft-EULA](https://www.minecraft.net/eula) lesen. Lade den Server nur, wenn du ihr zustimmst.

3. Den Server im Browser herunterladen. Die [Download-Seite](https://www.minecraft.net/en-us/download/server/bedrock)
   bietet die neueste Fassung an, du brauchst die für Linux (Ubuntu). An ältere kommst du über ihre feste Adresse, zum
   Beispiel [1.26.62.1](https://www.minecraft.net/bedrockdedicatedserver/bin-linux/bedrock-server-1.26.62.1.zip) und
   [1.26.71.1](https://www.minecraft.net/bedrockdedicatedserver/bin-linux/bedrock-server-1.26.71.1.zip).

4. Die Datei entpacken. Der Ordner heißt wie die Version im Spiel, also ohne die 1 am Anfang und ohne die letzte Zahl:

   ```bash
   mkdir -p pruefstand/server && unzip -q ~/Downloads/bedrock-server-1.26.71.1.zip -d pruefstand/server/26.71
   ```

## Eine Farm prüfen

```bash
npm run pruefstand -- zuckerrohr-doppelreihe
```

| Zusatz | Wirkung |
|---|---|
| `--server 26.62` | nimmt diese Version, sonst die neueste |
| `--ort 2` | misst nur an Ort 2, das geht schneller |
| `--hilfe` | zeigt eine Übersicht |

Ein Lauf dauert ein paar Sekunden bis eine Viertelstunde. Kommt der Rechner beim Zeitraffer nicht hinterher, dauert es nur
länger: Die große Eisenfarm lieferte mit 6-facher und mit 40-facher Zeit gleich viel. Mehrere Läufe zugleich gehen auch,
bei vier Prozessorkernen höchstens drei:

```bash
printf '%s\n' rinderfarm wollfarm eierfarm | xargs -P 3 -I{} npm run pruefstand -- {}
```

### Das Ergebnis

Am Ende steht „Bestanden.“ oder „NICHT bestanden.“ mit den Gründen. Bestanden heißt:

- Jeder Block kam so an, wie er im Plan steht.
- Im Mittel aller Orte kamen mindestens drei Viertel von dem zusammen, was der Katalog unter `test` nennt, und kein
  einzelner Ort lag weit darunter. Wo nur wenig zusammenkommt, darf es etwas mehr abweichen, denn da wirkt der Zufall
  stärker.
- Solange der Katalog keine Werte nennt, hat jeder Ort etwas geliefert. Geht es nicht um Ertrag, braucht der Auftrag
  stattdessen eigene Prüfungen.
- Alles, was der Auftrag zusätzlich prüft, stimmt (✓), und der Testspieler lebt noch.

Jede Meldung aus dem Spiel steht danach in `pruefstand/ergebnisse/`.

## Eine neue Farm prüfen

1. Leg die Farm mit Bauplan in `data/farms/<id>.json` an, noch ohne `test`.
2. Schreib den Auftrag `pruefstand/auftraege/<id>.js`. Such dir als Vorlage den einer ähnlichen Farm.
3. Lass ihn auf 26.62 und auf der neuesten Version laufen. Kurze Läufe zum Suchen von Fehlern, ganze Spielstunden zum
   Schluss.
4. Trag das Mittel beider Versionen in `test` ein, dazu ehrlich die Bedingungen. Liefert die Farm nicht, kommt ihr
   Bauplan nicht in den Katalog.
5. Prüf knifflige Stellen mit einem zweiten Auftrag `<id>.nachbau.js`, siehe „Nachbauen“.
6. `npm run check` meldet, wenn einer Farm mit Bauplan der Auftrag fehlt.

## Aufträge schreiben

Dieser Auftrag hier genügt für eine Pflanzenfarm, die allein läuft:

```js
export default {
  tempo: 60,
  duration: 144_000,
  commands: ['gamerule dodaylightcycle true'],
};
```

| Feld | Bedeutung |
|---|---|
| `tempo` | So viel schneller läuft die Zeit. Pflanzen und Redstone bis 60, alles mit Tieren, Monstern oder Dorfbewohnern bis 40. |
| `duration` | Laufzeit in Ticks. 20 sind eine Sekunde, 24.000 ein Spieltag, 72.000 eine Spielstunde. Ohne Angabe endet der Lauf mit `run`. Dann wird der Ertrag nur angezeigt, nicht gewertet, und der Auftrag braucht eigene Prüfungen mit `t.check`. |
| `warmup` | So viele Ticks der Laufzeit vergehen, bevor gezählt wird. |
| `commands` | Spielbefehle vor dem Aufbau. Ohne sie ist es immer Mittag, ohne Wetter und ohne Monster. |
| `meadow` | So breit ist die Wiese rund um die Farm. Ohne Angabe steht sie in der Luft. |
| `places` | Eigene Orte statt der vier üblichen, mindestens 100 Blöcke auseinander, mit `rot` (Vierteldrehungen) und `mirror` (gespiegelt). |
| `dimension` | Andere Dimension als die der Farm: `overworld`, `nether` oder `the_end`. |
| `built` | Nur zum Nachbauen: So viele Ebenen stehen schon, 0 heißt leere Wiese. |
| `run(t)` | Was während der Messung geschieht. |
| `end(t, result)` | Letzte Prüfungen, wenn die Zeit um ist. |

Orte schreibst du als `[x, y, z]`, so wie sie im Bauplan stehen: x ist die Spalte, z die Zeile, y die Ebene. Gezählt wird
ab 0, Ebene 1 ist also `y = 0`. Um Drehen und Spiegeln kümmert sich der Prüfstand.

Mit `t` bedienst du das Spiel. Das meiste erklärt sich in den vorhandenen Aufträgen:

| Werkzeug | Zweck |
|---|---|
| `await t.join(ort, { mode, look })` | stellt den Testspieler hin |
| `await t.wait(ticks)`, `await t.until(tick)`, `t.every(ticks, …)` | warten oder regelmäßig etwas tun |
| `await t.summon('cow', ort, { count })`, `await t.villager(ort)` | Tiere, Monster und Dorfbewohner |
| `t.put(ort, 'shears', 1)`, `t.drop(ort, 'wheat', 64)` | in einen Behälter legen, auf den Boden werfen. Was erst nach dem ersten `await` in einen Behälter kommt, zählt als Ertrag mit. Leg Zutaten deshalb davor hinein oder gib einen `warmup` an. |
| `t.fight(von, bis, { weapon })` | schlägt zweimal pro Sekunde nach dem nächsten Mob zwischen `von` und `bis`, den der Testspieler von seinem Platz aus sieht und erreicht |
| `await t.feed('cow', von, bis, 'wheat')` | lockt die Tiere zwischen `von` und `bis` mit dem Futter an und klickt jedes große an, das nah genug steht |
| `t.dig(ort, { item })`, `await t.use(ort, { item, face })` | abbauen, anklicken |
| `await t.setSpawner(ort, 'blaze')` | stellt einen Spawner ein |
| `t.collect(ort)`, `t.gained('lava_bucket')` | leert eine volle Truhe oder zählt etwas von Hand zum Ertrag |
| `t.content(ort)`, `t.count()`, `t.mobs('sheep', von, bis)`, `t.block(ort)` | nachsehen |
| `t.check('Text', stimmt, wert)` | Prüfung, die über „Bestanden“ mitentscheidet |
| `t.log(wert)`, `t.watch(ort)` | Fehlersuche: `watch` meldet jede Änderung eines Blocks |
| `t.command('fill {0,1,0} {4,1,4} glass')` | Spielbefehl, in geschweiften Klammern stehen Orte aus dem Plan |

Alles Weitere steht in `pack/scripts/main.js`. Über `t.mc` und `t.dim` kommst du an die ganze
[Script API](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/) von Minecraft.

### Nachbauen

Aufträge mit `.nachbau.js` am Ende prüfen, ob man die Farm mit der Hand bauen kann. Der Testspieler stellt sich hin,
schaut auf einen Punkt und klickt. Danach wird das Ergebnis mit dem Plan verglichen:

```js
await t.join([-2, 0, 1]);
await t.build([
  { item: 'chest', stand: [-2, 0, 1.5], aim: [0.5, 0, 1.5], result: [0, 0, 1] },
  { item: 'hopper', stand: [3, 0, 1.5], aim: [1, 0.5, 1.5], result: [1, 0, 1], sneak: true },
]);
```

`stand` ist der Platz der Füße, `aim` der Punkt, auf den er schaut, und `result` der Block, der entstehen soll. Eine
Blockmitte ist zum Beispiel `x = 1.5`. Schleichend etwas setzen kann der Testspieler nicht. Bei `sneak: true` prüft
der Prüfstand deshalb nur, ob er die Fläche sieht und erreicht, und setzt den Block dann selbst.

Solche Aufträge gibt es nicht für alle Farmen. Sie lohnen sich, wo Blöcke eine Richtung haben, frei in der Luft hängen
oder nur durch eine Lücke erreichbar sind.

## Was sich beim Prüfen bewährt hat

- **Mehrere Orte.** Bedrock rundet Positionen je nach Koordinate anders. Manche Farm lief an einem Ort perfekt und fiel
  am nächsten ganz aus. Darum misst fast jeder Auftrag an vier Orten in verschiedener Höhe, gedreht und gespiegelt. Im
  Nether sind es zwei.
- **Echte Hiebe vom echten Platz.** Nimm `t.fight` und probier Plätze durch. In der Lohenfarm entschied ein halber Block
  darüber, ob 200 oder 50 Ruten pro Stunde herauskamen.
- **Bis zum Erwachsenwerden messen.** Kinder und Jungtiere wachsen nach 24.000 Ticks. Wer dabei direkt an einem Zauntor
  steht, rutscht nach draußen. Zäune und volle Blöcke halten.
- **Füttern wie ein Mensch.** Tiere in einer engen Zelle stehen ineinander, und mit der Hand erreicht man nur das
  vorderste. Eine Rinderfarm brachte 96 Stück Fleisch pro Stunde, solange das Skript jede Kuh direkt fütterte. Mit echten
  Klicks kam kein einziges Kalb. Darum klickt `t.feed` wie ein Mensch, und das Spiel entscheidet, welches Tier den Klick
  abbekommt.
- **Der Testspieler muss in der Nähe sein.** Monster erscheinen nur, wenn er 24 bis 44 Blöcke entfernt steht. Weiter weg
  verschwinden sie sofort. Davor schützt nur ein echtes Namensschild, kein Name aus dem Skript. Eisengolems erscheinen
  auch direkt neben ihm, solange er höchstens etwa 55 Blöcke weg ist. An einem Spawner darf er höchstens 16 Blöcke
  entfernt sein.
- **Nether in echtem Gelände.** Auch in Höhlen, an Ufern und auf Lava in der Nähe erscheinen Monster. Zusammen sind es
  höchstens 16, dann bleiben für die Farm weniger übrig. Das Gelände ist bei jedem Lauf dasselbe.
- **Volle Truhen.** Bögen und Rüstungen stapeln sich nicht. Leere die Truhe unterwegs mit `t.collect`, sonst misst du die
  Truhe und nicht die Farm.

## Was er nicht prüft

- Ob die Bauschritte verständlich sind und in welcher Reihenfolge ein Mensch am besten baut.
- Handy, Konsole und PC. Der Server rechnet nach denselben Regeln, gemessen wurde aber nur auf ihm.
- Deine Welt. In der Oberwelt ist rund um die Testfarm nichts außer Luft. Höhlen, andere Monster oder ein Dorf in der
  Nähe können den Ertrag ändern.

## So funktioniert es

`lauf.ts` legt einen Ordner für einen einzelnen Lauf an: Verweise auf die Dateien des Servers, eine leere Welt, das
Verhaltenspaket aus `pack/` und den Bauplan als `.mcstructure`, so wie ihn auch die App exportiert. Der Server startet
mit einer schnelleren Uhr und lässt niemanden von außen auf die Welt. Im Spiel baut `pack/scripts/main.js` die Farm auf,
vergleicht jeden Block mit dem Plan, führt den Auftrag aus und meldet die Zahlen über die Konsole. Danach verschwindet
der Ordner wieder.
