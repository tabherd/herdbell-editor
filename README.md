# Herdbell Editor

Herdbell Editor is the [Zed](https://zed.dev) editor, built from Zed's own releases, with a few changes so that other programs can see and steer what its agent is doing. It's a [Herdbell](https://github.com/tabherd/herdbell) bell, made for [Tabherd](https://github.com/tabherd/tabherd), the dashboard for coding agents, which can then show each agent thread exactly: working, waiting for your approval, or idle, and go to it, prompt it or stop it. It's a separate app, run instead of Zed, with its own name, folders and updates.

Herdbell Editor is an independent project. It isn't made or endorsed by Zed Industries. Zed's name appears here only to say what Herdbell Editor is built from.

**Status:** not built yet. Herdbell Editor follows Zed 1.31.0. Its patches so far give it its own name, folders and updates; the agent changes are still to come. The plan, the changes it will make and the decisions taken are in [docs/plan.md](docs/plan.md).

## How it's made

Herdbell Editor isn't a fork of Zed's repository. It's Zed's release, with Herdbell Editor's changes applied on top, so what's its own is always easy to see and to apply again to each new release:

```
upstream.json        the Zed release Herdbell Editor is built on: its tag and commit
patches/             Herdbell Editor's changes, one patch per change, applied in name order
script/upstream.js   says whether Zed has a newer release, and moves upstream.json to it
script/apply.js      Zed at that release with the patches applied, in ./zed
script/export.js     writes the patches from a clone of Zed where they're made
assets/icon.png      the app icon's artwork, from which the patches' icon files are made
```

## Following Zed

The **Follow Zed** workflow runs each day. When Zed publishes a new stable release, it applies Herdbell Editor's patches to it, and once they apply, moves `upstream.json` to it on `main`. If a patch doesn't apply, it opens an issue for that release and Herdbell Editor stays where it was until the patch is fixed. The **Patches** workflow checks that the patches apply on every push and pull request.

## Building

The **Build** workflow builds Herdbell Editor with Zed's own bundle scripts, on GitHub's standard runners: the disk image for macOS on Apple silicon, the archive for Linux x64 and the installer for Windows x64. Run it from the Actions tab. It keeps each as an artifact of the run for 7 days, and makes no release. Each takes under an hour and a half, and less once its cache is warm, though a slow macOS runner can take a few hours.

## Making a change

Changes are made in a clone of Zed, as commits on a branch named `herdbell`, one change to a commit:

```
git clone --filter=blob:none https://github.com/zed-industries/zed ../zed
git -C ../zed switch -c herdbell <the commit in upstream.json>
# ...make the change in ../zed and commit it...
node script/export.js ../zed
node script/apply.js            # check they apply from scratch
```

Then commit `patches/` here, in a pull request. After Herdbell Editor follows a new release, rebase the `herdbell` branch onto it before making more changes: `git -C ../zed rebase --onto <new commit> <old commit> herdbell`.

`node --test` runs the scripts' tests.

## License

Herdbell Editor's patches and scripts are licensed under the [GNU General Public License, version 3](LICENSE) or (at your option) any later version, as Zed's editor is. Zed is © Zed Industries, Inc., under GPL-3.0-or-later, with some parts, such as its GPUI framework, under Apache-2.0, as marked in its source. A build of Herdbell Editor carries Zed's own license files and notices.
