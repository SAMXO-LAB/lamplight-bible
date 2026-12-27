package com.biblecomet.app;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.view.WindowManager;
import androidx.activity.result.ActivityResult;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Updates the app from inside the app: downloads the newer file from the website and hands it to Android
 * (src/lib/app/update.ts). Android itself refuses a file that is not signed with this app's own key.
 * The phone's owner allows it once, under "Install unknown apps". On Android 12 and newer an update then
 * needs no more questions; before that Android asks "Do you want to update this app?" over the app.
 */
@CapacitorPlugin(name = "Updates")
public class UpdatesPlugin extends Plugin {

    static final String NOTES = "updates";
    static final String BY_ITSELF = "by-itself";
    private static final int TRIES = 4;
    private static UpdatesPlugin running;

    private volatile PluginCall waiting;
    private volatile boolean stopped;
    private boolean inFront = true;
    private Intent question;

    @Override
    public void load() {
        running = this;
        File[] old = folder().listFiles();
        if (old != null) for (File file : old) file.delete();
    }

    private File folder() {
        return new File(getContext().getCacheDir(), "update");
    }

    private boolean isAllowed() {
        return getContext().getPackageManager().canRequestPackageInstalls();
    }

    private static JSObject allowed(boolean value) {
        return new JSObject().put("allowed", value);
    }

    @PluginMethod
    public void allowed(PluginCall call) {
        call.resolve(allowed(isAllowed()));
    }

