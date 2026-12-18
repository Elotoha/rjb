package fr.elotoha.veille;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebSettings;

public class Game extends Activity {
    private WebView view;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        view = new WebView(this);
        view.setBackgroundColor(0xff08131a);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        setContentView(view);
        view.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) view.setSystemUiVisibility(5894);
        else pauseMission();
    }
    private void pauseMission() {
        view.evaluateJavascript("window.pauseMission && window.pauseMission()", null);
    }
    @Override protected void onPause() {
        pauseMission();
        view.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        view.onResume();
    }
    @Override public void onBackPressed() {
        view.evaluateJavascript("window.playing === true", result -> {
            if ("true".equals(result)) pauseMission();
            else finish();
        });
    }
}
