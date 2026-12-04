# Herdbell Editor

*Plan, 2026-12-04. Phase 1, Zed in Tabherd, is built; see [Phases](#phases). Zed's source was read at main `9a1128236` (stable 1.30.2) on 2026-11-30, and its updater again at v1.31.0 (`d62d34e767`) on 2026-12-04; the line numbers below are from there.*

Herdbell Editor is the Zed editor, built from Zed's own releases, with a few changes so that other programs can see and steer what its agent is doing. It's a separate app, run instead of Zed, with its own name, folders and updates. It's a bell: it writes the [Herdbell format](https://github.com/tabherd/herdbell), so Tabherd, or any other program that reads it, can show each of its agent threads exactly. Tabherd supports Herdbell Editor fully, and Zed as far as Zed allows; Tabherd's [docs/herdbell.md](https://github.com/tabherd/tabherd/blob/develop/docs/herdbell.md) says how far.

## Why

Tabherd can show the threads of Zed's own agent (the Agent Panel) only in part, because Zed keeps what a thread is doing to itself:

- **Its threads are on disk, but not their state.** They're in `threads.db` (SQLite, each thread zstd-compressed JSON). Zed saves your prompt at once, but saves a reply only once that round's tools have finished, and never saves that a thread is waiting for tool approval (`crates/agent/src/agent.rs`, `crates/agent/src/thread.rs`).
- **Nothing outside Zed shows it.** Not `Zed.log` at its default level, the window's title, MCP servers, accessibility (off unless `ZED_EXPERIMENTAL_A11Y=1`), or the extension API, which has no agent interfaces. The nearest is Zed's request to keep the computer awake while a thread works, which it drops when a thread needs approval (`crates/acp_thread/src/acp_thread.rs:8045-8075`). That's a count rather than one per thread, and only macOS lets Tabherd read it without administrator rights.
- **Nothing outside Zed can steer a thread.** No link or command opens a given thread, sends it a prompt or cancels it. `zed://agent?prompt=` starts a new thread with the prompt typed in, unsent.
- **Upstream hasn't taken it.** Agent hooks have been asked for many times (discussions #57943, #51347, #56326, #34962, #62759, #66551 and #66184). Two pull requests were closed without being merged: #52729 (hooks on tool use) and #67285 (`agent.on_turn_complete_command`), the second apparently over Zed's contributor agreement.

## What Herdbell Editor changes

Three sets of changes, kept as patch files applied to a pinned Zed release, as [Zedless](https://github.com/zedless-editor/zedless) does, rather than as a long-running fork branch. What's Herdbell Editor's stays easy to see, and easy to apply again to each new Zed release.

### 1. Its own name

So that Herdbell Editor installs and runs beside Zed:

- **Name:** Herdbell Editor. **Command:** `hbe`.
- **Identifiers:** `io.github.tabherd.HerdbellEditor` as the macOS bundle and Linux app id, `tabherd.HerdbellEditor` for Windows notifications, and new installer GUIDs.
- **Links:** `herdbell-editor://`, and `herdbell-editor-cli://` for the command's own use. `herdbell://` is left for Herdbell as a whole.
- **Folders:** `APP_NAME = "Herdbell Editor"` in `crates/paths/src/paths.rs:17-18`, whose comment says forks should change it, with `herdbell-editor` as the lowercase form Linux's folders use, rather than one with a space. That moves the data, config and log folders, the log file and the Linux socket.
- **Running beside Zed:** another base port for the single-instance check on macOS (`mac_only_instance.rs:17-39`). The Windows lock and pipe names follow the identifiers.
- **Icons:** its own. Not Zed's logo.
- **Where:** `crates/release_channel/src/lib.rs` (display name, app id, Windows identifier), `crates/paths/src/paths.rs`, `crates/zed/Cargo.toml:289-323` (macOS bundle and link scheme), `crates/zed/src/zed/open_listener.rs:158-195` and `crates/cli/src/main.rs:546, 874, 910, 1227` (the links and the app's paths, written out there), `install_cli_binary.rs:28`, `script/bundle-mac`, `script/bundle-windows.ps1:258-315` and `zed.iss`, `script/bundle-linux:178-254` and `zed.desktop.in`, `crates/explorer_command_injector/AppxManifest*.xml`, and the icons. Herdbell Editor adds one branding module to `release_channel` for the rest to read, and one file for the bundle scripts, so a name is changed in one place.
- **Moving from Zed:** the first time it runs, Herdbell Editor offers to copy Zed's settings, keymap and agent threads into its own folder. After that they're separate, and it never writes Zed's databases.
- **Zed's services stay:** sign-in, collaboration, hosted models, edit predictions and the extension store still use zed.dev. Telemetry is off by default (`telemetry.metrics` and `telemetry.diagnostics`), and crash reports aren't uploaded, since Herdbell Editor doesn't set `ZED_MINIDUMP_ENDPOINT`. Zed could stop a fork using its services at any time. Your own API keys always work.
- **Credit:** About and the README say Herdbell Editor is built from Zed, by Zed Industries, under the GPL, and keep Zed's notices.

### 2. Its own updates

- `get_release_asset` in `crates/auto_update/src/auto_update.rs` asks GitHub for Herdbell Editor's latest release (`api.github.com/repos/tabherd/herdbell-editor/releases/latest`, or `/tags/v<version>`). It takes the version from the release's tag and the download from its file for this system and processor, and checks the download against the release's `.sha256` file. Zed's own check is only HTTPS.
- The install steps use Herdbell Editor's names: the disk image's volume (`auto_update.rs:1206`), the Linux archive's folder (`:1164-1169`), and the Windows program names (`crates/auto_update_helper/src/updater.rs`).
- The release notes come from the GitHub release (`auto_update.rs:344-356`, `auto_update_ui.rs:109-110`).
- SSH remote development is off in the first release: the same function downloads the remote server, which Herdbell Editor doesn't publish yet.

#### Version numbers

Each release has two versions: the Zed release it's built on, and Herdbell Editor's own, a semantic version of its changes. Its own goes up only when the patches change: the patch number for a fix, the minor for something new, such as hooks, and the major for a change that breaks something, such as a new version of the Herdbell format. A new Zed release with the same patches keeps it. It starts at 0.1.0.

- **Tags:** `v<Zed's version>-hb.<Herdbell Editor's version>`, such as `v1.31.0-hb.0.2.0`. Herdbell Editor's version is kept in `upstream.json` as `herdbell`, beside Zed's tag. The pull request that changes the patches raises it, Follow Zed leaves it alone, and the build passes it on as `HERDBELL_VERSION`. A release is published only if its tag matches both, as Zed's own `script/determine-release-channel:20-33` checks its tags. Semantic versioning orders these tags as the updater does, since it compares the numbers after `hb` as numbers, so anything that sorts them agrees.
- **What it says its version is:** to zed.dev, and to everything else that reads it, exactly Zed's (`1.31.0`), since Herdbell Editor doesn't change `Cargo.toml`. Zed sends it in its requests, and edit predictions check it. People see "Herdbell Editor 0.2.0, built on Zed 1.31.0" in About, and `1.31.0-hb.0.2.0` in `hbe --version`, the log, the update notice and the status files' `version`. The macOS bundle's version stays `1.31.0`, which is all Apple allows. Windows' file version has room for only four numbers, so it's `1.31.0.<n>`, with `n` the release workflow's run number; it's only shown, never compared.
- **The updater** compares Zed's version, then Herdbell Editor's, and takes no tag of any other form. Zed's own check (`auto_update.rs:960-968`) can't stay: it drops everything after the `-` from the installed version but not from the one it fetches, so `-hb.0.2.1` would never replace `-hb.0.2.0`, since semantic versioning puts both before `1.31.0`.
- **Releases** are made as drafts until every file and its `.sha256` are up, then published as the latest. Never as prereleases, which the updater doesn't see.
- **Where:** Herdbell Editor's version, and the versions people see, in the branding module. `init` (`auto_update.rs:277-279`), `get_release_asset` (`:677-738`), `check_if_fetched_version_is_newer_non_nightly` (`:960-968`) and `release_notes_url` (`:345-363`), and their tests. The release notes and update notice in `auto_update_ui.rs` (`:106-112`, `:309-327`). About (`zed/src/zed.rs:1568-1576`), the startup log (`main.rs:339-345`), `system_specs.rs:110-112`, and the version `cli` prints on each system. On Windows, `windows_resources.rs:62-74`, the `build.rs` of `zed`, `cli` and `auto_update_helper`, `bundle-windows.ps1:325-341` and `zed.iss:28`.

Putting Herdbell Editor's version in Zed's own doesn't work: edit predictions would ask for an update, and the macOS bundle and Windows installer refuse the form. Nor does build metadata (`+hb.0.2.0`), which Zed writes its own over.

### 3. The agent

At the place where Zed takes and drops its keep-awake request for a thread (`acp_thread.rs:8045-8075`), which serves Zed's agent and the external ones alike, Herdbell Editor also:

- **Writes each thread's status file,** as the [Herdbell format](https://github.com/tabherd/herdbell/blob/main/SPEC.md) says, to `~/.herdbell/status/herdbell-editor/`: `working`, `waiting` (with the tool and what it wants to do), `idle` or `cancelled`, with the time it changed, the agent, the folder, the title, Herdbell Editor's version and process ID, and the actions below. It needs no setting: Tabherd just reads it.
- **Runs hooks,** set in `agent.hooks`: a command for any of the format's events, `turn_started`, `approval_needed`, `tool_started`, `turn_ended` and `turn_cancelled`, given the thread's status as JSON on its standard input, as Claude Code's hooks are. A hook that fails or runs too long is logged and left behind; it never holds the agent up.
- **Opens a thread from a link:** `herdbell-editor://agent/thread/<id>` brings its window forward with that thread open. It's the status file's `open` action, which Tabherd uses for Go to window and Resume.
- **Takes a prompt or a cancel from the command line:** `hbe agent send <thread id> <prompt>` and `hbe agent cancel <thread id>`, through the channel `hbe` already uses to talk to the running app. They're the status file's `send` and `cancel` actions, which Tabherd uses for Catch up and Stop.

The changes stay small and together, so each new Zed release takes them with little or no work.

## Releases

A public repository, `tabherd/herdbell-editor`, beside Tabherd in the `tabherd` organization, under GPL-3.0-or-later, as Zed's editor is. GitHub's standard runners are free for public repositories.

```
upstream.json        the Zed release Herdbell Editor is built on, and its own version
patches/             branding, updates, agent
script/              applies the patches, builds and packages
.github/workflows/   the daily check, CI and releases
```

- **Keeping up with Zed:** a workflow checks each day for a new stable Zed release. It applies the patches, builds, tests and publishes, with a checksum beside each file. If a patch doesn't apply or a test fails, it opens an issue and publishes nothing.
- **Builds:** macOS on Apple silicon (`.dmg`), Windows x64 (installer) and Linux x64 (`.tar.gz`), from Zed's own `script/bundle-mac`, `script/bundle-windows.ps1` and `script/bundle-linux` once they're renamed. Zed's workflows are generated by `cargo xtask workflows` for its own runners; Herdbell Editor's run on GitHub's. Zed's nightly uploads, Slack, Sentry, its GitHub app and its compliance jobs are left out. Linux is built on Ubuntu 22.04, the oldest GitHub runs, so it needs glibc 2.35, where Zed's own needs 2.31.
- **Build time:** Zed's 1.30.2 bundles took 14 to 33 minutes each on its 32-core runners, and its tests 10 to 12. On GitHub's standard runners, the Build workflow's took 80 minutes each on Linux and Windows from scratch on 2026-12-04, and 30 to 55 with the cache warm. macOS's runner, an M1 with 3 cores and 7 GB, varies most: from scratch, 45 minutes on one and over three hours on another, and 2 hours on a third with the cache warm. Each build's target folder is 15 to 23 GB, well within the runners' disks. Each system's cache is about 3.6 GB, so the three together pass GitHub's 10 GB a repository, and the one used longest ago is dropped.
- **Signing:** as Tabherd's. The macOS app is signed ad hoc until the Apple keys are set up, then signed and notarized (`script/bundle-mac` reads `MACOS_CERTIFICATE` and `APPLE_NOTARIZATION_KEY`). Windows waits on SignPath, as Tabherd does. Linux isn't signed.
- **Homebrew:** a cask, `herdbell-editor`, in `tabherd/tap`, beside Tabherd's formula.

## In Tabherd

Tabherd reads Herdbell Editor as it reads any bell: each thread's state and actions from its status file. The rest of a thread, its model, last prompt and reply, tools and history, comes from `threads.db` in Herdbell Editor's folder, as it does for Zed. Tabherd's [docs/herdbell.md](https://github.com/tabherd/tabherd/blob/develop/docs/herdbell.md) has the details.

## Decisions

Taken (2026-12-01):

1. **Folders:** its own, with Zed's settings, keymap and threads copied in on its first run.
2. **Zed's services:** kept, with telemetry off by default.
3. **First release:** macOS on Apple silicon, Windows x64 and Linux x64, with SSH remote development off.

Taken (2026-12-04):

4. **Name:** Herdbell Editor, with `hbe` for the command. Herdbell is the family: the format, and every bell that writes it, kept with Tabherd in the `tabherd` organization on GitHub. A first check found no US trademark for HERDBELL in software (classes 9 and 42) and nothing else of the name on GitHub or Homebrew, and no package in Homebrew, Debian, Arch, crates.io, PyPI or npm installs an `hbe` command.
5. **Status files** go in Herdbell's shared folder, as the format says, rather than in the editor's own, so that one reader serves every bell.
6. **Version numbers:** Zed's version and Herdbell Editor's own semantic version, as in [Version numbers](#version-numbers).

Open:

7. **Signing in:** by default, Zed's sign-in is kept under the same keychain entry as Zed's, unless `credentials_url` is set (`crates/client/src/client.rs:101-109`). Share it with Zed, or give Herdbell Editor its own.
8. **The name in Europe:** the EU and international trademark registers weren't checked for HERDBELL. Check them before the first public release.

## To check first

- That Zed's services work from a build with another name: sign-in, the extension store and hosted models.
- That Herdbell Editor builds on GitHub's standard runners on each system, and how long and how much disk it takes. It does, as plain Zed so far: see Build time.
- The updater end to end: an older Herdbell Editor updating itself to a newer one from GitHub Releases on each system. `ZED_APP_VERSION`, read when the app starts, makes a build think it's older.
- For Zed's support: that `pmset -g assertions` shows Zed's request with its reason, "Agent thread in progress", and that a finished turn's last saved message has no tool calls.

## Phases

1. **Zed in Tabherd,** without Herdbell Editor: the cards, History and Go to window, with the status Zed allows. Built.
2. **Herdbell Editor on macOS:** its name, its updates and its releases. A Herdbell Editor that runs beside Zed and updates itself.
3. **The agent changes** in Herdbell Editor, the Herdbell format in Tabherd, and Herdbell Editor's full support there.
4. **Windows and Linux builds,** then Herdbell Editor's first public release.

One to two weeks for phase 2, mostly getting the builds right, and a week each for phases 3 and 4. After that, the daily workflow does most of the work, with the patches to fix when a Zed release changes the code they touch. Zedless shows the risk: it stopped keeping up with Zed in June 2026.
