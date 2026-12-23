package com.mehmet.altingumus;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView web;
    private final ExecutorService pool = Executors.newFixedThreadPool(3);

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    public void onBackPressed() { finish(); }

    private String get(String sym, String interval, String range) {
        HttpURLConnection c = null;
        try {
            URL u = new URL("https://query1.finance.yahoo.com/v8/finance/chart/" + URLEncoder.encode(sym, "UTF-8")
                    + "?range=" + range + "&interval=" + interval + "&includePrePost=false");
            c = (HttpURLConnection) u.openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(20000);
            c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36");
            if (c.getResponseCode() != 200) return "";
            InputStream in = c.getInputStream();
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
            return o.toString("UTF-8");
        } catch (Exception e) {
            return "";
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private class Bridge {
        @JavascriptInterface
        public void fetch(final String id, String rawSym, String rawInt, String rawRange) {
            final String sym = rawSym.replaceAll("[^A-Za-z0-9=^.\\-]", "");
            final String itv = rawInt.replaceAll("[^a-z0-9]", "");
            final String rng = rawRange.replaceAll("[^a-z0-9]", "");
            final String key = id.replaceAll("[^A-Za-z0-9_]", "");
            pool.execute(new Runnable() {
                public void run() {
                    final String r = get(sym, itv, rng);
                    runOnUiThread(new Runnable() {
                        public void run() {
                            web.evaluateJavascript("onData(" + JSONObject.quote(key) + "," + JSONObject.quote(r) + ")", null);
                        }
                    });
                }
            });
        }
    }
}
