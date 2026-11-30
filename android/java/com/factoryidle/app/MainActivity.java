package com.factoryidle.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Shows the single-file game, bundled as assets/index.html, in a full-screen WebView. */
public class MainActivity extends Activity {
    private static final String GAME = "file:///android_asset/index.html";
    private static final int SAVE_FILE = 1, PICK_FILE = 2;
    private WebView web;
    private String pendingSave; // the save waiting for the player to choose where it goes
    private ValueCallback<Uri[]> pendingPick; // the page's file input, waiting for a chosen file

    /** Called from the page as window.FFAndroid. A WebView can't download blob: links, so the app writes the file. */
    private class Bridge {
        @JavascriptInterface
        public void saveFile(final String name, final String text) {
            // An anonymous class, not a lambda: the build compiles against android.jar alone, which has no LambdaMetafactory.
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    pendingSave = text;
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                            .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name);
                    try {
                        startActivityForResult(intent, SAVE_FILE);
                    } catch (Exception e) {
                        pendingSave = null;
                        tellPage(false);
                    }
                }
            });
        }
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true); // the save lives in localStorage
        web.addJavascriptInterface(new Bridge(), "FFAndroid");
        web.setWebChromeClient(new WebChromeClient() { // shows alert/confirm dialogs, and lets the page import a save file
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pendingPick != null) pendingPick.onReceiveValue(null);
                pendingPick = callback;
                try {
                    startActivityForResult(params.createIntent(), PICK_FILE);
                } catch (Exception e) {
                    pendingPick = null;
                    return false;
                }
                return true;
            }
        });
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

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == PICK_FILE) {
            if (pendingPick != null) pendingPick.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            pendingPick = null;
        } else if (request == SAVE_FILE) {
            String text = pendingSave;
            pendingSave = null;
            if (result != RESULT_OK || data == null || data.getData() == null || text == null) return; // the player backed out
            boolean ok = false;
            try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                if (out != null) {
                    out.write(text.getBytes(StandardCharsets.UTF_8));
                    ok = true;
                }
            } catch (Exception ignored) {
                // reported to the page below
            }
            tellPage(ok);
        }
    }

    private void tellPage(boolean ok) {
        web.evaluateJavascript("window.FFSaved && window.FFSaved(" + ok + ")", null);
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
