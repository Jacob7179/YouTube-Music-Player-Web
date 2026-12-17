const fs = require("fs");
const path = require("path");



const pluginJavaDir = path.join(
  __dirname,
  "..",
  "node_modules",
  "@capgo",
  "capacitor-media-session",
  "android",
  "src",
  "main",
  "java",
  "com",
  "capgo",
  "mediasession"
);

const serviceJavaFile = path.join(pluginJavaDir, "MediaSessionService.java");
const callbackJavaFile = path.join(pluginJavaDir, "MediaSessionCallback.java");

if (!fs.existsSync(serviceJavaFile) || !fs.existsSync(callbackJavaFile)) {
  console.warn("Media Session Android source was not found; skipping patch.");
  process.exit(0);
}

// Android 12 and earlier use notification PendingIntents for media controls.
// buildMediaButtonPendingIntent expects a single action, not a bitmask.
// Keep the combined flags in playbackStateActions (hardware/system controls).
function patchNotificationPlayPause(file) {
  const original = fs.readFileSync(file, "utf8");
  const updated = original.replace(
    /(MediaButtonReceiver\.buildMediaButtonPendingIntent\(\s*this\s*,\s*)PlaybackStateCompat\.ACTION_PLAY_PAUSE\s*\|\s*PlaybackStateCompat\.ACTION_(PLAY|PAUSE)(\s*\))/g,
    "$1PlaybackStateCompat.ACTION_$2$3"
  );
  if (updated !== original) {
    fs.writeFileSync(file, updated);
    console.log("Media Session: fixed explicit Play/Pause notification intents.");
  } else if (["PLAY", "PAUSE"].every(action => new RegExp(
    "MediaButtonReceiver\\.buildMediaButtonPendingIntent\\(\\s*this\\s*,\\s*PlaybackStateCompat\\.ACTION_" + action + "\\s*\\)"
  ).test(original))) {
    console.log("Media Session: explicit Play/Pause notification intents already present.");
  } else {
    console.warn("Media Session: notification source differs; verify Play/Pause intents manually.");
  }
}
patchNotificationPlayPause(serviceJavaFile);

