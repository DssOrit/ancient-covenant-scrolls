# Survival -- Next-Phase Consolidated Plan
## Connected-Device Multiplayer, Location Selection & Ownership, Game Master Dashboard, Active Participation, Cinematic Thriller Layer, Momentum & Reward Systems

This is the single consolidated plan requested in "SURVIVAL: CONSOLIDATED
FINAL GAMEPLAY REQUIREMENTS," item 9, now folding in every further
requirement document received after it: Connected-Device Multiplayer,
Independent Location Selection, Multiple Location Ownership, the Game
Master Dashboard (plus its later audio-announcement and private-team-chat
additions), Active Player Participation & Entertainment, the Cinematic
Interactive Thriller Experience, Immediate Excitement/Rewards/Gameplay
Momentum, and the Dynamic Punishment & Reward System. One plan, not a
separate document per request, per the owner's own instruction to avoid
repetitive conceptual reports.

**This is a plan for approval, not a report of work done.** Nothing in this
document has been built. Per Rule 39, no file inside Solar/ or LoadPlay/
will be touched for any of this until the specific exact unlock phrase for
that specific round of work is given, in the moment, for that round.

**Owner direction on scope and sequencing (recorded here as given):** ship
the already in-flight closeout round first; after that, build the full
scope of everything in this document, voice and music included, as its own
large, explicitly-authorized phase of work -- not scaled back to code-only.
This plan's Section 9 lays out that extended sequencing.

This plan does not restate the already-shipped closeout round (Task #33
Mall/Military expansion, the Hotel balance fix, the regression suite, the
game guide and scorecard) -- that is reported separately, once its final
regression run finishes.

---

## 1. Connected-Device Multiplayer -- architecture investigation (required before any implementation)

### The direct answer to the question asked: does initial connection require a signaling service or internet access?

**Yes, in every workable design except one.** This is stated plainly because
the request explicitly warned against assuming shared Wi-Fi is enough, and
it genuinely is not enough on its own.

### The underlying technical facts (verified against how browsers actually work, not assumed)

- A web page or installed PWA cannot run a listening network server. There
  is no socket-server API exposed to web content on iPad Safari or any other
  browser. A device cannot be "found" by another device unless it already
  knows how to reach it.
- There is no mDNS/Bonjour/local-discovery API exposed to web content either.
  Two PWAs on the same Wi-Fi network have no built-in way to discover each
  other's address -- being on the same network does not, by itself, give two
  installed PWAs any way to find one another. This confirms the concern
  raised in the request: "sharing a Wi-Fi network" alone does not enable
  communication between installed PWAs.
- The real mechanism for direct device-to-device data in a browser is
  **WebRTC data channels**. WebRTC can move gameplay data directly between
  two devices once a connection is established, and on a shared local
  network that direct path is often available without needing a relay for
  the data itself.
- But WebRTC connections cannot bootstrap themselves. Two devices must first
  exchange a small amount of connection information (an SDP offer/answer and
  ICE candidates) through some channel *other than* the WebRTC connection
  that exchange is setting up. That exchange is "signaling," and it has to
  happen somehow.

### The only two honest options for that signaling step

1. **Fully manual, zero-server (QR/code exchange by hand).** One device
   generates a short connection code or QR image; a second player reads or
   scans it and generates a reply code shown back to the first. No server,
   no internet, at any point -- genuinely offline end to end. The real
   limitation: this is a per-pair exchange. It works cleanly for exactly two
   devices connecting to each other. For three or four teams, either every
   pair does this separately (increasingly cumbersome, several manual
   scans), or only the host does it with each joining device in turn (one
   scan per joining team, done once at connect time, not during play) --
   workable, but still a real manual step for every device that joins.

2. **A small, free signaling relay.** The host creates a room; joining
   devices briefly reach a small relay service to exchange connection
   details, then switch to a direct WebRTC data channel for all real
   gameplay traffic. This requires a short moment of genuine internet
   reachability for every device, at the moment a game is created or
   joined -- even if everyone is standing in the same room on the same
   Wi-Fi. After that handshake, gameplay data itself usually flows directly
   between devices without needing the relay again, though this is not
   guaranteed on every network (some routers and firewalls block even local
   peer-to-peer paths, in which case the relay would need to keep forwarding
   traffic for the rest of that game).

There is no third option that is both automatic and purely local. That
combination does not exist in what a browser or installed PWA is allowed to
do -- this is a platform restriction, not an implementation gap.

### Recommendation, offered for approval, not yet built

