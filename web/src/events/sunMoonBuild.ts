// The production frontend stays on the reviewed preview until release is explicitly enabled.
export const sunMoonAccountEventConfigured = import.meta.env.VITE_SUN_MOON_ACCOUNT_EVENT === 'true';

export const isSunMoonPrizeSkin = (id: string) => id === 'sun-moon-day-prize' || id === 'sun-moon-night-prize';
