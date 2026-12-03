# The Lantern Hour: Design lock

Stage 2 of `docs/GAME_STANDARD.md`. Everything here was decided before any scene prose was written. Numbers marked *tuned* were adjusted after the siege simulation in `tests/siege.test.ts`; the values below are the final ones.

---

## 1. Premise and stakes

**Who you are.** Winifred "Win" Askew, 24, from Leigh-on-Sea. She learned valves at the bench of her father's shop, Askew Radio & Television on Elm Road, and is the only engineer in Essex who would take a three-week relief shift on a sea fort in November. Second person, present tense.

**What she wants.** At first, only to do the job: keep Radio Halcyon on the air, log the off-air checks, go home with £36 and a story. Within a day she wants to know why the station's late-night voice, Cosmo Dane, is on the air from somewhere he can't be, and why everyone on the fort is lying about him.

**What stands in the way.** The station's owner, Dickie Fane, sold Halcyon's transmitter to a rival, Vernon Stroud of Radio Caravel, took £4,000 in fivers, and never delivered. Stroud is coming on Thursday night at slack water to take it by force. Fane wants him to: he has told the insurers to expect "piracy" and will be paid twice. The station manager, Gordon Teague, has orders to let it happen. Cosmo found out, threatened to tell the listeners, and was "sent ashore". He never went. He is hiding on the cut-off searchlight tower with a homemade transmitter and a sprained ankle, calling his listeners in a code made of records.

**What is lost if she fails.** Halcyon goes silent for good, the crew are thrown off the fort with nothing, Fane collects twice, and depending on what Win did, Cosmo is either found by Stroud's men or never found at all.

---

## 2. Endings

Four endings, each a different outcome for the station and for at least one person. Exact conditions are computed in story data; the siege outcome comes from the siege mechanic's `held` or `fell` branch.

| Id | Title | Condition | Outcome |
|---|---|---|---|
| `ending_lantern` | **The Lantern Hour** (fullest) | Siege held **and** the fleet answered **and** Cosmo spoke on air (`flag:fleet_answered & flag:cosmo_on_air`). | At first light the Leigh cockle boats come out of the murk and stand off the fort with their lights on. Stroud goes home. Fane's double sale has gone out live, so the insurance claim dies and Fane sells his share to the crew for a pound. Cosmo is back on air; Win stays on as engineer. Epilogue: 14 August 1967, the Marine Offences Act, the last broadcast. |
| `ending_held` | **Holding the Fort** | Siege held, without both the fleet and Cosmo on air. | The boarders run out of tide and nerve and leave at dawn. The station survives the night but not Fane, who sells the fort in January to a man who switches it off. Win goes home to Leigh. Variants for: boats came without Cosmo; Cosmo found but never on air; Cosmo never found (he walks off the searchlight tower a week later, alive). |
| `ending_dead_air` | **Dead Air** | Siege lost and the player accepts it rather than retrying. | Stroud's men carry the transmitter's guts down the ladder. Halcyon is silent at 1321 kc/s; Caravel is louder by spring. The crew go ashore on the Kittiwake. Variants for whether the boats arrived too late to help, and for Cosmo. |
| `ending_handover` | **The Quiet Hand-over** | Win takes Gordon's £50 to stay in her bunk and keeps her word. | No fight. Halcyon becomes a Caravel relay and is switched off within a month. If Win found Cosmo, Stroud's men find him too, and his biscuit-tin transmitter goes into the sea. The money buys Win a secondhand Morris Minor and nothing else. |

The fullest ending takes the most attention: finding Cosmo (two routes, both clued), bringing him across to the control tower, keeping the transmitter alive (persuade Gordon or find the spare valve), and keeping the fleet appeal going while defending the doors. Cracking the code makes the appeal faster but isn't strictly required.

---

## 3. Cast

Covered-names test: each voice below has its own rhythm, vocabulary and tic.

**Gordon Teague**, 52, station manager. Ex-Merchant Navy radio officer (Blue Funnel Line, twenty years), keeps the advertising ledger like a ship's log.
- *Wants:* the job, and the share of the sale Fane promised him, which is the only pension he will ever get.
- *Hiding:* Fane's telegram ordering no resistance; that he told the crew Cosmo went ashore when he only assumed it.
- *Speech:* clipped, procedural, numbered. "Right." "Noted." Counts things off. Nautical habit words (deckhead, galley, turn to). Never swears; says "blast" when moved.
- *Sample:* "Two things. The generators want feeding every four hours, and nobody goes near the searchlight tower. That isn't a rule. That's arithmetic."

