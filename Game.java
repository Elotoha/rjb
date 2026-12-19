package fr.elotoha.veille;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.TextView;
import android.widget.Toast;
import java.io.IOException;

public class Game extends Activity {
    private final Handler main = new Handler(Looper.getMainLooper());
    private WebView view;
    private TextView splash;
    private AlertDialog prompt;
    private int installed;
    private int session;
    private boolean started;
    private SharedPreferences prefs;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("updates", MODE_PRIVATE);
        try {
            installed = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
        } catch (PackageManager.NameNotFoundException impossible) {
            throw new IllegalStateException(impossible);
        }
        splash = new TextView(this);
        splash.setText("VEILLE\n\nVérification de la version…");
        splash.setGravity(Gravity.CENTER);
        splash.setBackgroundColor(0xff08131a);
        splash.setTextColor(0xff89f4d6);
        splash.setTextSize(18);
        setContentView(splash);
    }

    @Override protected void onStart() {
        super.onStart();
        started = true;
        if (prompt != null) return;
        final int request = ++session;
        if (view != null) view.setVisibility(View.INVISIBLE);
        splash.setVisibility(View.VISIBLE);
        // Une version déjà détectée reste obligatoire en cas de perte du réseau.
        UpdateInfo cached = UpdateInfo.parse(prefs.getString("required", ""), installed);
        main.postDelayed(() -> resolve(request, cached), 4500);
        new Thread(() -> {
            UpdateInfo result = cached;
            try {
                UpdateInfo latest = UpdateInfo.check(installed);
                if (latest != null && (result == null || latest.code > result.code)) {
                    result = latest;
                }
            } catch (IOException | SecurityException unavailable) {
                // Sans réponse, conserver la dernière version connue.
            }
            final UpdateInfo required = result;
            main.post(() -> resolve(request, required));
        }, "VeilleUpdate").start();
    }

    private void resolve(int request, UpdateInfo required) {
        if (request != session || !started || isFinishing() || isDestroyed()) return;
        session++;
        main.removeCallbacksAndMessages(null);
        if (required == null) {
            splash.setVisibility(View.GONE);
            if (view == null) createGame();
            view.setVisibility(View.VISIBLE);
            resumeView();
            return;
        }
        prefs.edit().putString("required", required.code + "\n" + required.name).apply();
        splash.setText("VEILLE");
        prompt = new AlertDialog.Builder(this)
            .setTitle("Mise à jour requise")
            .setMessage("Veille " + required.name)
            .setCancelable(false)
            .setPositiveButton("Mettre à jour", null)
            .setNegativeButton("Plus tard", (dialog, button) -> finish())
            .show();
        // Laisser la fenêtre ouverte au retour du navigateur tant que l’APK n’est pas installé.
        prompt.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(button -> {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(required.downloadUrl())));
            } catch (ActivityNotFoundException | SecurityException e) {
                Toast.makeText(this, "Aucun navigateur disponible pour télécharger la mise à jour.",
                    Toast.LENGTH_LONG).show();
            }
        });
    }

    private void createGame() {
        view = new WebView(this);
        view.setBackgroundColor(0xff08131a);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setBlockNetworkLoads(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        addContentView(view, new android.view.ViewGroup.LayoutParams(-1, -1));
        view.addJavascriptInterface(new Object() {
            @android.webkit.JavascriptInterface public void impact() {
                android.os.Vibrator v=(android.os.Vibrator)getSystemService(VIBRATOR_SERVICE);
                if (v!=null && v.hasVibrator()) v.vibrate(android.os.VibrationEffect.createOneShot(55,150));
            }
        }, "VeilleFeedback");
        view.loadUrl("file:///android_asset/index.html");
    }

    @Override protected void onStop() {
        started = false;
        session++;
        main.removeCallbacksAndMessages(null);
        super.onStop();
    }

    @Override protected void onDestroy() {
        if (prompt != null) prompt.dismiss();
        if (view != null) view.destroy();
        super.onDestroy();
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) getWindow().getDecorView().setSystemUiVisibility(5894);
        else pauseMission();
    }

    private void pauseMission() {
        if (view != null) view.evaluateJavascript("window.pauseMission && window.pauseMission()", null);
    }

    @Override protected void onPause() {
        pauseMission();
        if (view != null) {
            view.evaluateJavascript("window.audioBackground && window.audioBackground(true)", null);
            view.onPause();
        }
        super.onPause();
    }

    private void resumeView() {
        view.onResume();
        view.evaluateJavascript("window.audioBackground && window.audioBackground(false)", null);
    }

    @Override protected void onResume() {
        super.onResume();
        if (view != null && view.isShown() && prompt == null) resumeView();
    }

    @Override public void onBackPressed() {
        if (view == null || !view.isShown()) {
            finish();
            return;
        }
        view.evaluateJavascript("window.playing === true", result -> {
            if ("true".equals(result)) pauseMission();
            else finish();
        });
    }
}
