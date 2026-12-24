package io.github.at3gk.wanderingbard;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

/**
 * The web view, plus five things a web page cannot do on Android: hear the
 * back button, know that sound should stop (headphones pulled out, a call
 * answered over the game), save at once, tick under the thumb, and learn
 * how big the phone's owner likes their words. The first two only call the game,
 * which decides (`bard.back`, `bard.hush` in src/main.ts); the others are
 * explained in src/core/appShelf.ts, touchTick.ts and src/ui/textScale.ts. No permissions are needed.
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
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            getSystemService(AudioManager.class).removeOnModeChangedListener(calls);
        }
        super.onDestroy();
    }

    private void hush() {
        if (bridge != null) bridge.getWebView().evaluateJavascript("window.bard && window.bard.hush()", null);
    }
}
