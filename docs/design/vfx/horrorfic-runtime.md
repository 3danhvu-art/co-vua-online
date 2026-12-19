# Horrorfic board animation

Horrorfic retains the game’s original square art, props and day/night backdrop. Its filters are decorative only; the move input, game status, analysis moves and sprite data are unchanged.

- `fx/approved/` contains the approved per-piece source frames and their hashes. Capture overlays are one second after landing, quiet moves use origin/rider sheets, idle uses the 120-frame sheet, promotions use both the chosen target and visible pawn variant. Knight arcs and queen afterimages apply only to quiet moves; capture-to-promote plays only the promotion animation.
- `fx/environment/` holds the approved perimeter, scenery accent, rare fly-bys and the floor: existing grooves and a few grains at ordinary arrivals. Ambient cues pause for moves or results. Canonical white/black winner drives stone color independently of board facing and theme.
- The two board renderers use the same playback. A live match transition starts one opening. Instead of clearing at the end it switches to the exact approved terminal art plus the short idle overlay. Reloading a finished game, changing perspective or entering/leaving review does not replay that opening. History never replaces a piece in a nonterminal past position.
- Turning VFX off removes the presentation. Reduced motion keeps the exact static final pose with no idle or moving environment. Mobile retains the existing frame policy. Timers are state-bound and do not block play.

The preview files used for art review are not game assets and are not shipped. Old art remains for unaffected callers; the legacy generic Horrorfic piece and winner layers no longer play on either match board.
