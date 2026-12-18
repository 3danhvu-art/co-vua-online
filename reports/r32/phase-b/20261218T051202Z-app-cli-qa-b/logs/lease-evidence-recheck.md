# Previous worker lease evidence

The 18 Dec run at bf47e050d96eb5c483aeee6d06703f73a35ee377 observed the settled snapshot at 11:55:05.303079 UTC+07. Its QA harness waited 10.05 s, read the game/economy again, and ran an in-memory equality assertion. It emitted the initial settled snapshot and the assertion result, not the second snapshot or its timestamp. Earlier scratch/raw staging is no longer available. Independent reproduction of the two original read timestamps is **NOT RUN / original data not retained**. No new game was run for this check. Historical W04-W01 FAIL (40P01) is unchanged.
