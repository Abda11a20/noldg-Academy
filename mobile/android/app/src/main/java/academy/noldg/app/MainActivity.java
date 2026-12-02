package academy.noldg.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final String DEFAULT_CHANNEL_ID = "noldg_default";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NoldgNativePlugin.class);
        super.onCreate(savedInstanceState);
        createDefaultNotificationChannel();
        NoldgNativePlugin.applyEditorialSystemBars(this, Color.parseColor("#F4EFE4"));
    }

    private void createDefaultNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager == null) return;
        NotificationChannel channel = new NotificationChannel(
            DEFAULT_CHANNEL_ID,
            "إشعارات نولدج",
            NotificationManager.IMPORTANCE_HIGH
        );
        channel.setDescription("تنبيهات الحصص الجديدة والاختبارات وحالة الطلبات");
        manager.createNotificationChannel(channel);
    }
}
