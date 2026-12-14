import type { LegalTranslation } from './types';

export default {
  "ui": {
    "pageTitle": "Terms, Rules & Legal Information",
    "description": "Read the user agreement, fair play rules, privacy policy and open-source licenses that apply to WeirdChess.",
    "versionLine": "Version {version} · Updated {date}",
    "tabsLabel": "Legal sections",
    "summaryLabel": "At a glance",
    "effectiveLine": "Effective {date} · Applies to registered accounts and guest play.",
    "guide": "Read the game guide",
    "settings": "Back to Settings"
  },
  "sections": {
    "terms": {
      "label": "Terms of Use",
      "shortLabel": "Terms",
      "title": "Terms of Use & User Agreement",
      "subtitle": "These terms apply to everyone who uses WeirdChess, including guests and registered players.",
      "summary": [
        "By accessing WeirdChess, trying guest mode or creating an account, you confirm that you have read and accepted these terms.",
        "Wpoint, board skins and cosmetic items are virtual game content and have no cash value.",
        "WeirdChess may update features, rebalance game modes or take action against accounts that violate the Fair Play Rules."
      ]
    },
    "rules": {
      "label": "Fair Play Rules",
      "shortLabel": "Fair Play",
      "title": "Community Rules & Fair Play",
      "subtitle": "These rules help keep Classic Chess and WeirdChess fair and transparent for everyone.",
      "summary": [
        "You must not use a chess engine, an automated bot or software that suggests moves while playing against another person.",
        "Stalling, repeatedly abandoning games on purpose, fixing results or deliberately lowering your Elo rating (sandbagging) is prohibited.",
        "If the game-integrity system detects cheating, it may cancel results, deduct rating points or ban an account."
      ]
    },
    "privacy": {
      "label": "Privacy Policy",
      "shortLabel": "Privacy",
      "title": "Privacy Policy & Your Data",
      "subtitle": "Find out which data is kept on our servers and which stays in your browser.",
      "summary": [
        "WeirdChess keeps only the data needed to run accounts, Elo ratings, game history and the Wpoint wallet and skins.",
        "Appearance, sound and language preferences, as well as guest progress, are stored on your device using localStorage.",
        "We do not sell or rent your personal information, or share it with third parties for advertising."
      ]
    },
    "licenses": {
      "label": "Licenses & Copyright",
      "shortLabel": "Licenses",
      "title": "Licenses & Open-Source Components",
      "subtitle": "Copyright information for the core technology, chess engine and fonts used on WeirdChess.",
      "summary": [
        "The Stockfish engine runs entirely in your browser using a Web Worker and is licensed under the GNU GPL v3.0.",
        "Pixelify Sans, VT323 and Be Vietnam Pro are distributed under the SIL Open Font License 1.1.",
        "Other open-source web interface libraries are used under their respective MIT or BSD licenses."
      ]
    }
  },
  "articles": {
    "terms-1": {
      "heading": "Article 1. Scope and acceptance",
      "body": [
        "WeirdChess offers Classic Chess, WeirdChess (with hidden abilities, spell cards and weather), play against Stockfish, courses, puzzles and game analysis in your browser.",
        "By continuing to use the site or choosing to create an account, you agree to follow these Terms of Use and the accompanying community rules."
      ]
    },
    "terms-2": {
      "heading": "Article 2. Accounts and guest mode",
      "body": [
        "In guest mode (/guest), you can play against a bot with limited options or play on the same device without registering. Progress is stored temporarily in your browser.",
        "If you register, you are responsible for keeping your email address and password secure. You must not share, buy or sell accounts in any form.",
        "Do not create additional accounts to gain Wpoint unfairly, manipulate Elo ratings or evade penalties."
      ]
    },
    "terms-3": {
      "heading": "Article 3. Virtual items: Wpoint, skins and shop transactions",
      "body": [
        "Wpoint and the board skins, piece skins and effects in the shop are digital items for use only in WeirdChess.",
        "Virtual items have no real-world monetary value and cannot be transferred between accounts or redeemed for cash.",
        "A skin unlock paid for with Wpoint is final once the system confirms that the skin has been added to your account."
      ]
    },
    "terms-4": {
      "heading": "Article 4. Intellectual property",
      "body": [
        "The WeirdChess project owns the pixel-art interface, exclusive skins, ability designs, card system and application source code, except for the open-source components listed in Licenses.",
        "Do not copy or redistribute proprietary artwork or audio for commercial purposes without written permission."
      ]
    },
    "terms-5": {
      "heading": "Article 5. Service changes, maintenance and termination",
      "body": [
        "We may upgrade the service, take it offline briefly for maintenance, adjust the balance of WeirdChess or change the shop’s contents to maintain a stable experience.",
        "Serious violations of the Terms or Fair Play Rules may result in loss of access to ranked play or a permanent account ban."
      ]
    },
    "rules-1": {
      "heading": "Article 1. Cheating and outside assistance",
      "body": [
        "The site’s built-in Stockfish engine may only be used in local training modes: bot games, Coach, courses, puzzles and post-game analysis.",
        "In ranked and casual online games, you must not use engines, external opening tables or automated scripts, or ask someone else to play your moves."
      ]
    },
    "rules-2": {
      "heading": "Article 2. Sportsmanship and disruption",
      "body": [
        "Do not deliberately let the clock run out when you are clearly losing (stalling). Use the Resign button if you want to end the game.",
        "Do not arrange wins and losses with another player (win-trading) or deliberately lose quickly to lower your Elo rating and match with weaker opponents (sandbagging)."
      ]
    },
    "rules-3": {
      "heading": "Article 3. Display names and respectful conduct",
      "body": [
        "Display names (3–20 characters) must not include abusive, hateful or unlawful content, or impersonate a member of the administration team.",
        "If a display name is inappropriate, we may ask the player to change it or reset it to the default."
      ]
    },
    "rules-4": {
      "heading": "Article 4. Review and enforcement",
      "body": [
        "For ranked games, we check move integrity and the timing records on the server.",
        "Depending on the violation, the system may (1) issue a warning and cancel the game result, (2) temporarily restrict ranked matchmaking or (3) permanently ban the account."
      ]
    },
    "privacy-1": {
      "heading": "Article 1. Account data stored on our servers (Supabase)",
      "body": [
        "When you register, the system stores the email address used for verification, display name, Elo rating, game history, puzzle and course progress, Wpoint balance and a list of owned skins.",
        "Supabase Auth uses one-way hashing for passwords. The people who operate WeirdChess cannot see your original password."
      ]
    },
    "privacy-2": {
      "heading": "Article 2. Data stored in your browser (localStorage)",
      "body": [
        "Settings such as the light or dark theme, language, sound pack, motion settings, your Weird ability loadout and whether you have read events are saved directly in your browser.",
        "If you use guest mode (/guest), temporary progress stays on your current device. Clearing your browser data deletes that progress."
      ]
    },
    "privacy-3": {
      "heading": "Article 3. How we use and protect data",
      "body": [
        "Data is used only for matchmaking, syncing learning progress, keeping Elo ratings fair, preventing sign-up spam and restoring sign-in sessions.",
        "We use database row-level security (RLS) so each account can read and write only data within its authorized scope."
      ]
    },
    "privacy-4": {
      "heading": "Article 4. Your rights over your data",
      "body": [
        "You can view your game history, change display and audio settings, or sign out at any time in Settings.",
        "To request permanent deletion of your account and associated personal data, contact the project’s support channel."
      ]
    },
    "licenses-1": {
      "heading": "Article 1. Stockfish chess engine (GNU GPL v3.0)",
      "body": [
        "Bot games, Coach, courses and game analysis use Stockfish compiled to WebAssembly/JS and run it directly in your browser.",
        "Stockfish is free and open-source software released under version 3 of the GNU General Public License (GPL-3.0)."
      ]
    },
    "licenses-2": {
      "heading": "Article 2. Fonts (SIL OFL 1.1)",
      "body": [
        "WeirdChess uses Pixelify Sans, VT323 (with pixel glyphs for Vietnamese) and Be Vietnam Pro under the SIL Open Font License 1.1.",
        "Copies of the font licenses are bundled in the application’s static assets directory (/ui/fonts/)."
      ]
    },
    "licenses-3": {
      "heading": "Article 3. Application libraries",
      "body": [
        "The application uses React, React Router, chess.js, Vite and the Supabase JS Client under their respective open-source license terms."
      ]
    },
    "licenses-4": {
      "heading": "Article 4. Contact and credits",
      "body": [
        "Two check sounds in the Pet skin were cut, retimed, filtered and level-adjusted from “Barking of a dog 2” by Amada44 (rook) and “Nymphicus hollandicus call” by ZooFari (knight) on Wikimedia Commons.",
        "The two remixes are shared under CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/). Original sources and recording links are listed at /audio/sfx/skins/SOURCES.md.",
        "For feedback on these terms, a fair play report or a copyright question, contact the development team through the official WeirdChess repository."
      ]
    }
  }
} satisfies LegalTranslation;
