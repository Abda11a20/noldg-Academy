package academy.noldg.app;

import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NoldgNative")
public class NoldgNativePlugin extends Plugin {

    private static final int GREEN_PAPER_COLOR = Color.parseColor("#F4EFE4");
    private static final int SKY_PAPER_COLOR = Color.parseColor("#EEF0F2");

    @PluginMethod
    public void setSecureScreen(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        activity.runOnUiThread(() -> {
            Window window = activity.getWindow();
            if (window != null) {
                if (enabled) {
                    window.addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                } else {
                    window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                }
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void setFullscreenOrientation(PluginCall call) {
        boolean fullscreen = Boolean.TRUE.equals(call.getBoolean("fullscreen", false));
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        activity.runOnUiThread(() -> {
            activity.setRequestedOrientation(
                fullscreen
                    ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                    : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
            );
            call.resolve();
        });
    }

    @PluginMethod
    public void setStatusBarTheme(PluginCall call) {
        String theme = call.getString("theme", "green");
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        int barColor = "sky".equals(theme) ? SKY_PAPER_COLOR : GREEN_PAPER_COLOR;
        activity.runOnUiThread(() -> {
            applyEditorialSystemBars(activity, barColor);
            call.resolve();
        });
    }

    @SuppressWarnings("deprecation")
    static void applyEditorialSystemBars(Activity activity, int color) {
        Window window = activity.getWindow();
        if (window == null) return;
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.setStatusBarColor(color);
        window.setNavigationBarColor(color);
        View decorView = window.getDecorView();
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decorView);
        if (controller != null) {
            controller.setAppearanceLightStatusBars(true);
            controller.setAppearanceLightNavigationBars(true);
        }
    }
}
