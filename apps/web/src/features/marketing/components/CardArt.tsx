const INK = "#2b1b5a", VIOLET = "#6d3be8", LILAC = "#c9b6ff", SUN = "#ffcc33", CORAL = "#f2695c", PEACH = "#ffb9a8", WHITE = "#fff";

function Face({ x, y, s = 1, color = INK }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={-6} r={2.4} fill={color} /><circle cx={6} r={2.4} fill={color} />
      <path d="M-3.500 3.500q3.500 4 7 0" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}
const Axes = () => <path d="M16 12V84H90" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />;
const Ball = ({ x, y }: { x: number; y: number }) => <><circle cx={x} cy={y} r={15} fill={SUN} /><Face x={x} y={y - 1} /></>;

/** Small drawings for the study cards on the welcome page. */
const ART = {
  body: <><path d="M50 36C62 18 92 24 92 50S62 82 50 64C38 82 8 76 8 50S38 18 50 36Z" fill={WHITE} /><circle cx={30} cy={50} r={13} fill={CORAL} /><circle cx={70} cy={50} r={13} fill={CORAL} /><Face x={30} y={48} s={0.9} /><Face x={70} y={48} s={0.9} /></>,
  apart: <><ellipse cx={50} cy={50} rx={49} ry={34} fill={SUN} /><path d="M10 50 50 27 90 50 50 73Z" fill="none" stroke={WHITE} strokeWidth={3} strokeLinejoin="round" /><g fill="none" strokeWidth={11} strokeLinecap="round"><path d="M40 33Q14 50 40 67" stroke={VIOLET} /><path d="M60 33Q86 50 60 67" stroke={CORAL} /></g><Face x={28} y={49} s={0.55} color={WHITE} /><Face x={72} y={49} s={0.55} color={WHITE} /></>,
  four: <>{[[29, 29], [71, 29], [29, 71], [71, 71]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={19} fill={i % 3 ? VIOLET : WHITE} /><Face x={x} y={y - 2} color={i % 3 ? WHITE : INK} /></g>)}</>,
  year: <><rect x={14} y={18} width={72} height={70} rx={11} fill={WHITE} /><path d="M25 18H75Q86 18 86 29V40H14V29Q14 18 25 18Z" fill={VIOLET} /><path d="M33 10V25M67 10V25" stroke={INK} strokeWidth={6} strokeLinecap="round" /><Face x={50} y={61} s={1.500} /></>,
  book: <><path d="M50 26C38 16 20 15 8 20V78C20 73 38 74 50 84 62 74 80 73 92 78V20C80 15 62 16 50 26Z" fill={VIOLET} /><path d="M50 24C40 16 25 14 14 18V71C25 67 40 68 50 77Z" fill={LILAC} /><path d="M50 24C60 16 75 14 86 18V71C75 67 60 68 50 77Z" fill={SUN} /><Face x={68} y={44} /><path d="M23 33q9-2 17 3M23 45q9-2 17 3" fill="none" stroke={VIOLET} strokeWidth={4} strokeLinecap="round" /></>,
  place: <><path d="M8 66 34 56 66 68 92 58V86L66 94 34 84 8 92Z" fill={WHITE} /><path d="M34 56V84M66 68V94" stroke={LILAC} strokeWidth={4} /><path d="M50 74C32 54 25 45 25 32A25 25 0 0 1 75 32C75 45 68 54 50 74Z" fill={CORAL} /><Face x={50} y={31} s={1.300} /></>,
  flat: <><Axes /><path d="M22 58H86" stroke={VIOLET} strokeWidth={6} strokeLinecap="round" /><Ball x={55} y={40} /></>,
  wave: <><Axes /><path d="M20 50C30 20 42 20 53 50S76 80 88 50" fill="none" stroke={VIOLET} strokeWidth={6} strokeLinecap="round" /><Ball x={37} y={13.500} /></>,
  slope: <><Axes /><path d="M20 78C50 76 70 60 84 20" fill="none" stroke={VIOLET} strokeWidth={6} strokeLinecap="round" /><path d="M44 88 92 40" stroke={PEACH} strokeWidth={5} strokeLinecap="round" /><Ball x={50} y={49} /></>,
};
export type CardArtName = keyof typeof ART;

export default function CardArt({ name, className = "" }: { name: CardArtName; className?: string }) {
  return <svg viewBox="0 0 100 100" aria-hidden className={`overflow-visible ${className}`}>{ART[name]}</svg>;
}
