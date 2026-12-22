package app.tippytreats.game;

import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/**
 * The share sheet of the results screen (src/services/share/native.ts): the web view of Android has
 * no navigator.share. The picture goes to one file in the app's cache, and the app the player picks
 * reads it through the FileProvider of the manifest; no permission is needed.
 */
@CapacitorPlugin(name = "TippyShare")
public class TippySharePlugin extends Plugin {

    private static final String FOLDER = "share";
    private static final String FILE = "tippy-treats-tower.png";
    private static final String MIME = "image/png";

    /** Resolves when the player is back from the sheet; rejects when it could not open. */
    // Capacitor calls plugin methods on a thread of its own, so the file is not written on the main one.
    @PluginMethod
    public void shareImage(PluginCall call) {
        String png = call.getString("png");
        if (png == null) {
            call.reject("no picture");
            return;
        }
        try {
            Uri uri = writePicture(Base64.decode(png, Base64.DEFAULT));
            // Capacitor puts the options of this call into the saved state of the activity, and the system
            // kills an app whose state is over about 1 MB as soon as another app covers it.
            call.getData().remove("png");
            Intent sheet = sheetFor(uri, call.getString("text"), call.getString("title"));
            getActivity().runOnUiThread(() -> open(call, sheet));
        } catch (Exception e) {
            call.reject("the picture was not written", e);
        }
    }

    private void open(PluginCall call, Intent sheet) {
        try {
            startActivityForResult(call, sheet, "onSheetClosed");
        } catch (Exception e) {
            call.reject("the share sheet did not open", e);
        }
    }

    /** What the player did is not told: the system answers "cancelled" after a sent picture too. */
    @ActivityCallback
    private void onSheetClosed(PluginCall call, ActivityResult result) {
        // Null when the system had unloaded the game meanwhile: the page that asked is gone.
        if (call != null) call.resolve();
    }

    /** Overwrites the last picture. The rename leaves an app that still reads the old one its whole file. */
    private Uri writePicture(byte[] bytes) throws IOException {
        Context context = getContext();
        File folder = new File(context.getCacheDir(), FOLDER);
        if (!folder.isDirectory() && !folder.mkdirs()) throw new IOException("no folder " + folder);
        File draft = new File(folder, FILE + ".tmp");
        try (FileOutputStream out = new FileOutputStream(draft)) {
            out.write(bytes);
        }
        File picture = new File(folder, FILE);
        if (!draft.renameTo(picture)) throw new IOException("no file " + picture);
        return FileProvider.getUriForFile(context, context.getPackageName() + ".fileprovider", picture);
    }

    private static Intent sheetFor(Uri picture, String text, String title) {
        Intent send = new Intent(Intent.ACTION_SEND)
            .setType(MIME)
            .putExtra(Intent.EXTRA_STREAM, picture)
            .putExtra(Intent.EXTRA_TEXT, text)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        // The clip carries the read permission to the app the player picks and the preview to the sheet.
        send.setClipData(new ClipData(title, new String[] { MIME }, new ClipData.Item(picture)));
        return Intent.createChooser(send, title);
    }
}
