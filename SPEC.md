# FPM Studio Behavior Spec

Matt's standard (2026-11-05): **what Matt sees in the host view is what OBS airs, and every state
transition (guests, shares, scenes) lands correctly in both — automatically.** Anything that can't
be identical yet must be on the explicit exceptions list, not discovered on air.

Terms: **program** = OBS output (the audience); **host view** = Matt's host page (&stageview);
**guest view** = a guest's page; **seats** = Stage URL g1/g2; **present** = seated AND delivering
live video.

## 1. Invariants — must hold at all times

- **I1 Code parity.** The OBS stage page, host view, guest views, and overlays all run the same
  deployed build. (Mechanism: host page stamps its build into the Stage URL → OBS reloads;
  overlay URLs carry the build; single source of truth per I2.)
- **I2 One definition of geometry.** Layouts, the share-column split, tag anchoring, and the
  native-camera sizes derive from ONE module, consumed by stage.html, fpm-guestview.js,
  fpm-scenes.js, and the overlays. No renderer carries its own copy of the numbers.
- **I3 One writer of seat state.** The Stage input URL is the sole truth for g1/g2/n1/n2 (+legacy
  h1/h2); only the host page writes it. Preflight clears leftovers; ghosts never air.
- **I4 Tags.** A tag shows the seated person's entered name; it follows the person through
  rejoins and swaps; the 𝕏 badge appears only for explicit @handles; an empty seat has NO tag;
  a replaced person's old handle never survives onto their successor.
- **I5 No blank boxes.** An empty or video-dead seat renders nothing in tile layouts (solo PiP,
  intro, share tiles) in every view; SBS/Trio hold a seated-but-reconnecting guest's slot.
- **I6 Ticker.** Every airable scene that HAS a ticker shows live prices within ~60 s of becoming
  active, in host view and program alike; 429s back off and self-heal; "--" on air is a defect.
  Since 2026-11-27 (§9.4) Onstage has no ticker (the band art carrying it is gone); Starting Soon
  keeps its real-price ticker.
- **I7 Native camera follows layout.** In Stage - Share the camera's OBS transform matches the
  column split for the current present-count (solo 1620 / one 798 / two 524, 4K units) BEFORE the
  scene airs.
- **I8 Audio routing per scene.** Intro: audience hears music only, mic muted. Solo: Matt (+
  Safari audio by 11-05 decision). Stage scenes: Matt + present guests + active share audio
  (tab shares). Nothing reaches the audience twice; nothing intended is missing.
- **I9 View parity.** The host view renders every element the stage page gives OBS: tags,
  tiles, share (band art / logo / ticker retired from Onstage 2026-11-27, §9.4). OBS-native-only layers are the explicit exceptions list
  (§5) and nothing else.
- **I10 Recording.** Streaming ⇒ program .mov + FX3 card recording; each guest ⇒ one Drive ISO
  from join to stop; no recordings of empty sources.

## 2. Scene parity matrix — host view vs program, element by element

| Scene | Must match | Known native-only (§5) |
|---|---|---|
| Solo | camera full frame, logo/band art, ticker, (tiles only if guests present) | chat overlay, captions, badges |
| Starting Soon | intro art, tile strip of present people | — (music is audio-only) |
| Stage - SBS | half/half panels, both tags, art, ticker | chat, captions |
| Stage - Trio | thirds, three tags, art, ticker | chat, captions |
| Stage - Share | share big; tile column = present people; tags per tile; art, ticker | chat, captions |
| TradingView / Browser1 | n/a — OBS-native capture; host view shows fallback | window capture itself |

## 3. Transition tests — each must pass in host view AND program AND a guest view

- **T1** Solo → Matt clicks share: auto-switch to Share from ANY scene; screen big; camera full
  column (web + native layers agree); tag at tile bottom; Matt's preview appears ≤2 s (local path).
- **T2** Guest joins while Matt shares solo: alert card + beep; nothing on air until Add; on Add:
  column splits to halves, native camera resizes, guest tile live, tag = their entered name,
  guest sees the share + correct layout.
- **T3** Second guest admitted mid-share: thirds, three tags, camera resizes.
- **T4** Guest leaves mid-share: their tile + tag disappear, column re-expands, camera resizes.
- **T5** Guest rejoins with a new connection, same name: retakes the same seat instantly (no
  click, no 60 s wait), tag correct, no duplicate.
