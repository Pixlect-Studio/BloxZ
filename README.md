# BloxZ

**v4.0.0 UPDATE**

BloxZ is a browser-based multiplayer game platform featuring 3D gameplay, obstacle challenges, player interaction, and an in-game virtual currency called **BuxZ**.

**If BloxZ isn't loading, the servers may be down or index.html may be missing. You can still play with the Offline package (Index-Offline.html).**

Built and developed by **Pixlect Studio**.

## Latest Update

BloxZ v4.0.0 (24 Dec 2026) adds **STORMBLOCK**, a full 3D battle royale against AI bots, and strips the home slider right down: it now shows only account/chat verification and Stormblock, nothing else. It also fixes a bug where an entered rank code (owner, developer, admin, mod, helper) could silently fail to stick on a device playing as a guest or before logging in, forcing you to re-enter it - rank codes now apply reliably and stay saved on that device. v3.5.0 (19 Dec 2026) added **chat verification** and the **✔ Verified badge**, and turned 99 Nights into **99 NIGHTS IN A SANDY OASIS**: palm trees, cacti, dunes and a pond, and much scarier nights (glowing eyes, whispers, thunder, a heartbeat when the Deer is close, and a jumpscare). The home page is also cleaner: the extra New Games row is gone.

### Chat verification
- To send chat messages, verify your account: email **dxb.gamer.2014@gmail.com** with your BloxZ username, or enter your chat code in **🔑 CODE**.
- Any rank above player (helper, mod, developer, admin, owner) never needs to verify.
- Being able to chat does **not** give the Verified badge.
- Emails use a ready template: **Your username :** (filled in for you), **Why?** and **Age :**. There is a 📋 Copy Email button too.
- **Apply for Staff:** email **dxb.gamer.2014@gmail.com** with your username, why you want to be staff and your age.
- **✔ Verified badge:** email **dxb.gamer.2014@gmail.com**. You get a personal one-time code; enter it in 🔑 CODE. Each code works once and deletes itself 5 seconds after it is used; using it again says "This code was already used". There are two kinds of code: chat-only codes (chat, no tick) and Verified codes (chat + ✔). The owner makes them in BloxZ: `/vcode.chat` opens the Chat codes popup and `/vcode.verify` opens the Verified codes popup, where you type your own code. `/verify.ppl` shows everyone with the ✔ Verified badge and `/vchat.ppl` shows everyone who is chat-verified (owner only, with a button to remove access). The Offline package can redeem badge codes too while it has a stable internet connection.

