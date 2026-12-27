/** Placeholders shaped like the subject tabs, so nothing jumps when the content arrives. */
const Head = ({ button = true }: { button?: boolean }) => (
  <div className="flex h-11 items-center justify-between gap-3">
    <div className="skeleton h-8 w-40" />
    {button && <div className="skeleton h-11 w-32" />}
  </div>
);

const Rows = ({ rows }: { rows: number }) => (
  <div className="mt-4 divide-y divide-line border-y border-line">
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="flex items-center gap-4 py-4">
        <div className="skeleton size-12 shrink-0" />
        <div className="grid flex-1 gap-2"><div className="skeleton h-5 w-1/2" /><div className="skeleton h-4 w-1/3" /></div>
      </div>
    ))}
  </div>
);

const Loading = ({ children }: { children: React.ReactNode }) => <div className="fade-in" aria-busy="true" aria-label="Loading">{children}</div>;

export function FilesSkeleton() {
  return <Loading><div className="skeleton h-36 !rounded-card" /><div className="mt-7"><Head /><Rows rows={3} /></div></Loading>;
}

export function ListSkeleton({ rows = 4, button = true }: { rows?: number; button?: boolean }) {
  return <Loading><Head button={button} /><Rows rows={rows} /></Loading>;
}

export function DecksSkeleton() {
  return <Loading><Head /><div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-44 !rounded-card" />)}</div></Loading>;
}

export function RankingSkeleton() {
  return (
    <Loading>
      <Head button={false} />
      <div className="mx-auto mt-10 grid max-w-lg grid-cols-3 items-end gap-2">{["h-24", "h-36", "h-20"].map((h) => <div key={h} className={`skeleton ${h}`} />)}</div>
      <Rows rows={3} />
    </Loading>
  );
}
