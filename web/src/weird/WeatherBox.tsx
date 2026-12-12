import { useEffect, useRef } from 'react';
import { type SkillCode, SKILLS_OF, type Weather } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';
import { warningIcon } from '../vfx';

/** Biểu tượng kỹ năng thời tiết (AI 2), cùng hình với khung cảnh báo trên ô. */
function SkillIcon({ skill }: { skill: SkillCode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const icon = warningIcon(skill, 1);
    if (!icon || !ref.current) return;
    ref.current.replaceChildren(icon);
  }, [skill]);
  return <span ref={ref} className="wcw-skill-icon" aria-hidden />;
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
  const upcoming = [weather.plan, weather.pending].filter((p) => p !== null && p.at - weather.ply >= 1 && p.at - weather.ply <= 10);
  return (
    <section className="wcw-weather" aria-label={t('weather.title')}>
      <h3>{t(`weather.${weather.kind}` as const)}</h3>
      <ul>
        {SKILLS_OF[weather.kind].map((skill) => (
          <li key={skill}>
            <b>{name(skill)}</b> — {t(`weather.desc.${skill}` as const)}
          </li>
        ))}
      </ul>
      {soon !== null && <p role="note">{t('weather.nextWave', soon)}</p>}
      {(running.size > 0 || upcoming.length > 0) && (
        <ul>
          {upcoming.map((p) => (
            <li key={`next-${p!.skill}`} className="wcw-upcoming">
              <SkillIcon skill={p!.skill} />
              {t('weather.upcoming', name(p!.skill), p!.at - weather.ply, p!.squares.map(squareName).join(', '))}
            </li>
          ))}
          {[...running].map(([skill, left]) => <li key={skill}>{t('weather.active', name(skill), left)}</li>)}
        </ul>
      )}
      <p>{t('weather.deaths', weather.burned, weather.fallen)}</p>
    </section>
  );
}
