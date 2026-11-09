#!/usr/bin/env python3
r"""Build, publish, and install Halka.

  -w  export the web build and deploy it to Cloudflare Pages (joinhalka.com) and
      EAS Hosting (turek.expo.app, kept for older links and the mock users' photos).
      One-time setup: npx wrangler login, then
      npx wrangler pages project create halka --production-branch main
  -a  build a release APK locally with Gradle
  -b  build a release app bundle (.aab) for Google Play, signed with the upload
      key and with a new version code
  -s  share the app bundle through Google Play's internal app sharing and print
      the install link (Play-signed, so it installs over a Play build and back)
  -i  install the newest APK in C:\DEV\Cloud\Apk on the connected device
  -p  start an iPhone build on EAS (in the cloud, with a new build number) and submit
      it to TestFlight when it's done; prints the build's link and returns once it's
      queued, without waiting for the build

Every APK and bundle built is copied to C:\DEV\Cloud\Apk straight away (the newest
3 of each are kept), and -i and -s use the newest copy there. Building one wipes the
other from android/ (prebuild regenerates it), so the copies are the ones to trust.

  -d  debug: stream every command and its full output (otherwise each step
      shows one progress line, and the output goes to .expo/build.log)

Flags combine (-wa, -ai, -ab, -bs, -wabi, -waid, -wap, ...). Each step runs at most
once, in the order iPhone -> web -> APK -> install -> bundle -> share (the iPhone
build goes first: it only takes the upload here, then builds while the rest runs).
With -a the install comes straight after the APK, so the phone has it while the
bundle builds (without -a, it comes last).
If the install fails and other steps are still to run, it's a warning and they run
anyway (the exit code is still 1). -s or -i on their own use the last build's copy.

A local APK (-a, -i) is signed with the upload key, and a Play install with Google's
app signing key, so neither can update the other; use -bs to test on a phone that
has the Play build. -s needs a service account key at
~/.turek/play-service-account.json (scripts/play_internal_share.mjs).

Without -d, a step's percentage and time left are estimated from how long it took
the last few times (.expo/build-durations.json); the first run guesses. If a step
fails, the end of its output is printed along with the log's path.

Release builds are signed with the upload key in ~/.turek/upload-keystore.properties
(see plugins/withReleaseSigning.js); without it they use the debug key, and -b stops.

-p on its own can run while another build.py run is going (e.g. -p in a second
terminal during -wab): it builds nothing locally and logs to .expo/build-ios.log, not
.expo/build.log. Other flags shouldn't run twice at once -- two local builds share
android/ and the log.

Before -w, -a, -b or -p, scripts/check_anon_access.py checks the live database for data or
functions reachable with the public anon key, and stops the build if it finds any
(--skip-anon-check to bypass, e.g. offline).

Before -w, -a, -b or -p, and again after -b with the bundle's merged manifest,
scripts/check_declarations.py checks the app against store-declarations.json -- the
permissions, dependencies and data behind the store forms (Data safety etc.) -- and
stops on anything new (see store-declarations.md; --skip-declarations-check to bypass).
"""

import argparse
import json
import os
import shutil
import subprocess
import sys
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ANDROID_DIR = ROOT / "android"
APK_PATH = ANDROID_DIR / "app" / "build" / "outputs" / "apk" / "release" / "app-release.apk"
AAB_PATH = ANDROID_DIR / "app" / "build" / "outputs" / "bundle" / "release" / "app-release.aab"
# The release manifest after Gradle merges in every library's -- the permissions the
# bundle actually asks for. The task folder's name differs between AGP versions.
MERGED_MANIFESTS = [
    ANDROID_DIR / "app" / "build" / "intermediates" / "merged_manifests" / "release" / "processReleaseManifest" / "AndroidManifest.xml",
    ANDROID_DIR / "app" / "build" / "intermediates" / "merged_manifest" / "release" / "processReleaseMainManifest" / "AndroidManifest.xml",
]
# The upload key's details (plugins/withReleaseSigning.js reads the same file).
UPLOAD_PROPERTIES = Path(os.environ.get("TUREK_UPLOAD_PROPERTIES", Path.home() / ".turek" / "upload-keystore.properties"))
APP_ID = "com.turek.app"
APK_COPY_DIR = Path("C:/DEV/Cloud/Apk")
APK_COPIES_TO_KEEP = 3
IS_WINDOWS = os.name == "nt"