// Patch headset gestures independently of the legacy wake-lock changes.
function patchModernHeadset() {
  let service = fs.readFileSync(serviceJavaFile, "utf8");
  let callback = fs.readFileSync(callbackJavaFile, "utf8");
  const marker = "YTMP_HEADSET_TRIPLE_TAP_V1";
  if (callback.includes(marker)) {
    if (!service.includes("new MediaSessionCallback(plugin, mediaSession)")) {
      throw new Error("Headset callback registration missing; reinstall MediaSession plugin.");
    }
    console.log("Media Session: triple-tap patch already applied.");
    return;
  }
  const registration = /new MediaSessionCallback\(\s*plugin\s*\)/;
  const constructor = /MediaSessionCallback\(MediaSessionPlugin plugin\)\s*\{\s*this\.plugin\s*=\s*plugin;\s*\}/;
  if (!registration.test(service) || !constructor.test(callback) ||
      callback.includes("onMediaButtonEvent(") ||
      !callback.includes("extends MediaSessionCompat.Callback") ||
      !["onPlay", "onPause", "onSkipToPrevious", "onSkipToNext"].every(n => callback.includes("void " + n + "("))) {
    throw new Error("Unsupported MediaSession source for triple-tap patch; inspect installed plugin before building.");
  }
  service = service.replace(registration, "new MediaSessionCallback(plugin, mediaSession)");
  callback = callback.replace(constructor, `// YTMP_HEADSET_TRIPLE_TAP_V1
    private final MediaSessionCompat headsetSession;
    private final android.os.Handler headsetHandler = new android.os.Handler(android.os.Looper.getMainLooper());
    private static final long HEADSET_TAP_WINDOW_MS = 500L;
    private int headsetTaps = 0;
    private final Runnable resolveHeadsetTaps = this::dispatchHeadsetTaps;

    private void dispatchHeadsetTaps() {
        int taps = headsetTaps;
        headsetTaps = 0;
        if (taps == 0 || !headsetSession.isActive()) return;
        if (taps == 1) {
            android.support.v4.media.session.PlaybackStateCompat state = headsetSession.getController().getPlaybackState();
            int value = state == null ? 0 : state.getState();
            if (value == android.support.v4.media.session.PlaybackStateCompat.STATE_PLAYING ||
                value == android.support.v4.media.session.PlaybackStateCompat.STATE_BUFFERING) {
                onPause();
            } else {
                onPlay();
            }
        } else if (taps == 2) {
            onSkipToNext();
        } else if (taps == 3) {
            onSkipToPrevious();
        }
    }

    MediaSessionCallback(MediaSessionPlugin plugin, MediaSessionCompat session) {
        this.plugin = plugin;
        this.headsetSession = session;
    }

    @Override
    public boolean onMediaButtonEvent(android.content.Intent intent) {
        if (intent == null || !android.content.Intent.ACTION_MEDIA_BUTTON.equals(intent.getAction())) {
            return super.onMediaButtonEvent(intent);
        }
        android.view.KeyEvent event = intent.getParcelableExtra(android.content.Intent.EXTRA_KEY_EVENT);
        if (event == null) return super.onMediaButtonEvent(intent);
        int code = event.getKeyCode();
        if (code != android.view.KeyEvent.KEYCODE_HEADSETHOOK &&
            code != android.view.KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE) {
            return super.onMediaButtonEvent(intent);
        }
        if (event.getAction() != android.view.KeyEvent.ACTION_DOWN || event.getRepeatCount() != 0) return true;
        headsetHandler.removeCallbacks(resolveHeadsetTaps);
        headsetTaps++;
        if (headsetTaps == 3) {
            resolveHeadsetTaps.run();
        } else {
            headsetHandler.postDelayed(resolveHeadsetTaps, HEADSET_TAP_WINDOW_MS);
        }
        return true;
    }`);
  fs.writeFileSync(serviceJavaFile, service, "utf8");
  fs.writeFileSync(callbackJavaFile, callback, "utf8");
  console.log("Media Session: restored wired headset 1/2/3-tap controls.");
}

const pluginPackage = path.join(__dirname, "..", "node_modules", "@capgo", "capacitor-media-session", "package.json");
if (fs.existsSync(pluginPackage)) {
  const version = JSON.parse(fs.readFileSync(pluginPackage, "utf8")).version;
  if (!version.startsWith("7.")) {
    patchModernHeadset();
    process.exit(0);
  }
}


let source = fs.readFileSync(serviceJavaFile, "utf8");
let changed = false;

function replaceOnce(from, to, label) {
  if (source.includes(to)) {
    return;
  }
  if (!source.includes(from)) {
    throw new Error(`Unable to apply ${label}; expected source text was not found.`);
  }
  source = source.replace(from, to);
  changed = true;
}

// Fix incorrect Play/Pause masks in version 7.3.0. The plugin callback
// implements onPlay() and onPause(), not onPlayPause(), so every combined
// action must be reduced to its specific action.
for (const [from, to] of [
  [
    "PlaybackStateCompat.ACTION_PLAY_PAUSE | PlaybackStateCompat.ACTION_PLAY",
    "PlaybackStateCompat.ACTION_PLAY"
  ],
  [
    "PlaybackStateCompat.ACTION_PLAY_PAUSE | PlaybackStateCompat.ACTION_PAUSE",
    "PlaybackStateCompat.ACTION_PAUSE"
  ]
]) {
  if (source.includes(from)) {
    source = source.split(from).join(to);
    changed = true;
  }
}

