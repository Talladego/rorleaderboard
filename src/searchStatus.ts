export const SEARCHING_MESSAGE = 'Searching…';
export const API_UNREACHABLE_MESSAGE = "Couldn't reach the RoR API, try again";

export function playerNotFoundMessage(name: string): string {
  return `No player named "${name}" found`;
}

export function guildNotFoundMessage(name: string): string {
  return `No guild named "${name}" found`;
}
