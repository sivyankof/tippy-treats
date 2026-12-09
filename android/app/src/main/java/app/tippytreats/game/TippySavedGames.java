package app.tippytreats.game;

import android.app.Activity;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.games.GamesClientStatusCodes;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.SnapshotsClient;
import com.google.android.gms.games.snapshot.Snapshot;
import com.google.android.gms.games.snapshot.SnapshotMetadataChange;
import com.google.android.gms.tasks.Task;
import com.google.android.gms.tasks.Tasks;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * The cloud copy of the save on Google Play Games Saved Games (docs/09-services-analytics.md,
 * section 14): one snapshot per key, the text of the copy as UTF-8. The game decides between
 * copies by itself (src/core/save/cloud-merge.ts); this class only keeps Google's own conflicts
 * from losing anything.
 *
 * A conflict comes when a snapshot was changed on a device that was offline while another device
 * wrote it. It is resolved to the server's version, the one every device converges on (Google's
 * "last known good"); the other version is not thrown away but goes to the snapshot of the
 * previous copy, as when one device writes over another's copy. The device that wrote the losing
 * version still has its progress in its own save and sees the window "Two saves".
 *
 * All calls run one after the other on a thread of their own and wait for Google's answers there,
 * so a read never mixes with a write.
 */
final class TippySavedGames {

    /** Longest wait for one answer of Google; the game has its own, shorter timeout. */
    private static final long CALL_TIMEOUT_S = 30;
    /** Google: resolving a conflict may give another one; this many rounds at most. */
    private static final int MAX_RESOLVE_ROUNDS = 10;
    private static final String DESCRIPTION = "Tippy Treats";

    private final ExecutorService worker = Executors.newSingleThreadExecutor();

    interface Done<T> {
        void call(T value, Exception error);
    }

    /** The text under `key`, or null when there is no snapshot or it is empty. */
    void read(Activity activity, String key, String previousKey, Done<String> done) {
        worker.execute(() -> {
            try {
                done.call(readNow(client(activity), key, previousKey), null);
            } catch (Exception e) {
                done.call(null, e);
            }
        });
    }

    /**
     * Writes `previous` under `previousKey` first (when given), then `text` under `key`; the losing
     * side of a conflict goes under `previousKey` too. False when
     * the main snapshot turned out to be in conflict: it is resolved, nothing is written over it,
     * and the game reads the cloud again before its next write. A failed call throws, never false.
     */
    void write(Activity activity, String key, String text, String previousKey, String previous,
               Done<Boolean> done) {
        worker.execute(() -> {
            try {
                SnapshotsClient client = client(activity);
                if (previous != null) putPrevious(client, previousKey, previous);
                done.call(writeNow(client, key, text, previousKey), null);
            } catch (Exception e) {
                done.call(false, e);
            }
        });
    }

    private static SnapshotsClient client(Activity activity) {
        if (activity == null) throw new IllegalStateException("no activity");
        return PlayGames.getSnapshotsClient(activity);
    }

    private static String readNow(SnapshotsClient client, String key, String previousKey)
        throws Exception {
        SnapshotsClient.DataOrConflict<Snapshot> opened;
        try {
            opened = await(client.open(key, false, SnapshotsClient.RESOLUTION_POLICY_MANUAL));
        } catch (ApiException e) {
            if (e.getStatusCode() == GamesClientStatusCodes.SNAPSHOT_NOT_FOUND) return null;
            throw e;
        }
        Snapshot snapshot = resolve(client, opened, previousKey);
        byte[] bytes = snapshot.getSnapshotContents().readFully();
        await(client.discardAndClose(snapshot));
        return bytes == null || bytes.length == 0 ? null : new String(bytes, StandardCharsets.UTF_8);
    }

    /**
     * Writes `text` under `key` unless the snapshot turned out to be in conflict: then the
     * conflict is resolved (its losing version kept under `loserKey`), nothing is written, false.
     */
    private static boolean writeNow(SnapshotsClient client, String key, String text, String loserKey)
        throws Exception {
        SnapshotsClient.DataOrConflict<Snapshot> opened =
            await(client.open(key, true, SnapshotsClient.RESOLUTION_POLICY_MANUAL));
        boolean conflict = opened.isConflict();
        Snapshot snapshot = resolve(client, opened, loserKey);
        if (conflict) {
            await(client.discardAndClose(snapshot));
            return false;
        }
        commit(client, snapshot, text);
        return true;
    }

    /** The previous copy under `key`: whatever the server holds there gives way to `text`. */
    private static void putPrevious(SnapshotsClient client, String key, String text) throws Exception {
        SnapshotsClient.DataOrConflict<Snapshot> opened =
            await(client.open(key, true, SnapshotsClient.RESOLUTION_POLICY_MANUAL));
        commit(client, resolve(client, opened, null), text);
    }

    private static void commit(SnapshotsClient client, Snapshot snapshot, String text) throws Exception {
        snapshot.getSnapshotContents().writeBytes(text.getBytes(StandardCharsets.UTF_8));
        SnapshotMetadataChange change = new SnapshotMetadataChange.Builder()
            .setDescription(DESCRIPTION)
            .build();
        await(client.commitAndClose(snapshot, change));
    }

    /**
     * The open snapshot once every conflict is resolved to the server's version. A losing version
     * that differs from it is first written under `loserKey`, when one is given.
     */
    private static Snapshot resolve(SnapshotsClient client,
                                    SnapshotsClient.DataOrConflict<Snapshot> opened,
                                    String loserKey) throws Exception {
        for (int round = 0; round < MAX_RESOLVE_ROUNDS; round++) {
            if (!opened.isConflict()) return opened.getData();
            SnapshotsClient.SnapshotConflict conflict = opened.getConflict();
            Snapshot server = conflict.getSnapshot();
            byte[] kept = server.getSnapshotContents().readFully();
            byte[] losing = conflict.getConflictingSnapshot().getSnapshotContents().readFully();
            if (loserKey != null && losing != null && losing.length > 0 && !Arrays.equals(kept, losing)) {
                putPrevious(client, loserKey, new String(losing, StandardCharsets.UTF_8));
            }
            opened = await(client.resolveConflict(conflict.getConflictId(), server));
        }
        throw new IllegalStateException("snapshot conflict not resolved");
    }

    /** Google's answer, or the ApiException it failed with. */
    private static <T> T await(Task<T> task) throws Exception {
        try {
            return Tasks.await(task, CALL_TIMEOUT_S, TimeUnit.SECONDS);
        } catch (ExecutionException e) {
            Throwable cause = e.getCause();
            if (cause instanceof Exception) throw (Exception) cause;
            throw e;
        }
    }
}
