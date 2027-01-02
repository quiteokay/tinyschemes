# The page calls these by name on older WebViews (see NativeBridge.LegacyInterface).
-keepclassmembers class com.tinyschemes.app.NativeBridge$LegacyInterface {
    @android.webkit.JavascriptInterface <methods>;
}
