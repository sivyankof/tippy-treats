package app.tippytreats.game;

import android.app.Activity;
import android.os.Bundle;

/**
 * An invisible activity that closes as soon as it opens (TippyGamesPlugin.start). The Play Games
 * SDK learns the game's activity only when it resumes; the SDK starts after the game is already
 * on screen, so this round trip resumes the game once and Google's sign-in windows can open over
 * it. The game only pauses (never stops), so it sees no "app in background" event.
 */
public class GamesWakeActivity extends Activity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        finish();
        overridePendingTransition(0, 0);
    }
}
