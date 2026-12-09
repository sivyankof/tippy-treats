package app.tippytreats.game;

import android.app.Activity;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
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
 * player's tap, the height leaderboard, achievements and Google's windows, and the cloud copy of
 * the save on Saved Games (TippySavedGames, section 14). Ids are Google's (the game maps its own
 * ids, src/data/games/google-ids.ts). Every method resolves except a failed `cloudRead`, which
 * rejects so the game can tell it from an empty cloud.
 *
 * The SDK starts on the first `start`, not at app launch: the game calls it on Home once the first
 * run is over, so Google's sign-in sheet and welcome banner never cover the first launch and the
 * tutorial. The SDK learns the current activity only when one resumes, so right after it starts
 * the invisible GamesWakeActivity opens and closes, the game resumes, and only then the first
 * answer is asked (without it Google's windows could not open). A player without a Play Games
 * profile is not asked to make one by itself (SUPPRESS_GAME_PROFILE_CREATION in the manifest);
 * the sign-in on a tap does it.
 */
@CapacitorPlugin(name = "TippyGames")
public class TippyGamesPlugin extends Plugin {

    /** Request codes of Google's windows; Google needs startActivityForResult, no result is read. */
    private static final int REQUEST_BOARD = 9004;
    private static final int REQUEST_ACHIEVEMENTS = 9003;

    /** How long the first answer waits for the game to resume after GamesWakeActivity. */
    private static final long WAKE_TIMEOUT_MS = 2000;

    /** `unavailable` until the SDK answers the first time, then `signed_out` or `signed_in`. */
    // Written on the plugin thread and on the main thread (task listeners, resume).
    private volatile String status = "unavailable";
    private volatile boolean started = false;
    /** The first `start` waits here until the game resumed once after the SDK started. */
    private volatile Runnable afterWake;
    private final TippySavedGames savedGames = new TippySavedGames();

    @PluginMethod
    public void start(PluginCall call) {
        if (started) {
            askStatus(call);
            return;
        }
        if (!supported()) {
            resolveStatus(call);
            return;
        }
        PlayGamesSdk.initialize(getContext());
        started = true;
        afterWake = () -> askStatus(call);
        try {
            getActivity().startActivity(new Intent(getActivity(), GamesWakeActivity.class));
            getActivity().overridePendingTransition(0, 0);
        } catch (Exception e) {
            runAfterWake();
            return;
        }
        new Handler(Looper.getMainLooper()).postDelayed(this::runAfterWake, WAKE_TIMEOUT_MS);
    }

    private void askStatus(PluginCall call) {
        PlayGames.getGamesSignInClient(getActivity()).isAuthenticated()
            .addOnCompleteListener(task -> {
                setStatus(authenticated(task) ? "signed_in" : "signed_out");
                resolveStatus(call);
            });
    }

    /** Runs the waiting first answer once: on the resume after the wake, or on its timeout. */
    private void runAfterWake() {
        Runnable next = afterWake;
        afterWake = null;
        if (next != null) next.run();
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        if (!started) {
            resolveSignIn(call, false);
            return;
        }
        PlayGames.getGamesSignInClient(getActivity()).signIn()
            .addOnCompleteListener(task -> {
                boolean ok = authenticated(task);
                setStatus(ok ? "signed_in" : "signed_out");
                resolveSignIn(call, ok);
            });
    }

    /** Waits for Google to take the score; `ok` says whether it did. */
    @PluginMethod
    public void submitScore(PluginCall call) {
        String board = call.getString("board");
        // A whole number from the page arrives as an Integer, which getLong does not take.
        Object raw = call.getData().opt("value");
        Long value = raw instanceof Number ? ((Number) raw).longValue() : null;
        if (!signedIn() || board == null || value == null) {
            resolveOk(call, false);
            return;
        }
        PlayGames.getLeaderboardsClient(getActivity()).submitScoreImmediate(board, value)
            .addOnCompleteListener(task -> {
                if (!task.isSuccessful()) warn("submitScore", task);
                resolveOk(call, task.isSuccessful());
            });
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
            for (Task<?> task : tasks) {
                if (!task.isSuccessful()) warn("reportAchievements", task);
                ok &= task.isSuccessful();
            }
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

    /** Saved Games answer only for a signed-in player (Saved Games are on in Play Console). */
    @PluginMethod
    public void cloudAvailable(PluginCall call) {
        JSObject result = new JSObject();
        result.put("available", signedIn());
        call.resolve(result);
    }

    /** `{ text }` of the snapshot `key`, `{}` when there is none; rejects when Google fails. */
    @PluginMethod
    public void cloudRead(PluginCall call) {
        String key = call.getString("key");
        if (!signedIn() || key == null) {
            call.reject("Saved Games unavailable");
            return;
        }
        savedGames.read(getActivity(), key, call.getString("previousKey"), (text, error) -> {
            if (error != null) {
                Logger.warn(getLogTag(), "cloudRead failed: " + error.getMessage());
                call.reject("Saved Games read failed", error);
                return;
            }
            JSObject result = new JSObject();
            if (text != null) result.put("text", text);
            call.resolve(result);
        });
    }

    /** Writes `previous` (when given), then `text` under `key`; a conflict's losing side goes under `previousKey`. `{ ok }`. */
    @PluginMethod
    public void cloudWrite(PluginCall call) {
        String key = call.getString("key");
        String text = call.getString("text");
        String previousKey = call.getString("previousKey");
        if (!signedIn() || key == null || text == null || previousKey == null) {
            resolveOk(call, false);
            return;
        }
        savedGames.write(getActivity(), key, text, previousKey, call.getString("previous"),
            (ok, error) -> {
                if (error != null) Logger.warn(getLogTag(), "cloudWrite failed: " + error.getMessage());
                resolveOk(call, Boolean.TRUE.equals(ok));
            });
    }

    /** The player may sign out in Google's windows or in the Play Games app meanwhile. */
    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (afterWake != null) {
            runAfterWake();
            return;
        }
        if (!started || getActivity() == null) return;
        // Only a real answer changes the status: a failed check (offline) keeps the last one.
        PlayGames.getGamesSignInClient(getActivity()).isAuthenticated()
            .addOnCompleteListener(task -> {
                if (task.isSuccessful()) setStatus(authenticated(task) ? "signed_in" : "signed_out");
            });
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

    /** A failed call goes to the log only: the game treats it as not delivered and tries again later. */
    private void warn(String what, Task<?> task) {
        Exception e = task.getException();
        Logger.warn(getLogTag(), what + " failed: " + (e == null ? "cancelled" : e.getMessage()));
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

    private void resolveSignIn(PluginCall call, boolean signedIn) {
        JSObject result = new JSObject();
        result.put("signedIn", signedIn);
        result.put("status", status);
        call.resolve(result);
    }

    private static void resolveOk(PluginCall call, boolean ok) {
        JSObject result = new JSObject();
        result.put("ok", ok);
        call.resolve(result);
    }
}
