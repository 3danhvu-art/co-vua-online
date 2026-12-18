import { useState } from 'react';
import { parseSquare, type SkillCode, type Weather, type WeirdState } from 'shared';
import { forecastStage, skillTiles, type WeatherFeedback } from './weatherPresentation';
import { warningsOf } from './vfxPlan';
import { useLocale } from '../i18n/LocaleProvider';

export function WeatherIcon({ code, small = false }: { code: Weather['kind'] | SkillCode; small?: boolean }) {
  const size = small ? 16 : 24;
  return <img className="wcw-weather-icon" src={`${import.meta.env.BASE_URL}art/icons/weather/${code}.png`} width={size} height={size} alt="" />;
}

/** Same skill card before, during and after activation. Counters are supplied by the active board, not by UI timers. */
export default function WeatherBox({ weather, feedback = null }: { weather: Weather; feedback?: WeatherFeedback | null }) {
  const { t } = useLocale();
  const soon = weather.next !== null && weather.next - weather.ply <= weather.warn ? weather.next - weather.ply : null;
  const current = feedback?.kind === weather.kind ? feedback : null;
  return (
    <section className="wcw-weather" data-weather-kind={weather.kind} aria-label={t('weather.title')}>
      <h3 className="wcw-weather-line"><WeatherIcon code={weather.kind} /> <span>{t(`weather.${weather.kind}` as const)}</span></h3>
      {soon !== null && <p role="note">{t('weather.nextWave', soon)}</p>}
      <ul className="wcw-weather-skills" role="list">
        {skillTiles(weather).map(({ skill, next, active }) => {
          const name = t(`weather.skill.${skill}` as const);
          const activated = current?.activated.includes(skill);
          const expired = current?.expired.includes(skill);
          const status = activated ? 'activated' : active ? 'active' : next.length ? 'forecast' : expired ? 'expired' : 'calm';
          return (
            <li key={skill} className="wcw-weather-line wcw-weather-skill" data-weather-state={status}
              data-weather-skill={skill} data-forecast-stage={next.length ? forecastStage(next[0].left) : undefined}>
              <WeatherIcon code={skill} />
              <div className="wcw-weather-info">
                <b>{name}</b>
                <p>{t(`weather.desc.${skill}` as const)}</p>
                {activated && <span className="wcw-weather-pill">{t('weather.stateActivated')}</span>}
                {active > 0 && <span className="wcw-weather-pill" data-status="active">{t('weather.stateActive')} <span>{t('weather.active', name, active)}</span></span>}
                {next.map(p => (<span className="wcw-weather-pill" data-status="forecast" key={`${p.at}:${p.squares.join(',')}`}>
                  {t('weather.stateForecast')} <span>{t('weather.upcoming', name, p.left, p.squares.join(', '))}</span>
                </span>))}
                {expired && <span className="wcw-weather-pill" data-status="expired">{t('weather.stateExpired')}</span>}
              </div>
            </li>
          );
        })}
      </ul>
      <p>{t('weather.deaths', weather.burned, weather.fallen)}</p>
    </section>
  );
}

export function WeatherRimCue({ feedback }: { feedback: WeatherFeedback | null }) {
  const { t } = useLocale();
  const active = feedback?.activated ?? [];
  return <div className="wcw-weather-cue" aria-live="polite" aria-atomic="true" data-weather-kind={feedback?.kind}>
    {active.length > 0 && feedback && <div className="wcw-weather-cue-strip" key={feedback.id} data-weather-cue={active.join(',')}>
      <span>{t('weather.stateActivated')}</span>
      {active.map(code => <strong key={code}><WeatherIcon code={code} small />{t(`weather.skill.${code}` as const)}</strong>)}
    </div>}
  </div>;
}

export function useSquareInspection() {
  const [picked, setPicked] = useState<{ square: string } | null>(null);
  const [preview, previewSquare] = useState<string | null>(null);

  function inspectSquare(square: string) {
    setPicked({ square });
    previewSquare(null);
  }

  return { picked, square: preview ?? picked?.square, inspectSquare, previewSquare };
}

export function WeatherSquareInfo({ state, square, announce }: {
  state: WeirdState;
  square: string;
  announce: boolean;
}) {
  const { t } = useLocale();
  const index = parseSquare(square);
  const active = state.weather?.tiles.filter((tile) => index !== null && tile.squares.includes(index)) ?? [];
  const warnings = warningsOf(state).filter((warning) => warning.squares.includes(square));
  const details = [
    ...active.map(({ skill, left }) => ({
      skill, label: t('weather.active', t(`weather.skill.${skill}`), left), warning: false,
    })),
    ...warnings.map(({ skill, movesLeft }) => ({
      skill, label: t('weather.squareWarning', t(`weather.skill.${skill}`), movesLeft), warning: true,
    })),
  ];

  return (
    <section className="wc-panel wcw-square-info" aria-label={t('weather.square', square)} aria-live={announce ? 'polite' : 'off'}>
      <h3>{t('weather.square', square)}</h3>
      {details.length === 0 ? <p>{t('weather.calm')}</p> : (
        <ul>
          {details.map(({ skill, label, warning }) => (
            <li key={label} className="wcw-weather-line" data-warning={warning || undefined}>
              <WeatherIcon code={skill} />
              <div><strong>{label}</strong><p>{t(`weather.desc.${skill}`)}</p></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
