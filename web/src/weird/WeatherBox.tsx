import { useState } from 'react';
import { parseSquare, type SkillCode, SKILLS_OF, type Weather, type WeirdState } from 'shared';
import { warningsOf } from './vfxPlan';
import { useLocale } from '../i18n/LocaleProvider';

function WeatherIcon({ code }: { code: Weather['kind'] | SkillCode }) {
  return <img className="wcw-weather-icon" src={`${import.meta.env.BASE_URL}art/icons/weather/${code}.png`} width={24} height={24} alt="" />;
}

const squareName = (i: number) => 'abcdefgh'[i % 8] + (Math.floor(i / 8) + 1);

/** Bảng thời tiết: tên, mô tả hai kỹ năng, báo trước đợt sau, kỹ năng sắp tới và ô của nó, kỹ năng đang chạy, bộ đếm chết. */
export default function WeatherBox({ weather }: { weather: Weather }) {
  const { t } = useLocale();
  const name = (skill: SkillCode) => t(`weather.skill.${skill}` as const);
  const soon = weather.next !== null && weather.next - weather.ply <= weather.warn ? weather.next - weather.ply : null;
  const running = weather.tiles.reduce<Map<SkillCode, number>>(
    (out, tile) => out.set(tile.skill, Math.max(out.get(tile.skill) ?? 0, tile.left)),
    new Map(),
  );
  // Luật 2026-12-12: kỹ năng sắp phát động và ô của nó công khai từ 8–10 nước trước.
  const upcoming = [weather.plan, weather.pending].filter((p): p is NonNullable<Weather['plan']> => p !== null && p.at - weather.ply >= 1 && p.at - weather.ply <= 10);
  return (
    <section className="wcw-weather" aria-label={t('weather.title')}>
      <h3 className="wcw-weather-line"><WeatherIcon code={weather.kind} /> <span>{t(`weather.${weather.kind}` as const)}</span></h3>
      <ul role="list">
        {SKILLS_OF[weather.kind].map((skill) => (
          <li key={skill} className="wcw-weather-line">
            <WeatherIcon code={skill} />
            <span><b>{name(skill)}</b> — {t(`weather.desc.${skill}` as const)}</span>
          </li>
        ))}
      </ul>
      {soon !== null && <p role="note">{t('weather.nextWave', soon)}</p>}
      {(running.size > 0 || upcoming.length > 0) && (
        <ul role="list">
          {upcoming.map((p) => (
            <li key={`next-${p.skill}`} className="wcw-weather-line">
              <WeatherIcon code={p.skill} />
              <span>{t('weather.upcoming', name(p.skill), p.at - weather.ply, p.squares.map(squareName).join(', '))}</span>
            </li>
          ))}
          {[...running].map(([skill, left]) => (
            <li key={skill} className="wcw-weather-line">
              <WeatherIcon code={skill} />
              <span>{t('weather.active', name(skill), left)}</span>
            </li>
          ))}
        </ul>
      )}
      <p>{t('weather.deaths', weather.burned, weather.fallen)}</p>
    </section>
  );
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
