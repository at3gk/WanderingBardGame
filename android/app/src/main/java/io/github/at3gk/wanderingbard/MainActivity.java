package io.github.at3gk.wanderingbard;

import android.content.ActivityNotFoundException;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.DocumentsContract;
import android.provider.Settings;
import android.util.Base64;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.FileProvider;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.Files;

/**
 * The web view, plus eight things a web page cannot do on Android: hear the
 * back button, know that sound should stop (headphones pulled out, a call
 * answered over the game), save at once, tick under the thumb, learn
 * how big the phone's owner likes their words, hear at once that they want less
 * motion, hand over a file, and take turns with other apps' sound. The first two only call the game,
 * which decides (`bard.back`, `bard.hush` in src/main.ts); the others are
 * explained in src/core/appShelf.ts, touchTick.ts,
 * phoneFiles.ts, calm.ts, soundTurn.ts and src/ui/textScale.ts. No permissions are needed.
 */
public class MainActivity extends BridgeActivity {

    private final BroadcastReceiver noisy = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            hush();
        }
    };
    private AudioManager.OnModeChangedListener calls;

    /** `window.BardShelf` in the game. Called off the main thread. */
    private static class Shelf {

        private final SharedPreferences prefs;

        Shelf(Context context) {
            prefs = context.getSharedPreferences("bard-shelf", Context.MODE_PRIVATE);
        }

        @JavascriptInterface
        public String load() {
            return prefs.getString("saves", null);
        }

        @JavascriptInterface
        public void save(String text) {
            prefs.edit().putString("saves", text).apply();
        }
    }

    /** `window.BardTouch` in the game. Called off the main thread. */
    private static class Touch {

        private final View view;

        Touch(View view) {
            this.view = view;
        }

        /** Does nothing when touch feedback is off in the phone's settings. */
        @JavascriptInterface
        public void tick() {
            view.post(() -> view.performHapticFeedback(HapticFeedbackConstants.CONTEXT_CLICK));
        }
    }

    /** `window.BardText` in the game (src/ui/textScale.ts): the phone's font size. */
    private static class Text {

        private final float size;

        Text(float size) {
            this.size = size;
        }

        @JavascriptInterface
        public float scale() {
            return size;
        }
    }

    /**
     * `window.BardMotion` in the game (src/core/calm.ts): "Remove animations", as it is
     * now. The web view reads the same setting, but only once, as the app starts.
     */
    private static class Motion {

        private final Context context;

        Motion(Context context) {
            this.context = context;
        }

        @JavascriptInterface
        public boolean less() {
            return Settings.Global.getFloat(context.getContentResolver(), Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f;
        }
    }

    /**
     * `window.BardSound` in the game (src/core/soundTurn.ts): one app is heard at a time. Asking
     * stops a podcast; when another app or a ringing phone asks, the game goes quiet until it is
     * touched. For a short sound over it (a message, a direction) Android turns the game down itself.
     */
    private class Turn {

        private final AudioManager audio = getSystemService(AudioManager.class);
        private final AudioFocusRequest ours = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
            .setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_GAME)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build())
            .setOnAudioFocusChangeListener(change -> {
                if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) hush();
            }, new Handler(Looper.getMainLooper()))
            .build();

        @JavascriptInterface
        public void take(boolean on) {
            runOnUiThread(() -> {
                if (!on) {
                    giveBack();
                } else if (
                    audio.requestAudioFocus(ours) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED &&
                    audio.getMode() != AudioManager.MODE_NORMAL
                ) {
                    hush(); // they are on the phone. Refused for any other reason, play on.
                }
            });
        }

        void giveBack() {
            audio.abandonAudioFocusRequest(ours);
        }
    }

    private Turn turn;

    /** `window.BardFiles` in the game (src/core/phoneFiles.ts). Called off the main thread. */
    private class Handover {

        /** Ask where to keep a copy of the walk. The answer goes to `bard.kept`. */
        @JavascriptInterface
        public void keep(String name, String base64) {
            try {
                // On disk, not in memory: Android may end the app while its save screen is up.
                Files.write(keptCopy().toPath(), Base64.decode(base64, Base64.DEFAULT));
            } catch (IOException | RuntimeException error) {
                kept(false);
                return;
            }
            runOnUiThread(() -> {
                try {
                    whereToKeep.launch(name);
                } catch (ActivityNotFoundException noSaveScreen) {
                    kept(false);
                }
            });
        }

        /** Open the share sheet. Only the app the player picks may read the file. */
        @JavascriptInterface
        public void send(String name, String type, String base64) {
            Intent send = new Intent(Intent.ACTION_SEND);
            try {
                File folder = new File(getCacheDir(), "shared");
                folder.mkdirs();
                File file = new File(folder, new File(name).getName());
                Files.write(file.toPath(), Base64.decode(base64, Base64.DEFAULT));
                Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", file);
                send.setType(type);
                send.putExtra(Intent.EXTRA_STREAM, uri);
                send.setClipData(ClipData.newRawUri(null, uri)); // the picture at the top of the sheet
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } catch (IOException | RuntimeException error) {
                return;
            }
            runOnUiThread(() -> startActivity(Intent.createChooser(send, null)));
        }
    }

    private final ActivityResultLauncher<String> whereToKeep = registerForActivityResult(
        new ActivityResultContracts.CreateDocument("application/json"),
        this::keepAt
    );

    private File keptCopy() {
        return new File(getCacheDir(), "keep.json");
    }

    /** Off the main thread: the chosen place may be a slow one. Null when they changed their mind. */
    private void keepAt(Uri place) {
        if (place == null) return;
        new Thread(() -> {
            try (OutputStream out = getContentResolver().openOutputStream(place)) {
                if (out == null) throw new IOException("nowhere to write");
                Files.copy(keptCopy().toPath(), out);
            } catch (IOException | RuntimeException error) {
                try {
                    // An empty file there would look like a walk that is safe.
                    DocumentsContract.deleteDocument(getContentResolver(), place);
                } catch (IOException | RuntimeException alreadyGone) {
                    // Nothing left to tidy.
                }
                kept(false);
                return;
            }
            kept(true);
        }).start();
    }

    private void kept(boolean safe) {
        runOnUiThread(() -> {
            if (bridge != null) bridge.getWebView().evaluateJavascript("window.bard && window.bard.kept(" + safe + ")", null);
        });
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // 60 is all the game draws (framePace.ts); a screen left at 90 or 120
        // spends battery showing pictures twice. Only a wish: the phone decides.
        WindowManager.LayoutParams window = getWindow().getAttributes();
        window.preferredRefreshRate = 60f;
        getWindow().setAttributes(window);
        if (bridge != null) {
            View web = bridge.getWebView();
            bridge.getWebView().addJavascriptInterface(new Shelf(getApplicationContext()), "BardShelf");
            bridge.getWebView().addJavascriptInterface(new Touch(web), "BardTouch");
            bridge.getWebView().addJavascriptInterface(new Motion(getApplicationContext()), "BardMotion");
            bridge.getWebView().addJavascriptInterface(new Handover(), "BardFiles");
            turn = new Turn();
            bridge.getWebView().addJavascriptInterface(turn, "BardSound");
            // The game makes room for bigger words itself. Left alone, the web
            // view enlarges them after the page is laid out and they spill.
            bridge.getWebView().getSettings().setTextZoom(100);
            float size = getResources().getConfiguration().fontScale;
            bridge.getWebView().addJavascriptInterface(new Text(size), "BardText");
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (bridge == null) {
                    moveTaskToBack(true);
                    return;
                }
                // Close what is open; if nothing is, leave without ending the walk.
                bridge.getWebView().evaluateJavascript("!!window.bard && window.bard.back()", closed -> {
                    if (!"true".equals(closed)) moveTaskToBack(true);
                });
            }
        });

        registerReceiver(noisy, new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            calls = mode -> {
                if (mode != AudioManager.MODE_NORMAL) hush();
            };
            getSystemService(AudioManager.class).addOnModeChangedListener(getMainExecutor(), calls);
        }
    }

    /** The web view hears that it is hidden seconds later on a slow phone. Save now. */
    @Override
    public void onPause() {
        super.onPause();
        if (bridge != null) bridge.getWebView().evaluateJavascript("window.bard && window.bard.save()", null);
    }

    @Override
    public void onDestroy() {
        unregisterReceiver(noisy);
        if (turn != null) turn.giveBack();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            getSystemService(AudioManager.class).removeOnModeChangedListener(calls);
        }
        super.onDestroy();
    }

    private void hush() {
        if (bridge != null) bridge.getWebView().evaluateJavascript("window.bard && window.bard.hush()", null);
    }
}