**Lenny Baptiste**, 29, breakfast and afternoon presenter. Born in Port of Spain, raised in Ladbroke Grove, the best natural broadcaster on the fort and knows it.
- *Wants:* to be taken seriously; a job at the BBC's rumoured new pop network; to never, ever be on a boat again.
- *Hiding:* he can't swim and is frightened of the sea; he has a letter from Caravel offering him a job "once Thursday's business is concluded".
- *Speech:* fast, musical, does voices, nicknames ("captain", "chief", "Miss Engineer"), answers questions with questions, jokes when frightened.
- *Sample:* "Eleven weeks on a tin table in the sea, captain. I have seen things. Mostly Gordon in a vest."

**Dorrie Nunn**, 61, cook. Whitstable widow from an oyster family; came aboard because her late husband's nephew wired the generators.
- *Wants:* everyone fed, and Cosmo kept alive until somebody sensible arrives.
- *Hiding:* she carries a tin of food across to the searchlight tower every night.
- *Speech:* Kentish, short sentences, food as love and as threat, her own proverbs, "my lamb", "duck". Answers awkward questions by asking if you've eaten.
- *Sample:* "Eat that. I didn't carry a sack of King Edwards up forty foot of ladder to watch you push it round a plate."

**Cosmo Dane** (born Desmond Purefoy, Walsall), 38, presenter of *The Lantern Hour*, midnight to three.
- *Wants:* to keep talking to the people who are awake when nobody else is: lighthouse keepers, bakers, nurses on nights, the Leigh boats on the night tide.
- *Hiding:* everything, at first. Then: that he is frightened, that he is proud of the tin transmitter, that he hasn't spoken to his daughter in six years.
- *Speech:* on air, a slow velvet voice in long sentences, calls listeners "lamplighters", quotes lyrics. Off air: quick, vain, self-mocking, theatrical sighs, then sudden plainness.
- *Sample:* "Good evening, lamplighters. It's six minutes past one, the sea is doing that thing again, and I am, against all advice, still here."

**Alfie Rudd**, 47, skipper of the tender *Kittiwake*, out of Old Leigh. Knew Win's father; drank with him at the Peterboat.
- *Wants:* a new engine for the Kittiwake before the old Kelvin dies under him.
- *Hiding:* Stroud is paying him to carry the boarding party.
- *Speech:* almost none. Weather first, then the point. Estuary vowels, calls Win "gel", ends conversations by turning away.
- *Sample:* "Wind's backing. You want to be up that ladder before it does."

**Vernon Stroud**, 56, owner of Radio Caravel. Former wrestling promoter. Genial, enormous, cricket metaphors, never raises his voice.
- *Wants:* what he paid for.
- *Hiding:* that he was genuinely cheated and is less of a villain than he would like Fane to think.
- *Speech:* cordial menace, sporting terms ("a fair innings", "play the ball"), first names immediately, calls the fort "your little tea table".
- *Sample:* "Nobody needs to get a scratch, Miss Askew. I'm a sporting man. I want what I paid for, and I paid for it in fivers."

**Dickie Fane** (offstage, one radiotelephone call). Owner of Halcyon. Charm in a camel coat; Mayfair voice; never finishes a sentence that might be quoted.

---

## 4. World

Black Deep Fort: seven towers on concrete legs sixty feet above the water at high tide, eight miles off Shoeburyness. Catwalks link each outer tower to the control tower. The searchlight tower stands apart; its catwalk was carried away by a coaster in 1963. An old armoured power cable still runs from the gun tower G4 to the searchlight tower. Scene groups:

1. **The Kittiwake** — the tender, wheelhouse, its radiotelephone board ("Kittiwake / work 2054").
2. **The ladder and landing** — Bofors tower landing stage, the ladder, the derrick.
3. **Bofors tower: generator room** — two Lister diesels, day tanks, water trap, fire pump.
4. **Bofors tower: the magazine** — locked with Paley's combination padlock; spares in tins.
5. **Control tower: corridor and Gordon's office** — the ledger, the locked drawer, the tea caddy.
6. **Control tower: the studio** — two Garrard decks, the cartridge machine, the ident jingle.
7. **Control tower: the transmitter room** — the 1-kilowatt transmitter, the 4-400A final valve, Paley's notebook.
8. **Control tower: the radio room** — the R1155 receiver, the loop aerial mount, the station log.
9. **Gun tower G1: crew quarters** — bunks; Win gets Cosmo's.
10. **Gun tower G2: mess and galley** — Dorrie's kingdom, the Rayburn, the tin box.
11. **Gun tower G3: the record library** — 4,000 singles, index cards with labels, the sign-out book.
12. **Gun tower G4: derelict** — stripped bunks (timber), the start of the cable to the searchlight tower, binocular lookout.
13. **The cable** — sixty yards of armoured cable over open water, with Cosmo's rope rigged along it.
14. **Searchlight tower** — Cosmo's hideout: the old projector, a primus, records, the biscuit-tin transmitter.
15. **The catwalks at night** — west catwalk (Bofors to control), north catwalk (G1 to control), the roof hatch above the studio.
16. **Off the fort, on the air** — the signal world heard through the receiver: BBC long wave, Radio Luxembourg, North Foreland Radio, the Sunk lightvessel beacon, the trawler band, Caravel.

Connections: the Bofors tower is where boats land; west catwalk to control; control to G1, G2, G3 by the north, east and south catwalks; G3 to G4 by a short outer catwalk; G4 to the searchlight tower by the cable only.

---

## 5. Items, clues and puzzles

### Items
`club_card` (Lamplighters' Club card), `loop_aerial` (R1155 DF loop), `timber` (bunk boards for barricades), `spare_valve` (4-400A from Paley's tin), `fifty_pounds` (Gordon's envelope), `telegram` (Fane's telegram, if taken).

### Puzzle A: The Lantern code
- **Solution:** Cosmo's Tuesday-night playlist decodes, by record label, to *TROUBLE ABOARD · THURSDAY · SLACK WATER · ALL BOATS · STAND BY*. Solved flag: `code_solved`.
- **Mechanism:** each record's label (from the library index cards) maps to a meaning on the back of the Lamplighters' Club card. The decode desk asks the player to assign a meaning to each of the five records; any wrong line is rejected without penalty.
- **Clues (all three needed, each obtainable):**
  1. The playlist: Cosmo names each record on Tuesday's ghost broadcast (`sig_ghost_tue`, critical path, always heard).
  2. The label of each record: library index cards (`a2_library`, available Tuesday or Wednesday; also visible in Act I if the player visits G3).
  3. Label-to-meaning key: the Lamplighters' Club card (`a1_bunk` or `a2_bunk_search`).
  4. Corroboration: Cosmo himself says "everything in this business is labels" (`a2_tower7`), and trawler chatter mentions "reading the Lantern" (`sig_trawlers`).
- **Records** (all fictional): "Southend Girl" by The Hollow Pines (HMV → *trouble aboard*); "Thursday's Child Again" by Maxine Rook (Pye → *Thursday*); "Undertow" by The Saltings (Decca → *slack water*); "Everybody Row" by Johnny Calder and the Pilots (Fontana → *all boats*); "Keep the Light On" by The Merriweathers (Parlophone → *stand by*). Decoys on the card: Columbia → *keep away*, Philips → *listen tomorrow*, Stateside → *I am safe*. The index also lists near-miss titles on other labels ("Southend Boy" by The Cedars on Columbia, "Undertow Blues" on Philips) so the player has to read carefully.

### Puzzle B: Paley's padlock
- **Solution:** 2-2-7. Opens the magazine (`flag:magazine_open`), which holds the spare 4-400A valve.
- **Clues:**
  1. Paley's notebook in the transmitter room: "Spares in the magazine, in the tins. Combination is the number we go by. Same as the jingle, Gordon, try to remember it." (`a1_txroom`).
  2. The station jingle: "Two-two-seven, Radio Halcyon" (`a1_studio`, and again in `sig_halcyon_own`).
  3. Alfie in Act I: Paley "kept everything in tins" (`a1_alfie_paley`), pointing at the magazine.
- **Mechanism:** three wheels, 0-9 each. Wrong combinations do nothing but rattle. There's no limit and no penalty; the clue is the point.