# Where the local toolchain was installed. The SDK must live on a path without
# spaces -- the NDK's linker breaks on "C:\Users\Jem Unturk\..." -- which is why
# it's at C:\Android\Sdk rather than the default %LOCALAPPDATA%\Android\Sdk.
DEFAULT_ANDROID_HOME = Path("C:/Android/Sdk") if IS_WINDOWS else Path.home() / "Android" / "Sdk"
DEFAULT_JAVA_HOME = next(iter(sorted((Path.home() / ".jdks").glob("jdk-17*"))), None)

# Quiet-mode state (no -d): command output goes to the log, and each step's
# duration is remembered so the next run's progress estimate is closer. .expo/ is
# gitignored.
STATE_DIR = ROOT / ".expo"
LOG_PATH = STATE_DIR / "build.log"
# -p alone logs here instead, so it can run beside another build without clearing
# that run's log.
IOS_LOG_PATH = STATE_DIR / "build-ios.log"
DURATIONS_PATH = STATE_DIR / "build-durations.json"
DURATIONS_KEPT = 3
# First-run guesses, in seconds.
DEFAULT_DURATIONS = {
    "anon-check": 15, "declarations": 2, "ios": 60, "web": 120, "apk": 360, "share": 60, "install": 20,
}
BAR_WIDTH = 24
FAILURE_TAIL_LINES = 30

DEBUG = False

# ANSI colors for the live progress lines -- only on a terminal, never in the log or
# when NO_COLOR is set. GREEN/RED for a finished/failed step's mark, BAR for the
# filled part of the bar (bright cyan, a light blue), YELLOW for a warning.
GREEN, RED, YELLOW, BAR, RESET = "\x1b[32m", "\x1b[31m", "\x1b[33m", "\x1b[96m", "\x1b[0m"


def use_color() -> bool:
    return sys.stdout.isatty() and "NO_COLOR" not in os.environ


def paint(text: str, color: str) -> str:
    return f"{color}{text}{RESET}" if use_color() else text


def clear_to(line: str, visible_length: int, width: int = 100) -> str:
    # Pads by what's visible, not by len() -- color codes take no columns.
    return line + " " * max(0, width - visible_length)


class BuildError(Exception):
    pass


def step(message: str) -> None:
    # The step's header -- only in -d mode; otherwise its Stage line says it.
    if DEBUG:
        print(f"\n==> {message}", flush=True)


def note(message: str) -> None:
    """A result worth showing (the APK's path, a copy made): printed straight away
    with -d, otherwise under the step's line once it finishes."""
    if DEBUG:
        print(message, flush=True)
    else:
        Stage.pending_notes.append(message)
        log(message)


def log(message: str) -> None:
    if DEBUG:
        return
    with LOG_PATH.open("a", encoding="utf-8", errors="replace") as f:
        f.write(message + "\n")


def run(cmd: list[str], cwd: Path = ROOT, env: dict[str, str] | None = None) -> None:
    if DEBUG:
        print("$ " + " ".join(cmd), flush=True)
        result = subprocess.run(cmd, cwd=cwd, env=env)
    else:
        log("$ " + " ".join(cmd))
        with LOG_PATH.open("a", encoding="utf-8", errors="replace") as f:
            result = subprocess.run(cmd, cwd=cwd, env=env, stdout=f, stderr=subprocess.STDOUT)
    if result.returncode != 0:
        raise BuildError(f"command failed with exit code {result.returncode}: {' '.join(cmd)}")


