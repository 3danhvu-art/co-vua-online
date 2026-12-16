import { useState } from 'react';
import { ABILITY_INFO, type WeirdBreakdown, type WeirdFactors, type WeirdImpact } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import { PixelDialog } from '../ui/components';

function points(value: number) {
  return (value > 0 ? '+' : '') + (value / 100).toFixed(2);
}

function Row({ label, value }: { label: string; value: number }) {
  return <div className="wcw-score-row"><span>{label}</span><strong>{points(value)}</strong></div>;
}

function Factors({ factors }: { factors: WeirdFactors }) {
  const { t } = useLocale();
  const keys = (Object.keys(factors) as (keyof WeirdFactors)[]).filter((key) => factors[key]);
  keys.sort((a, b) => Math.abs(factors[b]) - Math.abs(factors[a]));
  return keys.length ? keys.map((key) => <Row key={key} label={t(`weirdScore.${key}`)} value={factors[key]} />)
    : <p className="wcw-note">{t('weirdScore.neutral')}</p>;
}

function Impact({ impact }: { impact: WeirdImpact }) {
  const { t } = useLocale();
  const { source, color, square, score, destinations, factors } = impact;
  const name = 'ability' in source ? ABILITY_INFO[source.ability].name
    : source.effect === 'chill' ? t('weather.tag.chill', source.remaining)
    : source.effect === 'revive' ? t('cards.tag.revive', source.remaining)
    : source.effect === 'burn' ? t('weather.tag.burn', source.remaining) : t(`weirdScore.status.${source.effect}`, source.remaining);
  return (
    <details className="wcw-impact">
      <summary>
        <strong>{points(score)}</strong>
        {t(color === 'w' ? 'white' : 'black')} · {square} · {name}
      </summary>
      {'ability' in source && <p className="wcw-note">{t(`weirdScore.rule.${source.ability}`)}</p>}
      {destinations !== 0 && <p className="wcw-note">{t('weirdScore.squares', destinations > 0 ? '+' + destinations : destinations)}</p>}
      <Factors factors={factors} />
    </details>
  );
}

function WeatherDetails({ data }: { data: WeirdBreakdown }) {
  const { t } = useLocale();
  if (!data.weather.length) return null;
  return (
    <section className="wcw-weather-score">
      <h3>{t('weirdScore.weather')}</h3>
      <p className="wcw-note">{t('weirdScore.weatherCompare')}</p>
      {data.weather.map(({ skill, squares, timing, score, factors }, index) => {
        const name = t(`weather.skill.${skill}`);
        const cells = squares.join(', ');
        return (
          <details key={index} className="wcw-impact">
            <summary>
              <strong>{points(score)}</strong>
              {'after' in timing ? t('weather.upcoming', name, timing.after, cells)
                : t('weather.active', name, timing.left) + ' · ' + cells}
            </summary>
            <p className="wcw-note">{t(`weather.desc.${skill}`)}</p>
            <Factors factors={factors} />
          </details>
        );
      })}
      {data.threats.length > 0 && <>
        <h4>{t('weirdScore.ifStill')}</h4>
        {data.threats.map(({ square, color, after, outcome, canMove }) => (
          <p key={square} className="wcw-note">
            <strong>{t(color === 'w' ? 'white' : 'black')} · {square}</strong>
            {' · '}{t(`weirdScore.hazard.${outcome}`, after)}
            {' '}{t(canMove ? 'weirdScore.canLeave' : 'weirdScore.noExit')}
          </p>
        ))}
      </>}
    </section>
  );
}

export function WeirdScoreDetails({ data, hint = false, publicCards = false, note }: {
  data: WeirdBreakdown;
  hint?: boolean;
  publicCards?: boolean;
  note?: string;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const title = t(hint ? 'weirdScore.skills' : 'weirdScore.title');
  return (
    <>
      <button type="button" className="wcw-score-open" aria-haspopup="dialog" onClick={() => setOpen(true)}>{title}</button>
      <PixelDialog open={open} className="wcw-score" title={title} onClose={() => setOpen(false)}
        actions={<button className="wc-btn" data-autofocus onClick={() => setOpen(false)}>{t('shop.show.close')}</button>}>
        {!hint && <section>
          {note && <p className="wcw-note">{note}</p>}
          <p className="wcw-note">{t('weirdScore.sign')}</p>
          {publicCards && <p className="wcw-note">{t('weirdEngine.cardMeter')}</p>}
          <Factors factors={data.factors} />
          <div className="wcw-score-total"><Row label={t('weirdScore.current')} value={data.current} /></div>
          {data.forecast === null ? !publicCards && <p className="wcw-note">{t('weirdScore.decisive')}</p> : <>
            <Row label={t('weirdScore.forecast')} value={data.forecast} />
            <div className="wcw-score-total"><Row label="Engine Point" value={data.current + data.forecast} /></div>
          </>}
        </section>}
        <WeatherDetails data={data} />
        {data.impacts.length > 0 ? <section>
          {!hint && <h3>{t('weirdScore.skills')}</h3>}
          <p className="wcw-note">{t('weirdScore.compare')}</p>
          {data.impacts.map((impact) => (
            <Impact key={impact.square + ('ability' in impact.source ? impact.source.ability : '@' + impact.source.effect)}
              impact={impact} />
          ))}
        </section> : <p className="wcw-note">{t('weirdScore.none')}</p>}
      </PixelDialog>
    </>
  );
}
