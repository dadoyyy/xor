export const colors = {
  lilac: "#e9e1ff",
  ink: "#2b1b5a",
  inkSoft: "#5b5480",
  grape: "#6d3be8",
  grapeDeep: "#5223bd",
  grapeTint: "#efe9ff",
  sun: "#ffcc33",
  sunDeep: "#6b4a00",
  sunTint: "#fff1c2",
  coral: "#c8402a",
  coralTint: "#fde8e3",
  mint: "#23704a",
  mintTint: "#dff1e6",
  line: "#e4d9ff",
  white: "#ffffff",
} as const;

export const spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  6: 24,
  8: 32,
  12: 48,
  16: 64,
} as const;

export const radii = {
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  card: 20,
  full: 9999,
} as const;

export const typography = {
  fontSans: '"Onest Variable", "Segoe UI", system-ui, sans-serif',
  fontDisplay: '"Gabarito Variable", "Segoe UI", system-ui, sans-serif',
} as const;

export type ColorToken = keyof typeof colors;
export type SpacingToken = keyof typeof spacing;
export type RadiusToken = keyof typeof radii;

