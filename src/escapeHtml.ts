import { careerLabel } from './logic';

/** Escape text for HTML text nodes and double-quoted attribute values. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Character or guild name as shown in a score-sheet heading. */
export function scoreSheetNameMarkup(name: unknown): string {
  return `<strong>${escapeHtml(name)}</strong>`;
}

/** RoR Planner gear link. The name is confined to a query value. */
export function gearPlannerHref(name: unknown): string {
  return `https://rorplanner.pages.dev/?loadCharacterA=${encodeURIComponent(String(name ?? ''))}`;
}

const CAREER_ICON_KEYS: Record<string, string> = {
  iron_breaker: 'ironbreaker',
};

export function careerIconKey(career?: string | null): string {
  if (!career) return '';
  const raw = String(career).toLowerCase();
  return CAREER_ICON_KEYS[raw] ?? raw.replace(/_/g, '-');
}

/**
 * Career icon. API career strings are encoded into the path and escaped in
 * attributes. The error fallback is read from data-fallback so the career
 * value is never placed inside the onerror script.
 */
export function careerIconHtml(career?: string | null, opts?: { lazy?: boolean; title?: boolean }): string {
  if (!career) return '';
  const key = careerIconKey(career);
  if (!key) return '';
  const seg = encodeURIComponent(key);
  const label = careerLabel(String(career));
  const remote = `https://killboard.returnofreckoning.com/images/icons/${seg}.png`;
  const local = `/icons/careers/${seg}.png`;
  const lazy = opts?.lazy ? ' loading="lazy"' : '';
  const title = opts?.title ? ` title="${escapeHtml(label)}"` : '';
  return `<img class="career-icon"${lazy} src="${escapeHtml(remote)}" alt="${escapeHtml(label)}"${title} data-fallback="${escapeHtml(local)}" onerror="this.onerror=null;this.src=this.dataset.fallback;" />`;
}