// Pass the service playback state to the callback so one wired-headset click
// can reliably choose Play or Pause while two/three clicks select tracks.
replaceOnce(
  "mediaSession.setCallback(new MediaSessionCallback(plugin));",
  "mediaSession.setCallback(new MediaSessionCallback(plugin, this));",
  "media-button callback initialization"
);
replaceOnce(
  `    public void setPlaybackState(int newPlaybackState) {`,
  `    boolean isPlaybackPlaying() {\n        return playbackState == PlaybackStateCompat.STATE_PLAYING;\n    }\n\n    public void setPlaybackState(int newPlaybackState) {`,
  "media-button playback-state helper"
);

// Keep the CPU available while a track is actively playing. The lock is
// released immediately when playback pauses, ends, stops, or the service dies.
replaceOnce(
  "import android.os.IBinder;",
  "import android.os.IBinder;\nimport android.os.PowerManager;",
  "PowerManager import"
);
replaceOnce(
  "    private float playbackSpeed = 1.0F;",
  "    private float playbackSpeed = 1.0F;\n    private PowerManager.WakeLock playbackWakeLock;",
  "wake-lock field"
);
replaceOnce(
  "        notificationStyle = new MediaStyle().setMediaSession(mediaSession.getSessionToken());",
  `        PowerManager powerManager = (PowerManager) getSystemService(POWER_SERVICE);\n        if (powerManager != null) {\n            playbackWakeLock = powerManager.newWakeLock(\n                PowerManager.PARTIAL_WAKE_LOCK,\n                getPackageName() + ":MediaPlayback"\n            );\n            playbackWakeLock.setReferenceCounted(false);\n        }\n\n        notificationStyle = new MediaStyle().setMediaSession(mediaSession.getSessionToken());`,
  "wake-lock initialization"
);
replaceOnce(
  `    public void destroy() {\n        stopForeground(true);\n        stopSelf();\n    }`,
  `    private void updatePlaybackWakeLock() {\n        if (playbackWakeLock == null) {\n            return;\n        }\n\n        if (playbackState == PlaybackStateCompat.STATE_PLAYING) {\n            if (!playbackWakeLock.isHeld()) {\n                playbackWakeLock.acquire();\n            }\n        } else if (playbackWakeLock.isHeld()) {\n            playbackWakeLock.release();\n        }\n    }\n\n    private void releasePlaybackWakeLock() {\n        if (playbackWakeLock != null && playbackWakeLock.isHeld()) {\n            playbackWakeLock.release();\n        }\n    }\n\n    public void destroy() {\n        releasePlaybackWakeLock();\n        stopForeground(true);\n        stopSelf();\n    }\n\n    @Override\n    public void onDestroy() {\n        releasePlaybackWakeLock();\n        if (mediaSession != null) {\n            mediaSession.release();\n        }\n        super.onDestroy();\n    }`,
  "wake-lock cleanup"
);
replaceOnce(
  `    public void setPlaybackState(int newPlaybackState) {\n        if (playbackState != newPlaybackState) {\n            playbackState = newPlaybackState;\n            playbackStateUpdate = true;\n            possibleActionsUpdate = true;\n        }\n    }`,
  `    public void setPlaybackState(int newPlaybackState) {\n        if (playbackState != newPlaybackState) {\n            playbackState = newPlaybackState;\n            playbackStateUpdate = true;\n            possibleActionsUpdate = true;\n        }\n        updatePlaybackWakeLock();\n    }`,
  "wake-lock state update"
);


// Make Android's system media panel expose a real seekable timeline.
// The explicit update timestamp lets Android extrapolate the current position
// while playing without redrawing the notification every second.
replaceOnce(
  "import android.os.PowerManager;",
  "import android.os.PowerManager;\nimport android.os.SystemClock;",
  "SystemClock import"
);
replaceOnce(
  ".setState(PlaybackStateCompat.STATE_PAUSED, position, playbackSpeed);",
  ".setState(PlaybackStateCompat.STATE_PAUSED, position, playbackSpeed, SystemClock.elapsedRealtime());",
  "initial playback position timestamp"
);
replaceOnce(
  "playbackStateBuilder.setState(playbackState, position, playbackSpeed);",
  "playbackStateBuilder.setState(playbackState, position, playbackSpeed, SystemClock.elapsedRealtime());",
  "playback position timestamp"
);