### Finding Cosmo (deduction, two routes)
- **Route 1, Dorrie:** notice the extra plate and the tin (`a2_dorrie_galley`), win her trust (dorrie ≥ 2), ask her straight on Wednesday (`a2_dorrie_ask`). She takes you across at the end of the night watch.
- **Route 2, alone:** take a DF bearing on the ghost signal with the loop aerial (`loop_aerial` from the Bofors stores, used on the Tuesday night watch) **or** spot the fresh rope on the cable from G4 (`a2_g4_lookout`). Either opens "Go to the searchlight tower yourself".
- Supporting clues: Alfie waited twenty minutes on Sunday and nobody came down the ladder; Cosmo's razor is still in the bunk; five records signed out "C.D." after he "left".

### Other knowledge
- The boarding time: the Caravel–Kittiwake radiotelephone call on 2054 kc/s Wednesday night (critical path; the frequency is pencilled in Gordon's log from the start and painted on the Kittiwake's wheelhouse board).
- Fane's telegram in Gordon's drawer (`a2_gordon_desk`); the key is in the tea caddy, seen while helping Gordon with the ledger.
- Lenny's Caravel letter (`a2_lenny_letter`, needs lenny ≥ 2).

---

## 6. Mechanic rules

### 6.1 The receiver (primary)

