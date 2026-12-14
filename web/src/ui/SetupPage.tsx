import { copyFor } from '../i18n/extended/copy';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  ABILITIES_PER_SIDE,
  ABILITY_CODES,
  ABILITY_INFO,
  type AbilityCategory,
  type AbilityCode,
  CARD_CODES,
  CARD_INFO,
  type CardCode,
  type CardGroup,
  type Deck,
  DECK_PRESETS,
  DECK_SIZE,
  deckErrors,
  KING_CATEGORIES,
  type Loadout,
  loadoutErrors,
  MAX_COPIES,
  MAX_PER_PIECE,
  PRESETS,
  presetFor,
} from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import type { MessageKey } from '../i18n/messages/vi';
import { pieceName } from '../weird/events';
import { ABILITY, CARD, cardArt, CATEGORY_NAME, CATEGORY_ORDER, type PieceCode } from './game-data';
import { useSkin } from './SkinProvider';
import { loadSavedDeck, loadSavedLoadout, saveSavedDeck, saveSavedLoadout } from './setupStorage';
import './setup.css';

const FILES = 'abcdefgh';
const BACK_RANK = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'] as const;
const HOME_SQUARES = [
  ...[...FILES].map((f, i) => ({ square: `${f}2`, type: 'p' as const, dark: (1 + i) % 2 === 1 })),
  ...[...FILES].map((f, i) => ({ square: `${f}1`, type: BACK_RANK[i], dark: i % 2 === 1 })),
];

const LOADOUT_PRESET_NAMES: Record<string, MessageKey> = {
  balanced: 'balanced',
  attack: 'attack',
  defense: 'defense',
};
const DECK_PRESET_NAMES: Record<string, MessageKey> = {
  balanced: 'deck.preset.balanced',
  trick: 'deck.preset.trick',
};
const CARD_GROUPS: readonly ('all' | CardGroup)[] = ['all', 'reduce', 'remove', 'convert', 'control', 'draw', 'boost'];

type Tab = 'abilities' | 'cards';