- **T6** ⇄ swap positions: videos and tags swap together, in all views, in every layout.
- **T7** GUEST shares (0/1/2 other guests): auto-switch while a stage scene airs; the right
  share shown; their camera tile stays; back to prior scene on stop. Phone guests: no share
  button (platform limit).
- **T8** Matt stops sharing: return to the pre-share scene; column layout returns to the
  non-share arrangement.
- **T9** Scene changes propagate to guest views ≤2 s.
- **T10** auto-admit toggle ON restores join-order seating; OFF restores manual admit.
- **T11** Preflight seat-clear: after it, no ghost tags/tiles anywhere (incl. solo stream).
- **T12** Tag forms: plain name → no 𝕏 badge; @handle → badge; empty → no tag element.
- **T13** Share audio (tab share, audio toggle on) reaches the stream track at voice-band level —
  host share AND guest share.
- **T14** Mic/Aux mutes on intro scenes only; unmutes on leaving; never stuck either way.
- **T15** Guest Drive ISO: starts on join (green room incl.), survives token renewal, stops and
  finishes upload at stream stop; failure alerts Matt; terminal failure saves to guest Downloads.
- **T16** Build sync: after a deploy + host page reload, OBS stage page runs the new build with
  NO manual OBS touch.

## 4. Verification methods

1. **Parity pass (per scene):** capture host view (screenshot of the host tab) and program
   (GetSourceScreenshot with the scene ON PROGRAM — off-program browser sources don't render and
   screenshot black) → compare element-by-element against §2.
2. **Probes:** build stamps (page meta vs Stage URL &b), Stage URL params, camera transform
   (GetSceneItemTransform), ticker DOM/pixel check, Stage input meters + 15 s recording
   volumedetect for audio, Drive file listing for ISO.
3. **Live drill (laptop as guest, Matt optional):** run T1-T16 that need a real peer; screenshot
   proof per step. Required before the next guest show; required after any change to seats,
   layouts, share, or audio routing.

## 5. Accepted divergences (the ONLY permitted ones)

- OBS-native layers absent from host view: Chat Overlay, Captions, Platform Badges, TeachPanel,
  window captures (TradingView/Browser scenes). Candidate work: mirror captions into the host view.
  Chat: guests see it as page-only bubbles (§9.7); Matt sees it in LSM Chat (host view opt-in).
- Host view shows Matt/self with zero delay (by design); program runs ~350 ms behind.
- Program color/crop of Matt's camera is OBS-native and not reproduced exactly in the host view.
- Intro music is audience-audio in OBS only; room members get it via their pages.

## 6. Open items against this spec (2026-11-05)

- Host view Solo: fork solo overlay (logo band/ticker) NOT rendering → violates I9. Debug + fix.
- I2 not yet true: geometry lives in 4 places (stage.html, fpm-guestview.js, retro-share.html,
  fpm-scenes.js camera table) → extract fpm-layouts.js.
- Overlay files exist in two copies (fork stage/ vs mini ~/obs-overlays/) → single source +
  deploy sync; OBS keeps LOCAL copies for offline robustness, synced on every deploy.
- Starting Soon decorative ticker shows fake green numbers — Matt to decide: real prices or art.
- T2/T3/T4/T5/T7/T13-guest/T15 never proven with a real peer → first full drill pending.

## 7. Systematic coverage — how this spec stays complete (added after Matt's challenge, 2026-11-05)

A spec written from incidents is a lagging indicator. Completeness comes from three mechanical sources,
re-run whenever the system changes; every discovered element must map to a contract above, an accepted
divergence (§5), or land in §7.3 as an explicit open decision. "Not mentioned" is itself a spec violation.

### 7.1 Inventories (enumerate, don't remember)
- **OBS**: every scene, scene item, filter, input kind, audio track/monitor config (GetSceneList +
  GetSceneItemList + GetSourceFilterList walk). Current count: 14 scenes — the matrix in §2 covered 6.
