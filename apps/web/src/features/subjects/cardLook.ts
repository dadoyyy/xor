import {
  AtomIcon, BankIcon, BookOpenIcon, BrainIcon, BriefcaseIcon, CalculatorIcon, ChartLineUpIcon, CodeIcon, CookingPotIcon, DnaIcon, FlaskIcon, GavelIcon, GlobeHemisphereWestIcon,
  HeartbeatIcon, LampIcon, LeafIcon, LightningIcon, MoonStarsIcon, MusicNotesIcon, NotebookIcon, PaletteIcon, PawPrintIcon, PersonSimpleRunIcon, PlanetIcon, ScalesIcon,
  TranslateIcon, UsersThreeIcon, WrenchIcon, type Icon,
} from "@phosphor-icons/react";
import { getCover } from "./covers";

/** Four flat colours from the palette. The classes live in globals.css (".subject-card"). */
export type CardTone = "violet" | "sun" | "lilac" | "ink";

/** The colour and icon that go with each cover, so picking a cover also changes the card. */
const BY_COVER: Record<string, [CardTone, Icon]> = {
  "corgi-reading": ["lilac", BookOpenIcon],
  "corgi-science": ["violet", FlaskIcon],
  "corgi-math": ["sun", CalculatorIcon],
  "corgi-coding": ["ink", CodeIcon],
  "corgi-art": ["sun", PaletteIcon],
  "corgi-music": ["violet", MusicNotesIcon],
  "corgi-history": ["lilac", BankIcon],
  "corgi-language": ["lilac", TranslateIcon],
  "corgi-nature": ["violet", LeafIcon],
  "corgi-space": ["ink", PlanetIcon],
  "corgi-night-study": ["ink", LampIcon],
  "corgi-team": ["sun", UsersThreeIcon],
  "corgi-sleepy": ["lilac", MoonStarsIcon],
  "paw-pattern": ["lilac", PawPrintIcon],
  "bone-pattern": ["sun", PawPrintIcon],
  "corgi-faces": ["sun", PawPrintIcon],
  dots: ["lilac", NotebookIcon],
  stripes: ["sun", NotebookIcon],
  waves: ["lilac", NotebookIcon],
  grid: ["violet", NotebookIcon],
  sparkles: ["sun", NotebookIcon],
  confetti: ["lilac", NotebookIcon],
  checker: ["lilac", NotebookIcon],
  zigzag: ["sun", NotebookIcon],
  bubbles: ["ink", NotebookIcon],
  plain: ["lilac", NotebookIcon],
};

/** Read from the subject's name. The first match wins, so the narrow ones come first. */
const BY_NAME: [RegExp, Icon][] = [
  [/psych|behavio|neuro|cognit/i, BrainIcon],
  [/anatom|physiolog|nurs|medic|health|pathol|pharma|first aid/i, HeartbeatIcon],
  [/data struct|algorithm|program|comput|software|coding|\bweb\b|\bIT\b|database|informat/i, CodeIcon],
  [/statist|probab|econom|financ|marketing/i, ChartLineUpIcon],
  [/math|calcul|algebra|geometr|trigono|account/i, CalculatorIcon],
  [/genet|biolog|biochem|microb|zoolog/i, DnaIcon],
  [/chem|laborator|\blab\b|science/i, FlaskIcon],
  [/physics|mechanic|thermo/i, AtomIcon],
  [/electr|circuit/i, LightningIcon],
  [/botan|environ|ecolog|agricul/i, LeafIcon],
  [/astron|space/i, PlanetIcon],
  [/\blaw\b|legal|crimin|jurisp/i, GavelIcon],
  [/ethic|philos|politic|govern|constitut/i, ScalesIcon],
  [/histor|rizal|museum/i, BankIcon],
  [/geograph|world|global|social/i, GlobeHemisphereWestIcon],
  [/music|choir/i, MusicNotesIcon],
  [/\barts?\b|design|draw|paint/i, PaletteIcon],
  [/english|filipino|language|spanish|japanese|korean|french|communicat|speech/i, TranslateIcon],
  [/physical ed|\bPE\b|sport|fitness/i, PersonSimpleRunIcon],
  [/business|manage|entrepren|admin/i, BriefcaseIcon],
  [/engineer|drafting|automotive/i, WrenchIcon],
  [/cook|culinar|nutrit|food/i, CookingPotIcon],
  [/literat|reading|writing|essay/i, BookOpenIcon],
];

export function cardLook(subject: { id: string; name: string; cover: string | null }): { tone: CardTone; Icon: Icon } {
  const cover = BY_COVER[getCover(subject.cover, subject.id).id]!;
  const byName = BY_NAME.find(([words]) => words.test(subject.name))?.[1];
  return {
    tone: cover[0],
    Icon: byName ?? (subject.cover ? cover[1] : NotebookIcon),
  };
}
