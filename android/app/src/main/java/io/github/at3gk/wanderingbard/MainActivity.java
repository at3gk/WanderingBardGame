package io.github.at3gk.wanderingbard;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

/**
 * The web view, plus two things a web page cannot know about on Android: the
 * back button, and sound that should stop (headphones pulled out, a call
 * ringing or answered over the game). Both only call the game, which decides
 * (`bard.back` and `bard.hush` in src/main.ts). No permissions are needed.
 */
public class MainActivity extends BridgeActivity {

    private final BroadcastReceiver noisy = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            hush();
        }
    };
    private AudioManager.OnModeChangedListener calls;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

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
