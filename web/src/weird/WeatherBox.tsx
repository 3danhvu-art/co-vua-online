import { type SkillCode, SKILLS_OF, type Weather } from 'shared';
import { useLocale } from '../i18n/LocaleProvider';

/** Bảng thời tiết: tên, mô tả hai kỹ năng, báo trước đợt sau, kỹ năng đang chạy, bộ đếm chết. */
export default function WeatherBox({ weather }: { weather: Weather }) {
  const { t } = useLocale();
  const name = (skill: SkillCode) => t(`weather.skill.${skill}` as const);
  const soon = weather.next !== null && weather.next - weather.ply <= 8 ? weather.next - weather.ply : null;
  const running = weather.tiles.reduce<Map<SkillCode, number>>(
    (out, tile) => out.set(tile.skill, Math.max(out.get(tile.skill) ?? 0, tile.left)),
    new Map(),
  );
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
      {(running.size > 0 || weather.pending) && (
        <ul>
          {[...running].map(([skill, left]) => <li key={skill}>{t('weather.active', name(skill), left)}</li>)}
          {weather.pending && <li>{t('weather.pending', name(weather.pending.skill))}</li>}
        </ul>
      )}
      <p>{t('weather.deaths', weather.burned, weather.fallen)}</p>
    </section>
  );
}