Use option 2, built as a very small Cloudflare Worker (a short script, no
database, minimal state: it only shuttles connection handshakes and, if
needed, relays traffic for the length of one game). This fits the project's
own standing production infrastructure (Rule 10's Cloudflare layer is
already the live production layer for every ACR site); it is additive --
a new small script living in this same one public repository, deployed as
its own Worker, touching no existing site's files, requiring no second repo
and no change to how Claude edits the rest of the project. It needs no paid
tier, no account signup for players, and it carries no gameplay logic, no
AI/ML of any kind, and no score-affecting decision -- it only helps two
devices find each other, which keeps it outside Rule 40's zero-AI-dependency
restriction (that rule governs how gameplay decisions are made, not how two
devices locate each other on a network) and outside Rule 10's "no paid
service" restriction run through this project's existing free-tier
Cloudflare usage.

What would need the user's own action, not something this coding
environment can do by itself: actually deploying the Worker to the user's
Cloudflare account and pointing a route at it. This plan proposes the
script; standing it up is the same kind of one-time account step the user
already handles for Pages today.

**Disclosure that would appear in the game itself**, in plain, non-technical
language, exactly where a player taps "Create Game" or "Join Game" -- never
buried in a settings screen: *"Connecting players needs a brief moment of
internet access when a game starts. Once everyone is connected, the game
keeps going even if that connection gets weak."* This satisfies the
request's own instruction to clearly disclose any connectivity requirement,
rather than imply the game is network-independent when, for this one
feature only, it genuinely is not, for one brief moment.

Single Player and Shared-Device Multiplayer are entirely unaffected by any
of this -- both remain fully offline, exactly as they are today, with zero
network dependency of any kind. Only Connected-Device Multiplayer carries
the brief connect-time requirement above, disclosed, not hidden.

---

## 2 & 3. Independent Team Location Selection + Multiple Location Ownership (designed together, as instructed)

This piece needs no networking decision at all -- it is ordinary client-side
game logic and can be built now, inside Single Player and Shared-Device
Multiplayer, without waiting on Section 1.

### Replacing the current first-player-only pick

A new **Location Selection** phase runs once, before Day 1:

- Team order for this phase is randomized fresh each game (the same
  seeded-random approach already used elsewhere in the engine).
- All six locations are shown at once, each clearly marked **available** or
  **controlled by Team X**.
- Teams pick one at a time, in the randomized order, looping back around
  until either every location is claimed, every team reaches its fair cap
  for the current team count (below), or every team chooses to stop.
- A team may stop picking early and leave remaining locations open for
  later in-game exploration rather than being forced to take more than it
  wants.
- Automated opponents follow the exact same loop, with the exact same
  options, never a shortcut or a secret extra pick.

### Fair caps by team count (the example given, generalized)

| Teams | Suggested cap per team | Locations left open for later exploration |
|---|---|---|
| 2 | up to 3 each | 0 |
| 3 | up to 2 each | 0 |
| 4 | 1-2, distributed fairly (e.g. two teams get 2, two get 1) | 0 |
| 5-6 | 1 each | 0 or 1 |

Exact numbers are a tuning question for after first playtesting, not a
fixed commitment in this plan -- the caps above are the starting point, not
guaranteed final values.

### Keeping each location distinct (the explicit "do not merge" instruction)

Each location a team owns keeps its own separate store catalog, hidden
resources, and challenge pool -- never folded into one combined list. A
two-location team manages two separate claim boards and must choose, each
day, how to split attention between them. This replaces today's "automatic
second-location folding at small table sizes" behavior with the requested
intentional, player-visible version of the same idea: today's quiet
auto-merge becomes a visible, chosen ownership relationship instead.

### Transportation and transfer cost

Moving a resource gathered at a secondary location to the team's primary
location costs 1 point and takes effect at the end of the day -- resources
left where they were gathered count only toward that location's own crisis
coverage until actively transported. This gives multiple locations a real
cost, not a free stacking bonus.

### Balance guard against "more locations always wins"

A second or third location is deliberately not a strictly dominant choice:
each additional owned location beyond the first carries a flat daily
attention/logistics cost (reflected as a reduced effective daily action
budget at secondary locations), so a team that spreads itself across three
locations has more raw supply access but less capacity to work any one of
them fully. The specific numbers need a short playtesting pass once this is
built -- flagged here honestly as a tuning step, not asserted as already
balanced.

### Three location-set configurations (Single / Multiple / Random)