// Keep playlist position and app name visible, but do not print playback time
// or force a notification refresh for every position update.
const compactNotificationLine =
  `            notificationBuilder.setContentTitle(title).setContentText(artist + " • " + album).setSubText(null).setLargeIcon(artwork);`;

// Migrate a node_modules folder that was patched by the previous version.
const legacyPositionRefresh =
  `    public void setPosition(long newPosition) {\n        if (position != newPosition) {\n            position = newPosition;\n            playbackStateUpdate = true;\n            notificationUpdate = true;\n        }\n    }`;
const positionStateOnly =
  `    public void setPosition(long newPosition) {\n        if (position != newPosition) {\n            position = newPosition;\n            playbackStateUpdate = true;\n        }\n    }`;
if (source.includes(legacyPositionRefresh)) {
  source = source.replace(legacyPositionRefresh, positionStateOnly);
  changed = true;
}

const legacyPlaybackTimeFormatter =
  `    private String formatPlaybackTime(long milliseconds) {\n        long totalSeconds = Math.max(0L, milliseconds / 1000L);\n        long hours = totalSeconds / 3600L;\n        long minutes = (totalSeconds % 3600L) / 60L;\n        long seconds = totalSeconds % 60L;\n\n        if (hours > 0L) {\n            return String.format(java.util.Locale.US, "%d:%02d:%02d", hours, minutes, seconds);\n        }\n        return String.format(java.util.Locale.US, "%d:%02d", minutes, seconds);\n    }\n\n`;
if (source.includes(legacyPlaybackTimeFormatter)) {
  source = source.replace(legacyPlaybackTimeFormatter, "");
  changed = true;
}

const legacyVisibleProgressBlock =
  `            if (duration > 0L) {\n                int durationSeconds = (int) Math.min(duration / 1000L, Integer.MAX_VALUE);\n                int positionSeconds = (int) Math.min(\n                    Math.max(position / 1000L, 0L),\n                    durationSeconds\n                );\n                long remaining = Math.max(0L, duration - position);\n                notificationBuilder.setProgress(durationSeconds, positionSeconds, false);\n                notificationBuilder.setContentText(\n                    artist + " • "\n                        + formatPlaybackTime(position) + " / -" + formatPlaybackTime(remaining)\n                        + " • " + album\n                );\n            } else {\n                notificationBuilder.setProgress(0, 0, false);\n                notificationBuilder.setContentText(artist + " • " + album);\n            }\n            notificationBuilder.setContentTitle(title).setSubText(null).setLargeIcon(artwork);`;
if (source.includes(legacyVisibleProgressBlock)) {
  source = source.replace(legacyVisibleProgressBlock, compactNotificationLine);
  changed = true;
}

replaceOnce(
  `            notificationBuilder.setContentTitle(title).setContentText(artist + " - " + album).setLargeIcon(artwork);`,
  compactNotificationLine,
  "compact notification metadata"
);

if (changed) {
  fs.writeFileSync(serviceJavaFile, source, "utf8");
}

