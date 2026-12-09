package app.tippytreats.game;

import android.app.Activity;
import android.content.Intent;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.games.AuthenticationResult;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.PlayGamesSdk;
import com.google.android.gms.tasks.Task;
import com.google.android.gms.tasks.Tasks;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONObject;

/**
 * Google Play Games for the game (src/services/games/native.ts, docs/09-services-analytics.md,
 * section 13), the Android side of the plugin TippyGames: the quiet sign-in, the sign-in on the
 * player's tap, the height leaderboard, achievements and Google's windows. Ids are Google's (the
 * game maps its own ids, src/data/games/google-ids.ts). Every method resolves; nothing rejects.
 *
 * The SDK starts on the first `start`, not at app launch: the game calls it on Home once the first
 * run is over, so Google's welcome banner never covers the first launch and the tutorial. A player
 * without a Play Games profile is not asked to make one by itself (SUPPRESS_GAME_PROFILE_CREATION
 * in the manifest); the sign-in on a tap does it.
 */
@CapacitorPlugin(name = "TippyGames")
public class TippyGamesPlugin extends Plugin {

    /** Request codes of Google's windows; Google needs startActivityForResult, no result is read. */
    private static final int REQUEST_BOARD = 9004;
    private static final int REQUEST_ACHIEVEMENTS = 9003;

    /** `unavailable` until the SDK answers the first time, then `signed_out` or `signed_in`. */
    private String status = "unavailable";
    private boolean started = false;

    @PluginMethod
    public void start(PluginCall call) {
        if (!started) {
            if (!supported()) {
                resolveStatus(call);
                return;
            }
            PlayGamesSdk.initialize(getContext());
            started = true;
        }
        PlayGames.getGamesSignInClient(getActivity()).isAuthenticated()
            .addOnCompleteListener(task -> {
                setStatus(authenticated(task) ? "signed_in" : "signed_out");
                resolveStatus(call);
            });
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        if (!started) {
            JSObject result = new JSObject();
            result.put("signedIn", false);
            result.put("status", status);
            call.resolve(result);
            return;
        }
        PlayGames.getGamesSignInClient(getActivity()).signIn()
            .addOnCompleteListener(task -> {
                boolean ok = authenticated(task);
                setStatus(ok ? "signed_in" : "signed_out");
                JSObject result = new JSObject();
                result.put("signedIn", ok);
                result.put("status", status);
                call.resolve(result);
            });
    }

    /** Waits for Google to take the score; `ok` says whether it did. */
    @PluginMethod
    public void submitScore(PluginCall call) {
        String board = call.getString("board");
        Long value = call.getLong("value");
        if (!signedIn() || board == null || value == null) {
            resolveOk(call, false);
            return;
        }
        PlayGames.getLeaderboardsClient(getActivity()).submitScoreImmediate(board, value)
            .addOnCompleteListener(task -> resolveOk(call, task.isSuccessful()));
    }

    /**
     * A tiered achievement is incremental with one step per percent: `setSteps` only ever raises
     * the progress and unlocks it at the last step. A single one is unlocked at 100 percent.
     */
    @PluginMethod
    public void reportAchievements(PluginCall call) {
        JSArray items = call.getArray("items");
        if (!signedIn() || items == null) {
            resolveOk(call, false);
            return;
        }
        List<Task<?>> tasks = new ArrayList<>();
        try {
            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.getJSONObject(i);
                String id = item.optString("id", "");
                int percent = Math.max(0, Math.min(100, item.optInt("percent", 0)));
                if (id.isEmpty() || percent == 0) continue;
                if (item.optBoolean("tiered", false)) {
                    tasks.add(PlayGames.getAchievementsClient(getActivity()).setStepsImmediate(id, percent));
                } else if (percent >= 100) {
                    tasks.add(PlayGames.getAchievementsClient(getActivity()).unlockImmediate(id));
                }
            }
        } catch (Exception e) {
            resolveOk(call, false);
            return;
        }
        if (tasks.isEmpty()) {
            resolveOk(call, true);
            return;
        }
        Tasks.whenAllComplete(tasks).addOnCompleteListener(done -> {
            boolean ok = true;
            for (Task<?> task : tasks) ok &= task.isSuccessful();
            resolveOk(call, ok);
        });
    }

    @PluginMethod
    public void showBoard(PluginCall call) {
        String board = call.getString("board");
        if (!signedIn() || board == null) {
            call.resolve();
            return;
        }
        PlayGames.getLeaderboardsClient(getActivity()).getLeaderboardIntent(board)
            .addOnCompleteListener(task -> showWindow(call, task, REQUEST_BOARD));
    }

    @PluginMethod
    public void showAchievements(PluginCall call) {
        if (!signedIn()) {
            call.resolve();
            return;
        }
        PlayGames.getAchievementsClient(getActivity()).getAchievementsIntent()
            .addOnCompleteListener(task -> showWindow(call, task, REQUEST_ACHIEVEMENTS));
    }

    /** The player may sign out in Google's windows or in the Play Games app meanwhile. */
    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (!started || getActivity() == null) return;
        PlayGames.getGamesSignInClient(getActivity()).isAuthenticated()
            .addOnCompleteListener(task -> setStatus(authenticated(task) ? "signed_in" : "signed_out"));
    }

    /** Google Play services are on the device and the project id of Play Games is in the build. */
    private boolean supported() {
        Activity activity = getActivity();
        if (activity == null) return false;
        int id = activity.getResources().getIdentifier("game_services_project_id", "string", activity.getPackageName());
        String project = id == 0 ? "" : activity.getString(id);
        if (!project.matches("[0-9]+") || project.matches("0+")) return false;
        return GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(activity) == ConnectionResult.SUCCESS;
    }

    private void showWindow(PluginCall call, Task<Intent> task, int request) {
        Activity activity = getActivity();
        if (task.isSuccessful() && activity != null) {
            try {
                activity.startActivityForResult(task.getResult(), request);
            } catch (Exception ignored) {
                // A window that fails to open is not the game's problem.
            }
        }
        call.resolve();
    }

    private boolean signedIn() {
        return started && "signed_in".equals(status);
    }

    private static boolean authenticated(Task<AuthenticationResult> task) {
        return task.isSuccessful() && task.getResult() != null && task.getResult().isAuthenticated();
    }

    private void setStatus(String next) {
        if (next.equals(status)) return;
        status = next;
        JSObject data = new JSObject();
        data.put("status", status);
        notifyListeners("status", data, true);
    }

    private void resolveStatus(PluginCall call) {
        JSObject result = new JSObject();
        result.put("status", status);
        call.resolve(result);
    }

    private static void resolveOk(PluginCall call, boolean ok) {
        JSObject result = new JSObject();
        result.put("ok", ok);
        call.resolve(result);
    }
}