- **Single Location** -- today's existing game, unchanged, still the default.
- **Multiple Locations** -- the host picks two or more locations to include;
  the selection phase above runs across just that chosen set.
- **Random Locations** -- the game randomly chooses which locations are in
  play before the selection phase runs.

---

## 4. Independent Game Master Dashboard

Builds on Sections 2-3 rather than duplicating them, per the request's own
instruction to integrate it with location selection:

- A new, optional "Game Master" entry at game creation. It never occupies a
  team slot and the game is always fully playable without one.
- For Shared-Device Multiplayer, the dashboard is a read-only view bound to
  the same live game state the engine already tracks -- no new state model,
  just a second screen that reads it. This half can ship in Phase 1 (below),
  independent of Section 1's networking decision.
- For Connected-Device Multiplayer, the Game Master's device subscribes to
  the same synchronized state as a read-only participant on the architecture
  from Section 1 -- this half necessarily waits on that architecture being
  approved and built.
- **Confidentiality rule**: every piece of state that is currently private
  between teams (secret store policies in Moral Mode, an in-progress,
  not-yet-accepted trade offer) gets a simple visibility tag so the
  dashboard's renderer has one clean rule to enforce -- never exposed to
  opposing teams, visible to the Game Master only where the request allows
  it, never editable by the Game Master.
- **Controls** (pause/resume, restore an interrupted session, assign or
  randomize team order, review history) are mostly a UI surface over
  mechanics Section 2 already needs to build anyway (team-order
  randomization, save/resume) -- this keeps the dashboard from becoming its
  own separate architecture, consistent with the instruction against
  unnecessary expansion.
- Every administrative action the Game Master takes is recorded in the same
  way other game events already are, so there is a record of any
  intervention.
- **Audio announcements**: the Game Master can trigger a short, pre-written
  announcement that plays for every participant (e.g. "five minutes left in
  negotiation," a flavor announcement tied to the day's crisis). Built on
  the same offline, on-device text-to-speech already used for the
  accessibility read-aloud feature -- no new audio pipeline, no new
  dependency, and it still works with zero internet access in Shared-Device
  Multiplayer. In Connected-Device Multiplayer, the announcement text is
  sent once over the existing synchronized-state channel from Section 1 and
  each device speaks it locally -- the announcement itself is tiny text,
  not a transmitted audio file.
- **Individual-participation tracking** (folded in from the later "Active
  Player Participation" request, Section 6 below, rather than built twice):
  the same dashboard that shows team-level state also shows, per player
  within a team, their assigned responsibility, whether they have acted
  this phase, and how long the team has been waiting on an undecided
  action -- the concrete form of that request's "identify when players are
  being excluded or unnecessarily delayed."

---

## 5. Private Team Communication

A new requirement, not previously scoped: teams must be able to discuss
privately among their own members, separate from the shared game state
everyone else sees.

- **Shared-Device Multiplayer**: already private by construction -- a
  team's own members are physically at the device together during their
  turn, and the existing "pass the iPad" flow already keeps other teams
  from seeing a team's own screen. No new mechanism is needed here; this
  requirement is already met today.
- **Connected-Device Multiplayer**: needs a real private channel between
  a team's own devices, separate from the all-players game-state channel.
  This reuses the exact same WebRTC data-channel mechanism proposed for
  state synchronization in Section 1 -- a second, narrower channel scoped
  to only that team's own device connections, carrying short text messages
  (not voice, to start -- see the note on scope below). No new signaling
  architecture is needed beyond what Section 1 already proposes; this is
  an additional data channel over the same connection, not a new system.
- **Scope note**: this plan proposes **text-based** private team chat for
  the first build, not live voice chat between players. Real-time voice
  between devices is technically possible over WebRTC but is a materially
  larger undertake (audio capture permissions, echo handling, bandwidth
  behavior on real Wi-Fi) than the rest of Connected-Device Multiplayer
  combined, and the request did not specify voice over text. If live voice
  chat between players (as opposed to the Game Master's own one-way
  announcements above) is actually wanted, say so and it will be scoped as
  its own explicit addition -- not assumed into this plan silently.
- Confidentiality rule from the Game Master section applies here too: the
  Game Master may see that a private discussion occurred (for monitoring
  purposes) but never its content, unless the Game Master's own dashboard
  explicitly says otherwise for a specific future requirement.

---

## 6. Active Player Participation & Entertainment

Addresses the requirement that no player become a passive spectator,
regardless of team size.

### Rotating responsibilities

Three rotating roles -- **Team Leader**, **Resource Manager**, **Operations
Specialist** -- are assigned per player within a team:

- Three-player team: one role each.
- Two-player team: one player holds two roles, rotating which player holds
  the "extra" role each day so it is not permanently the same person.
- One-player team (including every automated team, which must follow the
  same rule): all three roles combine onto that one player/automated
  decision-maker -- there is nothing to rotate, by definition.
- Roles are a UI and turn-structure device, not a hard mechanical gate --
  a team is never blocked from acting because "the wrong player" is
  holding a role; the roles organize who is expected to lead which part of
  the existing turn, they do not add new rule restrictions on top of the
  existing engine.

### Restructuring the day around all-teams-at-once phases

The existing per-team sequential turn structure (team 1 does everything,
then team 2, and so on) is replaced with phases that run across *all*
teams together, closer to how the request's six phases are named:

1. **Morning Briefing** -- every team sees the day's crisis hint at once.
2. **Planning** -- every team's own members discuss and decide their
   approach; in Shared-Device play this is the natural "huddle" moment
   before the iPad is actively used; in Connected-Device play it happens
   over the private channel from Section 5 while other teams plan
   simultaneously, not while waiting on one team's full turn.
3. **Discovery** -- claim/search actions, kept short per individual device
   interaction.
4. **Negotiation** -- bargaining between teams, as today.
5. **Decision** -- each team commits its final choice for the day.
6. **Reckoning** -- results reveal for everyone together, not team by team.

This is the single largest piece of this whole plan to build, because it
changes the engine's own turn-sequencing model (today built around one
team completing a full sequential turn before the next team starts) rather
than adding new content on top of the existing structure. It directly
enables "every player contributes without one team finishing a long
sequence while everyone else waits," which the current turn-by-team model
does not.

### Shared-Device specifics

- Device-holding turns stay short -- one decision at a time, not a long
  uninterrupted sequence -- with control of the device itself rotating
  between a team's own players across a day, not fixed to one player for
  the whole game.
- Between device turns, non-holding players still have something to do:
  planning discussion, reviewing their own team's private notes, deciding
  who takes the next device turn.

### Connected-Device specifics

- Each player acts from their own device inside their own team's sub-flow;
  the team's own final decision needs a simple confirmation step (not a
  vote-counting system) so one player cannot silently override another's
  intent, while still allowing one designated player per phase (today's
  Team Leader) to submit on the team's behalf once they've agreed.