- **Badge:** ✔ shows for Verified players and staff (any rank above player). Premium no longer shows a tick.
- **Players no longer vanish:** other players (and in STEAL A BLOCK their base) used to disappear when their updates arrived late or their device clock was off. A player now stays as long as your device keeps receiving their updates, the avatar is only re-sent when it changes, and paused players stay visible.
- **AFK:** if you do not move for 10 minutes in a multiplayer game you are removed to the menu. Presence is sent by a timer, so players who are briefly idle or on a locked screen stay visible.
- **Update slider (v4.0.0):** cut right down to just 2-3 slides. **VERIFY ACCOUNT** (✔ badge) and, online only, **VERIFY TO CHAT** always stay at the front - then **STORMBLOCK**. Every other game/feature slide (TAG, BLOCK BUILDERS RACE, Marketplace, Friends, STEAL A BLOCK, 99 Nights) was removed from the slider; those games are all still fully playable from the game list, this only changes what the home banner promotes. The full list of changes stays in the Indev Log.
- **First-time verify popup:** the first time you join BloxZ online and can't chat yet, a **"Verify yourself to chat"** popup appears (after the tutorial and daily reward), with a matching chat message. It shows once per account and never for staff or players who are already verified or chat-verified.
- **Block Builders building:** each round now starts with a 30-second BUILD part. Press E (or 🧱 Place) to put down up to 8 blocks, Q (or ↩ Undo) to take one back. Then everyone races the course with all the built blocks in the world. Bots build too offline.
- **BuxZ rewards:** TAG pays half your points in BuxZ at the end of a round (up to 75). BLOCK BUILDERS RACE pays 30 / 21 / 15 / 10 / 7 / 5 BuxZ for 1st to 6th. Spend them in the Marketplace on hats, trails, wings and colours.
- **Join friends:** the Friends tab shows what each online friend is playing, with a ▶ Join button that drops you into their game.
- **Weekly leaderboards:** the home page boards now include TAG (highest points) and BLOCK BUILDERS RACE (fastest finish). Boards reset every week. Online only.
- **Report in chat:** tap ⚑ next to a chat message, then Report?, to send it to staff (it shows up with the other reports). One report every 15 seconds.
- **New games:** **TAG** (one player is IT; tag a free player to pass it on, 2.5-minute rounds, needs 2+ players online, or three bots offline) and **BLOCK BUILDERS RACE** (everyone races the same generated course of blocks; stand on blocks to save checkpoints; finishing order scores 10 / 7 / 5 / 3 / 2 / 1; three bots offline).
- **Roles:** owner and developer have the same powers, except owner mode and /fly (owner only). Rank order: owner, developer, admin, mod, helper.
- **Verify codes by role:** /vcode and /vcode.chat for any staff (helper and up). /vcode.verify (the ✔ badge) for mod and up, because helpers can only make chat codes. /vcodes, /verify.ppl and /vchat.ppl for owner and developer.
- **Join fix:** ▶ Join and /join now put you on your friend's exact server (for example STEAL A BLOCK server 2), not always server 1.
- **New commands (everyone):** /join [player] · /online · /top [game] · /stats · /block [player] · /unblock [player] · /afk (shows 💤AFK on your name tag until you move).
- **New commands (staff):** helper and up: /tp [player] · /spectate [player] · /unspectate. Mod and up: /bring [player] · /freeze [player] [minutes] · /unfreeze [player] · /clearchat. You can't use these on someone who outranks you.
- **Suspensions (owner, developer, admin):** /susp [player] [1d 1h 1m] [reason], for example `/susp DEMO 1d 1h 1m Spamming`, and /unsusp [player]. A suspended player sees a full-screen notice with the time left and the reason, and can't play or chat until it ends. Each suspension is also saved in their moderation history.
- **Owner and developer:** /maintenance on|off [message] (banner, players can't start games, staff can) · /givebux [player] [amount] (delivered next time their game is open) · /resetboard [game].
- **/v.mobile · /v.tablet (owner and developer):** opens BloxZ inside a phone (390×844) or tablet (820×1180) frame that acts like a real touch device, so you see exactly what mobile and tablet players see: touch controls, the bottom menu bar and the mobile layout. 🔄 Rotate for landscape, switch between phone and tablet, ↻ Reload, and Esc or ✕ to close (Shift+Esc while playing inside it). /v.close also closes it. It uses your account, so anything you do inside is real.
- **Database rules:** two new paths, `Susp` and `Cmds`. Type /RTDBrules, Copy, and publish in Firebase, or suspensions and /bring, /freeze, /givebux won't save.
- **BLXZ-Connect revamp:** the 🔗 Connect chat built into BloxZ has the new look: phone layout with bottom tabs, replies, reactions, edit/delete, pins, typing, report and block, the same verify/✔/suspension rules as BloxZ, and ▶ Join that lands on your friend's server.
- **🛟 Chat with staff in Connect:** the built-in 🔗 Connect now lists every staff member (owner, developer, admin, mod, helper). Players pick whichever one they want and message them privately, even before they're verified. Staff get a Help requests list.
- **📝 BLXZ-Apply:** anyone can apply for staff. Tap 📝 Apply (top bar or side menu), connect your BloxZ account, pick which role you're applying for (Helper, Mod, Admin or Developer), and fill in why you'd be a good fit, your availability, and (since BloxZ doesn't store an email) an email to be reached at if you want one. **Owner is locked** - it always shows greyed out with a 🔒 and can't be picked, in the app and in the database rules (an application can never be saved with `role` set to `owner`). Applications go straight to Owner/Developer/Admin - applicants can't see them again afterward.
- **🛡️ BLXZ-Staff:** a staff-only companion app (not linked anywhere in BloxZ on purpose - staff get the link directly). Connect with BloxZ, then enter your real rank code once (same as 🔑 CODE in-game) - after that, Connecting on any browser or device just takes you straight to the panel, no code typed again. The code itself is never written into the app's files; it only ever lives in Firebase, tied to your BloxZ login. Owner, Developer and Admin only: look up any player (rank, ✔ verified, suspension, warnings) and suspend/lift a suspension; Owner and Developer only: toggle maintenance mode. Everything writes to the same database paths as `/susp`, `/unsusp` and `/maintenance`, so it's always in sync with the game.
- **Database rules:** new `StaffApps` path (Owner/Developer/Admin can read applications; anyone can submit one, nobody can edit or delete one once sent), `RankCodeByCred` (lets BLXZ-Staff recognize you on a new device without retyping your code - only a device that already has your staff rank can write it, and reading one still needs the exact key), and `Slider`/`SliderMeta` (public read, owner-only write - this is what lets the home slider be edited straight from Firebase). Type /RTDBrules, Copy, and publish in Firebase, or BLXZ-Apply submissions will fail, BLXZ-Staff won't remember you across devices, and slider edits in Firebase will be rejected.
- **ATP fix (database rules):** ATP: Among The People keeps its lobbies and rooms in its own `atp_game` folder, outside `BloxZ`. The `/RTDBrules` draft now gives `atp_game` read and write, so publishing the rules no longer blocks ATP.
- **📱 Mobile controls fix:** Settings → Mobile controls → Preview & adjust now shows your buttons on a preview shaped like your actual phone or tablet (not always a narrow phone shape), so what you see while dragging matches what you get in the real game. Moving one button no longer turns off the safe auto-fit layout for every other button, and a button you drag into a corner can no longer land off-screen or under a notch/home bar.
- **🔥 Home slider now lives in Firebase:** the home-page slider's content - and the "🚀 BLOXZ UPDATE · 📅 date" badge shown on every slide - now loads from `BloxZ/Slider` and `BloxZ/SliderMeta` in Firebase instead of being baked into the file. Add, edit, reorder or delete slides straight in the Firebase console (owner only can write) and every player sees the change live, no new deploy needed. The two VERIFY slides always stay pinned at the front no matter what's in Firebase. Each slide entry: `e` (emoji), `t` (title), `d` (description), `b` (button text), `c1`/`c2` (gradient colors), `o` (sort order, lower first), `action` (one of `launch`, `tab`, `market`, `friends`, `verifybadge`, `verifychat`, `url`, `none`), `arg` (e.g. a game id for `launch`, a tab id for `tab`, a link for `url`), and `scope` (`online`, `offline` or `both` - leave it out for `both`; note the Offline package never reads Firebase at all, so an `offline`-scoped slide never actually shows anywhere). `SliderMeta` just takes `v` (version text) and `vd` (date text). If Firebase has no slides yet (or can't be reached), the built-in default slides show instead, so the slider is never empty.
- **⛈️ NEW GAME: STORMBLOCK!** A full 3D low-poly battle royale, built right into BloxZ in its own window. Drop from the airship, loot weapons and materials around the island, build walls/ramps/floors for cover, and outlast up to 50 AI bots as the storm circle closes in - pick your bot count (1-50) and difficulty, or just watch a bots-only match. No real players, no Firebase, no internet needed at all: it plays identically online and offline, and has its own slider slide.
- **🔒 Ranks only through codes:** every device now signs in to Firebase anonymously (players notice nothing). A staff rank (helper, mod, admin, developer, owner) only comes from typing a real rank code in 🔑 CODE, and it is saved for that device and account (`BloxZ/StaffDev`). Rank codes live hidden in `BloxZ/RankKeys` (only the owner can read them). The database rules now check the rank before anyone can change ranks, bans, kicks, mutes, warnings, suspensions, staff actions, settings, config, announcements, verify and chat codes, or send more than 5000 BuxZ. The old `Roles` list and the `/role` command are gone; ranks show in `BloxZ/Ranks`.
- **🤬 Chat filter:** swear words (including sh1t, fuuuck, f u c k) become ****, and phone numbers, emails, street addresses and links become [hidden], in BloxZ chat and in BLXZ-Connect, both when sending and when showing messages. The official BloxZ email and BloxZ's own site are always allowed.
- **🔑 Account recovery:** new accounts get a recovery code at sign-up (Copy / Download, shown once). **Forgot password?** on the log-in screen resets the password with it and gives a new code. Older accounts: owners and developers can reset a password in 🛠️ Staff › Players (one-time password + recovery code).
- **🛠️ Staff panel:** side menu › 🛠️ Staff, or `/staff`. Tabs: Reports, Players (mute, warn, kick, allow chat, Verified, suspend, reset password, remove rank, history), Ranks (staff list; owner: add/delete rank codes and turn on the shared chat code), Codes, Server (broadcast, lock/clear chat, maintenance, rules).
- **🔑 /rank.codes (owner only):** shows every rank code grouped by rank (Owner, Developer, Admin, Mod, Helper). You can edit a code, move it to another rank, add new ones (🎲 makes a random code), copy or delete them, and hide or show them. There must always be at least one owner code, so the last one can be renamed but not deleted or moved. Also in 🛠️ Staff › Ranks.
- **⚙️ Settings:** new *Chat & notifications* section: show chat on/off, notifications on/off, show me in Who's online.
- **🔔 Notifications:** a bell in the top bar for friend requests, staff replies, staff inbox messages, friends who start playing (tap to join), Developer Updates and new BloxZ versions.
- **🗓️ Weekly quests:** three bigger quests each week (up to 400 BuxZ each) under the daily quests on Home, including TAG rounds, Block Builders races and STEAL A BLOCK steals.
- **🟢 Who's online:** the home box that used to show only friends playing now shows everyone online (friends first) with Join buttons.
- **Rules commands:** `/rules` shows the GAME RULES to everyone. `/rules.edit` lets the owner edit and save them (saved online so everyone sees the same text). `/RTDBrules` opens the Realtime Database rules draft for the owner or a developer, with a Copy button. The app cannot publish database rules itself, so paste the copied text into Firebase > Realtime Database > Rules and Publish.

v3.4.1 (19 Dec 2026) added 99 NIGHTS IN THE CUBE FOREST (survive 99 nights with up to 4 friends: keep the campfire burning, craft a flashlight and hide from the Deer), Controller play (Roblox-style buttons, with a guide), tidier touch buttons on phones and iPads, P to pause (Esc only frees the mouse), and fixes chat for signed-in players ("Pick a name first"). v3.4.0 added STEAL A BLOCK: buy ore monsters on the Ore Road, earn cash every second, lock your base and steal better ores from other players. There are 7 ores: Dirt, Stone, Iron, Copper, Gold, Diamond and the super rare CELESTIAL. On the website it is real players only (up to 4 per server); the Offline package plays against bots.

The Classic avatar now has Roblox R6 proportions, with a round head and the classic smile. On phones and tablets there is a menu bar at the bottom of the screen, in-game menus fit the screen, and games that don't work on your device are hidden.

Every game is built into `index.html`, so it works on the website, when opened as a file, and in the Offline package. The `games/` folder holds the source files for the plug-in games.

Some features may still be in development. Please report any bugs you find.

---

## About BloxZ

BloxZ brings together multiple game experiences in one platform. Players can explore supported multiplayer modes, complete challenges, earn BuxZ, interact with other players, and use the in-game economy.

BloxZ is currently in beta. Features and gameplay systems may change as development continues.

## Game Modes

### SPEEDRUNNERS
Race through colorful 3D obstacle courses across multiple themed worlds. Complete levels, avoid obstacles, activate checkpoints, and try to beat your best times.

- 40 numbered levels.
- 8 themed worlds.
- Different difficulty levels.
- Checkpoints and timed challenges.
- BuxZ rewards for completing levels.

### FALLING ICE
A multiplayer survival challenge where players compete on platforms that begin breaking after the round starts.

- Requires at least 3 players.
- A 20-second countdown begins when the player requirement is met.
- Stay on the platforms and try to survive.

### BLOX CITY (new)
An open-world crime sandbox. Roam a living city with traffic and pedestrians, take any car with `E`, run timed delivery jobs for cash and BuxZ, pick up money off the streets, and lose the police when your wanted level rises. `F` punches, `Shift` boosts, `Space` is the handbrake. Includes a minimap, car damage and explosions.

### METEOR MAYHEM (new)
Survive 90 seconds of meteors on an arena above lava. Watch the red warning rings, jump onto the pillars and collect gems. You have 3 lives, and each wave is faster than the last.

### COIN CRAZE (new)
Collect every coin across a winding chain of floating sky islands as fast as you can. It has launch pads, moving islands and a checkpoint on every island.

### DEMO
A demonstration area for exploring BloxZ gameplay and features.

Some other listed experiences may not be available yet.

## Multiplayer

BloxZ includes multiplayer features that allow players to interact with other players in supported experiences.

Current features include:

- Live chat.
- Player lists.
- Friends interface.
- Multiplayer gameplay in supported modes.

SPEEDRUNNERS and FALLING ICE use real players rather than bots for their supported multiplayer sessions.

## BuxZ Economy

**BuxZ** is BloxZ's in-game virtual currency. It is used within the game and is not real-world money.

Players can earn BuxZ through supported gameplay rewards. Completing a SPEEDRUNNERS level awards 60 BuxZ, with additional rewards possible for Premium players.

## BloxZPay

BloxZPay is the in-game BuxZ payment system.

It allows eligible logged-in players to send BuxZ to registered BloxZ accounts, including accounts that are currently offline.

### BloxZPay features

- Select a registered recipient.
- Search through registered accounts.
- Send a one-time BuxZ payment.
- Set up a daily recurring payment.
- Add a payment note of up to 100 characters.
- Send a notification to the recipient.
- Cancel an active recurring payment.

### Daily payments

Daily recurring payments are checked when the sender logs in. They are not processed in real time while the sender is offline or the game is closed.

BloxZPay transfers virtual BuxZ only. It does not process real-world financial transactions.

## Chat Commands

BloxZ includes a command system for supported game and player features.

| Command | Description |
|---|---|
| `/help` | Displays available commands |
| `/balance` | Displays your BuxZ balance |
| `/Pay [username] [amount] [reason]` | Sends BuxZ to another account |
| `/bloxzpay` | Opens BloxZPay |
| `/BC` | Opens the Broadcast Manager |
| `/DevDate` | Opens the developer update panel |
| `/DD` | Alternative command for DevDate |

Additional commands may be available depending on account permissions.

## Accounts and Data

BloxZ uses Firebase Realtime Database for supported online account and multiplayer data.

Some game information, including certain local game settings and progress values, may be stored in the browser.

Availability of features can depend on the database configuration and permissions.

## Beta Notice

BloxZ is a beta release. This means:

- Some features may be unfinished.
- Bugs and unexpected behavior may occur.
- Multiplayer availability depends on connectivity.
- Features may be changed, improved, or removed.
- Daily BloxZPay processing depends on the sender logging in.

Please report bugs and problems so they can be reviewed.

## BloxZ Team

| Player | Rank |
|---|---|
| Someone_30 | 👑 Owner |
| Tope_gaming | 👑 Owner |
| NotMcPro | 🛠️ Developer |
| SP4CED_0UT | 🛡️ Admin |

In game, each rank is switched on by entering its rank code in 🔑 CODE.

**Ownership:** Tope_gaming holds 10.67% ownership of Pixlect Studio / BloxZ, per DXB-Gamer.

## Credits

**Developer:** Pixlect Studio  
**Project:** BloxZ  
**Release:** BETA V1.0.0  
**Platform:** Web Browser

## Copyright and Usage Rules

Copyright © 2026 Pixlect Studio. All rights reserved.

BloxZ is proprietary software. Public availability of this project does not mean that it is open source.

Unless you have received written permission from Pixlect Studio, you may not:

- Claim BloxZ or its original work as your own.
- Copy, redistribute, or republish the project.
- Modify or create derivative versions for distribution.
- Remove copyright notices or attribution.
- Sell, commercially redistribute, or resell the project or its contents.
- Reupload the project under another name while presenting it as your own work.

All original project assets, code, branding, and materials remain the property of their respective owners.

For permission requests, contact Pixlect Studio through its official channels.

### DXB-Gamer's Claude is allowed to copy this index.html upgrade it and put it in GitHub pages in PIXLECT-Studio/BloxZ-Beta, PIXLECT STUDIOS ALLOWS DXB-Gamer's Claude To use Edit and download and upgrade these files, Hereby PERMISSION GRANTED

---

**BloxZ — Developed by Pixlect Studio.**
