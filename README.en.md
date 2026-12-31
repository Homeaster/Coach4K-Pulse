# <img src="docs/style/coach-pulse.svg" alt="Coach Pulse 2.5 Beta" width="596">

[简体中文](README.md)　**English**

Coach Pulse is an osu!mania training plugin for [tosu](https://github.com/tosuapp/tosu/releases). It picks the next map from your library using your plan and recent scores. The in-game overlay shows pattern, dan, key presses per second and timing by lane.

**[Download 2.5 Beta](https://github.com/Homeaster/Coach4K-Pulse/releases/download/v2.5.0-beta.1/Coach-Pulse-2.5-Beta.zip)**　[Install](#getting-started)　[Open panel](http://127.0.0.1:24050/Coach4K-Pulse/control.html)　[Shortcuts](#shortcuts)　[FAQ](#faq)　[2.4 stable](https://github.com/Homeaster/Coach4K-Pulse/releases/tag/v2.4.0)

<p align="center">
  <a href="docs/2.5-en/sample-4k-lanes.png"><img src="docs/2.5-en/sample-4k-lanes.png" width="480" alt="Lane KPS and timing"></a><br><br><strong>Lane KPS and timing</strong>
</p>

**Windows**　osu!stable　tosu　**4K** by default

## What Coach Pulse does

| Section | What you can do |
| :--- | :--- |
| [Key counts](#key-counts) | Switch between 1K and 10K with separate plans, ratings and results |
| [Training plan](#training-plan) | Plan warm-ups, set pattern weights and tune the Stamina and LN mix |
| [Today](#today) | Resume a session, copy the next ID and add three more maps |
| [Library](#library) | Filter by stars, BPM and status, then fill missing ratings |
| [Packs](#packs) | Browse dan courses and practice sets, then install a batch |
| [Rate practice](#rate-practice) | Practice a full map, a section or a series of rates |
| [Results](#results) | Review each play, compare runs and check LN timing |
| [Shortcuts](#shortcuts) | Skip a map, change the target range or open the panel in-game |
| [Settings](#settings) | Edit overlays, back up your data and restore it |

## Getting started

### Installation and upgrades

1. Install osu!stable and [tosu](https://github.com/tosuapp/tosu/releases) on Windows. Start osu! once to create `osu!.db`.
2. When upgrading, export a backup from your current panel. Close tosu and the helper, then extract the entire `Coach-Pulse-2.5-Beta.zip`.
3. Run **安装或更新 Coach.exe** and choose the folder containing `tosu.exe`. Install the plugin or update the existing installation. The installer moves recognized older copies to `tosu/Coach4K备份`.
4. The installer creates `Coach Pulse Start Training.cmd` beside `tosu.exe` by default. Double-click it to start osu!, tosu, PulseBridge and the training panel.
5. To start manually, open osu! and tosu. Use the [training panel](http://127.0.0.1:24050/Coach4K-Pulse/control.html) or use **Coach Pulse → Settings** in [tosu](http://127.0.0.1:24050/).

Keep using the same browser profile and panel URL to retain your ratings, settings and history. Export a backup before changing browsers or switching between `127.0.0.1` and `localhost`.


<p align="center">
  <a href="docs/2.5-en/installer-fresh.png"><img src="docs/2.5-en/installer-fresh.png" width="698" alt="New installation"></a><br><br><strong>New installation</strong>
</p>

<details>
<summary><img src="docs/style/expand-e165b20739e0.svg" alt="Install or update Coach Pulse" width="186" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/installer-choose.png"><img src="docs/2.5-en/installer-choose.png" width="684" alt="Select a folder"></a><br><br><strong>Select a folder</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/installer-upgrade.png"><img src="docs/2.5-en/installer-upgrade.png" width="684" alt="Back up and update"></a><br><br><strong>Back up and update</strong>
</p>

</details>

### Connect your library

- **PulseBridge** runs from `tosu/static/Coach4K-Pulse/PulseBridge.exe`. Open it and select <img src="docs/style/action-159e7263940e.svg" alt="Read local library" width="128" height="23" align="absmiddle">. Existing PulseKeys shortcuts in the same plugin folder also start PulseBridge.
- **tosu alone** works with <img src="docs/style/action-16c9de6d17a3.svg" alt="Choose osu!.db" width="110" height="23" align="absmiddle">. Select the database in your game folder and keep osu! connected to tosu. The panel reads maps on demand for rating, recommendations and history.

Choose a preset, a training mode, a scan method and the ratings you want. **Dan and main pattern** covers the first session. Select <img src="docs/style/action-1c05891ffb15.svg" alt="Connect library" width="109" height="23" align="absmiddle">.

<p align="center">
  <a href="docs/2.5-en/welcome.png"><img src="docs/2.5-en/welcome.png" width="604" alt="Welcome"></a><br><br><strong>Welcome</strong>
</p>

<details>
<summary><img src="docs/style/expand-21668697f884.svg" alt="Connect the local library" width="156" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/bridge-found.png"><img src="docs/2.5-en/bridge-found.png" width="604" alt="PulseBridge detected"></a><br><br><strong>PulseBridge detected</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/bridge-linked.png"><img src="docs/2.5-en/bridge-linked.png" width="604" alt="Game linked"></a><br><br><strong>Game linked</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/db-selected.png"><img src="docs/2.5-en/db-selected.png" width="604" alt="Database selected"></a><br><br><strong>Database selected</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/connect-library.png"><img src="docs/2.5-en/connect-library.png" width="456" alt="Library settings"></a><br><br><strong>Library settings</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/connect-keys.png"><img src="docs/2.5-en/connect-keys.png" width="456" alt="Choose key counts"></a><br><br><strong>Choose key counts</strong>
</p>

</details>

For a specific pack, choose manual selection. Under <img src="docs/style/action-8df285a8ce28.svg" alt="Library → Update and filters" width="205" height="23" align="absmiddle">, search for the pack, check the matches and include only those maps. To skip a set of maps, exclude the checked items instead.

<details>
<summary><img src="docs/style/expand-02ebe725414e.svg" alt="Pick maps by hand" width="121" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/entry-manual.png"><img src="docs/2.5-en/entry-manual.png" width="456" alt="Manual selection"></a><br><br><strong>Manual selection</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/entry-confirm.png"><img src="docs/2.5-en/entry-confirm.png" width="580" alt="Confirm the rating scope"></a><br><br><strong>Confirm the rating scope</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/manual-matches.png"><img src="docs/2.5-en/manual-matches.png" width="657" alt="Include matches"></a><br><br><strong>Include matches</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/manual-exclude.png"><img src="docs/2.5-en/manual-exclude.png" width="620" alt="Exclude selected maps"></a><br><br><strong>Exclude selected maps</strong>
</p>

</details>

### Your first play

1. Try `Ctrl + Alt + N` in the guide. Open the guide again from the top of the panel.
2. Add **Coach Pulse** to the in-game layout in tosu. Start at **480 × 282**. The [interactive menu](#shortcuts) also supports mouse clicks.

<details>
<summary><img src="docs/style/expand-b90bf4751300.svg" alt="Set up the in-game controls" width="177" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/keys-walk.png"><img src="docs/2.5-en/keys-walk.png" width="456" alt="Try a shortcut"></a><br><br><strong>Try a shortcut</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/overlay-walk.png"><img src="docs/2.5-en/overlay-walk.png" width="604" alt="Add the overlay"></a><br><br><strong>Add the overlay</strong>
</p>

</details>

Once the first eligible difficulty has a rating, open <img src="docs/style/action-9a729b522842.svg" alt="Today" width="45" height="23" align="absmiddle"> and start training. Copy the map ID and press `Ctrl + V` at song select in osu! and check the difficulty and mods. Keep the panel tab open while playing.

<p align="center">
  <a href="docs/2.5-en/training.png"><img src="docs/2.5-en/training.png" width="820" alt="First recommendation"></a><br><br><strong>First recommendation</strong>
</p>

<details>
<summary><img src="docs/style/expand-5aff64ee73c9.svg" alt="Start a session" width="97" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/start-panel.png"><img src="docs/2.5-en/start-panel.png" width="732" alt="Open the panel"></a><br><br><strong>Open the panel</strong>
</p>

</details>

### One-click launch and resume

The installer uses your default browser. Keep its CMD beside `tosu.exe` when moving tosu. To reuse a specific browser and panel URL, generate a CMD from **Settings** in that browser. Press `Ctrl + Alt + P` to bring the panel back. You can also run `启动训练.exe` from the plugin folder. If prompted, select the `osu!.exe` beside `osu!.db`.

When the game closes, the launcher closes the helper and tosu instances it started. A running tosu instance stays open. Closing tosu separately also stops the helper after it confirms the disconnect.

Resume today's progress or choose the date of a previous run to finish its remaining stages. Return to today to continue the current plan.

<details>
<summary><img src="docs/style/expand-2f179b9eb8e4.svg" alt="Launch and resume" width="124" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/startup.png"><img src="docs/2.5-en/startup.png" width="582" alt="Start with one click"></a><br><br><strong>Start with one click</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/resume-run.png"><img src="docs/2.5-en/resume-run.png" width="732" alt="Resume a previous session"></a><br><br><strong>Resume a previous session</strong>
</p>

</details>

### <a name="key-counts" id="key-counts"></a><img src="docs/style/section-keys-en.svg" alt="Key counts  Experimental" width="195" height="29">


<img src="docs/style/section-keys-1-en.svg" alt="4K is the default. At song select, open the key-count menu at the top left. Enable the new key count on first use. Save any pending plan changes before switching." width="864" height="52">

<img src="docs/style/section-keys-2-en.svg" alt="1K–3K and 5K–10K keep separate plans, filters, ratings and results. Select ! to check the available ratings for each key count." width="827" height="52">

<details>
<summary><img src="docs/style/expand-f01a68895b19.svg" alt="Switch key counts at song select" width="210" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/use-multikey.png"><img src="docs/2.5-en/use-multikey.png" width="582" alt="Enable multiple key counts"></a><br><br><strong>Enable multiple key counts</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/first-key-switch.png"><img src="docs/2.5-en/first-key-switch.png" width="580" alt="First switch"></a><br><br><strong>First switch</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/key-switch-info.png"><img src="docs/2.5-en/key-switch-info.png" width="460" alt="Read the limitations"></a><br><br><strong>Read the limitations</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/key-proposal.png"><img src="docs/2.5-en/key-proposal.png" width="756" alt="Review the new plan"></a><br><br><strong>Review the new plan</strong>
</p>

</details>

## Training plan

### Presets and daily focus

Each 4K preset starts with **3 warm-ups** and **57 main plays**. Limit is the default. Choosing a preset resets stages and pattern weights. Undo restores the previous settings.

| Preset | Main RC range | Main LN range | Max length |
| :--- | :---: | :---: | :---: |
| Beginner | Intro 1-- to 3 | 5 to 6++ | 4:00 |
| Balanced | 4 to 7 | 6 to 7 | 4:30 |
| Advanced | 8 to β | 7 to 8 | 6:00 |
| Limit | γ to δ | 9 to 10 | 7:00 |

**Today's focus** applies for one day. Follow the plan, push a reliable pattern, train accuracy, favor longer Stamina picks or target a difficult song in a dan course. Easy play favors short maps. Explore favors new songs.

<p align="center">
  <a href="docs/2.5-en/plan-full.png"><img src="docs/2.5-en/plan-full.png" width="820" alt="Training plan"></a><br><br><strong>Training plan</strong>
</p>

<details>
<summary><img src="docs/style/expand-2f9b00b126c7.svg" alt="Choose a preset and a focus" width="178" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/goal.png"><img src="docs/2.5-en/goal.png" width="756" alt="Today&#x27;s focus"></a><br><br><strong>Today&#x27;s focus</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/intent-course.png"><img src="docs/2.5-en/intent-course.png" width="756" alt="Dan target"></a><br><br><strong>Dan target</strong>
</p>

</details>

### Stages

Add, copy, reorder, disable or delete stages. Keep at least one stage active.

- **Goal** counts plays, keys or minutes. With a play target, reference keys guide song length. The Limit preset uses 200,000 keys as a guide and ends on the play count.
- **Difficulty** sets separate RC and LN ranges plus a minimum and maximum song length.
- **Progression** can favor normal speed, rise, stay steady or fall. A rising stage favors the lower half for the first fifth of the stage and the upper half for the last fifth. Occasional picks come from the other half.

<p align="center">
  <a href="docs/2.5-en/plan-stages.png"><img src="docs/2.5-en/plan-stages.png" width="820" alt="Stage list"></a><br><br><strong>Stage list</strong>
</p>

<details>
<summary><img src="docs/style/expand-f9e91dc76031.svg" alt="Customize a stage" width="119" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/routine-stage.png"><img src="docs/2.5-en/routine-stage.png" width="756" alt="Stage goals"></a><br><br><strong>Stage goals</strong>
</p>

</details>

Save with `Ctrl + S`. Export a `.training.json` file to share a plan. Import it under the same key count, review the settings and save. Use a [backup](#settings) to transfer scores and ratings.

<details>
<summary><img src="docs/style/expand-56b62ebea573.svg" alt="Check and save a plan" width="143" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/routine-warning.png"><img src="docs/2.5-en/routine-warning.png" width="580" alt="Review a warning"></a><br><br><strong>Review a warning</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/routine-reopened.png"><img src="docs/2.5-en/routine-reopened.png" width="756" alt="Reopen the plan"></a><br><br><strong>Reopen the plan</strong>
</p>

</details>

### RC patterns and automatic difficulty

Jack, Stream, Speed and Tech start at equal weights. A weight of zero disables the pattern. The planner balances keys, so the number of plays can differ.

**Stamina** marks sustained load alongside a main pattern. It targets 20% of RC plays by default. At 0% all marked RC maps are excluded. At 100% every RC pick must carry the tag. Available maps affect intermediate shares.

A pattern adjustment shifts both ends of the range. Jack at **+6** moves γ–δ to **δ+–ε+**. Each stage shows its effective ranges.

<p align="center">
  <a href="docs/2.5-en/plan-types.png"><img src="docs/2.5-en/plan-types.png" width="597" alt="Pattern weights"></a><br><br><strong>Pattern weights</strong>
</p>

<details>
<summary><img src="docs/style/expand-562f461f886f.svg" alt="Balance RC patterns and difficulty" width="216" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/plan-auto.png"><img src="docs/2.5-en/plan-auto.png" width="471" alt="Automatic difficulty"></a><br><br><strong>Automatic difficulty</strong>
</p>

</details>

By default, **97% ACC or higher** moves up one step. Below **92%** moves down. A fail or a Miss rate above **2.5%** takes priority and moves down. You can set the thresholds, step size and ceiling. A mixed plan adjusts only the RC or LN range used by that play. Manual changes also work with automatic adjustment off.

Songs normally appear once per day across packs. A seven-day cooldown lowers the priority of recent picks. Enable same-day repeats for another attempt or block a song to keep it out of future plans.

### LN groups

LN-only mode selects long-note maps. Mixed mode targets one LN play in five by default. The LN filter in the library measures the share of holds within a map.

The five starting groups cover rice-heavy hybrids, hybrid, LN-heavy hybrids, LN Heavy and FLN. FLN covers 98–100% holds.

1. Add or remove groups. Set the lower bound, upper bound, pick share and difficulty. A shared boundary belongs to the higher group.
2. Follow the stage range, shift it or set a fixed level. Check the available map count for each group.
3. Normalize the shares to 100%, apply the groups to the plan and save.

<p align="center">
  <a href="docs/2.5-en/ln-divide.png"><img src="docs/2.5-en/ln-divide.png" width="820" alt="LN groups"></a><br><br><strong>LN groups</strong>
</p>

<details>
<summary><img src="docs/style/expand-b3c680493aa3.svg" alt="Set the LN mix" width="98" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/plan-split.png"><img src="docs/2.5-en/plan-split.png" width="756" alt="RC and LN split"></a><br><br><strong>RC and LN split</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/ln-added.png"><img src="docs/2.5-en/ln-added.png" width="756" alt="Add a group"></a><br><br><strong>Add a group</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/ln-unbalanced.png"><img src="docs/2.5-en/ln-unbalanced.png" width="756" alt="Check the total"></a><br><br><strong>Check the total</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/ln-fixed.png"><img src="docs/2.5-en/ln-fixed.png" width="756" alt="Normalize to 100%"></a><br><br><strong>Normalize to 100%</strong>
</p>

</details>

### <a name="detailed-patterns" id="detailed-patterns"></a><img src="docs/style/section-patterns-en.svg" alt="Detailed patterns  Experimental" width="253" height="29">


<img src="docs/style/section-patterns-1-en.svg" alt="Calculate detailed patterns to filter by tags and minimum coverage. Only accepts any selected tag. Exclude takes priority and a 0% threshold excludes every detection. Prefer gives matches a 25%, 50% or 75% priority chance. Compare the detected and eligible counts to see the effect of your plan." width="857" height="78">

<details>
<summary><img src="docs/style/expand-7d8dda97d977.svg" alt="Set detailed pattern preferences" width="201" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/plan-patterns.png"><img src="docs/2.5-en/plan-patterns.png" width="617" alt="Pattern families"></a><br><br><strong>Pattern families</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/pattern-picks.png"><img src="docs/2.5-en/pattern-picks.png" width="617" alt="Selected tags"></a><br><br><strong>Selected tags</strong>
</p>

</details>

### <a name="coaching" id="coaching"></a><img src="docs/style/section-coach-en.svg" alt="Coaching  Experimental" width="181" height="29">


<img src="docs/style/section-coach-1-en.svg" alt="Enable coaching in the training plan. A review highlights timing bias, individual lanes and difficult sections when data is available. Section practice needs individual input events. Recommendations improve as comparable scores accumulate." width="846" height="52">

<details>
<summary><img src="docs/style/expand-dbbddd969066.svg" alt="Set up coaching" width="102" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/coach-settings.png"><img src="docs/2.5-en/coach-settings.png" width="756" alt="Enable options"></a><br><br><strong>Enable options</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/coach-modal.png"><img src="docs/2.5-en/coach-modal.png" width="460" alt="Choose a focus"></a><br><br><strong>Choose a focus</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/coach-cycle.png"><img src="docs/2.5-en/coach-cycle.png" width="756" alt="Schedule a cycle"></a><br><br><strong>Schedule a cycle</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/coach-stop.png"><img src="docs/2.5-en/coach-stop.png" width="756" alt="End the cycle"></a><br><br><strong>End the cycle</strong>
</p>

</details>

<img src="docs/style/section-coach-2-en.svg" alt="A focused drill schedules two similar maps and a retest on the original. You can leave at any time. For longer goals, choose a 7, 14 or 30-day cycle, a pattern and a target range. Today shows the next step for a push, consolidation or recovery cycle." width="870" height="78">

<details>
<summary><img src="docs/style/expand-f6516dda4a41.svg" alt="Work through a focused drill" width="177" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/coach-answer.png"><img src="docs/2.5-en/coach-answer.png" width="582" alt="Review the last play"></a><br><br><strong>Review the last play</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/coach-focus.png"><img src="docs/2.5-en/coach-focus.png" width="667" alt="Similar maps"></a><br><br><strong>Similar maps</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/coach-clip.png"><img src="docs/2.5-en/coach-clip.png" width="693" alt="Practice a section"></a><br><br><strong>Practice a section</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/coach-retry.png"><img src="docs/2.5-en/coach-retry.png" width="540" alt="Return to the original"></a><br><br><strong>Return to the original</strong>
</p>

</details>

## Today

**Next map** shows the song, difficulty, pattern, dan and speed. The panel also shows the previous play and the remaining target. For keys and minutes, the song count changes with eligible map lengths.

| Action | Effect |
| :--- | :--- |
| Skip or undo | Replace the recommendation or bring it back. Reset skips to return all skipped songs. |
| Raise or lower | Move the current range by the configured step size. |
| Pick a map | Use Next to replace the current pick or Queue to play maps in order. |
| Star | Save the selected difficulty for later. |
| Block | Hide all difficulties and rates of that song. Restore it in the library. |

<p align="center">
  <a href="docs/2.5-en/hand-picked.png"><img src="docs/2.5-en/hand-picked.png" width="658" alt="Choose a map"></a><br><br><strong>Choose a map</strong>
</p>

<details>
<summary><img src="docs/style/expand-a1bec33bfab3.svg" alt="Change the next map" width="133" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/skip.png"><img src="docs/2.5-en/skip.png" width="658" alt="Skip a pick"></a><br><br><strong>Skip a pick</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/higher.png"><img src="docs/2.5-en/higher.png" width="582" alt="Raise the range"></a><br><br><strong>Raise the range</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/lower-stage.png"><img src="docs/2.5-en/lower-stage.png" width="582" alt="Lower the range"></a><br><br><strong>Lower the range</strong>
</p>

</details>

### Difficulty and speed checks

<p align="center">
  <a href="docs/2.5-en/sample-select.png"><img src="docs/2.5-en/sample-select.png" width="480" alt="Next map"></a><br><br><strong>Next map</strong>
</p>

Selecting a different difficulty of the same song triggers a warning. If DT is required and NM is active, the overlay flags the missing mod. NC counts as DT at 1.5×. HT and normal speed have their own checks.

Results use the speed you actually played. With score history enabled, future picks favor the last supported speed for that difficulty.

<details>
<summary><img src="docs/style/expand-ee78a5079cb4.svg" alt="Check the difficulty and mods" width="189" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/mod-need.png"><img src="docs/2.5-en/mod-need.png" width="480" alt="DT required"></a><br><br><strong>DT required</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/mod-wrong.png"><img src="docs/2.5-en/mod-wrong.png" width="480" alt="Wrong mod"></a><br><br><strong>Wrong mod</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/mod-early.png"><img src="docs/2.5-en/mod-early.png" width="480" alt="Early reminder"></a><br><br><strong>Early reminder</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/mod-ready.png"><img src="docs/2.5-en/mod-ready.png" width="480" alt="Ready to play"></a><br><br><strong>Ready to play</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/mod-quick.png"><img src="docs/2.5-en/mod-quick.png" width="480" alt="Quick check"></a><br><br><strong>Quick check</strong>
</p>

</details>

### Free play and completion

- **Free play** records eligible scores while recommendations and difficulty changes pause. Choose whether it advances the stage. Return to the plan to resume recommendations.
- **Pause recording** suspends score logging. **End training** keeps completed plays.
- Skip a stage to advance early. Undo returns to the previous stage.
- At the finish, add three more songs or finish for the day.

<details>
<summary><img src="docs/style/expand-a0b4eeb824ea.svg" alt="Manage a session" width="114" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/open-session.png"><img src="docs/2.5-en/open-session.png" width="756" alt="Free play"></a><br><br><strong>Free play</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/move-stage.png"><img src="docs/2.5-en/move-stage.png" width="582" alt="Advance a stage"></a><br><br><strong>Advance a stage</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-4k-finish.png"><img src="docs/2.5-en/sample-4k-finish.png" width="480" alt="Three more maps"></a><br><br><strong>Three more maps</strong>
</p>

</details>

## Library

### Training filters

<img src="docs/style/action-8df285a8ce28.svg" alt="Library → Update and filters" width="205" height="23" align="absmiddle"> sets the long-term scope. The search box in the picker changes the current list.

1. After osu! indexes new maps, refresh the library with PulseBridge or select `osu!.db` again. Confirm the new index.
2. Select Ranked, Loved, Approved, Qualified or other maps. Choose NM, DT (1.5×) or HT (0.75×). Set limits for map ID, stars and LN ratio. The default excludes Ranked and includes NM and DT.
3. Check the counts. One difficulty with NM and DT counts as one map and two rate versions. The pending count shows versions that need work.
4. Apply filters. In manual mode, review the checked matches before saving. Switch to the full library to adjust the selection.

<p align="center">
  <a href="docs/2.5-en/scope-filter.png"><img src="docs/2.5-en/scope-filter.png" width="820" alt="Set the scope"></a><br><br><strong>Set the scope</strong>
</p>

<details>
<summary><img src="docs/style/expand-b901a5b58406.svg" alt="Apply library filters" width="124" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/grade-conflict.png"><img src="docs/2.5-en/grade-conflict.png" width="620" alt="Check conflicts"></a><br><br><strong>Check conflicts</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/grade-applied.png"><img src="docs/2.5-en/grade-applied.png" width="620" alt="See the filtered count"></a><br><br><strong>See the filtered count</strong>
</p>

</details>

The default skips difficulties with fewer than 100 notes and light 4K maps below Intro 1--. A low RC difficulty can still qualify for LN. Enable light maps for beginner practice.

The SV filter skips individual songs when speed changes cover at least 1% of the song. For Ranked difficulties sharing one audio track, all must meet the threshold. Practice packs stay in the catalog.

### Ratings

Ratings stay in the current browser profile. The size check shows saved versions and their JSON size. Indexes and compression affect actual disk use.

Automatic parallelism uses up to 32 threads. Reduced load halves the automatic count. You can also pick a thread count. The time estimate uses recent throughput. Rating pauses during play and resumes at song select. You can also pause and resume manually.

<details>
<summary><img src="docs/style/expand-15ccb6c82eee.svg" alt="Scan and rate new maps" width="157" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/library-update.png"><img src="docs/2.5-en/library-update.png" width="582" alt="Update the index"></a><br><br><strong>Update the index</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/scan-progress.png"><img src="docs/2.5-en/scan-progress.png" width="756" alt="Rating progress"></a><br><br><strong>Rating progress</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/scan-paused.png"><img src="docs/2.5-en/scan-paused.png" width="756" alt="Pause the scan"></a><br><br><strong>Pause the scan</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/scope-sizes.png"><img src="docs/2.5-en/scope-sizes.png" width="620" alt="Check stored data"></a><br><br><strong>Check stored data</strong>
</p>

</details>

| Action | Scope |
| :--- | :--- |
| Apply filters | See how many maps match your current filters. |
| Fill missing ratings | Calculate missing ratings within the filtered set. |
| Update old ratings | Refresh entries calculated with earlier rules. |
| Rate library | Choose the filtered set, the current key count or all loaded key counts. Reuse valid ratings. |
| Force recalculation | Replace all ratings within the selected scope. |

<details>
<summary><img src="docs/style/expand-d03ae60c3403.svg" alt="Choose what to calculate" width="161" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/scope-all.png"><img src="docs/2.5-en/scope-all.png" width="580" alt="All maps"></a><br><br><strong>All maps</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/grade-count.png"><img src="docs/2.5-en/grade-count.png" width="580" alt="Pending ratings"></a><br><br><strong>Pending ratings</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/grade-reuse.png"><img src="docs/2.5-en/grade-reuse.png" width="580" alt="Reuse valid results"></a><br><br><strong>Reuse valid results</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/grade-forced.png"><img src="docs/2.5-en/grade-forced.png" width="580" alt="Force a rerun"></a><br><br><strong>Force a rerun</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/kinds-paused.png"><img src="docs/2.5-en/kinds-paused.png" width="620" alt="Pause pattern analysis"></a><br><br><strong>Pause pattern analysis</strong>
</p>

</details>

Choose what new maps get by default. Use the library-wide action to extend older results.

**Dan and main pattern** covers regular training. Main patterns reflect the full map. The coach uses difficult sections for drills. **Six skills** gives 4K ratings for Stream, Jumpstream, Handstream, JackSpeed, Chordjack and Technical. **Detailed patterns** supports tag filters and progress charts. Include LN maps to detect inverses. Short or mixed passages can be missed. Calculate everything to include all available metrics for the selected key count.

Open incomplete ratings to see each affected difficulty and mod. Restore the missing map or reconnect, then retry the failed items. Finished ratings remain usable.

<details>
<summary><img src="docs/style/expand-89e4248e0882.svg" alt="Resolve incomplete ratings" width="173" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/grade-old.png"><img src="docs/2.5-en/grade-old.png" width="620" alt="Old ratings"></a><br><br><strong>Old ratings</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/grade-incomplete.png"><img src="docs/2.5-en/grade-incomplete.png" width="756" alt="Incomplete versions"></a><br><br><strong>Incomplete versions</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/grade-reason.png"><img src="docs/2.5-en/grade-reason.png" width="720" alt="Failure details"></a><br><br><strong>Failure details</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/grade-retry.png"><img src="docs/2.5-en/grade-retry.png" width="620" alt="Retry failed items"></a><br><br><strong>Retry failed items</strong>
</p>

</details>

### Search and sort

In the picker, the left edge of a card identifies the pattern and the right edge shows difficulty. The panel reads backgrounds as cards come into view. Temporary local thumbnails are released when you close the page.

Choose cards or a list. Sort by RC, LN, stars, title, artist, mapper, difficulty name, BPM, duration, hold ratio, pattern coverage, objects, density, OD, status or ID. At the bottom, choose **20, 40, 80 or 200** per page or enter a page number.

<p align="center">
  <a href="docs/2.5-en/local-cards.png"><img src="docs/2.5-en/local-cards.png" width="820" alt="Cover cards"></a><br><br><strong>Cover cards</strong>
</p>

<details>
<summary><img src="docs/style/expand-7dc53887e092.svg" alt="Browse local maps" width="123" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/catalogue.png"><img src="docs/2.5-en/catalogue.png" width="756" alt="Eligible maps"></a><br><br><strong>Eligible maps</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/local-list.png"><img src="docs/2.5-en/local-list.png" width="748" alt="List view"></a><br><br><strong>List view</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/page-jump.png"><img src="docs/2.5-en/page-jump.png" width="756" alt="Jump to a page"></a><br><br><strong>Jump to a page</strong>
</p>

</details>

Search by title, map ID, link or a combination of filters. Prefix an ID with `#` for an exact match. Separate conditions with spaces and quote text containing spaces.

| Search | Matches |
| :--- | :--- |
| `mode=mania status=ranked bpm>180` | Ranked mania maps above 180 BPM |
| `stars>=5 stars<7 length<3:00` | 5 to under 7 stars, shorter than 3 minutes |
| `cs=4 od>=8 ln<20%` | 4K, OD 8 or higher, fewer than 20% holds |
| `mod=DT ratebpm>240` | DT above 240 BPM after the speed change |
| `artist="Camellia" status=loved ln>=50%` | Loved maps by Camellia with at least 50% holds |
| `kind=tech kind=stamina` | Tech with sustained load |
| `diff=="Another"` | Exact difficulty name |

<details>
<summary><img src="docs/style/expand-2692f3cf86c3.svg" alt="Search by ID or conditions" width="167" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/search-id.png"><img src="docs/2.5-en/search-id.png" width="756" alt="Exact ID"></a><br><br><strong>Exact ID</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/search-example.png"><img src="docs/2.5-en/search-example.png" width="456" alt="Combined query"></a><br><br><strong>Combined query</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/search-syntax.png"><img src="docs/2.5-en/search-syntax.png" width="748" alt="Search examples"></a><br><br><strong>Search examples</strong>
</p>

</details>

Separate multiple statuses with commas, as in `status=ranked,loved`. Other fields include `mapper`, `source`, `tags`, `id`, `sid`, `notes`, `holds`, `circles`, `hp` and `ar`. Numeric comparisons accept `>`, `>=`, `<`, `<=`, `=` and `!=`.

A search by title, status or BPM can show a map outside the training filters and explain why. To train Ranked, include it in the filters, apply and rate the missing versions. Pattern, dan and mod searches require that rating. If a map is missing, clear the filters and search its ID. Older indexes can read missing BPM from `osu!.db`.

### Favorites, blocklist and export

A favorite stores one difficulty. Queue it again from Favorites. Blocking a song covers every difficulty and rate while preserving the files and history. Search for the song in the blocklist to restore it.

<details>
<summary><img src="docs/style/expand-626dff7c630b.svg" alt="Manage favorites and blocked songs" width="228" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/starred.png"><img src="docs/2.5-en/starred.png" width="756" alt="Favorites"></a><br><br><strong>Favorites</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/blocklist.png"><img src="docs/2.5-en/blocklist.png" width="756" alt="Blocklist"></a><br><br><strong>Blocklist</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/blocked-search.png"><img src="docs/2.5-en/blocked-search.png" width="756" alt="Find a blocked song"></a><br><br><strong>Find a blocked song</strong>
</p>

</details>

The CSV starts with the next pick and queue, then includes eligible songs for this stage. A limit of zero includes every match. Each song appears once.

To export an osu! collection, select `collection.db` and download the copy with the new list appended. Close the game and back up the original before placing the copy in the game folder under the same name.

<details>
<summary><img src="docs/style/expand-594308950706.svg" alt="Export a selection" width="116" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/star-export.png"><img src="docs/2.5-en/star-export.png" width="580" alt="Export favorites"></a><br><br><strong>Export favorites</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/save-collection.png"><img src="docs/2.5-en/save-collection.png" width="580" alt="Save a collection"></a><br><br><strong>Save a collection</strong>
</p>

</details>

## Packs

### Recommendations

<img src="docs/style/action-b00cda8da10b.svg" alt="Online covers" width="102" height="23" align="absmiddle"> is on by default. Opening Library loads visible packs first, then fills the rest of the recommended catalog in batches. A failed GitHub request or a five-second timeout switches to the osu! cover server. The switches in <img src="docs/style/action-a351802fa9e7.svg" alt="Download packs" width="119" height="23" align="absmiddle"> and <img src="docs/style/action-9359322e42a7.svg" alt="Settings → Display and tips" width="203" height="23" align="absmiddle"> share one saved preference. Switching off stops requests. Switching on resumes missing covers.

<p align="center">
  <a href="docs/2.5-en/collections.png"><img src="docs/2.5-en/collections.png" width="820" alt="Online covers"></a><br><br><strong>Online covers</strong>
</p>

<details>
<summary><img src="docs/style/expand-5b36182e5fc3.svg" alt="Browse recommended packs" width="180" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/series-list.png"><img src="docs/2.5-en/series-list.png" width="756" alt="Series by category"></a><br><br><strong>Series by category</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/flashnia.png"><img src="docs/2.5-en/flashnia.png" width="756" alt="Flashnia volumes"></a><br><br><strong>Flashnia volumes</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/seven-course.png"><img src="docs/2.5-en/seven-course.png" width="756" alt="7K courses"></a><br><br><strong>7K courses</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/seven-jack.png"><img src="docs/2.5-en/seven-jack.png" width="756" alt="7K Jack"></a><br><br><strong>7K Jack</strong>
</p>

</details>

The catalog contains **6,604 unique sets** and **77,993 difficulties**. A set can serve more than one key count. Series appear under Dan, Jack, Tech, Speed, Stream, LN, Stamina and Other. Each group sorts by the highest star rating for that key count. Flashnia covers Chordjack practice. Impossible Jack focuses on difficult Jack patterns.

- Search by title, mapper, status or pattern. Sort by stars, plays, favorites, difficulty count or ID. Show only missing sets to fill gaps.
- Choose an official pack number to queue missing sets for this key count. The official full pack includes every key count.
- Browse Loved selections, community posts and creator packs. Update the catalog or search online for newer listings. Some official lists need API authorization.
- Preview local audio from your library or choose a file.

<details>
<summary><img src="docs/style/expand-d6d8177cd4cb.svg" alt="Explore other sources" width="137" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/pack-threads.png"><img src="docs/2.5-en/pack-threads.png" width="756" alt="Community posts"></a><br><br><strong>Community posts</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/loved-list.png"><img src="docs/2.5-en/loved-list.png" width="756" alt="Loved maps"></a><br><br><strong>Loved maps</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/whole-pack.png"><img src="docs/2.5-en/whole-pack.png" width="756" alt="Complete packs"></a><br><br><strong>Complete packs</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/local-audition.png"><img src="docs/2.5-en/local-audition.png" width="756" alt="Local preview"></a><br><br><strong>Local preview</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/pack-experimental.png"><img src="docs/2.5-en/pack-experimental.png" width="460" alt="Support for other key counts"></a><br><br><strong>Support for other key counts</strong>
</p>

</details>

### Batch installation

1. Start `PulseBridge.exe` and check the linked game folder.
2. Pick volumes or add all missing sets. Review the queue and start the batch.
3. PulseBridge downloads each set, checks its ID and key count, and installs it into `Songs`. The queue shows progress and errors.
4. Refresh song select in osu! and wait for the new maps. Then refresh the Coach index and fill missing ratings.

<p align="center">
  <a href="docs/2.5-en/install-progress.png"><img src="docs/2.5-en/install-progress.png" width="820" alt="Watch progress"></a><br><br><strong>Watch progress</strong>
</p>

<details>
<summary><img src="docs/style/expand-6afec70152a3.svg" alt="Install packs in a batch" width="149" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/pack-queue.png"><img src="docs/2.5-en/pack-queue.png" width="756" alt="Download queue"></a><br><br><strong>Download queue</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/install-select.png"><img src="docs/2.5-en/install-select.png" width="756" alt="Select volumes"></a><br><br><strong>Select volumes</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/install-save.png"><img src="docs/2.5-en/install-save.png" width="756" alt="Save a list"></a><br><br><strong>Save a list</strong>
</p>

</details>

Downloads start with Sayobot. If the mirror lacks a source, Coach uses the official site. Sign in there when prompted. After a network error, retry the current set or all failed sets.

Pause after the current pack, cancel one item, stop the queue or resume. Leave PulseBridge running when closing the browser. Reopen the panel to check progress.

<details>
<summary><img src="docs/style/expand-64c929709241.svg" alt="Pause and resume the queue" width="180" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/install-paused-before-close.png"><img src="docs/2.5-en/install-paused-before-close.png" width="756" alt="Pause after this pack"></a><br><br><strong>Pause after this pack</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/install-paused-after-close.png"><img src="docs/2.5-en/install-paused-after-close.png" width="756" alt="Reopen the panel"></a><br><br><strong>Reopen the panel</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/install-continued.png"><img src="docs/2.5-en/install-continued.png" width="756" alt="Resume"></a><br><br><strong>Resume</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/install-finished-after-reload.png"><img src="docs/2.5-en/install-finished-after-reload.png" width="756" alt="Completed installations"></a><br><br><strong>Completed installations</strong>
</p>

</details>

Copy selected links, save a JSON list or export missing sets to CSV. Download lists are separate for each key count.

**Extra lists**　[1K Dan Course](docs/practice/1K-Dan-Course.json)　[1K World Cup](docs/practice/1K-World-Cup.json)　[2K practice](docs/practice/2K-Practice.json)

These lists cover 30 sets and 119 difficulties, including [1K Dan Course](https://osu.ppy.sh/beatmapsets/2239699), [One Key World Cup](https://osu.ppy.sh/beatmapsets/2573337) and [2K Extra to Zeta](https://osu.ppy.sh/beatmapsets/2019420). Import a JSON file in the pack catalog, check the key count and add missing sets.

## Rate practice

### Full map

Under <img src="docs/style/action-2086d8bc7a5e.svg" alt="Library → Rate practice" width="173" height="23" align="absmiddle">, choose a local map and set a rate or target BPM. The default creates a full-length **1.10×** version. Preserve pitch if desired. Start PulseBridge and choose <img src="docs/style/action-aefa0591870d.svg" alt="Generate and install" width="145" height="23" align="absmiddle">. Use local audio you have permission to edit. The original stays intact.

- Rates run from 0.50× to 2.00× in steps of 0.05×. Variable BPM maps use the main BPM.
- At song select, `Ctrl + Alt + G` or the quick menu applies your saved settings to the selected difficulty.

<p align="center">
  <a href="docs/2.5-en/rate-open.png"><img src="docs/2.5-en/rate-open.png" width="700" alt="Select a difficulty"></a><br><br><strong>Select a difficulty</strong>
</p>

<details>
<summary><img src="docs/style/expand-45c1720d1115.svg" alt="Create a full-length rate" width="153" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/rate-main.png"><img src="docs/2.5-en/rate-main.png" width="456" alt="Rate settings"></a><br><br><strong>Rate settings</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/install-whole.png"><img src="docs/2.5-en/install-whole.png" width="700" alt="Generate and install"></a><br><br><strong>Generate and install</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/install-rate-saved.png"><img src="docs/2.5-en/install-rate-saved.png" width="700" alt="Save defaults"></a><br><br><strong>Save defaults</strong>
</p>

</details>

### Sections and rate ladders

| Goal | Setup |
| :--- | :--- |
| Repeat a passage | Select a 1–120 second section and repeat it up to five times. |
| Increase speed | Set the first rate, last rate and step. A ladder supports up to 16 rates. |
| Speed up one passage | Select both options and check the section and rates before generating. |

<details>
<summary><img src="docs/style/expand-8d42b56b06e4.svg" alt="Practice a passage or a range of rates" width="238" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/rate-section.png"><img src="docs/2.5-en/rate-section.png" width="635" alt="Section repeats"></a><br><br><strong>Section repeats</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/rate-ladder.png"><img src="docs/2.5-en/rate-ladder.png" width="519" alt="Rate ladder"></a><br><br><strong>Rate ladder</strong>
</p>

</details>

If the read fails, check PulseBridge and try again. A manually selected audio file must match the name in the beatmap. You can cancel an active job. If the panel saves an `.osz`, open it in osu! to import it.

<details>
<summary><img src="docs/style/expand-bccbbc815be7.svg" alt="Finish a rate job" width="106" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/rate-read-error.png"><img src="docs/2.5-en/rate-read-error.png" width="700" alt="Read error"></a><br><br><strong>Read error</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/rate-recovered.png"><img src="docs/2.5-en/rate-recovered.png" width="700" alt="Read again"></a><br><br><strong>Read again</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/rate-cancelled.png"><img src="docs/2.5-en/rate-cancelled.png" width="700" alt="Cancel"></a><br><br><strong>Cancel</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/rate-osz.png"><img src="docs/2.5-en/rate-osz.png" width="700" alt="Save an OSZ"></a><br><br><strong>Save an OSZ</strong>
</p>

</details>

## Results

### Daily plays

Choose a date, then select a play for details or open Trends for the same map. Live and result ACC use the same scoring mode for misses and holds. In stable scoring, a hold counts once and MAX and 300 carry equal weight. Score V2 counts head and release separately and weights MAX at 305 and a regular 300 at 300. Lane assignment uses input events, objects and judgments.

<p align="center">
  <a href="docs/2.5-en/one-result.png"><img src="docs/2.5-en/one-result.png" width="542" alt="Play details"></a><br><br><strong>Play details</strong>
</p>

<details>
<summary><img src="docs/style/expand-42d4bf610ded.svg" alt="Review the day" width="100" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/daily-trends.png"><img src="docs/2.5-en/daily-trends.png" width="483" alt="Daily trends"></a><br><br><strong>Daily trends</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/session-list.png"><img src="docs/2.5-en/session-list.png" width="699" alt="Play history"></a><br><br><strong>Play history</strong>
</p>

</details>

| Metric | How to read it |
| :--- | :--- |
| Dan score | Performance for this play. The grade appears next to the score. For example, 14.21 is δ-. |
| Etterna | Compare performance across maps. 4K shows both scores. 6K and 7K show Etterna. |
| Timing | Negative values mean early, positive values mean late. Compare lane averages to spot a consistent bias. |
| Standard deviation | Timing spread. Lower values mean more consistent timing on comparable maps. |
| MAX rate | Share of MAX judgments. Two stable scores with 100% ACC can have different MAX rates. |

Eligible plays enter the training log. Other maps may still show a result overlay. Quitting mid-song returns to song select. With failure logging on, a failed run with at least 30 judgments can be recorded. It leaves the stage count unchanged and can lower the next difficulty.

In the daily chart, the per-play view shows one point per song. Filter by pattern or open a point for details. The grouped view combines several plays per point. Adjust the group size to compare map difficulty, dan score, Etterna, ACC, MAX rate and timing.

<details>
<summary><img src="docs/style/expand-07a2bdb9bc1c.svg" alt="Compare individual plays" width="161" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/one-day.png"><img src="docs/2.5-en/one-day.png" width="756" alt="One point per play"></a><br><br><strong>One point per play</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/score-compare.png"><img src="docs/2.5-en/score-compare.png" width="756" alt="Compare scores"></a><br><br><strong>Compare scores</strong>
</p>

</details>

### Skills, form and reports

**Skills** compares patterns on a radar chart. Click anywhere on a row to change the growth chart. The dan score axis runs from 0 to 19 until you zoom. View days or plays, then filter by detected pattern and coverage.

**Form** compares today with the previous 30 days. It prioritizes cross-map scores within a pattern and falls back to ACC in a similar difficulty band. Compare the first and second halves by misses, timing, spread and peak KPS. With enough plays, Coach highlights weaker patterns and recent declines.

**Reports** include training days, keys, time played, weighted ACC and daily trends. Set target ACC to compare qualifying plays, top grades and personal bests with the prior period. Choose today, 7, 30 or 90 days, or all history. CSV export also works after you close the game.

<p align="center">
  <a href="docs/2.5-en/log-skills.png"><img src="docs/2.5-en/log-skills.png" width="820" alt="Skills"></a><br><br><strong>Skills</strong>
</p>

<details>
<summary><img src="docs/style/expand-25e4f6c07346.svg" alt="Track progress by pattern" width="161" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/log-form.png"><img src="docs/2.5-en/log-form.png" width="456" alt="Form"></a><br><br><strong>Form</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/log-report.png"><img src="docs/2.5-en/log-report.png" width="456" alt="Report"></a><br><br><strong>Report</strong>
</p>

</details>

### Song history and holds

Song history separates difficulties and speeds. Compare the best, most recent and previous play by score, ACC, misses, peak KPS, timing or standard deviation.

Hold analysis includes completed RC maps containing holds. Filter by lane, duration or song to review presses, releases, early and late hits and repeated presses. The map supplies the hold count. Input events supply the timing. Local replays can fill gaps in older records.

<details>
<summary><img src="docs/style/expand-1886d9bdbf08.svg" alt="Review a song or hold notes" width="180" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/log-song.png"><img src="docs/2.5-en/log-song.png" width="683" alt="Song history"></a><br><br><strong>Song history</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/log-holds.png"><img src="docs/2.5-en/log-holds.png" width="456" alt="LN overview"></a><br><br><strong>LN overview</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/ln-samples.png"><img src="docs/2.5-en/ln-samples.png" width="756" alt="Press and release samples"></a><br><br><strong>Press and release samples</strong>
</p>

</details>

### Dan courses

Open the course breakdown in song history. Coach recognizes Marathon difficulties from **4K Dan ~ REFORM ~** and **4K LN Dan Courses v2**.

1. Select an indexed course. Detect the songs automatically or specify 2 to 12 songs.
2. Read the sections, check names, boundaries and patterns, set the ACC target and save.
3. Choose a mod and attempt to see song ACC, cumulative ACC, the required remaining ACC, practice priorities and trends. You can also enter cumulative ACC at each boundary to calculate song ACC from judgment counts.
4. Forecasts use up to ten recent attempts and require at least three results per song. Set the course as today's focus to train the relevant patterns.

<details>
<summary><img src="docs/style/expand-acc9113f4208.svg" alt="Analyze a dan course" width="136" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/course-log.png"><img src="docs/2.5-en/course-log.png" width="456" alt="Challenge history"></a><br><br><strong>Challenge history</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/course-acc.png"><img src="docs/2.5-en/course-acc.png" width="756" alt="Song accuracy"></a><br><br><strong>Song accuracy</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/course-edit.png"><img src="docs/2.5-en/course-edit.png" width="456" alt="Edit song boundaries"></a><br><br><strong>Edit song boundaries</strong>
</p>

</details>

### Replays and recovery

Start playback in osu! and let Coach locate the active replay. When the `.osr` matches, the overlay follows the replay timeline for lane ACC, timing and KPS, including seeks. Without a matching file, it shows the totals available from tosu. Replays, spectator mode and Auto leave personal training totals unchanged.

Use PulseBridge to read local scores, select `Data/r` or import one `.osr`. Review missing scores and import selected plays as free play. Fill missing timing on existing records separately.

<details>
<summary><img src="docs/style/expand-8344f85abf5c.svg" alt="Review a replay and recover plays" width="218" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/sample-4k-replay.png"><img src="docs/2.5-en/sample-4k-replay.png" width="480" alt="In-game replay"></a><br><br><strong>In-game replay</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/replay-import.png"><img src="docs/2.5-en/replay-import.png" width="756" alt="Import an OSR"></a><br><br><strong>Import an OSR</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/imported.png"><img src="docs/2.5-en/imported.png" width="756" alt="Matched replay"></a><br><br><strong>Matched replay</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/recover-check.png"><img src="docs/2.5-en/recover-check.png" width="580" alt="Select missing scores"></a><br><br><strong>Select missing scores</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/restored-row.png"><img src="docs/2.5-en/restored-row.png" width="756" alt="Recovered play"></a><br><br><strong>Recovered play</strong>
</p>

</details>

## Shortcuts

Hold **Ctrl + Alt** for the default shortcuts. Global shortcuts require `PulseBridge.exe` and an open training tab. In the browser, click outside text fields before pressing a shortcut.

| Ctrl + Alt + key | Action | When to use it |
| :--- | :--- | :--- |
| <kbd>C</kbd> / <kbd>T</kbd> | Copy ID / title | Paste into osu! search. Use the title for unsubmitted maps. |
| <kbd>N</kbd> / <kbd>B</kbd> | Skip / undo skip | After completion, press N to add three more maps. |
| <kbd>+</kbd> / <kbd>-</kbd> | Raise / lower difficulty | Works on the main keyboard and the numeric keypad. |
| <kbd>1</kbd> / <kbd>2</kbd> / <kbd>3</kbd> | Jack / Stream / Speed | Choose the next pattern within the current range. |
| <kbd>4</kbd> / <kbd>5</kbd> / <kbd>6</kbd> | Tech / Stamina / LN | Apply to the next pick. |
| <kbd>R</kbd> | Cycle training type | Mixed → RC only → LN only. |
| <kbd>F</kbd> | Free play / resume | Keep results and pause difficulty changes. |
| <kbd>D</kbd> | Toggle favorite | Apply to the selected difficulty. |
| <kbd>L</kbd> | Block / restore a song | Targets the last song for five seconds after a play, then the selected song. |
| <kbd>G</kbd> | Generate a full map | Use the saved rate practice settings. |
| <kbd>J</kbd> | Start / end a drill | Enable focused practice first. |
| <kbd>H</kbd> | Toggle the menu | Use at song select. |
| <kbd>P</kbd> | Open the panel | Return to settings or the library. |
| <kbd>X</kbd> | End training | Keep the day’s scores. |

In shortcut settings, enable training shortcuts. Select a field and press a new letter or number. Reset to restore the defaults. Enable automatic ID copying to update the clipboard after a planned play with an eligible next map.

<p align="center">
  <a href="docs/2.5-en/menu-window.png"><img src="docs/2.5-en/menu-window.png" width="600" alt="Standalone menu"></a><br><br><strong>Standalone menu</strong>
</p>

<details>
<summary><img src="docs/style/expand-343e93921e76.svg" alt="Configure shortcuts" width="123" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/key-config.png"><img src="docs/2.5-en/key-config.png" width="456" alt="Key bindings"></a><br><br><strong>Key bindings</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/keys-in-panel.png"><img src="docs/2.5-en/keys-in-panel.png" width="456" alt="Panel actions"></a><br><br><strong>Panel actions</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/bridge-tray.png"><img src="docs/2.5-en/bridge-tray.png" width="273" alt="PulseBridge tray menu"></a><br><br><strong>PulseBridge tray menu</strong>
</p>

</details>

### Interactive menu

1. Add **Coach Pulse Menu** to the in-game layout in tosu.
2. At song select, press `Ctrl + Shift + Space` or your own layout shortcut.
3. In tosu 4.27, right-click the card and choose **interact**. Click an action to skip, change difficulty or switch to free play. Collapse the menu to a handle.

<details>
<summary><img src="docs/style/expand-62c38c14a6d4.svg" alt="Use the menu in tosu" width="135" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/menu-tosu.png"><img src="docs/2.5-en/menu-tosu.png" width="756" alt="Menu overlay"></a><br><br><strong>Menu overlay</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/menu-handle.png"><img src="docs/2.5-en/menu-handle.png" width="172" alt="Collapsed handle"></a><br><br><strong>Collapsed handle</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/menu-adjusted.png"><img src="docs/2.5-en/menu-adjusted.png" width="756" alt="Adjusted position"></a><br><br><strong>Adjusted position</strong>
</p>

</details>

Menu clicks go directly to the training panel. PulseBridge handles global shortcuts and local file access. Open the standalone menu from shortcut settings or copy the menu URL to a second window on the same PC.

## Settings

### Live stats and results

The in-game display and post-song summary have separate switches. Turning off the in-game display stops live lane calculations. Turning off the summary delays logging and the next recommendation by five seconds.

| Live view | Readings |
| :--- | :--- |
| Total KPS | Presses in the last second, below the timing average. The default window is four hits, adjustable from 1 to 64. |
| Lane KPS | Timing and presses for each lane. Total KPS adds all lanes, including taps during breaks. |
| Lane ACC | Choose the whole song, last ten seconds or last ten notes. Use the whole song to compare against the result. |

Lanes run from **K1** on the left to **K4** on the right in 4K, up to **K10** in 10K. The key beside each lane shows your binding. PulseBridge counts a hold once on key-down. Live KPS and timing can be switched independently.

<img src="docs/style/early-en.svg" alt="Early" width="54" height="24" align="absmiddle"> Negative offsets mean an early hit.　<img src="docs/style/late-en.svg" alt="Late" width="49" height="24" align="absmiddle"> Positive offsets mean a late hit.

**ACC colors** change continuously between adjacent values.

![60% Black / 70% Red / 80% Orange / 90% Yellow / 94% Lime / 96% Green / 99% Mint / 99.99% Cyan](docs/style/acc-en.svg)

At **100%**, all MAX shows a <img src="docs/style/prism-en.svg" alt="Rainbow" width="86" height="24" align="absmiddle"> block. A score with regular 300s shows a <img src="docs/style/gold-en.svg" alt="Gold" width="58" height="24" align="absmiddle"> block. <img src="docs/style/almost-perfect.svg" alt="99.99%" width="71" height="24" align="absmiddle"> remains numeric.

Under <img src="docs/style/action-f1aa5ac92506.svg" alt="ACC colors" width="81" height="23" align="absmiddle">, edit the eight color stops, the 300 block and the all-MAX gradient separately. Saved colors apply during play, on results and in replays.

<p align="center">
  <a href="docs/2.5-en/acc-settings.png"><img src="docs/2.5-en/acc-settings.png" width="534" alt="ACC gradient and perfect-score colors"></a><br><br><strong>ACC gradient and perfect-score colors</strong>
</p>

**KPS colors** transition above <img src="docs/style/to-rainbow.svg" alt="16 CPS" width="68" height="24" align="absmiddle"> per lane in 4K. At <img src="docs/style/spectrum.svg" alt="18 CPS" width="68" height="24" align="absmiddle"> they reach the full spectrum. At <img src="docs/style/glow.svg" alt="20 CPS" width="68" height="24" align="absmiddle"> they glow. The corresponding totals are 48, 54 and 60 KPS. Changing the glow threshold scales the other colors.

![1–6 White / 7–8 Green / 9–10 Cyan / 11–12 Blue / 13–14 Red / 15–16 Gold / 17 Blend / 18–19 Rainbow / 20+ Glow](docs/style/kps-en.svg)

**Pattern colors**　<img src="docs/style/Jack.svg" alt="Jack" width="52" height="24" align="absmiddle"> <img src="docs/style/Stream.svg" alt="Stream" width="72" height="24" align="absmiddle"> <img src="docs/style/Speed.svg" alt="Speed" width="67" height="24" align="absmiddle"> <img src="docs/style/Tech.svg" alt="Tech" width="55" height="24" align="absmiddle"> <img src="docs/style/Stamina.svg" alt="Stamina" width="82" height="24" align="absmiddle"> <img src="docs/style/LN.svg" alt="LN" width="40" height="24" align="absmiddle">

Set each pattern color individually. Edit the KPS palette and rainbow gradient separately. Each color group has its own reset.

<details>
<summary><img src="docs/style/expand-4206369e93f4.svg" alt="Configure live stats" width="125" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/display.png"><img src="docs/2.5-en/display.png" width="756" alt="Display options"></a><br><br><strong>Display options</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/kind-colors.png"><img src="docs/2.5-en/kind-colors.png" width="534" alt="Pattern colors"></a><br><br><strong>Pattern colors</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/cps-adjust.png"><img src="docs/2.5-en/cps-adjust.png" width="756" alt="Glow threshold"></a><br><br><strong>Glow threshold</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-total.png"><img src="docs/2.5-en/sample-total.png" width="480" alt="Total KPS"></a><br><br><strong>Total KPS</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-4k-acc.png"><img src="docs/2.5-en/sample-4k-acc.png" width="480" alt="Lane ACC"></a><br><br><strong>Lane ACC</strong>
</p>

</details>

### Result layouts

<p align="center">
  <a href="docs/2.5-en/sample-4k-compare.png"><img src="docs/2.5-en/sample-4k-compare.png" width="480" alt="Timing by finger"></a><br><br><strong>Timing by finger</strong>
</p>

| Result layout | Readings |
| :--- | :--- |
| Summary | Mean timing, standard deviation, ACC and performance scores. |
| Lane comparison | Early and late hits by lane. |
| Judgments | Counts of MAX, 300, 200, 100, 50 and Miss. |
| Average lane KPS | Average pressing speed per lane over the song. |
| Average lane ACC | Full-song accuracy per lane. |
| Full details | Overall scores, lanes and judgments. |

<details>
<summary><img src="docs/style/expand-3ec6e5b2adcb.svg" alt="Compare result layouts" width="147" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/results-picker.png"><img src="docs/2.5-en/results-picker.png" width="496" alt="Layout picker"></a><br><br><strong>Layout picker</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-4k-summary.png"><img src="docs/2.5-en/sample-4k-summary.png" width="480" alt="Summary"></a><br><br><strong>Summary</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-4k-judges.png"><img src="docs/2.5-en/sample-4k-judges.png" width="480" alt="Judgments"></a><br><br><strong>Judgments</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-4k-fingerkps.png"><img src="docs/2.5-en/sample-4k-fingerkps.png" width="480" alt="Average lane KPS"></a><br><br><strong>Average lane KPS</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-4k-fingeracc.png"><img src="docs/2.5-en/sample-4k-fingeracc.png" width="480" alt="Average lane ACC"></a><br><br><strong>Average lane ACC</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-4k-all.png"><img src="docs/2.5-en/sample-4k-all.png" width="480" alt="Full details"></a><br><br><strong>Full details</strong>
</p>

</details>

### Key layouts

From 5K onward, choose a row or a staggered layout. 7K defaults to one row. Its staggered view puts K2, K4 and K6 above K1, K3, K5 and K7. The 8K–10K defaults are staggered. Each arrangement saves its own positions.

| Key count | 1K–4K | 5K | 6K | 7K | 8K | 9K | 10K |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Glow threshold per key (CPS) | 20 | 19 | 18 | 16 | 14 | 12 | 10 |

<details>
<summary><img src="docs/style/expand-ea972ea768d1.svg" alt="Compare 7K and 10K layouts" width="183" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/sample-7k-lanes.png"><img src="docs/2.5-en/sample-7k-lanes.png" width="480" alt="7K row"></a><br><br><strong>7K row</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-7k-stagger.png"><img src="docs/2.5-en/sample-7k-stagger.png" width="480" alt="7K staggered"></a><br><br><strong>7K staggered</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-7k-acc.png"><img src="docs/2.5-en/sample-7k-acc.png" width="480" alt="7K ACC"></a><br><br><strong>7K ACC</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-7k-all.png"><img src="docs/2.5-en/sample-7k-all.png" width="480" alt="7K details"></a><br><br><strong>7K details</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-7k-replay.png"><img src="docs/2.5-en/sample-7k-replay.png" width="480" alt="7K replay"></a><br><br><strong>7K replay</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-10k-lanes.png"><img src="docs/2.5-en/sample-10k-lanes.png" width="480" alt="10K row"></a><br><br><strong>10K row</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-10k-stagger.png"><img src="docs/2.5-en/sample-10k-stagger.png" width="480" alt="10K staggered"></a><br><br><strong>10K staggered</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-10k-acc.png"><img src="docs/2.5-en/sample-10k-acc.png" width="480" alt="10K ACC"></a><br><br><strong>10K ACC</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-10k-all.png"><img src="docs/2.5-en/sample-10k-all.png" width="480" alt="10K details"></a><br><br><strong>10K details</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-10k-replay.png"><img src="docs/2.5-en/sample-10k-replay.png" width="480" alt="10K replay"></a><br><br><strong>10K replay</strong>
</p>

</details>

### Overlay editor

Choose song select, play, results or an extra scene. Click the preview or <img src="docs/style/action-dff11c41ddae.svg" alt="Edit layout" width="79" height="23" align="absmiddle">.

**Themes**　<img src="docs/style/lime-en.svg" alt="Ion Green" width="96" height="24" align="absmiddle"> <img src="docs/style/ice-en.svg" alt="Glacier Blue" width="115" height="24" align="absmiddle"> <img src="docs/style/rose-en.svg" alt="Neon Pink" width="100" height="24" align="absmiddle">

Choose a dark, translucent or transparent surface. The moving top bar has its own control. The plugin settings in tosu control animation and glow.

<details>
<summary><img src="docs/style/expand-93d6fcb41687.svg" alt="Choose a theme" width="102" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/theme-green.png"><img src="docs/2.5-en/theme-green.png" width="756" alt="Ion Green"></a><br><br><strong>Ion Green</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/theme-blue.png"><img src="docs/2.5-en/theme-blue.png" width="756" alt="Glacier Blue"></a><br><br><strong>Glacier Blue</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/theme-pink.png"><img src="docs/2.5-en/theme-pink.png" width="756" alt="Neon Pink"></a><br><br><strong>Neon Pink</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/theme-panel.png"><img src="docs/2.5-en/theme-panel.png" width="756" alt="Theme picker"></a><br><br><strong>Theme picker</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/edit-color.png"><img src="docs/2.5-en/edit-color.png" width="756" alt="Custom color"></a><br><br><strong>Custom color</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/edit-motion.png"><img src="docs/2.5-en/edit-motion.png" width="756" alt="Motion"></a><br><br><strong>Motion</strong>
</p>

</details>

| Edit | Method |
| :--- | :--- |
| Position | Drag an element or enter X and Y. Arrow keys move it one pixel. Shift moves it ten. |
| Background | Select the card background to set its width, height, scale and opacity independently. |
| Appearance | Adjust size, color, opacity and layer order. Select a second element to swap positions. |
| Hide / restore | Use Delete or Backspace to hide or restore. Hidden elements appear gray at 30% opacity in the editor and disappear from the live overlay. |
| Reset and undo | Reset the element or the entire scene. Undo with `Ctrl + Z`. Redo with `Ctrl + Y` or `Ctrl + Shift + Z`. |
| Preview and save | Preview the final appearance. Save with `Ctrl + S`. Esc exits the editor. |

<details>
<summary><img src="docs/style/expand-1edf3a52b14d.svg" alt="Move and hide elements" width="154" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/edit-view.png"><img src="docs/2.5-en/edit-view.png" width="756" alt="Layout editor"></a><br><br><strong>Layout editor</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/edit-dimensions.png"><img src="docs/2.5-en/edit-dimensions.png" width="756" alt="Card dimensions"></a><br><br><strong>Card dimensions</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/edit-layers.png"><img src="docs/2.5-en/edit-layers.png" width="756" alt="Layers"></a><br><br><strong>Layers</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/hide-item.png"><img src="docs/2.5-en/hide-item.png" width="756" alt="Hide an element"></a><br><br><strong>Hide an element</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/edit-preview.png"><img src="docs/2.5-en/edit-preview.png" width="756" alt="Preview"></a><br><br><strong>Preview</strong>
</p>

</details>

Double-click a fixed label or press F2 to edit it. Select a preset font or type an installed font name. Replace an element with a PNG, JPG or WebP up to 12 MB. Restore the element to return to its original content.

<details>
<summary><img src="docs/style/expand-8882a0623680.svg" alt="Customize text and images" width="173" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/rename-item.png"><img src="docs/2.5-en/rename-item.png" width="756" alt="Edit a label"></a><br><br><strong>Edit a label</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/change-font.png"><img src="docs/2.5-en/change-font.png" width="746" alt="Change the font"></a><br><br><strong>Change the font</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/swap-elements.png"><img src="docs/2.5-en/swap-elements.png" width="746" alt="Swap elements"></a><br><br><strong>Swap elements</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/image-part.png"><img src="docs/2.5-en/image-part.png" width="756" alt="Choose an image"></a><br><br><strong>Choose an image</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/image-applied.png"><img src="docs/2.5-en/image-applied.png" width="480" alt="Updated element"></a><br><br><strong>Updated element</strong>
</p>

</details>

Song select, live layouts, replay, six result layouts, completion, the menu, notifications and mod warnings each have separate settings.

<details>
<summary><img src="docs/style/expand-b5e6b21ede1f.svg" alt="Edit live scenes" width="104" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/layout-select.png"><img src="docs/2.5-en/layout-select.png" width="756" alt="Song select"></a><br><br><strong>Song select</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/layout-total.png"><img src="docs/2.5-en/layout-total.png" width="756" alt="Total KPS"></a><br><br><strong>Total KPS</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/layout-lanes.png"><img src="docs/2.5-en/layout-lanes.png" width="756" alt="Lane KPS"></a><br><br><strong>Lane KPS</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/layout-accuracy.png"><img src="docs/2.5-en/layout-accuracy.png" width="756" alt="Lane ACC"></a><br><br><strong>Lane ACC</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/layout-replay.png"><img src="docs/2.5-en/layout-replay.png" width="756" alt="Replay"></a><br><br><strong>Replay</strong>
</p>

</details>

<details>
<summary><img src="docs/style/expand-e3833385ea3c.svg" alt="Edit results" width="76" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/layout-summary.png"><img src="docs/2.5-en/layout-summary.png" width="756" alt="Summary"></a><br><br><strong>Summary</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/layout-compare.png"><img src="docs/2.5-en/layout-compare.png" width="756" alt="Lane comparison"></a><br><br><strong>Lane comparison</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/layout-judges.png"><img src="docs/2.5-en/layout-judges.png" width="756" alt="Judgments"></a><br><br><strong>Judgments</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/layout-fingerkps.png"><img src="docs/2.5-en/layout-fingerkps.png" width="756" alt="Lane KPS"></a><br><br><strong>Lane KPS</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/layout-fingeracc.png"><img src="docs/2.5-en/layout-fingeracc.png" width="756" alt="Lane ACC"></a><br><br><strong>Lane ACC</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/layout-all.png"><img src="docs/2.5-en/layout-all.png" width="756" alt="Full details"></a><br><br><strong>Full details</strong>
</p>

</details>

<details>
<summary><img src="docs/style/expand-078a23df6ced.svg" alt="Edit other scenes" width="111" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/layout-finish.png"><img src="docs/2.5-en/layout-finish.png" width="756" alt="Session complete"></a><br><br><strong>Session complete</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/layout-keys.png"><img src="docs/2.5-en/layout-keys.png" width="756" alt="Shortcut menu"></a><br><br><strong>Shortcut menu</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/keyboard-hud.png"><img src="docs/2.5-en/keyboard-hud.png" width="756" alt="Menu preview"></a><br><br><strong>Menu preview</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/layout-brief.png"><img src="docs/2.5-en/layout-brief.png" width="756" alt="Action feedback"></a><br><br><strong>Action feedback</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/brief-hud.png"><img src="docs/2.5-en/brief-hud.png" width="756" alt="Action preview"></a><br><br><strong>Action preview</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/layout-warning.png"><img src="docs/2.5-en/layout-warning.png" width="756" alt="Mod warning"></a><br><br><strong>Mod warning</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-4k-keys.png"><img src="docs/2.5-en/sample-4k-keys.png" width="480" alt="In-game menu"></a><br><br><strong>In-game menu</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-4k-brief.png"><img src="docs/2.5-en/sample-4k-brief.png" width="480" alt="Notification"></a><br><br><strong>Notification</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/sample-4k-warning.png"><img src="docs/2.5-en/sample-4k-warning.png" width="480" alt="Warning preview"></a><br><br><strong>Warning preview</strong>
</p>

</details>

### Language and tips

Switch between English and Simplified Chinese in Settings. <img src="docs/style/action-3512063099aa.svg" alt="Display and tips" width="118" height="23" align="absmiddle"> controls first-visit guidance and issue alerts. The lower-left corner shows one message at a time, with guidance first. Close the current message with × or dismiss that type permanently. Reset tips to bring them back.

<details>
<summary><img src="docs/style/expand-82c147358ea9.svg" alt="Set the language and tips" width="161" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/language-en.png"><img src="docs/2.5-en/language-en.png" width="756" alt="English panel"></a><br><br><strong>English panel</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/shortcuts-en.png"><img src="docs/2.5-en/shortcuts-en.png" width="545" alt="Shortcuts"></a><br><br><strong>Shortcuts</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/editor-en.png"><img src="docs/2.5-en/editor-en.png" width="746" alt="Editor"></a><br><br><strong>Editor</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/tips.png"><img src="docs/2.5-en/tips.png" width="582" alt="Tips and online covers"></a><br><br><strong>Tips and online covers</strong>
</p>

</details>

Detailed settings bring library access, ratings, plans, rates, packs, play, results, shortcuts and general options together. They use the same values as their individual pages.

<details>
<summary><img src="docs/style/expand-d4f9e5c58a70.svg" alt="Browse detailed settings" width="158" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/detail-library.png"><img src="docs/2.5-en/detail-library.png" width="729" alt="Library"></a><br><br><strong>Library</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/detail-plan.png"><img src="docs/2.5-en/detail-plan.png" width="456" alt="Training plan"></a><br><br><strong>Training plan</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/detail-rate.png"><img src="docs/2.5-en/detail-rate.png" width="756" alt="Rates and packs"></a><br><br><strong>Rates and packs</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/detail-overlay.png"><img src="docs/2.5-en/detail-overlay.png" width="643" alt="Overlay"></a><br><br><strong>Overlay</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/detail-shortcuts.png"><img src="docs/2.5-en/detail-shortcuts.png" width="672" alt="Shortcuts"></a><br><br><strong>Shortcuts</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/detail-general.png"><img src="docs/2.5-en/detail-general.png" width="756" alt="General"></a><br><br><strong>General</strong>
</p>

</details>

### OBS and diagnostics

Copy the browser source URL into OBS. Start with **480 × 282** and scale to fit. Keep tosu and the training tab open. Use the preview to check the scenes.

Run the connection check in Settings. If you share the diagnostic output, review it first.

<details>
<summary><img src="docs/style/expand-95e5e4ee59e8.svg" alt="Set up OBS and check connections" width="222" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/obs-source.png"><img src="docs/2.5-en/obs-source.png" width="534" alt="Browser source"></a><br><br><strong>Browser source</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/check.png"><img src="docs/2.5-en/check.png" width="582" alt="Connection check"></a><br><br><strong>Connection check</strong>
</p>

</details>

### Backups

1. Finish your current play and wait for rating and score writes to complete. Export a `.pulse` backup. It contains the index, ratings, settings by key count, history, lists, pack selections and layout images. Maps, audio and replay originals stay in the game folder.
2. On a new device, choose <img src="docs/style/action-f3755410a368.svg" alt="Restore from backup" width="148" height="23" align="absmiddle"> in setup. On an existing device, export the current state first, then restore in Settings.
3. Review the summary and confirm. Settings, the library and lists come from the backup. New local scores are merged. Relink your game folder after moving to another PC.

<p align="center">
  <a href="docs/2.5-en/restore-confirm.png"><img src="docs/2.5-en/restore-confirm.png" width="580" alt="Confirm the restore"></a><br><br><strong>Confirm the restore</strong>
</p>

<details>
<summary><img src="docs/style/expand-cef91d5bb295.svg" alt="Move your training data" width="149" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/backup-export.png"><img src="docs/2.5-en/backup-export.png" width="582" alt="Export a backup"></a><br><br><strong>Export a backup</strong>
</p>

</details>

### Updates

Check manually or enable automatic update checks. Read the release notes, skip a version, download the ZIP or open the updater. Save pending changes and finish the current song before installing.

<details>
<summary><img src="docs/style/expand-0075a6c13a74.svg" alt="Check for updates" width="114" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/versions.png"><img src="docs/2.5-en/versions.png" width="582" alt="Installed version"></a><br><br><strong>Installed version</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/update-available.png"><img src="docs/2.5-en/update-available.png" width="582" alt="Available update"></a><br><br><strong>Available update</strong>
</p>

</details>

## FAQ

| Problem | What to check |
| :--- | :--- |
| The library is large, but there are few picks | Check the filtered count, stage duration, RC and LN ranges, weights and cooldown. Clear the current-stage filter to see more maps. |
| Old ratings still appear | Update old ratings. If only certain rates fail, open the reason, check the difficulty and mod, then retry those versions. |
| I want to play that song again | Review same-day repeats, cooldown and the blocklist. Undo the last skip or reset the skipped list. |
| Cards show initials | In the PulseBridge tray menu, link the local library by selecting the game's `osu!.db`. Reload backgrounds. Maps missing the original background keep their placeholder. |
| Global shortcuts do nothing | Enable shortcuts in Settings and start PulseBridge. Check the tray for a pause and look for conflicts. The [tosu menu](#shortcuts) also accepts clicks. |
| Several people use this PC | Enter the in-game player name in Settings. Update it when switching accounts. An empty field uses the osu! player name. |
| A lane has no readings | Save the bindings for the active key count in osu! and check the key count and live display settings. Replays need a matching map, player, key count and mod. |
| Live ACC differs from results | Select the whole song, check Score V2 and verify input coverage. A matching replay can fill gaps after a disconnect. |
| A play is missing | Check the date, player name, key count, recording state and filters. Quitting and failing follow different rules. Use recovery to import eligible missing scores. |
| The game is closed | Open the panel in the same browser with tosu still running. Saved results and CSV export remain available. |
| Where are ratings stored? | The panel origin uses the `grades` store in IndexedDB database `Coach4K.Pulse.2`. Export a backup before clearing site data or changing browsers. |
| A panel is already open | Return to the original tab. A new tab can take over when the original closes. |

<details>
<summary><img src="docs/style/expand-6f6e83bd0499.svg" alt="Troubleshoot a connection" width="166" height="21" align="absmiddle"></summary>

<p align="center">
  <a href="docs/2.5-en/tosu-dropped.png"><img src="docs/2.5-en/tosu-dropped.png" width="756" alt="tosu disconnected"></a><br><br><strong>tosu disconnected</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/bridge-read-issue.png"><img src="docs/2.5-en/bridge-read-issue.png" width="756" alt="Bridge access"></a><br><br><strong>Bridge access</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/missing-db-fields.png"><img src="docs/2.5-en/missing-db-fields.png" width="756" alt="Database fields"></a><br><br><strong>Database fields</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/tip-tour.png"><img src="docs/2.5-en/tip-tour.png" width="326" alt="Dismiss the guide"></a><br><br><strong>Dismiss the guide</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/tip-missing-image.png"><img src="docs/2.5-en/tip-missing-image.png" width="382" alt="Reload a background"></a><br><br><strong>Reload a background</strong>
</p>

<p align="center">
  <a href="docs/2.5-en/tip-assistant.png"><img src="docs/2.5-en/tip-assistant.png" width="347" alt="Connect the helper"></a><br><br><strong>Connect the helper</strong>
</p>

</details>

See [difficulty by key count](docs/difficulty-1k-10k.md) and the [pattern audit](docs/pattern-audit.md) for technical details in Chinese.

## Credits and references

| Source | How Coach Pulse uses it |
| :--- | :--- |
| [tosu](https://github.com/tosuapp/tosu#readme) and [interact](https://github.com/tosuapp/tosu/commit/47203ae291a877b6f239ecafcd1a35f41d9d02cd) | Game state, local map access, overlay layouts and the interactive window. |
| [ManiaMapAnalyser / Leo_Black](https://github.com/LeoBlackMT/osumania_map_analyser) | Beatmap parsing, RC and LN ranges and implementations of Mixed, Azusa and Roxy. |
| [Star-Rating-Rebirth / sunnyxxy](https://github.com/sunnyxxy/Star-Rating-Rebirth) | Sunny Rework star ratings. SST-03 and AkutaZehy contributed hold-note improvements. |
| [Daniel / TheBagelOfMan](https://github.com/TheBagelOfMan/Daniel) | 4K rice pattern load and dan estimation. |
| [Etterna](https://github.com/etternagame/etterna) | MinaCalc WebAssembly for MSD and skill ratings. Main version 0.72.3, 4K skill fallback 0.68.0-Unofficial and model features from 0.74.0. |
| [Companella / Leinadix](https://github.com/leyna64/companella) | The 4K dan_model.onnx model supplements Mixed ratings. |
| [ONNX Runtime Web / Microsoft](https://github.com/microsoft/onnxruntime) | Browser inference for the dan model. |
| [YAVSRG / Prelude](https://github.com/YAVSRG/YAVSRG/tree/main/prelude/Prelude/Calculator) | The included JavaScript port supplies Interlude difficulty and pattern analysis. |
| [ManiaLiveDan / MiraiFx](https://github.com/M1ra1Fx/ManiaLiveDan) | Rating modules, configuration and dan label parsing from 0.5.3. |
| [Mania Tracker / aleju03](https://github.com/aleju03/mania-tracker/tree/main/algorithms/player) | Dan scores, Wife calibration and skill scores. The 4K grouping and six-skill view also reference [map grouping](https://github.com/aleju03/mania-tracker/tree/3be1060c26b3d7e9441f0efbf7489bc93a99a961/algorithms) and [the map card](https://github.com/aleju03/mania-tracker/blob/3be1060c26b3d7e9441f0efbf7489bc93a99a961/src/components/maps/SearchCard.tsx). |
| [Prism / aleju03](https://github.com/aleju03/mania-tracker/tree/main/algorithms/prism) | Included with the rating component. Current 6K and 7K use Sunny dan tables. |
| [SPMTagClassifier 1.2.4](https://github.com/Ist1na07/SPMTagClassifier/tree/v1.2.4) | Main patterns in 6K and 7K, 4K chord checks and section classification for drills. |
| [osu! / ppy](https://github.com/ppy/osu/blob/master/osu.Game/Graphics/OsuColour.cs) | Star rating color reference. |
| [LZMA-JS / Nathan Rugg](https://github.com/LZMA-JS/LZMA-JS) | Replay input decompression adapted to ES modules with an output-size limit. |
| [wasm-media-encoders 0.7.0 / arseneyr](https://github.com/arseneyr/wasm-media-encoders) | Local practice audio encoding to OGG Vorbis. |
| [Ethan (formerly DanielEtterna)](https://github.com/JoseMGS3/Ethan) | Reference for reading Etterna difficulty. |
| [libogg](https://github.com/xiph/ogg) and [libvorbis](https://github.com/xiph/vorbis) | OGG container and Vorbis encoding. |

Coach groups full maps into four RC patterns and evaluates Stamina separately. Training picks, sustained load, pattern checks and some detailed tags use project-specific rules.

Scoring references include osu!'s [accuracy weights](https://osu.ppy.sh/wiki/en/Gameplay/Accuracy), [judgments](https://osu.ppy.sh/wiki/en/Gameplay/Judgement/osu%21mania) and [hold notes](https://osu.ppy.sh/wiki/en/Gameplay/Hit_object/Hold_note). The [beatmap-lens annotations](https://huggingface.co/datasets/sed-i/mania-pattern-annotations) provide reference labels for detailed patterns.

Catalog sources include [osu! Beatmap Packs](https://osu.ppy.sh/beatmaps/packs), [Beatmapsets](https://osu.ppy.sh/beatmapsets), [Project Loved](https://loved.sh/), an [osu! metadata snapshot](https://huggingface.co/datasets/project-riz/osu-beatmap-tags) and [Mirria](https://mirror.lisek.cc/docs). [Sayobot](https://osu.sayobot.cn/) supplies mirror search and installation links. Community listings link back to their original posts.

Covers, maps and assets belong to their respective creators. Each set links to its official page.

[Third-party notices](Coach4K-Pulse/THIRD-PARTY-NOTICES.txt)　[Rating license](Coach4K-Pulse/dan/LICENSE)　[Component notes](Coach4K-Pulse/dan/NOTICE.md)　[Mania Tracker](Coach4K-Pulse/ManiaTracker-LICENSE.txt)　[SPMTagClassifier](Coach4K-Pulse/lib/SPMTagClassifier-LICENSE.txt)　[LZMA-JS](Coach4K-Pulse/lib/LICENSE-lzma.txt)　[ONNX Runtime](Coach4K-Pulse/dan/js/lib/estimator/companella/ort/LICENSE.txt)

## Disclaimer

You may use, copy, modify and redistribute the original project code and release package, including modified versions. Third-party components retain their own copyrights and licenses. Keep the corresponding notices when redistributing them.

Coach Pulse is an independent training tool. Ratings, Etterna scores, dan scores and lane statistics are training aids. The game record determines the official result. Check the rules of your platform and competitions before use.

The software is provided as is. You assume the risks of using, modifying and distributing it. To the extent permitted by applicable law, the author and publisher accept no liability for account actions, data loss, conflicts or other problems or losses arising from its use.

The project code was built by ChatGPT 6.3 Astra.

by homeaster