    /** Opens the phone's own switch for it. Some phones restart the app when it is turned on. */
    @PluginMethod
    public void allow(PluginCall call) {
        Uri me = Uri.parse("package:" + getContext().getPackageName());
        startActivityForResult(call, new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, me), "back");
    }

    @ActivityCallback
    private void back(PluginCall call, ActivityResult result) {
        if (call != null) call.resolve(allowed(isAllowed()));
    }

    /** { url }. Sends "progress" { loaded, total } on the way. The file stays until the app is started again. */
    @PluginMethod
    public void download(PluginCall call) {
        String url = call.getString("url", "");
        if (isOurs(url)) work(call, () -> {
            fetch(url);
            check();
            done();
        });
        else call.reject("Not an address of Bible Comet", "failed");
    }

    /** Puts the downloaded version in place. When it works, Android ends the app, so there is no answer. */
    @PluginMethod
    public void install(PluginCall call) {
        work(call, this::install);
    }

    private interface Work {
        void run() throws Exception;
    }

    private synchronized void work(PluginCall call, Work work) {
        if (waiting != null) {
            call.reject("Already updating", "failed");
            return;
        }
        waiting = call;
        stopped = false;
        keepAwake(true);
        new Thread(() -> {
            try {
                work.run();
            } catch (Stopped e) {
                fail("stopped", "Stopped");
            } catch (NotOurs e) {
                fail("failed", e.getMessage());
            } catch (IOException e) {
                fail(getContext().getCacheDir().getUsableSpace() < 200_000_000L ? "space" : "offline", String.valueOf(e.getMessage()));
            } catch (Exception e) {
                fail("failed", String.valueOf(e.getMessage()));
            }
        }, "update").start();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        stopped = true;
        call.resolve();
    }

    private static class Stopped extends IOException {}

    private static class NotOurs extends IOException {
        NotOurs(String why) {
            super(why);
        }
    }

    private boolean isOurs(String url) {
        Uri uri = Uri.parse(url);
        if ("https".equals(uri.getScheme()) && "www.biblecomet.com".equals(uri.getHost())) return true;
        return BuildConfig.DEBUG && "localhost".equals(uri.getHost()); // for trying an update (.github/workflows/android.yml)
    }

    private File file() {
        return new File(folder(), "bible-comet.apk");
    }

    private void fetch(String url) throws IOException {
        folder().mkdirs();
        File file = file();
        file.delete();
        String version = null;
        for (int n = 1; ; n++) {
            long have = file.length();
            HttpURLConnection net = (HttpURLConnection) new URL(url).openConnection();
            try {
                net.setConnectTimeout(20_000);
                net.setReadTimeout(30_000);
                net.setRequestProperty("Accept-Encoding", "identity");
                if (have > 0 && version != null) {
                    net.setRequestProperty("Range", "bytes=" + have + "-");
                    net.setRequestProperty("If-Range", version);
                }
                int code = net.getResponseCode();
                if (code != 200 && code != 206) throw new IOException("The website answered " + code);
                if (code == 200) have = 0;
                version = net.getHeaderField("ETag");
                long total = have + net.getContentLengthLong();
                try (InputStream in = net.getInputStream(); OutputStream out = new FileOutputStream(file, code == 206)) {
                    copy(in, out, have, total);
                }
                if (total > have && file.length() != total) throw new IOException("The file is not complete");
                return;
            } catch (Stopped e) {
                throw e;
            } catch (IOException e) {
                if (n == TRIES) throw e; // the connection was lost a few times: go on from where it was
                pause(n * 1500L);
            } finally {
                net.disconnect();
            }
        }
    }

    private void copy(InputStream in, OutputStream out, long loaded, long total) throws IOException {
        byte[] part = new byte[64 * 1024];
        long told = 0;
        for (int n; (n = in.read(part)) > 0; ) {
            if (stopped) throw new Stopped();
            out.write(part, 0, n);
            loaded += n;
            if (System.currentTimeMillis() - told > 200) {
                told = System.currentTimeMillis();
                notifyListeners("progress", new JSObject().put("loaded", loaded).put("total", total));
            }
        }
    }

    private void pause(long ms) throws Stopped {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            throw new Stopped();
        }
        if (stopped) throw new Stopped();
    }

    /** Android checks who signed it. This only gives a clearer answer when the website sent something else. */
    private void check() throws IOException, PackageManager.NameNotFoundException {
        PackageManager phone = getContext().getPackageManager();
        String me = getContext().getPackageName();
        PackageInfo it = phone.getPackageArchiveInfo(file().getPath(), 0);
        if (it == null || !me.equals(it.packageName)) throw new NotOurs("The file is not Bible Comet");
        if (PackageInfoCompat.getLongVersionCode(it) <= PackageInfoCompat.getLongVersionCode(phone.getPackageInfo(me, 0))) {
            throw new NotOurs("The file is not newer");
        }
    }

    private void install() throws IOException {
        File file = file();
        if (!file.exists()) throw new NotOurs("Nothing was downloaded");
        Context context = getContext();
        PackageInstaller installer = context.getPackageManager().getPackageInstaller();
        for (PackageInstaller.SessionInfo old : installer.getMySessions()) installer.abandonSession(old.getSessionId());
        PackageInstaller.SessionParams how = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        how.setAppPackageName(context.getPackageName());
        how.setSize(file.length());
        if (Build.VERSION.SDK_INT >= 31) how.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = installer.createSession(how);
        try (PackageInstaller.Session session = installer.openSession(id)) {
            try (InputStream in = new FileInputStream(file); OutputStream out = session.openWrite("bible-comet.apk", 0, file.length())) {
                byte[] part = new byte[256 * 1024];
                for (int n; (n = in.read(part)) > 0; ) out.write(part, 0, n);
                session.fsync(out);
            }
            if (stopped) {
                session.abandon();
                throw new Stopped();
            }
            context.getSharedPreferences(NOTES, Context.MODE_PRIVATE).edit().putBoolean(BY_ITSELF, true).commit();
            Intent answer = new Intent(context, UpdatesReceiver.class).setAction(UpdatesReceiver.ANSWER);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0); // Android adds its answer
            session.commit(PendingIntent.getBroadcast(context, id, answer, flags).getIntentSender());
        }
    }

    /** What Android says about the installation, from UpdatesReceiver. */
    static void answered(Intent answer) {
        UpdatesPlugin me = running;
        if (me == null) return;
        int status = answer.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            me.question = answer.getParcelableExtra(Intent.EXTRA_INTENT);
            if (me.inFront) me.ask();
        } else if (status == PackageInstaller.STATUS_SUCCESS) {
            me.done();
        } else {
            String why = status == PackageInstaller.STATUS_FAILURE_ABORTED ? "stopped" : status == PackageInstaller.STATUS_FAILURE_STORAGE ? "space" : "failed";
            me.fail(why, String.valueOf(answer.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE)));
        }
    }

    /** Android's own "Do you want to update this app?". It cannot be opened while another app is in front. */
    private void ask() {
        if (question == null || getActivity() == null) return;
        Intent now = question;
        question = null;
        getActivity().startActivity(now);
    }

    @Override
    protected void handleOnResume() {
        inFront = true;
        ask();
    }

    @Override
    protected void handleOnPause() {
        inFront = false;
    }

    private void done() {
        PluginCall call = waiting;
        waiting = null;
        keepAwake(false);
        if (call != null) call.resolve();
    }

    private void fail(String code, String message) {
        getContext().getSharedPreferences(NOTES, Context.MODE_PRIVATE).edit().remove(BY_ITSELF).apply();
        PluginCall call = waiting;
        waiting = null;
        keepAwake(false);
        if (call != null) call.reject(message, code);
    }

    private void keepAwake(boolean on) {
        if (getActivity() == null) return;
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
    }
}