- Duplicate or conflicting submissions are rejected by the same
  state-synchronization layer that already needs to reject them for basic
  correctness (Section 1) -- not a new mechanism.

### Fairness

Action allowances are set per team, never per individual player count --
a 3-player team and a 1-player team get the same team-level budget, so
splitting a team's work across more people is a participation and
engagement benefit, never a scoring advantage.

---

## 7. Cinematic Interactive Thriller Experience

This section is written with an explicit, honest distinction the request
itself does not draw: **narrative structure and pacing are engineering
work; voice, music and illustrated art are content production.** Both are
in scope per the owner's direction, but they are different kinds of work
with different realistic paths, and this plan does not pretend otherwise.

### What is narrative engineering (buildable as code + writing, no new asset pipeline)

- Branching event trees per location, building on the existing
  `LOCATION_CHALLENGES` / event / visitor structures already in the engine
  -- expanded so a team's own prior choices (which NPCs they helped, which
  stores they let decay, which alliances they kept) are tracked and feed
  back into which later events become available. This is a real expansion
  of existing data structures (more branches, a simple decision-history
  list per team), not a new subsystem.
- The **entertainment director**: a traditional, programmed pacing
  controller (no AI/ML, consistent with Rule 40) -- a set of weighted
  rules that pick the next event based on team count, player count,
  elapsed time since the last event, and difficulty, so a one-player game
  and a four-team game both get a well-paced stream of developments without
  either flooding a small game or starving a large one. This is squarely
  the same category of "conditional rules, weighted strategic priorities,
  state-based behavior" the project's own Rule 40 already requires for
  automated opponents -- the director is built the same way, not a new
  kind of system.
- Automated teams and NPCs independently initiating conversations,
  requests, warnings, and conflicts in Single Player -- an extension of
  the existing NPC behavior model (`npcDecide()` and friends), giving NPCs
  more initiative triggers rather than a new decision engine.

### What is content production (needs real assets, not just code)