export default function SetupPage() {
  const { t } = useLocale();
  const { pieceSrc } = useSkin();
  const [showIntro, setShowIntro] = useState(false);
  const [tab, setTab] = useState<Tab>('abilities');

  // Abilities state (local)
  const [loadout, setLoadout] = useState<Loadout>(() => loadSavedLoadout('w'));
  const [selectedSquare, setSelectedSquare] = useState<string>('d2');
  const [abilityCat, setAbilityCat] = useState<'all' | AbilityCategory>('all');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Deck state (local, live 12-card data)
  const [deck, setDeck] = useState<Deck>(() => loadSavedDeck());
  const [cardGroup, setCardGroup] = useState<'all' | CardGroup>('all');

  const abErrors = useMemo(() => loadoutErrors('w', loadout), [loadout]);
  const abTotal = useMemo(() => Object.values(loadout).reduce((sum, codes) => sum + codes.length, 0), [loadout]);
  const pawnCount = useMemo(
    () => Object.entries(loadout).filter(([sq, codes]) => sq.endsWith('2') && codes.length > 0).length,
    [loadout],
  );
  const abValid = abErrors.length === 0;

  const dkErrors = useMemo(() => deckErrors(deck), [deck]);
  const dkValid = dkErrors.length === 0;

  const ownerOf = useMemo(() => {
    const map = new Map<AbilityCode, string>();
    for (const [sq, codes] of Object.entries(loadout)) {
      for (const code of codes) map.set(code, sq);
    }
    return map;
  }, [loadout]);

  const selectedEntry = HOME_SQUARES.find((s) => s.square === selectedSquare) ?? HOME_SQUARES[3];
  const selectedCodes = loadout[selectedEntry.square] ?? [];

  function flashSaved() {
    setSavedNotice(t('setup.saved'));
    window.setTimeout(() => setSavedNotice(null), 2400);
  }

  function toggleAbility(sq: string, code: AbilityCode) {
    setSavedNotice(null);
    setLoadout((current) => {
      const list = current[sq] ?? [];
      const has = list.includes(code);
      const next = { ...current };
      if (has) {
        const filtered = list.filter((c) => c !== code);
        if (filtered.length) next[sq] = filtered;
        else delete next[sq];
        return next;
      }
      if (list.length >= MAX_PER_PIECE) return current;
      const pieceType = HOME_SQUARES.find((s) => s.square === sq)?.type;
      if (pieceType === 'k' && (list.length >= 1 || !KING_CATEGORIES.includes(ABILITY_INFO[code].category))) {
        return current;
      }
      // Nếu kỹ năng đang gắn ở quân khác thì không cho trùng.
      if (Object.entries(current).some(([otherSq, codes]) => otherSq !== sq && codes.includes(code))) {
        return current;
      }
      next[sq] = [...list, code];
      return next;
    });
  }

  function handleSaveAbilities() {
    if (saveSavedLoadout(loadout)) flashSaved();
  }

  function handleSaveDeck() {
    if (saveSavedDeck(deck)) flashSaved();
  }

  const cardCounts = useMemo(() => {
    const counts: Record<CardCode, number> = Object.fromEntries(CARD_CODES.map((c) => [c, 0])) as Record<CardCode, number>;
    for (const c of deck) counts[c] = (counts[c] ?? 0) + 1;
    return counts;
  }, [deck]);

  const freeCount = useMemo(() => deck.filter((c) => !CARD_INFO[c].costsMove).length, [deck]);
  const moveCostCount = deck.length - freeCount;

  function addCard(code: CardCode) {
    if (deck.length >= DECK_SIZE || cardCounts[code] >= MAX_COPIES) return;
    setSavedNotice(null);
    setDeck((prev) => [...prev, code]);
  }

  function removeCard(code: CardCode) {
    const idx = deck.lastIndexOf(code);
    if (idx < 0) return;
    setSavedNotice(null);
    setDeck((prev) => prev.filter((_, i) => i !== idx));
  }

  const visibleAbilities = abilityCat === 'all'
    ? ABILITY_CODES
    : ABILITY_CODES.filter((code) => ABILITY_INFO[code].category === abilityCat);

  const visibleCards = cardGroup === 'all'
    ? CARD_CODES
    : CARD_CODES.filter((code) => CARD_INFO[code].group === cardGroup);

  return (
    <div className="wcsu-page">
      <header className="wc-panel wcsu-head">
        <div className="wcsu-head-copy" data-expanded={showIntro}>
          <button type="button" className="wcsu-intro-toggle" aria-expanded={showIntro}
            aria-controls="setup-intro" aria-label={t('setup.localNote')} onClick={() => setShowIntro(!showIntro)}>
            {showIntro ? '−' : '?'}
          </button>
          <div className="wcsu-head-kicker">
            <span className="wc-chip">{t('setup.localNote')}</span>
            {savedNotice && <span className="wcsu-saved-toast" role="status">{savedNotice}</span>}
          </div>
          <h1>{t('setup.title')}</h1>
          <p id="setup-intro" className="wc-hint">{t('setup.subtitle')}</p>
        </div>
        <div className="wcsu-head-actions">
          <Link className="wc-btn primary" to="/weird-bot">{t('setup.playBot')}</Link>
          <Link className="wc-btn" to="/weird">{t('setup.playLocal')}</Link>
        </div>
      </header>

      <div className="wcsu-tabs" role="tablist" aria-label={t('setup.title')}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'abilities'}
          className={`wcsu-tab${tab === 'abilities' ? ' is-active' : ''}`}
          onClick={() => setTab('abilities')}
        >
          <img className="px" src={`${import.meta.env.BASE_URL}art/icons/shield.png`} alt="" width={20} height={20} />
          <span>{t('setup.tab.abilities', abTotal)}</span>
          <span className={`wcsu-status-pill ${abValid ? 'ok' : 'warn'}`}>
            {abValid ? t('setup.ready') : t('setup.needsFix')}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'cards'}
          className={`wcsu-tab${tab === 'cards' ? ' is-active' : ''}`}
          onClick={() => setTab('cards')}
        >
          <span className="wcsu-tab-glyph" aria-hidden>✦</span>
          <span>{t('setup.tab.cards', deck.length)}</span>
          <span className={`wcsu-status-pill ${dkValid ? 'ok' : 'warn'}`}>
            {dkValid ? t('setup.ready') : t('setup.needsFix')}
          </span>
        </button>
      </div>

      {tab === 'abilities' ? (
        <section className="wcsu-panel-stack" role="tabpanel" aria-label={t('setup.tab.abilities', abTotal)}>
          <div className="wc-panel wcsu-toolbar">
            <div className="wcsu-toolbar-group" role="group" aria-label={t('loadoutEditor.presets')}>
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="wc-btn"
                  onClick={() => {
                    setSavedNotice(null);
                    setLoadout(presetFor('w', preset));
                  }}
                >
                  {LOADOUT_PRESET_NAMES[preset.id] ? t(LOADOUT_PRESET_NAMES[preset.id]) : preset.name}
                </button>
              ))}
              <button
                type="button"
                className="wc-btn"
                onClick={() => {
                  setSavedNotice(null);
                  setLoadout({});
                }}
              >
                {t('setup.clear')}
              </button>
            </div>
            <div className="wcsu-toolbar-right">
              <span className="wcsu-metric">
                {t('loadoutEditor.equipped', abTotal)} · {t('setup.pawnsCount', pawnCount)}
              </span>
              <button type="button" className="wc-btn primary" disabled={!abValid} onClick={handleSaveAbilities}>
                {t('setup.save')}
              </button>
            </div>
          </div>

          {abErrors.length > 0 && (
            <div className="wcsu-errors" role="alert">
              {abErrors.map((err) => (
                <p key={err} className="wcw-error"><b aria-hidden>!</b> {err}</p>
              ))}
            </div>
          )}

          <div className="wcsu-abilities-grid">
            <div className="wc-panel wcsu-board-card">
              <div className="wcsu-card-head">
                <h2>{t('loadoutEditor.yourPieces')}</h2>
                <p className="wc-hint">{t('setup.pickPieceHint')}</p>
              </div>
              <div className="wcsu-home-board" role="group" aria-label={t('loadoutEditor.yourPieces')}>
                {HOME_SQUARES.map(({ square, type, dark }) => {
                  const codes = loadout[square] ?? [];
                  const active = selectedEntry.square === square;
                  const label = pieceName(square, t);
                  return (
                    <button
                      key={square}
                      type="button"
                      className={`wcsu-sq${dark ? ' dark' : ''}${active ? ' is-selected' : ''}${codes.length ? ' has-ab' : ''}`}
                      aria-pressed={active}
                      aria-label={`${label}${codes.length ? `: ${codes.map((c) => copyFor(t, ABILITY[c].name)).join(', ')}` : ''}`}
                      onClick={() => setSelectedSquare(square)}
                    >
                      <span className="wcsu-sq-coord" aria-hidden>{square}</span>
                      <img className="px wcsu-sq-piece" src={pieceSrc(`w${type}` as PieceCode)} alt="" width={40} height={40} />
                      {codes.length > 0 && (
                        <span className="wcsu-sq-badges" aria-hidden>
                          {codes.map((c) => (
                            <img
                              key={c}
                              className="px"
                              src={`${import.meta.env.BASE_URL}art/icons/small/${c}.png`}
                              alt=""
                              width={14}
                              height={14}
                            />
                          ))}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="wcsu-selected-box">
                <img
                  className="px"
                  src={pieceSrc(`w${selectedEntry.type}` as PieceCode)}
                  alt=""
                  width={48}
                  height={48}
                />
                <div className="wcsu-selected-info">
                  <strong>{t('setup.selectedPiece', pieceName(selectedEntry.square, t))}</strong>
                  <div className="wcsu-selected-chips">
                    {selectedCodes.length === 0 ? (
                      <span className="wc-hint">{t('noAbilities')}</span>
                    ) : (
                      selectedCodes.map((code) => (
                        <button
                          key={code}
                          type="button"
                          className={`wcsu-equipped-chip cat-${ABILITY_INFO[code].category}`}
                          onClick={() => toggleAbility(selectedEntry.square, code)}
                          title={copyFor(t, ABILITY[code].name)}
                        >
                          <img className="px" src={`${import.meta.env.BASE_URL}art/icons/${code}.png`} alt="" width={18} height={18} />
                          <span>{copyFor(t, ABILITY[code].name)}</span>
                          <span aria-hidden>×</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="wc-panel wcsu-armory-card">
              <div className="wcsu-armory-top">
                <h2>{t('weirdAbilities')}</h2>
                <div className="wcsu-pills" role="group" aria-label={t('weirdAbilities')}>
                  <button
                    type="button"
                    className={`wcsu-pill${abilityCat === 'all' ? ' is-active' : ''}`}
                    aria-pressed={abilityCat === 'all'}
                    onClick={() => setAbilityCat('all')}
                  >
                    {t('shop.filter.all')}
                  </button>
                  {CATEGORY_ORDER.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`wcsu-pill${abilityCat === cat ? ' is-active' : ''}`}
                      aria-pressed={abilityCat === cat}
                      onClick={() => setAbilityCat(cat)}
                    >
                      {copyFor(t, CATEGORY_NAME[cat])}
                    </button>
                  ))}
                </div>
              </div>

              <div className="wcsu-ability-list" role="region" aria-label={t('weirdAbilities')} tabIndex={0}>
                {visibleAbilities.map((code) => {
                  const info = ABILITY[code];
                  const onSelected = selectedCodes.includes(code);
                  const holder = ownerOf.get(code);
                  const usedElsewhere = holder !== undefined && holder !== selectedEntry.square;
                  const kingBlocked =
                    selectedEntry.type === 'k' &&
                    (!KING_CATEGORIES.includes(info.category) || (!onSelected && selectedCodes.length >= 1));
                  const fullPiece = !onSelected && selectedCodes.length >= MAX_PER_PIECE;
                  const disabled = !onSelected && (usedElsewhere || kingBlocked || fullPiece || abTotal >= ABILITIES_PER_SIDE);
                  const lockHint = usedElsewhere
                    ? t('setup.onPiece', pieceName(holder, t))
                    : kingBlocked
                      ? t('setup.kingOnly')
                      : fullPiece
                        ? t('setup.maxPerPiece')
                        : null;

                  return (
                    <button
                      key={code}
                      type="button"
                      className={`wcsu-ab-card${onSelected ? ' is-on' : ''}${usedElsewhere ? ' is-used' : ''}`}
                      disabled={disabled}
                      aria-pressed={onSelected}
                      onClick={() => toggleAbility(selectedEntry.square, code)}
                    >
                      <div className="wcsu-ab-head">
                        <img className="px" src={`${import.meta.env.BASE_URL}art/icons/${code}.png`} alt="" width={28} height={28} />
                        <div className="wcsu-ab-title">
                          <strong>{info.name}</strong>
                          <span className={`wcsu-cat-badge cat-${info.category}`}>{info.group}</span>
                        </div>
                        <span className="wcsu-ab-check" aria-hidden>{onSelected ? '✓' : '+'}</span>
                      </div>
                      <p className="wcsu-ab-desc">{t(`abilityHint.${code}`)}</p>
                      {lockHint && <small className="wcsu-ab-lock">{lockHint}</small>}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="wcsu-panel-stack" role="tabpanel" aria-label={t('setup.tab.cards', deck.length)}>
          <div className="wc-panel wcsu-toolbar">
            <div className="wcsu-toolbar-group" role="group" aria-label={t('deck.presets')}>
              <span className="wc-chip">{t('setup.cardsDemoBadge')}</span>
              {DECK_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="wc-btn"
                  onClick={() => {
                    setSavedNotice(null);
                    setDeck(preset.deck);
                  }}
                >
                  {t('deck.preset', DECK_PRESET_NAMES[preset.id] ? t(DECK_PRESET_NAMES[preset.id]) : preset.name)}
                </button>
              ))}
              <button
                type="button"
                className="wc-btn"
                onClick={() => {
                  setSavedNotice(null);
                  setDeck([]);
                }}
              >
                {t('setup.clear')}
              </button>
            </div>
            <div className="wcsu-toolbar-right">
              <span className="wcsu-metric">
                {t('deck.chosen', deck.length, DECK_SIZE)} · {t('setup.freeVsMove', freeCount, moveCostCount)}
              </span>
              <button type="button" className="wc-btn primary" disabled={!dkValid} onClick={handleSaveDeck}>
                {t('setup.save')}
              </button>
            </div>
          </div>

          <div className="wcsu-pills" role="group" aria-label={t('deck.cards')}>
            {CARD_GROUPS.map((group) => (
              <button
                key={group}
                type="button"
                className={`wcsu-pill${cardGroup === group ? ' is-active' : ''}`}
                aria-pressed={cardGroup === group}
                onClick={() => setCardGroup(group)}
              >
                {t(`setup.cardGroup.${group}` as MessageKey)}
              </button>
            ))}
          </div>

          <div className="wcsu-cards-layout">
            <ul className="wcsu-card-grid" aria-label={t('deck.cards')}>
              {visibleCards.map((code) => {
                const name = t(CARD[code].name);
                const info = CARD_INFO[code];
                const n = cardCounts[code];
                const art = cardArt(code);
                return (
                  <li
                    key={code}
                    className={`wcsu-tcard group-${info.group}${n > 0 ? ' is-picked' : ''}`}
                    data-card={code}
                  >
                    <div className="wcsu-tcard-top">
                      <span className={`wcsu-group-chip group-${info.group}`}>
                        {t(`setup.cardGroup.${info.group}` as MessageKey)}
                      </span>
                      <span className={`wcsu-cost-chip${info.costsMove ? ' is-move' : ' is-free'}`}>
                        {info.costsMove ? t('setup.cardCostsMove') : t('setup.cardFree')}
                      </span>
                    </div>

                    <div className="wcsu-tcard-art" aria-hidden>
                      {art ? (
                        <img className="px wcsu-tcard-img" src={art} alt="" width={72} height={96} />
                      ) : (
                        <div className="wcsu-tcard-emblem">
                          <span className="wcsu-tcard-glyph">{CARD[code].glyph}</span>
                        </div>
                      )}
                      {n > 0 && <span className="wcsu-tcard-qty">×{n}</span>}
                    </div>

                    <div className="wcsu-tcard-body">
                      <h3>{name}</h3>
                      <p>{t(CARD[code].text)}</p>
                    </div>

                    <div className="wcsu-tcard-stepper">
                      <button
                        type="button"
                        className="wc-btn"
                        aria-label={t('deck.remove', name)}
                        disabled={n === 0}
                        onClick={() => removeCard(code)}
                      >
                        −
                      </button>
                      <output aria-label={t('deck.copies', name)}>{n}/{MAX_COPIES}</output>
                      <button
                        type="button"
                        className="wc-btn"
                        aria-label={t('deck.add', name)}
                        disabled={n >= MAX_COPIES || deck.length >= DECK_SIZE}
                        onClick={() => addCard(code)}
                      >
                        +
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <aside className="wc-panel wcsu-deck-rail" aria-label={t('setup.deckSummary')}>
              <div className="wcsu-deck-rail-head">
                <h2>{t('setup.deckSummary')}</h2>
                <b>{deck.length}/{DECK_SIZE}</b>
              </div>
              <div className="wcsu-progress" aria-hidden>
                <span style={{ width: `${Math.min(100, (deck.length / DECK_SIZE) * 100)}%` }} />
              </div>
              <p className="wc-hint">{t('setup.freeVsMove', freeCount, moveCostCount)}</p>

              {dkErrors.length > 0 && (
                <div className="wcsu-errors" role="alert">
                  {dkErrors.map((err) => (
                    <p key={err} className="wcw-error"><b aria-hidden>!</b> {err}</p>
                  ))}
                </div>
              )}

              {deck.length === 0 ? (
                <p className="wc-hint">{t('setup.deckEmpty')}</p>
              ) : (
                <ul className="wcsu-deck-picked">
                  {CARD_CODES.filter((code) => cardCounts[code] > 0).map((code) => {
                    const name = t(CARD[code].name);
                    return (
                      <li key={code}>
                        <span className="wcsu-picked-glyph" aria-hidden>{CARD[code].glyph}</span>
                        <span className="wcsu-picked-name">{name}</span>
                        <b>×{cardCounts[code]}</b>
                        <button
                          type="button"
                          className="wcsu-picked-rm"
                          aria-label={t('deck.remove', name)}
                          onClick={() => removeCard(code)}
                        >
                          −
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </aside>
          </div>
        </section>
      )}
    </div>
  );
}
