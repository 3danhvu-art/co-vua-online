/** Only set by opt-in QA wrapper; never entered by the existing weather scheduler. */
export type ThirdPlan = {kind:'pillar';squares:readonly number[]} | {kind:'slide';lanes:readonly {axis:'rank'|'file';index:number}[]};
export class WeatherDecision extends Error {}