- **Narration and "character voices."** The honest, zero-cost, zero-license
  path already exists in the shipped game: the on-device, fully offline
  text-to-speech engine used for accessibility read-aloud today. Extending
  it to "character voices" means selecting different available system
  voices per character, not recording real actors -- still a single
  synthesized voice technology, not multiple distinct performances. If
  genuinely distinct recorded voice performances are wanted, that is either
  real voice-actor production (a real cost and a real timeline the owner
  would need to arrange) or AI-generated voice-over audio files created
  once at development time and bundled as static files in the app (never
  generated at runtime, consistent with Rule 40, which governs how
  gameplay decisions are made, not how a pre-made audio asset was
  produced). This plan defaults to the system-voice path as Phase 1's
  "cinematic" audio, with AI-generated bundled voice lines as a later,
  explicitly separate addition if wanted.
- **Music and sound effects.** The free, zero-licensing-risk path is
  either short, simple, locally-generated audio cues coded directly (tones
  and chimes synthesized at runtime, already how a "short celebratory
  sound effect" could be built with zero asset files at all) or
  AI-generated background music/effect files produced once at development
  time and bundled as static assets -- not a licensed commercial music
  library, which would reintroduce a cost and licensing question the
  project's "completely free, permanently" requirement does not allow.
- **Location-specific imagery and character portraits.** Same
  development-time-asset principle: generated once, bundled as static
  image files, never generated at runtime.
- None of this is blocked technically -- it is flagged here because it is
  real production effort with its own timeline, distinct from writing game
  logic, and this plan should not imply it is a side effect of the code
  changes above.

### Universal participant-count compatibility

Every branching event, NPC initiative, and finale already needs to not
depend on a minimum human headcount, since Single Player already requires
automated teams and NPCs to carry a full game alone -- this requirement
extends an existing constraint rather than introducing a new one.

### Skippable, brief cinematic beats

Opening sequences, crisis announcements, and outcome reveals are each a
single short screen with a visible, large "Skip"/"Continue" control --
never an uninterruptible sequence, consistent with the project's own
dyslexia-friendly, no-mandatory-timed-response standards already in force.

---

## 8. Immediate Excitement, Momentum, and the Reward/Punishment System

Folding the two related requirement documents ("Immediate Excitement,
Rewards & Gameplay Momentum" and "Dynamic Punishment & Reward System")
into one section, since they describe one coherent pacing-and-consequence
system, not two separate ones.

### Opening momentum

The game's existing opening (the six-months-ago setting intro, choosing a
location, being dealt a crew) is resequenced so a real decision with a
real stake lands inside the first minute of play -- for example, the
day-1 crisis hint and first store-claim decision move earlier in the
flow, ahead of any setup screen that is not strictly required before play
can start. Configuration that is not needed immediately (Game Master
setup, advanced location configuration) stays available but optional,
consistent with the project's own "keep advanced configuration optional"
standard.

### Decision feedback

Every meaningful action already has *some* outcome in the existing engine
(a search result, a crisis outcome, a trade result) -- this phase makes
sure every one of those existing outcomes is paired with a brief, visible
acknowledgment (a short line of result text plus, where Section 7's
locally-generated sound cues exist, a short celebratory or warning tone)
rather than silently updating a number in the background. This is a
presentation-layer pass over existing mechanics, not new mechanics.

### Catalog of rewards and punishments

The request's own lists (hidden discoveries, bonus points, NPC loyalty
gains, equipment, intelligence; resource loss, health damage, broken
alliances, restricted access) are, concretely, an expansion of the
existing hidden-resource, idea, event, and NPC-relationship systems
already shipped -- more entries in those same catalogs, following the
same authored-lesson pattern every existing entry already uses, not a new
reward engine.

### Delayed consequences

The engine already has one working example of this pattern (a
dependency-challenge failure permanently, though capped, diminishes a
specific need for the rest of that game -- shipped in Stage D). This
section generalizes that same mechanic -- a tagged "consequence" that
attaches to a team's state now and is checked by a later event -- rather
than inventing a new state-tracking system per example in the request's
list (helping a survivor, neglecting maintenance, betraying an ally, and
so on each become one more entry using the same generalized mechanic).

### Anti-stalling

Automated-opponent decisions are already fast (confirmed functionally
working in the existing regression suite); this section's job is auditing
every human-facing confirmation screen for ones that exist only to ask
"are you sure" without adding a real decision, and removing the ones that
do not.

### Fairness and recovery

