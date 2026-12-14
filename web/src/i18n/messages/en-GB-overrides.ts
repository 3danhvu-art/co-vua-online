import type { Messages } from './vi';

// Only regional differences; the rest of the English copy is shared.
export default {
  "guest.unlockReview": "Analyse your finished games and replay them move by move.",
  "guest.unlockTraining": "Practise with the coach, puzzles, and courses.",
  "analyzeGame": "Analyse game",
  "moveAnalyzing": ": analysing…",
  "analysisInProgress": "Analysing",
  "undefendedPiece": "Leaves a gap in the defence and risks losing material.",
  "abortedGame": "Game cancelled. Ratings unchanged.",
  "practiceAgainstStockfishInClassic": "Practise against Stockfish in Classic mode.",
  "themePreferenceHint": "Colour theme saved on this device.",
  "lobbyPractice": "Learn & practise",
  "gameCancelled": "Cancelled",
  "courseDescription": "Five interactive stages on FIDE rules, openings, defence, and endgames.",
  "defense": "Defence",
  "weirdEngine.limitFog": "There isn’t enough information to analyse the position while Fog is active.",
  "weirdEngine.limitCard": "You can still play a card, but the engine can’t analyse this action yet.",
  "weather.passStunned": "Pass (immobilised)",
  "events.0PassStunned": "{0} passes (immobilised)",
  "skin.desc.royal-crimson": "Armoured pieces and a gilded board on a red carpet. The interface takes on a velvet-red and gold palette.",
} satisfies Partial<Messages>;
