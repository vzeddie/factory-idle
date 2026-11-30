package com.factoryidle.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Shows the single-file game, bundled as assets/index.html, in a full-screen WebView. */
public class MainActivity extends Activity {
    private static final String GAME = "file:///android_asset/index.html";
    private WebView web;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true); // the save lives in localStorage
        web.setWebChromeClient(new WebChromeClient()); // shows alert/confirm dialogs
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url.startsWith("file:///android_asset/")) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); // links open in the browser
                } catch (Exception ignored) {
                    // nothing can open it
                }
                return true;
            }
        });
        setContentView(web);
        web.loadUrl(GAME);
    }

    // Pausing the WebView hides the page, so the game's visibilitychange handler saves.
    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