No reward or punishment in this catalog is ever gated by reading speed or
response time -- consistent with the project's own standing accessibility
rule that nothing in the game depends on a timed response. Recovery paths
(a way back from a bad outcome, not just a permanent downward spiral) are
required for every new punishment entry added under this section, mirrored
after the existing trust-recovery mechanic already shipped in Stage D.

---

## 9. Mandatory Gameplay Simplicity and Accessibility -- applied across every section above

This is not a separate feature; it is a constraint on how every section of
this plan is built:

- The new Location Selection step folds directly into the five-step guided
  setup sequence already specified (Choose play option -> Choose mode ->
  Create teams/names -> Select locations -> Start game) -- it is the
  existing "Select locations" step, now meaningfully interactive, not an
  extra screen bolted on.
- Connected-Device setup never shows networking language to a player.
  "Signaling," "relay," "ICE," "handshake" stay in this document and in the
  code's own comments -- a player sees only "Create Game," "Join Game," a
  short code or QR image, "Waiting for players...," and "Connected," plus
  the one plain-language internet-access disclosure from Section 1, stated
  once, at the point it matters.
- The Game Master Dashboard, including its audio announcements and
  participation tracking, uses the same large-text, icon-plus-label,
  uncluttered visual language as the rest of the game -- never a separate
  "technical admin" look.
- Rotating responsibilities (Section 6) are shown as a simple, recognizable
  icon and short label per player, never a management screen of their own
  to configure.
- Cinematic beats (Section 7) are always skippable and never timed;
  suspense comes from story content, never from a countdown a player must
  beat.
- Multiple-location management, momentum pacing, and the reward/punishment
  catalog are all presented as a simple choice or a short result line in
  plain language, with every calculation done by the engine, never by the
  player.
- None of this reduces strategic depth -- it keeps the complexity in the
  engine's own logic, exactly as the request specifies, and surfaces only
  the decision itself to the player.

---

## 10. Build sequencing

Given the owner's direction to build the full scope in this document,
voice and music included, as its own large, explicitly-authorized phase,
this sequencing is organized across more than the original two phases --
each phase below still needs its own specific unlock phrase per Rule 39
when its turn comes, never assumed from this plan's approval.

**Phase 1 -- pure game-logic, no networking or asset-production
dependency, buildable immediately after the closeout round ships:**
- Independent Team Location Selection (Section 2)
- Multiple Location Ownership + the three location-set configurations
  (Section 3)
- Rotating player responsibilities and the all-teams-at-once day
  restructuring (Section 6) -- the single largest item in this phase, since
  it changes the engine's own turn model
- Immediate Excitement / Momentum / Reward-Punishment catalog expansion
  (Section 8) -- an expansion of existing catalogs and existing mechanics
- Game Master Dashboard, Shared-Device Multiplayer only, including
  participation tracking (the Shared-Device half of Section 4)
- The updated guided setup sequence folding location selection in
  (Section 9)

**Phase 2 -- requires Section 1's signaling-relay approach approved
first, since everything in this phase is networked:**
- Connected-Device Multiplayer itself (Create/Join Game, room code/QR,
  state synchronization, reconnection, shared save/resume)
- Private team text chat over Connected-Device (Section 5)
- Game Master Dashboard's Connected-Device mode and audio announcements
  over that channel (the remaining half of Section 4)

**Phase 3 -- narrative engineering, buildable as code + writing once
Phases 1-2 exist, since branching events build on the location/ownership
model from Phase 1 and some finale/ending variety is more meaningful once
Connected-Device play (Phase 2) is live:**
- Branching per-location event trees with decision-history tracking
- The entertainment director (traditional weighted-rule pacing)
- Expanded automated-team/NPC initiative behavior in Single Player

**Phase 4 -- content production (voice, music, imagery), run alongside
or after Phase 3 since it depends on what Phase 3's narrative structure
actually needs voiced, scored, and illustrated:**
- System-voice "character voices" via the existing offline TTS engine
  (no new asset pipeline -- can start as soon as Phase 3's character list
  exists)
- AI-generated bundled voice lines, music, and imagery, produced at
  development time and shipped as static files (never generated at
  runtime) -- the specific tool/process for generating these is a separate
  decision from this plan and will be proposed when Phase 4 actually
  starts, not assumed here
- Locally-synthesized short sound cues for reward/punishment moments
  (Section 8), which can actually start in Phase 1 alongside the catalog
  expansion, since they need no new asset production at all

This sequencing exists so later phases build on what earlier phases
establish (locations before branching events; Connected-Device before its
own chat and GM audio; narrative structure before deciding what needs
voicing) rather than building pieces that would need to be reworked once
an earlier phase lands.

