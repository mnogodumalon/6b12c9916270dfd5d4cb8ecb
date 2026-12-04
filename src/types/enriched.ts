import type { Buchungen, Probestundenzeiten } from './app';

export type EnrichedProbestundenzeiten = Probestundenzeiten & {
  lehrkraftName: string;
};

export type EnrichedBuchungen = Buchungen & {
  lehrkraftName: string;
  probestundenzeitName: string;
};