- **Ranges:** LONG 150–300 kc/s, MEDIUM 500–1600 kc/s, SHIP 1600–4000 kc/s. The dial is a horizontal slide-rule glass; drag anywhere on it, or use the fine-tune keys (1 kc/s on LONG and MEDIUM, 2 kc/s on SHIP; Shift or the outer keys move ten times as far). Keyboard: ←/→ tune, Shift+←/→ coarse, [ and ] change range.
- **Signals** are data (`story/signals.json`): range, centre frequency, width (kc/s), strength 0–1 (never below 0.88, so every signal can lock on its range's tuning grid; `tests/receiver.test.ts` checks this), kind (`voice`, `music`, `morse`, `beacon`), and the scene they play. A scene lists which signals are on the air at that moment.
- **Signal strength** at the needle: `s = strength × exp(−((f − f0) / width)²)`, the maximum over the signals on air. The magic eye closes with `s`; static falls as `1 − s`; the signal's own sound rises with `s`.
- **Lock:** when `s ≥ 0.86` and the needle has been still for 0.7 s, the signal locks: a soft bell, the transcript prints into the log, and the signal is marked heard. A lock never needs speed; holding still is enough.
- **Teaching by doing:** the first night opens with two tasks whose frequencies are already pencilled on the glass (your own station at 1321, the forecast at 200). Only then does the eye flicker on something unmarked.
- **Pencil marks:** a frequency becomes a pencil tick on the glass once the player has learned it in the story (`know_` flags) and turns into a ringed tick once heard.
- **Hints:** the log's "Stuck?" line gives progressively plainer hints for the current goal, never the answer to a puzzle on the first tier.

### 6.2 The boarding (secondary, high intensity)

Rules live in `story/siege.json` and `src/siege/rules.ts`. One turn is thirty minutes.

- **Clock:** 8 turns, 01:30 to 05:30. Surviving the last turn wins: the tide turns and the gale makes their boat unable to lie alongside.
- **Boarders:** 8 men, 6 if Alfie turned (he "loses" the long ladder). Morale starts at 9. They come up the ladder a few at a time: 3 can push on turn 1, 5 on turn 2, all of them after that; at morale 5 or below one man hangs back, at 3 or below two. *tuned*
- **Approaches to the transmitter room:** West door (from the Bofors tower, where they land), North door (from G1), Roof hatch (open from turn 3, once they have climbed round).
- **Their plan:** each turn they split their men across open approaches, favouring the one that looked weakest last turn (lowest defence minus damage), with a seeded random lean. You see the plan before you place the crew: exact numbers if the generator is running (floodlights), only "most of them at the west door" if it isn't.
- **Crew** (who is available depends on the investigation):
  - Win: strength 2, voice 1. Always.
  - Dorrie: strength 2. Always.
  - Lenny: strength 1, voice 2. Only if won over (`lenny_ally`); otherwise he locks himself in the record library.
  - Gordon: strength 2. Only if he broke with Fane (`gordon_ally`).
  - Cosmo: strength 0, voice 3. Only if brought across to the control tower (`cosmo_aboard`).
- **Posts:** West door, North door, Roof hatch, Generator, Microphone. One post per person per turn; anyone unassigned rests (no effect).
- **Defence at a door** = the door's own base (West 1, North 2 (it's a blast door), Roof hatch 0) + sum of strengths there + barricade (if you stripped the timber: +2 on the West door, and +1 on the roof hatch from the spare planks) + hose (+2 at the West door if the hose is rigged, the generator is up and at least one person is there to hold the branchpipe). A party thrown back from a door the hose is working on loses one extra point of nerve.
- **Resolution** at each door with `p` men pushing and defence `d`: if `p > d` the door takes damage, 1 point (2 if `p − d ≥ 3`); if `p ≤ d` and `p > 0` they fall back and morale drops 1 (2 if `d − p ≥ 2`). A door at 3 damage is breached: the siege is lost.
- **Generator:** must be tended at least every 2 turns (every 3 if Win bled the injectors properly at dusk). Untended past that, it fails: no floodlights (vague intel), no transmitter, no hose. One turn with someone at the Generator restarts it for the next turn.
- **Microphone:** if the transmitter is on (Gordon never pulled the valve, or Win fitted the spare) and the generator is up, the person at the microphone adds their voice to the appeal. The appeal needs 6 points (4 if the coded records are queued, because the boats already know what the records mean). When it completes, the fleet sets out and arrives 4 turns later (3 if Alfie turned and is rounding them up), ending the siege. Cosmo on the microphone with the transmitter live sets `cosmo_on_air`. *tuned*
- **Morale at 0:** the boarders give up and go back down the ladder.
- **Failure:** a breach offers "Try the night again from 01:30" (new seed, same preparation) or "Let it go" (the Dead Air ending). Autosave every turn, so a reload mid-siege resumes on the same turn with the same plan.
- **Teaching:** the first turn is gentle (their opening push is small and always at the West door, which Win and Dorrie can hold), and the screen shows each door's defence against the shown plan before you commit.
- **Balance targets** (checked by `tests/siege.test.ts`, 4,000 seeded nights per configuration and three player models: *expert* (the greedy plan with full information), *fallible* (the same plan, but a 35% chance each turn that one person is somewhere less useful) and *random*): random play almost always loses; sensible play with no preparation wins sometimes; good preparation wins most nights; the fullest route is winnable but not automatic.
- **Tuning record.** The first numbers (7 men all pushing from turn 1, no door bases) made every unprepared night a certain loss and every prepared night a certain win. Adding the ladder climb and door bases, then sweeping men 6–8, morale 7–11, climb, appeal size and fleet delay, gave these final rates:

  | Night | Fallible held | Expert held | Random held | Fallible Lantern ending |
  |---|---|---|---|---|
  | Win and Dorrie, nothing prepared | 0.21 | 0.56 | 0.00 | – |
  | plus Lenny | 0.75 | 0.89 | 0.00 | – |
  | Win and Dorrie, barricade only | 0.84 | 1.00 | 0.15 | – |
  | Win and Dorrie, hose only | 0.55 | 0.78 | 0.04 | – |
  | Win and Dorrie, injectors only | 0.21 | 0.45 | 0.00 | – |
  | Win and Dorrie, barricade, hose, injectors | 0.85 | 1.00 | 0.17 | – |
  | Gordon, Lenny, barricade, hose, injectors, transmitter | 1.00 | 1.00 | 0.41 | – |
  | Everyone, everything, Alfie turned | 1.00 | 1.00 | 0.74 | 0.96 |
  | Win, Dorrie, Cosmo, transmitter, barricade, records queued | 1.00 | 1.00 | 0.17 | 0.98 |
  | Win, Dorrie, Cosmo, spare valve, barricade, hose, injectors | 0.99 | 1.00 | 0.24 | 0.91 |

  **Second tuning pass (found by the end-to-end playthrough).** With the first numbers the barricade and hose only strengthened the West door, so a two-person crew that fortified it simply watched the boarders go round to the North door and the hatch: barricade, hose and injectors together *lowered* an expert's odds from 0.58 to 0.07. Preparation must never make a night worse. The fix: the spare planks also go over the roof hatch (+1), the hose needs someone on the branchpipe but costs the boarders an extra point of nerve whenever it throws them back, and its defence bonus drops from 3 to 2. `tests/siege.test.ts` now checks that each kind of preparation helps a fallible player and none hurts. Injectors alone stay neutral for a fallible player (0.21 against 0.21); they matter on nights where the transmitter or the hose needs power.
---

## 7. Act structure