---

## 11. What is needed before any code is written

1. **A decision on Section 1's signaling approach** -- the small Cloudflare
   Worker relay (brief connect-time internet access, disclosed in-app), or,
   if preferred instead, the fully manual QR-pairing-only approach with its
   practical limit of a clean two-device connection and a more cumbersome
   one for three or four.
2. **Confirmation that Phase 1 may proceed on its own** without waiting for
   that decision, since it has no dependency on it.
3. **Whether live voice chat between players is actually wanted** in
   addition to the text-based private team chat this plan proposes
   (Section 5) -- flagged because it is a materially larger technical
   undertaking than everything else in Phase 2 combined, and the request
   did not specify it.
4. **The specific exact unlock phrase for whichever round of work starts
   next**, per Rule 39 -- this plan being approved is not itself that
   phrase, and approval of this plan does not carry forward to authorize
   touching any file in Solar/ or LoadPlay/. Each phase above gets its own
   phrase when its turn comes.

No implementation code for any section of this plan has been written. This
document is the one consolidated plan requested; it replaces any further
piecemeal proposals for all nine feature requests folded into it.

---

## 12. Logged, not acted on: Team Privacy & Confidential Intelligence

Received with its own explicit instruction: "Add this requirement to the
pending enhancement ledger. Do not interrupt the current initial game
completion or begin new development without explicit authorization." Logged
here as that instruction asks, not started, not folded into the Build
Sequencing above until the owner gives separate authorization for it.

- **Team-scoped visibility**: each team sees only its own health/trust/
  survival status, resources and inventories, NPC relationships, locations
  and facility conditions, strategic choices and pending decisions,
  confidential intelligence, achievements and current scores, and private
  negotiations/agreements. Opposing teams get this only through an
  authorized mechanic (voluntary disclosure, a negotiation, a discovery, a
  public announcement) -- never unrestricted access.
- **Game Master exclusive access**: only the Game Master sees every team's
  complete status at once, including confidential choices, resources,
  scores and consequences -- consistent with, and a direct extension of,
  the confidentiality rule already designed into Section 4's Game Master
  Dashboard above.
- **Shared-Device protection**: a privacy screen between team turns, so no
  previous team's information stays visible when the device changes hands.
- **Connected-Device protection**: the stricter version of the same rule --
  information a player is not authorized to see must not be sent to their
  device at all, not merely hidden in the interface while present in that
  device's own data. This is a real constraint on Section 1's state-
  synchronization design (each device's sync payload must already be
  filtered server/host-side to what that player may see, not filtered only
  in the rendering layer) -- worth folding into Section 1's architecture
  when Phase 2 is actually built, rather than retrofitted afterward.
- **Automated opponents** must obey the identical restriction -- no access
  to confidential human-team decisions, a direct extension of the existing
  "no secret advantage for automated teams" standard already in force.
- **Final results** reveal comparative scores, accomplishments, and a
  summary only once the game concludes -- consistent with how the existing
  Outcome screen already works.

This item is already substantially addressed in concept by Section 4 and
Section 12's Connected-Device note above; what remains distinct here is the
explicit Shared-Device privacy screen (not yet designed anywhere in this
plan) and the explicit "filter at the source, not just in the UI" standard
for Connected-Device sync. Both are noted here for whenever this item is
authorized, not designed further now.

---

## 13. Survival Dashboard, Death/Elimination Explanation & Non-Death Loss Conditions

Folds in "SURVIVAL: CRITICAL PLAYTEST FINDING -- SURVIVAL STATUS & DEATH
WARNINGS" and the overlapping sections of "SURVIVAL: COMPREHENSIVE
GAMEPLAY EXPERIENCE CORRECTION." This generalizes the already-shipped
Team Status Panel fix (Section 2's closeout round, confirmed working:
health/points/holdings/supply-vs-need now show on every trade screen)
into a persistent dashboard available everywhere, not only during trades.

### Where this starts from

The Team Status Panel fix just shipped already proves out the core
mechanism this section needs -- a `statusPanel(t)`-style render reused
across screens, built entirely from data the engine already tracks
(`ownSupply`, health, trust, points, stores). Making it persistent
everywhere (claim, search, bargain, events, night decisions) is a wiring
change -- calling the same function from more render sites -- not a new
data model.

### Visual warning tiers

