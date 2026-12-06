package io.github.machess.hiraganaquest;

import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Keeps the APK up to date from the GitHub repository.
 * Every time the app starts it asks GitHub for the latest release (tagged apk-<versionCode>).
 * If it is newer than this APK, the new APK is downloaded quietly while the child plays, then a
 * grown-up is asked to install it (Android always asks before installing an app).
 */
class Updater {
    static final String FILE = "update.apk";
    private final MainActivity a;
    private final SharedPreferences prefs;
    private volatile boolean busy = false;
    private boolean asked = false;           // the install question is asked once per app start
    private boolean pendingInstall = false;  // waiting for "Allow from this source" in Settings

    Updater(MainActivity a) {
        this.a = a;
        this.prefs = a.getSharedPreferences("updates", 0);
    }

    static File apkFile(android.content.Context c) {
        File dir = new File(c.getCacheDir(), "updates");
        dir.mkdirs();
        return new File(dir, FILE);
    }

    /** After an update is installed the downloaded file isn't needed any more. */
    void cleanUp() {
        if (prefs.getInt("downloaded", 0) <= BuildConfig.VERSION_CODE) {
            apkFile(a).delete();
            prefs.edit().remove("downloaded").remove("notes").apply();
        }
    }

    void check(boolean manual) {
        if (busy) { if (manual) status("checking"); return; }
        busy = true;
        new Thread(() -> {
            try {
                JSONObject rel = getJson(BuildConfig.RELEASES_URL);
                int code = Integer.parseInt(rel.getString("tag_name").replaceAll("\\D", ""));
                String url = null;
                JSONArray assets = rel.getJSONArray("assets");
                for (int i = 0; i < assets.length(); i++) {
                    JSONObject as = assets.getJSONObject(i);
                    if (as.getString("name").endsWith(".apk")) url = as.getString("browser_download_url");
                }
                if (code <= BuildConfig.VERSION_CODE || url == null) { status("latest"); return; }
                String notes = rel.optString("body", "").trim();
                File f = apkFile(a);
                if (prefs.getInt("downloaded", 0) != code || !f.exists()) {
                    if (manual) status("downloading");
                    download(url, f);
                    prefs.edit().putInt("downloaded", code).putString("notes", notes).apply();
                }
                a.runOnUiThread(() -> offer(rel.optString("name", "A new version"), notes, manual));
                status("ready");
            } catch (java.net.UnknownHostException e) {
                status("offline");
            } catch (Exception e) {
                status("failed");
            } finally {
                busy = false;
            }
        }).start();
    }

    private void status(String s) {
        a.toWeb("window.hqApkStatus && window.hqApkStatus('" + s + "')");
    }

    private static JSONObject getJson(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(10000);
        c.setReadTimeout(15000);
        c.setRequestProperty("Accept", "application/vnd.github+json");
        c.setRequestProperty("User-Agent", "HiraganaQuest-Android");
        try {
            if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[16384];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                return new JSONObject(new String(out.toByteArray(), StandardCharsets.UTF_8));
            }
        } finally {
            c.disconnect();
        }
    }

    private static void download(String url, File to) throws Exception {
        File tmp = new File(to.getParentFile(), FILE + ".part");
        HttpURLConnection c = null;
        // GitHub sends release files from another address, so follow the redirects by hand.
        for (int hop = 0; hop < 5; hop++) {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(15000);
            c.setReadTimeout(30000);
            c.setRequestProperty("User-Agent", "HiraganaQuest-Android");
            int rc = c.getResponseCode();
            if (rc >= 300 && rc < 400) {
                url = new URL(new URL(url), c.getHeaderField("Location")).toString();
                c.disconnect();
                continue;
            }
            if (rc != 200) throw new Exception("HTTP " + rc);
            break;
        }
        try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(tmp)) {
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        } finally {
            c.disconnect();
        }
        if (!tmp.renameTo(to)) throw new Exception("rename failed");
    }

    private void offer(String title, String notes, boolean manual) {
        if (a.isFinishing() || (asked && !manual)) return;
        asked = true;
        String msg = "A new version of Hiragana Quest is ready." +
                (notes.isEmpty() ? "" : "\n\nNew: " + notes) +
                "\n\nTap Install. Android will ask once more: tap Install again. Progress is kept.";
        new AlertDialog.Builder(a, R.style.Dialog)
                .setTitle(title)
                .setMessage(msg)
                .setPositiveButton("Install", (d, w) -> install())
                .setNegativeButton("Later", null)
                .show();
    }

    private void install() {
        if (Build.VERSION.SDK_INT >= 26 && !a.getPackageManager().canRequestPackageInstalls()) {
            // First time only: Android needs permission for this app to install its own updates.
            new AlertDialog.Builder(a, R.style.Dialog)
                    .setTitle("One-time setting")
                    .setMessage("To install updates, Android needs to allow Hiragana Quest to install apps.\n\nOn the next screen, switch on \"Allow from this source\", then come back.")
                    .setPositiveButton("Open settings", (d, w) -> {
                        pendingInstall = true;
                        try {
                            a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                    Uri.parse("package:" + a.getPackageName())));
                        } catch (ActivityNotFoundException e) {
                            pendingInstall = false;
                        }
                    })
                    .setNegativeButton("Later", null)
                    .show();
            return;
        }
        launchInstaller();
    }

    /** Back from Settings with permission granted: carry on installing. */
    void resumePendingInstall() {
        if (!pendingInstall) return;
        pendingInstall = false;
        if (Build.VERSION.SDK_INT < 26 || a.getPackageManager().canRequestPackageInstalls()) launchInstaller();
    }

    private void launchInstaller() {
        if (!apkFile(a).exists()) return;
        Intent i = new Intent(Intent.ACTION_VIEW);
        i.setDataAndType(ApkProvider.uri(), "application/vnd.android.package-archive");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            a.startActivity(i);
        } catch (ActivityNotFoundException e) {
            status("failed");
        }
    }
}
