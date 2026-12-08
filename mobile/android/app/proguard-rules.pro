# Noldg Academy Android Release ProGuard / R8 Rules
# Keeps Capacitor bridge annotations, Noldg native plugin methods, and readable stack traces.

-keepattributes SourceFile,LineNumberTable
-keep class academy.noldg.app.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
}
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
