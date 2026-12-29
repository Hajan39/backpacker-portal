package com.backpackerportal.app;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.WebView;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** What no official plugin does. Its other half is src/app/portal-native.ts. */
@CapacitorPlugin(name = "PortalNative")
public class PortalNativePlugin extends Plugin {

    /** window.print() does nothing in a WebView. */
    @PluginMethod
    public void print(PluginCall call) {
        getActivity()
            .runOnUiThread(() -> {
                String name = getContext().getString(R.string.app_name);
                WebView page = getBridge().getWebView();
                PrintManager printer = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                printer.print(name, page.createPrintDocumentAdapter(name), new PrintAttributes.Builder().build());
                call.resolve();
            });
    }
}