| Act | Days | Purpose | Tension | Music |
|---|---|---|---|---|
| **I. Relief** | Monday | Arrival, the crew, learn the receiver, hear a dead man on the air. | Low, curiosity. Spike at 01:06 with the ghost broadcast. | `fort` by day; `night` on the receiver; Cosmo's motif enters with the ghost. |
| **II. Interference** | Tuesday, Wednesday | Investigation hub, three watches a day. The code, the library, Dorrie, Lenny, Gordon's desk. **Midpoint turn** (Wednesday 01:40): the Caravel–Kittiwake call — they board on Thursday at slack water, and Alfie is carrying them. Then the cable crossing to find Cosmo. | Rising. The cable crossing is a tension peak. | `fort`, `night`, `tension` for the intercept and the cable. |
| **III. Dead Air** | Thursday | Confront Gordon or don't; take or refuse his £50; four watches to prepare. **Low point** at dusk: the generator dies on watered diesel, the station goes dark, and (if Gordon wasn't won over) the final valve is gone. | Highest dread before the climax. | `tension`, then near silence at the blackout. |
| **IV. The Lantern Hour** | Friday 01:15 to dawn | Stroud's tug, the boarding, the appeal on air, dawn. | Peak. | `boarding` (hard switch on the hook of the ladder; layers react to door damage and the appeal), resolving into `dawn`, `held`, `deadair`. |
| Endings | 1966 / August 1967 | Epilogues. | Release. | Ending cues. |

---

## 8. Carryover flags

Written to `taledrop:carryover` when an ending is reached.

| Flag | Meaning |
|---|---|
| `station_survived` | Radio Halcyon was still on the air after the night of the boarding. |
| `stroud_took_transmitter` | Stroud's men took Halcyon's transmitter (or its working parts). |
| `cosmo_found` | Win found Cosmo Dane hiding on the searchlight tower. |
| `cosmo_on_air` | Cosmo spoke live during the siege, so his listeners know he is alive. |
| `fleet_answered` | The Leigh cockle boats came out to the fort at first light. |
| `fane_exposed` | Dickie Fane's double sale went out on air. |
| `gordon_stood_with_win` | Gordon Teague broke with Fane and stood with Win. |
| `alfie_turned` | Alfie Rudd stopped carrying for Stroud. |
| `win_took_money` | Win accepted Gordon's fifty pounds to stay out of it. |
| `lantern_code_known` | Win can read Cosmo's record-label code. |
| `win_stayed_on` | Win signed on as Halcyon's engineer after the night. |

---

## 9. Length math

Reading speed 238 words per minute.

| Act | Planned words | Final words (all) | Play min incl. mechanics (typical run) |
|---|---|---|---|
| I | 4,800 | 4,102 | 17 (receiver tutorial) |
| II | 7,500 | 5,977 | 26 (two receiver watches, code) |
| III | 4,600 | 3,913 | 13 (padlock, prep choices) |
| IV + endings | 4,300 | 3,845 | 15 (the siege) |
| **Total** | **21,200** | **17,837** | **~70** |

Final validator numbers: 84 scenes; a sampled run reads about 10,200 words (57% of the story, 43 minutes of reading) and the best single run sees 71%, so a second playthrough has plenty unseen. Shortest path to each ending: hand-over 25.6 min, dead air 26.8, held 27.7, Lantern 33.7. The draft came in under the planned word count because the self-edit pass cut padding rather than adding scenes; `game.json` says 75 minutes, which is the typical run plus time spent on the dial and the siege.
---

## 10. Data model

- `story/meta.json`: title, start scene, reading speed, every flag (with meaning), item, variable (initial/min/max), ending, and the two puzzles with their clue scenes. `extra.journal` holds log-book entries (each with a condition); `extra.hints` holds tiered hints keyed by condition.
- `story/*.tale`: scenes, one file per act plus `signals.tale` (transcripts) and `endings.tale`.
- `story/signals.json`: every receivable signal (range, frequency, width, strength, kind, audio voice, transcript scene, condition, effects).
- `story/siege.json`: the siege numbers above.
- `story/transform.ts`: turns each dial scene's `data.signals` list into mechanic branches (`sig:<id>` → transcript scene, guarded by "not yet heard"), declares the `heard_*` flags, so the validator sees every signal as an exit.
- Mechanic scenes: `mechanic: dial` (receiver), `mechanic: siege`, `mechanic: combo` (padlock, `data.code: 227`), `mechanic: decode` (code desk). Each exposes only branches to the story; the UI decides when to take them.
- Variables: `gordon` (−3..3, starts 0), `lenny` (0..3, starts 1), `dorrie` (0..3, starts 1), `watch` (day watches used today, 0..3, reset each morning), `prep` (Thursday watches, 0..4). An earlier draft had a `cosmo` trust variable and separate `tue`/`wed` counters; neither changed any exit, so they were cut at the lock.