Green/Yellow/Orange/Red tiers, each backed by a plain-language label (not
color alone, consistent with the project's own standing non-color-
dependent accessibility rule) -- e.g. "Stable," "Resources declining,"
"Serious shortage," "Critical." Thresholds derive from the same
supply-vs-need comparison the panel already computes (Section 2), not a
new risk model: e.g. any need at zero is Red, any two needs short is
Orange, any one need short is Yellow, otherwise Green. Exact thresholds
are a tuning question once built, not committed here.

### Critical danger notifications and trade-risk warnings

Low health, insufficient supplies, and infrastructure nearing failure are
all states the engine can already detect (it already computes `ownSupply`
and health every day) -- surfacing them as an explicit warning line is a
presentation change. The one genuinely new piece: a proposed trade must
be checked against the *post-trade* projected state before the player
confirms it ("this trade would leave you short on Medicine") -- a small,
real calculation (apply the trade in a scratch copy, run the same
shortage check) added to the existing trade-review screens.

### Recovery opportunities

The request's list (emergency trades, NPC assistance, resource
redistribution, alliance support) maps onto mechanics that mostly already
exist (trading, NPC initiatives, alliances) -- this section's job is
making sure an endangered team is actually *offered* one of these at the
point of danger, not inventing new mechanics for each. Any genuinely new
recovery action gets its own real cost, consistent with the existing
"nothing is free" pattern already shipped for every other mechanic.

### Death/elimination explanation

When a team is eliminated, the outcome screen already names some cause
information in places (Moral Mode's "Expelled... the council withdrew its
trust," the standard health-reaches-zero case) -- this section makes that
explanation complete and consistent everywhere: which need(s) were short,
which specific decisions contributed (store choices, declined trades,
ignored NPC warnings already logged this session via `t.trapLessons` and
similar fields), and what recovery option existed and went untaken.

### Non-death loss conditions (new, not previously scoped)

The request explicitly asks that death not be the only way to lose or end
the game. This needs real design work this plan does not pre-commit to a
specific mechanic for, but names candidates consistent with what already
exists: Moral Mode's shelter-strain-reaches-3 shared loss is already a
non-death ending; a parallel could exist in Strategy Mode (e.g. a
location's own renewable infrastructure collapsing permanently rather
than a health-based elimination) -- to be designed as its own item when
this section is authorized, not assumed solved by analogy alone.

### Continued participation for eliminated players

An eliminated team currently has nothing to do but wait. Candidates: let
them continue as an observer with the same information a Game Master
sees for their own team retroactively (a debrief, not active play), or
let them take on a secondary role (assisting a surviving ally's team
through the shared-device huddle) -- again a design decision for whenever
this is authorized, named here rather than quietly assumed.

### Confidentiality

Same rule as Section 12: every team sees only its own dashboard; only the
Game Master sees all of them; automated opponents get no secret read on
a human team's dashboard.

---

## 14. Session Length Options

Folds in "SURVIVAL: COMPREHENSIVE GAMEPLAY EXPERIENCE CORRECTION" section
1: three target durations (Quick ~20-30 min, Standard ~45-60 min, Extended
~90-120 min), explicitly not mandatory timers. The existing game is a
fixed 8-day structure; the simplest mechanism consistent with that is
making the day count itself the lever (e.g. Quick = 4-5 days, Standard =
the current 8, Extended = 11-12 with proportionally more of the existing
crisis pool and challenge variety, never padding with repetition) rather
than adding a real-world countdown clock, which the project's own
no-mandatory-timed-response accessibility standard already rules out.
Exact day counts per tier are a tuning question for whenever this is
authorized, not committed here.

---

## 15. Logged, not acted on: Mall camping/sporting store selling weapons

Received as a one-line aside ("the mall should also include a camping
sporting store that sells weapons too"), logged here rather than acted on
-- no unlock phrase covers it, and it is worth a plain, upfront question
before it goes anywhine further. The project's own existing Military Base
"Armory" store already established a specific, deliberate design choice
on this exact subject: its supply is abstracted as a generic "safety"
number, and its own hidden-resource flavor text explicitly describes "a
locked weapons locker nobody has the combination to" -- i.e. the shipped
game, by design, never lets a player acquire or use an actual firearm as
a mechanic, even at the one location (a military base) where it would be
the most narratively obvious. A "sells weapons" sporting-goods store would
be the first departure from that established precedent. This is flagged
for an explicit decision (keep the existing abstraction -- a sporting
goods store that supplies generic "safety," the same pattern as every
other safety-related store -- or actually model purchasable weapons as a
new, distinct mechanic) rather than built either way without being asked.