def load_durations() -> dict[str, list[float]]:
    try:
        return json.loads(DURATIONS_PATH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def save_duration(key: str, seconds: float) -> None:
    durations = load_durations()
    durations[key] = (durations.get(key, []) + [round(seconds, 1)])[-DURATIONS_KEPT:]
    try:
        STATE_DIR.mkdir(exist_ok=True)
        DURATIONS_PATH.write_text(json.dumps(durations, indent=2), encoding="utf-8")
    except OSError:
        pass  # Only the next run's estimate suffers.


def fmt_time(seconds: float) -> str:
    seconds = int(max(0, seconds))
    return f"{seconds // 60}:{seconds % 60:02d}"


class Stage:
    """One flag's step: in quiet mode a live progress line (percentage, time spent,
    estimated time left), redrawn in place on a terminal; with -d just the header."""

    pending_notes: list[str] = []

    def __init__(self, key: str, label: str):
        self.key = key
        self.label = label
        history = load_durations().get(key)
        self.estimate = sum(history) / len(history) if history else DEFAULT_DURATIONS.get(key, 60)
        self.live = not DEBUG and sys.stdout.isatty()
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None

    def _line(self, elapsed: float) -> str:
        fraction = min(elapsed / self.estimate, 0.99) if self.estimate > 0 else 0.99
        filled = int(fraction * BAR_WIDTH)
        bar = paint("\u2588" * filled, BAR) + "\u2591" * (BAR_WIDTH - filled)
        left = self.estimate - elapsed
        eta = f"~{fmt_time(left)} left" if left > 0 else "almost done"
        stats = f"{int(fraction * 100):3d}%  {fmt_time(elapsed)} elapsed  {eta}"
        line = f"{self.label:<26} [{bar}] {stats}"
        return clear_to(line, 26 + 2 + BAR_WIDTH + 2 + len(stats))

    def _render(self) -> None:
        while not self._stop.wait(0.5):
            sys.stdout.write("\r" + self._line(time.monotonic() - self.start))
            sys.stdout.flush()

    def __enter__(self) -> "Stage":
        self.start = time.monotonic()
        Stage.pending_notes = []
        if DEBUG:
            return self
        log(f"\n==> {self.label}")
        if self.live:
            sys.stdout.write(self._line(0))
            sys.stdout.flush()
            self._thread = threading.Thread(target=self._render, daemon=True)
            self._thread.start()
        else:
            print(f"... {self.label}", flush=True)
        return self

    def __exit__(self, exc_type, exc, tb) -> bool:
        elapsed = time.monotonic() - self.start
        if self._thread:
            self._stop.set()
            self._thread.join()
        if exc_type is None:
            save_duration(self.key, elapsed)
        if DEBUG:
            return False
        mark = paint("\u2713", GREEN) if exc_type is None else paint("\u2717", RED)
        status = fmt_time(elapsed) if exc_type is None else f"failed after {fmt_time(elapsed)}"
        line = f"{mark} {self.label:<24} {status}"
        if self.live:
            sys.stdout.write("\r" + clear_to(line, 2 + 24 + 1 + len(status)) + "\n")
        else:
            print(line)
        for message in Stage.pending_notes:
            print(f"    {message}")
        sys.stdout.flush()
        return False


def print_log_tail() -> None:
    try:
        lines = LOG_PATH.read_text(encoding="utf-8", errors="replace").splitlines()
    except OSError:
        return
    print(f"\n--- last {FAILURE_TAIL_LINES} lines of {LOG_PATH} ---", file=sys.stderr)
    for line in lines[-FAILURE_TAIL_LINES:]:
        print(line, file=sys.stderr)
    print(f"--- full log: {LOG_PATH} (or rerun with -d) ---", file=sys.stderr)


def find_executable(name: str) -> str:
    # On Windows npx is npx.cmd; shutil.which resolves that via PATHEXT, while
    # subprocess.run(["npx", ...]) without shell=True would not.
    path = shutil.which(name)
    if not path:
        raise BuildError(f"'{name}' not found on PATH")
    return path


def npx(*args: str) -> list[str]:
    # --yes: install a missing package (e.g. a new eas-cli@latest) without asking
    # "Ok to proceed?" -- in quiet mode that prompt goes to the log and the run hangs.
    return [find_executable("npx"), "--yes", *args]


def android_env() -> dict[str, str]:
    env = os.environ.copy()
    if not env.get("ANDROID_HOME") and DEFAULT_ANDROID_HOME.is_dir():
        env["ANDROID_HOME"] = str(DEFAULT_ANDROID_HOME)
    if not env.get("ANDROID_HOME"):
        raise BuildError("ANDROID_HOME is not set and no Android SDK was found at " + str(DEFAULT_ANDROID_HOME))
    if not env.get("JAVA_HOME") and DEFAULT_JAVA_HOME:
        env["JAVA_HOME"] = str(DEFAULT_JAVA_HOME)
    if not env.get("JAVA_HOME"):
        raise BuildError("JAVA_HOME is not set and no JDK 17 was found in ~/.jdks")
    if " " in env["ANDROID_HOME"]:
        raise BuildError(f"ANDROID_HOME contains a space ({env['ANDROID_HOME']}); the NDK linker fails on such paths")
    # Sentry uploads source maps during release builds, which needs SENTRY_AUTH_TOKEN
    # (kept out of git, e.g. in the shell environment). Without one, skip the upload
    # rather than fail the build; crash reports then show minified stack traces.
    if not env.get("SENTRY_AUTH_TOKEN"):
        env["SENTRY_DISABLE_AUTO_UPLOAD"] = "true"
    return env


def adb_path(env: dict[str, str]) -> str:
    adb = Path(env["ANDROID_HOME"]) / "platform-tools" / ("adb.exe" if IS_WINDOWS else "adb")
    return str(adb) if adb.is_file() else find_executable("adb")


def require_env_file() -> None:
    # EXPO_PUBLIC_* values are inlined at bundle time; without them the app throws
    # on launch (src/api/client.ts), so fail here rather than ship a broken build.
    if not (ROOT / ".env").is_file():
        raise BuildError(".env is missing -- copy .env.example and fill in the Supabase values")


def prepare_android(env: dict[str, str]) -> Path:
    """Stops the Gradle daemon and regenerates android/; returns the gradlew path."""

    gradlew = ANDROID_DIR / ("gradlew.bat" if IS_WINDOWS else "gradlew")

    # The Gradle daemon outlives each build (idle for up to 3h) and keeps files
    # under android/ open; on Windows that makes prebuild's regenerate fail with
    # "EBUSY: resource busy or locked, rmdir android". Stop it first.
    if gradlew.is_file():
        run([str(gradlew), "--stop"], cwd=ANDROID_DIR, env=env)

    # Re-run every time so app.json / config plugin changes reach android/. Cheap
    # when nothing changed, and android/ is generated (gitignored) anyway.
    #
    # Retried because `gradlew --stop` returns before the daemon process has fully
    # exited and released its file handles, so the first attempt can still hit EBUSY.
    attempts = 4
    for attempt in range(1, attempts + 1):
        try:
            run(npx("expo", "prebuild", "-p", "android", "--no-install"), env=env)
            break
        except BuildError as error:
            if attempt == attempts:
                raise BuildError(
                    f"{error}\nIf it says EBUSY: some process still has android/ open -- a terminal "
                    "whose current directory is inside android/, or an editor/explorer window on it. "
                    "Close or cd out of it and retry."
                ) from error
            if DEBUG:
                print(f"prebuild failed (attempt {attempt}/{attempts}); retrying in 5s...", flush=True)
            else:
                log(f"prebuild failed (attempt {attempt}/{attempts}); retrying in 5s...")
            time.sleep(5)
    return gradlew


def clock_version_code() -> int:
    # Play needs a higher version code for every upload: minutes since 1970 always
    # goes up and stays far below Play's limit (2,100,000,000).
    return int(time.time() // 60)


def build_apk() -> None:
    step("Building release APK")
    require_env_file()
    env = android_env()
    env["NODE_ENV"] = "production"
    # Same clock-based version code as bundles: a phone that has a Play build installed
    # refuses an APK with a lower one (INSTALL_FAILED_VERSION_DOWNGRADE).
    env["ANDROID_VERSION_CODE"] = str(clock_version_code())
    gradlew = prepare_android(env)
    run([str(gradlew), "assembleRelease", "--console=plain"], cwd=ANDROID_DIR, env=env)

    if not APK_PATH.is_file():
        raise BuildError(f"Gradle reported success but no APK at {APK_PATH}")
    note(f"APK: {APK_PATH} ({APK_PATH.stat().st_size / 1_000_000:.1f} MB)")
    copy_build(APK_PATH, "apk")


def build_bundle(check_manifest: bool = True) -> None:
    step("Building release app bundle")
    # Play rejects bundles signed with the debug key, so don't build one without the
    # upload key.
    if not UPLOAD_PROPERTIES.is_file():
        raise BuildError(
            f"no upload key at {UPLOAD_PROPERTIES} -- Google Play rejects debug-signed bundles. "
            "See plugins/withReleaseSigning.js for the file's format."
        )
    require_env_file()
    env = android_env()
    env["NODE_ENV"] = "production"
    version_code = clock_version_code()
    env["ANDROID_VERSION_CODE"] = str(version_code)
    gradlew = prepare_android(env)
    run([str(gradlew), "bundleRelease", "--console=plain"], cwd=ANDROID_DIR, env=env)

    if not AAB_PATH.is_file():
        raise BuildError(f"Gradle reported success but no bundle at {AAB_PATH}")
    # Check who actually signed it: a debug-signed bundle is rejected by Play, and a
    # signing misconfiguration would otherwise only show up there.
    keytool = Path(env["JAVA_HOME"]) / "bin" / ("keytool.exe" if IS_WINDOWS else "keytool")
    signer = subprocess.run(
        [str(keytool), "-printcert", "-jarfile", str(AAB_PATH)], capture_output=True, text=True, env=env
    ).stdout
    if "CN=Android Debug" in signer or "Owner:" not in signer:
        raise BuildError(f"the bundle at {AAB_PATH} is signed with the debug key, not the upload key -- don't upload it")
    if check_manifest:
        # The permissions only exist once Gradle has merged the libraries' manifests.
        manifest = next((m for m in MERGED_MANIFESTS if m.is_file()), None)
        if not manifest:
            raise BuildError("no merged release manifest found to check permissions against store-declarations.json")
        check_declarations(manifest)
    note(f"Bundle: {AAB_PATH} ({AAB_PATH.stat().st_size / 1_000_000:.1f} MB), version code {version_code}")
    copy_build(AAB_PATH, "aab")


def share_bundle() -> None:
    step("Sharing bundle through internal app sharing")
    bundle = newest_copy("aab", "-b")
    note(f"Sharing {bundle.name}")
    cmd = [find_executable("node"), str(ROOT / "scripts" / "play_internal_share.mjs"), str(bundle)]
    log("$ " + " ".join(cmd))
    result = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace")
    log(result.stdout + result.stderr)
    if result.returncode != 0:
        raise BuildError((result.stderr or result.stdout).strip() or "upload failed")
    if DEBUG:
        print(result.stdout, end="", flush=True)
    lines = result.stdout.strip().splitlines()
    note(f"Install link (open it on the phone, signed in to Play as an internal app sharing tester): {lines[-1]}")


def install_apk() -> None:
    step("Installing APK on device")
    apk = newest_copy("apk", "-a")
    env = android_env()
    adb = adb_path(env)

    output = subprocess.run([adb, "devices"], capture_output=True, text=True, env=env).stdout
    devices = [line.split()[0] for line in output.splitlines()[1:] if line.strip().endswith("\tdevice")]
    unauthorized = [line.split()[0] for line in output.splitlines()[1:] if line.strip().endswith("unauthorized")]
    if unauthorized and not devices:
        raise BuildError("device is unauthorized -- accept the USB debugging prompt on the phone")
    if not devices:
        raise BuildError("no device connected -- plug in a phone with USB debugging enabled")
    if len(devices) > 1:
        raise BuildError(f"multiple devices connected ({', '.join(devices)}); set ANDROID_SERIAL to pick one")

    # Run directly rather than through run(), to read why an install failed.
    result = subprocess.run([adb, "install", "-r", str(apk)], capture_output=True, text=True, env=env)
    output = (result.stdout or "") + (result.stderr or "")
    if DEBUG:
        print(output, end="", flush=True)
    else:
        log(output)
    if result.returncode != 0:
        if "INSTALL_FAILED_UPDATE_INCOMPATIBLE" in output or "signatures do not match" in output:
            raise BuildError(
                "the app on the phone was signed with a different key -- usually because it came from Google "
                "Play, which re-signs apps with Google's app signing key (or it's an old debug build). A local "
                f"APK can't update it: uninstall once -- adb uninstall {APP_ID}, or from the phone; you'll need "
                "to sign in again -- and rerun -i."
            )
        if "INSTALL_FAILED_VERSION_DOWNGRADE" in output:
            raise BuildError(
                "the app on the phone has a newer version code than this APK (e.g. a Play build installed "
                f"since). Rebuild with -a, or uninstall it once -- adb uninstall {APP_ID} -- and rerun -i."
            )
        raise BuildError(f"adb install failed: {output.strip()[-300:]}")
    run([adb, "shell", "monkey", "-p", APP_ID, "-c", "android.intent.category.LAUNCHER", "1"], env=env)
    note(f"Installed {apk.name}")


def build_copies(extension: str) -> list[Path]:
    """Our copies of one kind in the cloud folder, newest first. Sorted by modification
    time (copy2 keeps the build time), not by name -- a name sort would put version
    1.10.0 before 1.9.0."""
    # turkic-circles-*: copies from before the app was renamed, cleared out the same way.
    copies = [*APK_COPY_DIR.glob(f"halka-*.{extension}"), *APK_COPY_DIR.glob(f"turkic-circles-*.{extension}")]
    return sorted(copies, key=lambda p: p.stat().st_mtime, reverse=True)


def newest_copy(extension: str, build_flag: str) -> Path:
    copies = build_copies(extension)
    if not copies:
        raise BuildError(f"no {extension.upper()} in {APK_COPY_DIR} -- build one with {build_flag}")
    return copies[0]


def copy_build(source: Path, extension: str) -> None:
    # Version + the file's own build time, so each build gets its own file and an
    # older copy is never overwritten (copying the same build twice reuses the name).
    version = json.loads((ROOT / "app.json").read_text(encoding="utf-8"))["expo"]["version"]
    built_at = time.strftime("%Y%m%d-%H%M", time.localtime(source.stat().st_mtime))
    target = APK_COPY_DIR / f"halka-{version}-{built_at}.{extension}"
    APK_COPY_DIR.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, target)
    note(f"Copied to {target}")

    # Each build is ~70-120 MB and the folder syncs to the cloud, so keep only the
    # newest few of each kind. Only our own halka-*.<extension> files are
    # ever deleted.
    for old in build_copies(extension)[APK_COPIES_TO_KEEP:]:
        old.unlink()
        note(f"Removed old copy {old.name}")


def build_ios() -> None:
    step("Starting iPhone build on EAS")
    require_env_file()
    # --no-wait: EAS builds in the cloud, so this returns once the project is uploaded
    # and the build queued; --auto-submit sends it to TestFlight when it finishes. The
    # build number goes up on EAS's side (appVersionSource: remote in eas.json).
    env = os.environ.copy()
    env["EAS_BUILD_NO_EXPO_GO_WARNING"] = "true"
    cmd = npx("eas-cli@latest", "build", "-p", "ios", "--profile", "production", "--auto-submit",
              "--non-interactive", "--no-wait")
    log("$ " + " ".join(cmd))
    # Run directly rather than through run(), to read the build's link and number.
    result = subprocess.run(cmd, cwd=ROOT, env=env, capture_output=True, text=True, encoding="utf-8",
                            errors="replace")
    output = result.stdout + result.stderr
    if DEBUG:
        print(output, end="", flush=True)
    else:
        log(output)
    if result.returncode != 0:
        raise BuildError(f"eas build failed with exit code {result.returncode}")
    for line in output.splitlines():
        if "Incremented buildNumber" in line:
            note(line.strip("✔ ").strip())
        elif line.startswith("See logs:"):
            note("Build: " + line.removeprefix("See logs:").strip())
    note("Goes to TestFlight when it's done (usually 30-45 minutes)")


def check_anon_access() -> None:
    step("Checking anonymous database access")
    # Same interpreter as this script, so it works however `python` resolves.
    run([sys.executable, str(ROOT / "scripts" / "check_anon_access.py")])


def check_declarations(manifest: Path | None = None) -> None:
    step("Checking store declarations" + (" (bundle permissions)" if manifest else ""))
    run([sys.executable, str(ROOT / "scripts" / "check_declarations.py"), *(["--manifest", str(manifest)] if manifest else [])])


def move_web_assets_out_of_node_modules(dist: Path) -> None:
    # The export puts fonts and icons from packages under dist/assets/node_modules/, and
    # `wrangler pages deploy` skips any folder named node_modules -- the font requests
    # then get index.html back and the app never gets past its splash background.
    # Rename the folder and rewrite the paths the bundles load them by.
    source = dist / "assets" / "node_modules"
    if not source.is_dir():
        return
    source.rename(dist / "assets" / "vendor")
    for path in dist.rglob("*"):
        if path.suffix in {".js", ".css", ".html", ".json"}:
            text = path.read_text(encoding="utf-8")
            if "/assets/node_modules/" in text:
                path.write_text(text.replace("/assets/node_modules/", "/assets/vendor/"),
                                encoding="utf-8", newline="\n")


def publish_web() -> None:
    step("Exporting and deploying web build")
    require_env_file()
    run(npx("expo", "export", "-p", "web"))
    move_web_assets_out_of_node_modules(ROOT / "dist")
    # A single-page app: with no 404.html in dist, Pages serves index.html for every
    # path (/privacy, /delete-account, ...) and the router takes it from there.
    run(npx("wrangler@4", "pages", "deploy", "dist", "--project-name", "halka", "--branch", "main",
            "--commit-dirty=true"))
    run(npx("eas-cli@latest", "deploy", "--prod", "--non-interactive"))


def main() -> int:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter, add_help=False
    )
    # -help registered explicitly: argparse would otherwise read it as -h plus the
    # bundled flags "elp" and fail.
    parser.add_argument("-h", "-help", "--help", action="help", help="show this help message and exit")
    parser.add_argument("-w", "--web", action="store_true", help="build and publish to web")
    parser.add_argument("-a", "--apk", action="store_true", help="build a release APK")
    parser.add_argument("-b", "--bundle", action="store_true", help="build a release app bundle (.aab) for Google Play")
    parser.add_argument(
        "-s", "--share", action="store_true", help="share the bundle through Play's internal app sharing"
    )
    parser.add_argument("-i", "--install", action="store_true", help=f"install the newest APK in {APK_COPY_DIR}")
    parser.add_argument(
        "-p", "--iphone", action="store_true", help="start an iPhone build on EAS and submit it to TestFlight"
    )
    parser.add_argument("-d", "--debug", action="store_true", help="stream every command's full output")
    parser.add_argument(
        "--skip-anon-check", action="store_true", help="don't check the database for anonymous access first"
    )
    parser.add_argument(
        "--skip-declarations-check",
        action="store_true",
        help="don't check the app against store-declarations.json",
    )
    args = parser.parse_args()

    global DEBUG, LOG_PATH
    DEBUG = args.debug
    if args.iphone and not (args.web or args.apk or args.bundle or args.share or args.install):
        LOG_PATH = IOS_LOG_PATH
    if not DEBUG:
        STATE_DIR.mkdir(exist_ok=True)
        LOG_PATH.write_text("", encoding="utf-8")
    # Box-drawing characters and checkmarks on a Windows console that isn't UTF-8.
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    # Windows' classic console only honours the color codes once virtual-terminal
    # processing is on; an empty os.system call switches it on for this process.
    if IS_WINDOWS and use_color():
        os.system("")

    if not (args.web or args.apk or args.bundle or args.share or args.install or args.iphone):
        parser.print_help()
        return 2

    # The install runs right after the APK when this run builds one. A failed install
    # only stops the run when nothing else is left to do; otherwise it's a warning.
    install_warning: str | None = None

    def install(more_to_do: bool) -> None:
        nonlocal install_warning
        try:
            with Stage("install", "Installing on device"):
                install_apk()
        except BuildError as error:
            if not more_to_do:
                raise
            install_warning = str(error)
            print(paint(f"warning: install failed, carrying on -- {error}", YELLOW), file=sys.stderr, flush=True)

    total_start = time.monotonic()
    try:
        builds = args.web or args.apk or args.bundle or args.iphone
        if builds and not args.skip_anon_check:
            with Stage("anon-check", "Checking database access"):
                check_anon_access()
        if builds and not args.skip_declarations_check:
            with Stage("declarations", "Checking store declarations"):
                check_declarations()
        if args.iphone:
            with Stage("ios", "Starting iPhone build"):
                build_ios()
        if args.web:
            with Stage("web", "Deploying web build"):
                publish_web()
        if args.apk:
            with Stage("apk", "Building release APK"):
                build_apk()
            if args.install:
                install(more_to_do=args.bundle or args.share)
        if args.bundle:
            with Stage("bundle", "Building release app bundle"):
                build_bundle(check_manifest=not args.skip_declarations_check)
        if args.share:
            with Stage("share", "Sharing bundle"):
                share_bundle()
        if args.install and not args.apk:
            install(more_to_do=False)
    except BuildError as error:
        print(f"\nerror: {error}", file=sys.stderr)
        if not DEBUG:
            print_log_tail()
        return 1
    except KeyboardInterrupt:
        return 130

    if DEBUG:
        step("Done")
    else:
        print(f"Done in {fmt_time(time.monotonic() - total_start)}")
    if install_warning:
        print(paint(f"warning: the APK wasn't installed -- {install_warning}", YELLOW), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