---

## Design direction

### Concept metaphor
**The radio room at night.** Above: the R1155's slide-rule dial, lit amber behind glass, with the magic eye glowing green beside it. Below: the engineer's watch log, a ruled foolscap book with a red margin rule. Every scene is a log entry stamped with its time in the margin and its place in capitals. When you choose, your choice is pencilled into the margin and the page moves on; the last few entries stay above in faded ink, so you can glance back at what someone said. Choices sit on a bank of cream piano-key switches like the R1155's range keys, numbered on enamel plates. The receiver is not decoration: it collapses to a strip while you read and pulls down into a full dial when the scene is a watch.

### Typography
- **Literata** (variable, optical sizes) for story text: built for long reading on screens, with a bookish 1960s-paperback warmth.
- **Courier Prime** for the log's margin stamps, times, transcripts and pencilled choices: the typewritten parts of the log.
- **Michroma** for the receiver's engraved panel labels only, small and widely tracked, like a Microgramma-engraved fascia.
- Tokens: body 1.125rem (18px) on phones, 1.1875rem on desktop; line-height 1.6; measure 34em max (~62 characters); text sizes S/M/L/XL multiply the body size by 0.94/1/1.12/1.26.

### Palette (contrast checked, WCAG AA or better for every text pairing)
| Token | Hex | Use |
|---|---|---|
| `--bakelite` | `#1d1713` | the desk and receiver body |
| `--enamel` | `#ebe2cc` | engraved labels and text on bakelite (13.8:1) |
| `--foolscap` | `#e6e5d6` | log paper |
| `--ink` | `#1c2833` | Quink blue-black text on foolscap (11.8:1) |
| `--margin` | `#a3342a` | the red margin rule, stamps and warnings (5.4:1 on foolscap) |
| `--lamp` | `#f2ad3a` | dial lamp, needle, focus rings on the dark panel (9.1:1 on bakelite) |
| `--eye` | `#63e391` | magic eye phosphor only |

