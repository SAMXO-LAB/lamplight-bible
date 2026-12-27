package com.biblecomet.app;

import android.content.ComponentName;
import android.content.pm.PackageManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Arrays;
import java.util.List;

/**
 * Gives the app the icon of the chosen theme (src/lib/app/icon.ts). Android has no way to repaint an icon, so
 * AndroidManifest.xml has one entry for each and this turns on the right one. The home screen draws icons anew when that
 * happens, so it waits until the person leaves the app.
 */
@CapacitorPlugin(name = "AppIcon")
public class AppIconPlugin extends Plugin {

    private static final String FIRST = "burgundy";
    private static final List<String> OTHERS = Arrays.asList(
        "midnight", "space", "christmas", "heavenly", "parchment", "olive", "ocean", "rosewater", "minimal", "vintage", "celestial"
    );

    private String theme;

    @PluginMethod
    public void set(PluginCall call) {
        String wanted = call.getString("theme", "");
        if (FIRST.equals(wanted) || OTHERS.contains(wanted)) theme = wanted;
        call.resolve();
    }

    @Override
    protected void handleOnStop() {
        if (theme == null) return;
        turn(theme, true); // first, because without any icon the app would vanish
        if (!FIRST.equals(theme)) turn(FIRST, false);
        for (String other : OTHERS) if (!other.equals(theme)) turn(other, false);
    }

    private void turn(String name, boolean on) {
        String entry = getContext().getPackageName() + (FIRST.equals(name) ? ".MainActivity" : ".icons." + name);
        ComponentName icon = new ComponentName(getContext(), entry);
        PackageManager phone = getContext().getPackageManager();
        int state = on == FIRST.equals(name) ? PackageManager.COMPONENT_ENABLED_STATE_DEFAULT
            : on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED
            : PackageManager.COMPONENT_ENABLED_STATE_DISABLED;
        if (phone.getComponentEnabledSetting(icon) != state) phone.setComponentEnabledSetting(icon, state, PackageManager.DONT_KILL_APP);
    }
}