- **Render files**: fork (stage/*.html, fpm-*.js, index/join) + mini ~/obs-overlays/*.html + SSN overlay.
  Every file must have exactly ONE consumer chain or be deleted/archived.
- **State writers**: who writes the Stage URL (host page only), camera transforms (host page), OBS config
  (preflight), seat state (fpm-seats via host page). A second writer to anything = defect.
- **Cache layers**: browser cache (ver= params), Pages CDN, OBS browser-source cache (&b build-sync),
  overlay iframes (&b). Any cached artifact without a bust mechanism = defect.
- **Audio routes**: per scene, the full source→track/monitor map (today: Mic/Aux global, Stage filtered,
  Intro Music monitor+output, share audio via Stage).

### 7.2 State-space matrix (test generation, not test listing)
Dimensions: scene (airable set) × seated guests (0/1/2) × present guests (⊆ seated) × share
(none/host/g1/g2) × per-guest camera (on/off) × stream (off/live). T1-T16 are samples from this product;
the drill and the parity harness walk the REACHABLE cells. Parity harness = drive a state via
websocket/room, capture host view (window capture), OBS program (scene on program), guest view, and
diff against §2 — automatable, run before every guest show.

### 7.3 Open decisions from inventory pass #1 — RESOLVED by Matt 2026-11-05 evening (history below)
Resolutions: (1,3,4) legacy scenes RETIRED — renamed "zz …" (Guest-SBS/-Photo/-Trio/-Share, iPad1,
Pocket, Tradingview, Browser1; host share replaced the chart scenes); airable set = Starting Soon, Solo,
Stage-SBS/Trio/Share (+TeachPanel as a building block). (2) TeachPanel KEPT, in every airable scene;
content only flows when the ZH caption bridge runs, so EN streams are naturally clean; mirroring it into
the host view is on the build list. (5) Platform Badges KEPT — contract: present+enabled in Solo.
(6) LocalVocal filter + source DELETED (one caption path only). (7) CAPTION LANGUAGE CONTRACT: EN stream =
Captions scene items disabled + bridge not running; ZH stream = Captions items enabled in airable scenes +
bridge up; preflight asserts whichever applies. (8) Starting Soon ticker = REAL prices — live crypto bar
(same COINS + backoff) covers the decorative strip painted into bg-laoshi.png; file adopted into the fork
(stage/starting-soon.html) and deploy-synced. (9) Retired Label Box/Text items deleted from Solo.

Original questions (for history):
1. **Retired Guest-* scenes + iPad1 + Pocket scene remain airable.** Proposal: prefix "zz " + move to a
   "retired" folder or delete; keep "Guest - SBS - Photo" only if the camera-less-guest flow still matters.
2. **TeachPanel** is in every scene and was live during an English stream. Contract needed: follows
   stream language? preflight toggle?
3. **iPad input carries an ENABLED Source Record filter** — records whenever iPad1 airs. Wanted?
4. **Duplicate "Retro Overlay" items (x3)** in Tradingview and Browser1 — dedupe or explain.
5. **Platform Badges (Solo)** — specless; keep/kill?
6. **LocalVocal filter on Mic/Aux + LocalVocal Subtitles source** — second caption path, both off;
   delete to prevent accidental double captions?
7. **Captions scene-item state per language plan** — contract: EN streams all caption items off;
   ZH streams on in airable scenes; preflight asserts it.
8. **Starting Soon decorative ticker** (fake green numbers) — real or art (pending since the sweep).
9. **Legacy Label Box/Text items** disabled in several scenes — delete (retired 2026-10-21) or keep as
   fallback?

## 8. SPEC v2 — the Onstage model (Matt, 2026-11-05 evening; supersedes §2's scene matrix when built)

**Two scenes: "Starting Soon" and "Onstage".** Everything else is state, not scenes.

- **Backstage**: every connected guest not onstage. Visible ONLY in Matt's host view, as live camera
  tiles with a grey "Backstage" badge; hover → **Bring Onstage**. Backstage guests are never on air,
  never in other guests' views, and their audio never reaches the stream (no stage slot = no stream
  path). A backstage guest's own page shows the stage + their own preview marked "Backstage".
- **Onstage set**: ordered list (Matt always first), up to 9 guests + Matt = 10 people. Hover an
  onstage tile (host view) → **Send Backstage**. Tags = names, per tile, any count.
- **Share is a stage update, not a scene**: when anyone onstage (Matt or guest) shares, the stage
  re-flows to share mode; when it stops, back to grid. No scene switch.
- **Grid (no share)**, people = Matt + onstage: 1 row up to 3; else 2 rows — even split evenly, odd
  ceil on top (5 → 3+2). Uniform tile size, shorter row centered. Minimum rows always.
- **Share mode**: screen panel + right side column(s): 1 column up to 4 people; more → 2 columns,
  odd ceil on the left (5 → 3+2). Minimum columns always. Column tile width 525 (1 col) / 400 (2 cols);
  the share panel takes the rest (≥1000px wide at every count).
- Engine: `fpm-layouts.js` `gridLayout(n)` / `shareLayout(n)`, unit-tested for n=1..10; legacy
  equivalence proven (2 people = SBS halves; share ≤3 people = the existing column pixel-for-pixel).

**Design calls made by bender, flag to change:** (a) Matt counts as a grid/column tile like everyone
else (solo = grid of 1 = full frame, matching today); his tile is still the native OBS camera, its
transform driven per-slot by the host page. (b) Join flow: beep + the backstage tile itself is the
persistent UI (alert cards retire); >60 s returnees land backstage again (ask-again rule carries over).
(c) Onstage ordering = admission order; explicit reordering UI deferred (swap button retires with the
2-seat model). (d) Per-tile frames + name tags move INTO stage.html (drawn dynamically for any n);
retro band art (logo/bands/ticker) stays as the background overlay; retro-sbs/trio/share per-layout
files retire after the migration.

**Migration order (build day 2026-11-06):** 1) stage.html renders grid/share from the onstage list
(new `stage` state: ordered ids + names, replacing g1/g2/n1/n2 — Stage URL carries `cast=` JSON).
2) fpm-seats generalizes to the backstage/onstage model. 3) Host-view backstage strip + hover
controls. 4) OBS: create "Onstage" scene (native camera + Stage + Chat Overlay + Captions +
TeachPanel + Platform Badges), retire Solo/Stage-SBS/Trio/Share (zz), camera transform per-slot.
5) Dynamic tags/frames in stage.html; retro art overlay slimmed. 6) Parity harness run across
n=0..9 synthetic cast + real-guest drill before any show.

## 9. Onstage model — BUILT AND DEPLOYED 2026-11-05 ~19:45 (same evening as spec'd)
Share rule v2 (Matt): >3 people = ONE ROW of everyone ABOVE the share, full-width share below;
<=3 people = the legacy right column (pixel-identical). Max 8 guests (9 people).
Shipped: fpm-layouts gridLayout/shareLayout/introStrip (tests n=1..9); fpm-seats v2 (ordered cast,
blip-hold, device-switch, >60s re-ask, cap 8); stage.html v2 (cast-driven, dynamic frames/tags, share
as state, single band overlay incl. the logo lockup — native Retro Logo Baked + Platform Badges items
retired from air for host parity); fpm-guestview v2 (own tile by cast index, backstage self-preview
with grey chip); fpm-scenes v2 (cast in Stage URL ?cast=JSON, backstage strip + Bring Onstage, hover
Send Backstage, camera transform follows slot 0 in BOTH modes, share switches no scenes); OBS scene
"Onstage" created (camera+Stage+Chat+Teach+Captions(off,EN)+Mic/Aux), program switched, Solo +
Stage-SBS/Trio/Share retired (zz). Airable: Starting Soon, Onstage.
AUDIT (rendered-pixel): host vs OBS parity shot n=1 identical (lockup/badges/tag/frame/ticker live
both); synthetic casts on the deployed page: n=5 grid = 3+2 centered, n=9 grid = 5+4, n=9 share =
row-above ✔; badge rule (𝕏 only for @names) ✔. UNTESTED WITH A REAL GUEST: backstage strip tiles,
Bring Onstage / Send Backstage clicks, guest view v2, share e2e on v2, OBS stage reload-on-admit
timing — needs the phone drill or next dry run BEFORE any show.

### 9.1 Audit completion pass (2026-11-06 afternoon)
Additional PROVEN items: host share FULL CYCLE on v2 (button → picker → share layout in OBS with
camera auto-moved to the column → stop → grid + full-band camera restored); intro mic-mute roundtrip
(Starting Soon mutes, Onstage unmutes); Starting Soon render (intro art + real ticker); build-sync
re-verified at 15:00. AUDIT CATCH: share-STOP left OBS stuck in share layout (stopped VDO :s streams
stay "live" — pixel detection can never see a stop). Fixed: sharer is authoritative in the Stage URL
(?sharer=, host page writes it; a toggle reloads the OBS source ~2-4s, accepted); people's views keep
the instant postMessage path. Pixel-inference of share state is now BANNED by this spec (I-rule:
share state has exactly one writer, the host page).
Remaining real-guest-only items (unchanged): backstage strip live video, Bring Onstage / Send
Backstage clicks, guest view v2, guest-side share, admit-reload timing, Drive ISO proof.

### 9.3 Live graphics (off-air prototype), 2026-11-27
While Matt talks, `livegfx/server.py` (THE_EQUALIZER) follows the caption bridge's log
(`/tmp/live-subtitles.log`, read-only; never the mic fifo), spots tickers / levels / comparisons /
timeframes (`livegfx/detect.py`, rules, no model), builds a chart card from real market data
(`livegfx/market.py`: Binance public data / Coinbase, Yahoo / Stooq) and QUEUES it. Nothing airs
without Matt's tap. Host-only **📊 graphics** button (only with `&livegfx=<server origin>`; off by
default) opens the queue as a popup; AIR/OFF there posts `{fpmGfx:{on}}` to the host page, which
sets `gfx=1` in the Stage URL + `gfx` on the `fpmStage` broadcast (host page stays the single
writer). Stage geometry: `graphicLayout(n)` in `fpm-layouts.js`: 744x930 graphic panel on the left
of the band, people packed right as 16:9 tiles. The card itself is the OBS browser source
`<server>/onair` (transparent except the panel). Share wins over a graphic.

### 9.4 Lacquer frame fit, 2026-11-27 (Matt)
The animated "LSM Frame (wander 120s)" WebM is an OBS media source in Onstage ABOVE Stage and the
camera, BELOW Chat Overlay and TeachPanel (TeachPanel stays above the frame, Matt). The old Onstage
band art is REMOVED: stage.html no longer loads `stage/retro-solo.html` (top band, bottom ticker
band, 马特老师 lockup, social handles, scanlines/shine). The retro-* files stay on disk (deploy.sh
copies them; retired zz scenes only). Title on the frame = "LONG SHORT MATT" + X mark, intended.
Geometry (`fpm-layouts.js`, I2): frame opening measured over the full loop = x 37..1882,
y 82-87..1042, corner radius ~25 (page units; 4K = 2x). `FRAME_OPENING` uses the worst-case top
(87). Tiles are laid out in that opening, then `bleedOuter` grows any outer edge by
`FRAME_BLEED` 20 under the border (`OUTER` = **x 17, y 67, w 1886, h 996**, 4K x34 y134
w3772 h1992) so no black shows in the opening or at the rounded corners; inner gutters stay put.
**Solo** is the full canvas again ([0,0,1920,1080], 4K 0,0,3840x2160) so the native camera bleeds
under the whole frame (Matt, 2026-11-27 evening: no black gap). Grids n=2..9, share and
graphicLayout follow the same bleed: share <=3 = share [17,67,1326,996] + column [1358,67,545,996];
share >3 = row above + full-width share; graphic panel [17,67,764,996] (744 + left bleed) + people
right of it (n=1 tile [796,67,1107,996], 4K x1592 y134 w2214 h1992). Camera transform (tiles[0] x2)
follows. Name tags use `tagPos()`: bottom-left of the tile, clamped into the visible opening so a
bled tile does not hide its tag. Intro strip (Starting Soon, no frame) unchanged. Tests assert
solo is full canvas, outer edges reach OUTER, the opening's inner edge (including rounded
corners) is covered, and tags stay in the opening.

### 9.5 One source of truth restored: the lacquer frame moves into stage.html, 2026-11-29 (Matt)
Matt's rule (restated 2026-11-29): **what's displayed on the stage page and in OBS is always the same,
from one definition.** §9.4 put the lacquer frame in OBS only ("LSM Frame (wander 120s)" media source),
so the host view and guest views (which embed stage.html) never showed it: an I9 violation that was
not on the §5 list. Fix: `stage/lsm-frame.webm` (the same 120 s VP9-alpha loop, byte-identical) is now
drawn by stage.html as the top layer of the Onstage layouts (z 14, above tiles/tile frames/tags;
hidden on the intro layout). OBS gets it through the Stage browser source like everything else; the
OBS-only media source is removed from Onstage. WebKit (Safari, iOS) can't play VP9 alpha, so it gets
`stage/lsm-frame.png` (frame 0 of the same file, still). The loop is phase-locked to wall-clock time
so OBS and the host view show the same moment. In OBS the "Live Graphics" card source now sits BELOW
Stage (stage.html is transparent over the graphic panel) so the frame border stays on top of the
card, exactly as before. Rule going forward: **anything visual that should appear on air AND on the
page goes in the repo (stage.html / stage/*), never as a new OBS source.** Only the §5 list may be
OBS-only.

Also 2026-11-29: stage.html no longer follows OBS scene names (obsstudio API) — in OBS it is always the
Onstage layout. That path flashed `stage/intro.html` art into Onstage on the Starting Soon -> Onstage cut.
The OBS Stage input additionally runs with webpage_control_level 0 and CSS hiding `.overlay` (belt and
braces). Starting Soon in OBS = lacquer video + countdown (OBS scene), not stage.html.

### 9.6 Starting Soon on the stage page = what OBS airs, 2026-11-29 (Matt)
The old intro art (`stage/intro.html`: 马特老师 / 直播马上开始 lockup) is DELETED. The intro layout
(host view + guest views, when Matt clicks Starting Soon) now shows exactly what OBS's Starting Soon
scene airs: `stage/starting-soon.mp4` (byte-identical to OBS's "LSM Starting Soon" media source,
`~/Streaming/brand/lacquer/anim/lsm-starting-soon-full-36s.mp4`, 36 s H.264 1080p30, committed directly,
no LFS) on a muted playsinline loop, plus the 3:00 countdown styled and placed like
`lsm-starting-soon-countdown.html` (half scale: lower middle, top 780 px, white pill, #141414 text).
No people tiles and no own-camera preview over it (OBS's Starting Soon scene has none).
**Swap the video:** replace `stage/starting-soon.mp4` (or change `fpmLayouts.STARTING_SOON.video`, the one
constant) AND repoint OBS's "LSM Starting Soon" source at the same file, then deploy.
**Sync:** OBS restarts its video + countdown when the Starting Soon scene activates. The host page
stamps `introAt` (epoch ms) on the `fpmStage` broadcast when it sees the program switch to Starting
Soon; stage.html starts the countdown and seeks the video from `introAt` (else from when the page
entered intro). Expected skew: host view <0.5 s; guests = network latency + clock skew (usually <1 s).
If the host page loads while Starting Soon is already on, its `introAt` is its load time.
OBS's Stage source never shows the intro (webpage_control_level 0, `.overlay` CSS, no scene-name
following), and it never downloads the video (src is set only on first intro).

### 9.7 Live chat for guests (and Starting Soon), 2026-11-29 (Matt)
Guests see the live YouTube/X chat on their page, styled like Matt's LSM Chat (macOS app,
`~/Streaming/chat-float/` on the mini): see-through dark bubbles, platform icon, gold name, white text,
bottom-right, newest at the bottom, each fades after 5 s, max 8. Shown in BOTH layouts (Onstage and
Starting Soon); bubbles stay in the right ~38% of the window so they never cover the lower-middle countdown.
**Path (one source):** Social Stream Ninja extension (Chrome, mini) -> SSN websocket relay
(`wss://io.socialstream.ninja/extension`, the same feed the SSN dock / LSM Chat read with `&server2`)
-> **host page** (`fpm-chat.js`, listen-only: `{join, out:3, in:4}`) -> each message reduced to plain
text (inert DOMParser; emote images -> alt text; name <= 60, text <= 300 chars) -> VDO.Ninja data
channel `sendGenericData({fpmChat:{t,n,m,i}})` -> guest pages render with `textContent` only (type
must match `[a-z0-9_-]`, icon = `socialstream.ninja/sources/images/<type>.png`). Guests never get the
SSN session; chat HTML never reaches any DOM.
**PRIVATE:** the SSN session ID is NEVER in the repo. The host browser stores it in localStorage
`fpmChatFeed` (set once by opening the host URL with `#ssnchat=<session>`; the hash is stored and wiped
from the address bar; `#ssnchat=off` clears it). No stored ID = relay off, nothing else changes.
**Not on air via this path:** the OBS Stage source loads stage.html, which does not include
`fpm-chat.js`; on air, chat comes only from OBS's "Chat Overlay" source, which is in Onstage AND
Starting Soon (same source, same transform: 4K x2480 y1230 x1.5, clear of the countdown pill).
**Host view:** off by default (LSM Chat covers Matt); `&hostchat` or `fpmChat.hostShow(true)`
(localStorage `fpmChatHostShow`) turns bubbles on there too. Guests can opt out with `&nochat`.
**Limits:** relay only runs while the host page is open with the feed stored; messages arrive at
guests ~0.2-1 s after LSM Chat; guests who join mid-show see only new messages (no history).

### 9.8 60 s wander loop (thinner X, horizontal travel), 2026-11-29 (Matt)
Matt approved swapping the 120 s lacquer frame wander for a 60 s loop (thinner corrected X mark,
horizontal travel in every move, eased speeds). `stage/lsm-frame.webm` is the new 60 s VP9-alpha
loop (same 1920x1080, 30 fps, alpha); `stage/lsm-frame.png` is the matching still (Safari / WebKit).
Phase-lock still uses the file's own duration, so the shorter loop needed no playback-code change.
Position and size are unchanged (`#lsmframe` 1920x1080 at 0,0). Starting Soon video untouched.