### Layout paradigm
Phones (390px): a sticky dial strip (frequency, eye, range, mute) on top; the log page fills the screen and scrolls; the key bank closes each entry. Desktop (≥ 1000px): the receiver becomes a tall panel on the left (dial, eye, range keys, and the log book's tabs: Watch, Frequencies, People, Kit, Code), the log page on the right. The siege replaces the dial with a plan of the fort drawn like an engineer's schematic, with the crew as stamped tokens.

### Motion language
Text arrives line by line as if written, at the player's chosen speed (instant available, and forced by `prefers-reduced-motion`). A new entry rises a few pixels into place; older entries fade to faded ink and stay still. The needle moves only when you move it. The eye animates continuously only while the dial is open. Keys travel 3px down when pressed. Nothing loops for decoration.

### Iconography and texture
Hand-drawn SVG icons in the log's ink weight: valve (settings), pencil (log book), speaker (sound), anchor (library link), door, generator, microphone, person tokens. Texture: the foolscap rules and red margin, a faint glass reflection on the dial. No grain elsewhere. No emoji.

---

## Music

All generated through `@taledrop/audio` (`src/audio/music.ts`). Motifs:
- **Halcyon ident** (the station, the crew, home): D5 F#5 A5 B5 A5, a five-note chime, played on a vibraphone-like voice with tremolo.
- **Lantern** (Cosmo): E5 D5 C5 A4, falling, on a soft square "celesta", always slightly late, like a man taking his time.
- **Caravel** (Stroud): a low B♭–E tritone on a brassy saw.

| Track | Key / mode | Tempo | Stems | Used for |
|---|---|---|---|---|
| `title` | D Dorian | 66 | pad, bass, ident | title screen |
| `fort` | D Dorian | 78 | pad, bass, vibes (ident variations), shaker | day exploration |
| `night` | A Aeolian | 60 | pad, sub, lantern lead, rim | night watches, the receiver |
| `tension` | B Phrygian | 92 | drone pad, pulse bass B–C, ticks, Caravel stabs | the intercept, the cable, Thursday |
| `boarding` | E Phrygian dominant | 152 | kick/snare, driving bass, saw stabs, ident-in-minor lead | the siege (lead enters with the appeal; stabs intensify with door damage) |
| `dawn` | D Mixolydian → D major | 96 | full ident theme | the Lantern ending |
| `held` | D Dorian | 70 | pad, bass, ident fragment | Holding the Fort |
| `deadair` | D minor | 54 | piano-like triangle, lantern motif slowed | Dead Air |
| `handover` | F Lydian | 72 | music box, detuned pad | The Quiet Hand-over |

Transitions crossfade on bar lines. Sound effects: key press (bakelite click), signal lock (bell), item found (two-note chime), discovery (lantern blip), door damage (thud), repelled (iron ring), success (ident fragment), failure (falling minor third). The receiver's static and each signal's voice are live sources that follow the dial.

---

## Scene graph (locked)

Validated with `pnpm --filter ./games/001-lantern-hour exec node ../../packages/game-kit/bin/validate.mjs . --design` before any prose: 82 scenes, every ending reachable, no softlocks or traps, about 340,000 distinct states explored.

**Act I (Monday).** `a1_tender` (optional `a1_alfie_paley`, `a1_wheelhouse`) → `a1_landing` → `a1_ladder` (optional `a1_gordon_sunday`, only if Alfie mentioned Sunday) → `a1_tour` hub: `a1_txroom` (required), `a1_studio`, `a1_library`, `a1_mess` → `a1_bunk` (optional `a1_bunk_card`) → `a1_watch` (receiver: `sig_halcyon_own` and `sig_forecast_mon` first, optional `sig_luxembourg`, `sig_sunk`; then the ghost `a1_ghost` unlocks) → `a1_wake_gordon` or `a1_log_ghost` → `a1_catwalk`.

**Act II (Tuesday, Wednesday).** `a2_tue` → `a2_hub`: three day watches each day from seven once-only options (`a2_galley`, `a2_lenny`, `a2_library`, `a2_bunk_search`, `a2_bofors`, `a2_ledger`, `a2_g4`) plus three Wednesday-only options unlocked by Tuesday's findings (`a2_desk` needs the ledger; `a2_letter` needs the envelope and Lenny's trust; `a2_dorrie_ask` needs the extra plate and Dorrie's trust). Six slots for ten options, so every route leaves things unseen. The decode desk (`a2_decode` → `a2_decoded`) opens on Wednesday once the card, the index and Tuesday's playlist are all in hand, and costs no watch. Tuesday night `a2_tue_night` (receiver: `sig_ghost_tue` required; `sig_trawlers`, `sig_caravel_station`, `sig_foreland`; `a2_df` with the loop) → `a2_wed` → hub → Wednesday night `a2_wed_night` (`sig_ghost_wed` → `sig_caravel_call`, the midpoint; `sig_forecast_wed` optional) → `a2_after_call`: cross with Dorrie (`a2_cross_dorrie`), cross alone (`a2_cross_alone`, needs the bearing or the rope), or go to bed. Both crossings reach `a2_tower` (Cosmo found).

**Act III (Thursday).** `a3_thu`: take the money (`a3_money` → `a3_bunk_night`: stay → hand-over, or get up → `a3_late_fix` → `a3_night`), show the telegram (`a3_telegram` → `a3_gordon_turns` if Gordon's trust ≥ 1, else `a3_refuse`), or refuse (`a3_refuse`). Then `a3_prep`: four watches from eight options (timber, hose, injectors, padlock `a3_magazine`, bring Cosmo, call Alfie `a3_alfie` → `a3_alfie_talk`, Lenny, queue the records), or go to dusk early → `a3_dusk` (blackout; fit the spare valve if Gordon pulled his) → `a3_night`.

**Act IV (Friday).** `a4_tug` (optional `a4_answer`) → `a4_siege` (mechanic exits `held_lantern`, `held_fleet`, `held`, `fell`) → `a4_dawn` → `e_lantern` or `e_held`; `fell` → `a4_breach`: retry (back to `a4_siege`) or let it go → `e_dead_air`. `a4_handover` → `e_handover`.

**State control.** Flags that only matter inside an act are cleared when the next act begins (Act I's tour flags at `a2_tue`; Tuesday's signals at `a2_wed`; every Act II watch and clue flag at `a3_thu`; Gordon's trust and the telegram once he has been confronted). Later acts only see the handful of facts they branch on: Cosmo found, code solved, Lenny's trust, Gordon's side, and Thursday's preparations.