// MediaSessionCompat only has built-in single/double-tap behavior for a
// headset hook. This callback adds explicit triple-click support:
//   1 click  = Play/Pause
//   2 clicks = Next track
//   3 clicks = Previous track
const callbackSource = `package com.capgo.mediasession;

import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.support.v4.media.session.MediaSessionCompat;
import android.view.KeyEvent;
import com.getcapacitor.JSObject;

public class MediaSessionCallback extends MediaSessionCompat.Callback {

    // A slightly wider interval than Android's double-tap timeout makes
    // three presses from physical wired-earphone buttons easier to detect.
    private static final long WIRED_HEADSET_MULTI_CLICK_TIMEOUT_MS = 450L;

    private final MediaSessionPlugin plugin;
    private final MediaSessionService service;
    private final Handler mediaButtonHandler = new Handler(Looper.getMainLooper());
    private int wiredHeadsetClickCount = 0;

    private final Runnable resolveWiredHeadsetClicks = new Runnable() {
        @Override
        public void run() {
            int clickCount = wiredHeadsetClickCount;
            wiredHeadsetClickCount = 0;

            if (clickCount == 1) {
                plugin.actionCallback(service.isPlaybackPlaying() ? "pause" : "play");
            } else if (clickCount == 2) {
                plugin.actionCallback("nexttrack");
            }
        }
    };

    MediaSessionCallback(MediaSessionPlugin plugin, MediaSessionService service) {
        this.plugin = plugin;
        this.service = service;
    }

    @Override
    public boolean onMediaButtonEvent(Intent mediaButtonIntent) {
        if (mediaButtonIntent == null || !Intent.ACTION_MEDIA_BUTTON.equals(mediaButtonIntent.getAction())) {
            return super.onMediaButtonEvent(mediaButtonIntent);
        }

        KeyEvent keyEvent = mediaButtonIntent.getParcelableExtra(Intent.EXTRA_KEY_EVENT);
        if (keyEvent == null) {
            return super.onMediaButtonEvent(mediaButtonIntent);
        }

        int keyCode = keyEvent.getKeyCode();
        boolean isWiredHeadsetButton =
            keyCode == KeyEvent.KEYCODE_HEADSETHOOK ||
            keyCode == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE;

        if (!isWiredHeadsetButton) {
            return super.onMediaButtonEvent(mediaButtonIntent);
        }

        // Consume ACTION_UP so it is not counted as another click.
        if (keyEvent.getAction() == KeyEvent.ACTION_UP) {
            return true;
        }

        // Ignore auto-repeat events caused by holding the button down.
        if (keyEvent.getAction() != KeyEvent.ACTION_DOWN || keyEvent.getRepeatCount() > 0) {
            return true;
        }

        mediaButtonHandler.removeCallbacks(resolveWiredHeadsetClicks);
        wiredHeadsetClickCount++;

        if (wiredHeadsetClickCount >= 3) {
            wiredHeadsetClickCount = 0;
            plugin.actionCallback("previoustrack");
        } else {
            mediaButtonHandler.postDelayed(
                resolveWiredHeadsetClicks,
                WIRED_HEADSET_MULTI_CLICK_TIMEOUT_MS
            );
        }

        return true;
    }

    @Override
    public void onPlay() {
        plugin.actionCallback("play");
    }

    @Override
    public void onPause() {
        plugin.actionCallback("pause");
    }

    @Override
    public void onSeekTo(long pos) {
        JSObject data = new JSObject();
        data.put("seekTime", (double) pos / 1000.0);
        plugin.actionCallback("seekto", data);
    }

    @Override
    public void onRewind() {
        plugin.actionCallback("seekbackward");
    }

    @Override
    public void onFastForward() {
        plugin.actionCallback("seekforward");
    }

    @Override
    public void onSkipToPrevious() {
        plugin.actionCallback("previoustrack");
    }

    @Override
    public void onSkipToNext() {
        plugin.actionCallback("nexttrack");
    }

    @Override
    public void onStop() {
        plugin.actionCallback("stop");
    }
}
`;

const existingCallbackSource = fs.readFileSync(callbackJavaFile, "utf8");
let callbackChanged = false;
if (!existingCallbackSource.includes("WIRED_HEADSET_MULTI_CLICK_TIMEOUT_MS")) {
  if (!existingCallbackSource.includes("public class MediaSessionCallback extends MediaSessionCompat.Callback")) {
    throw new Error("Unable to patch MediaSessionCallback.java; unsupported plugin source.");
  }
  fs.writeFileSync(callbackJavaFile, callbackSource, "utf8");
  callbackChanged = true;
}

if (changed || callbackChanged) {
  console.log(
    "Patched Android Media Session for background playback and wired-headset 1/2/3-click controls."
  );
} else {
  console.log("Android Media Session patches are already applied.");
}
