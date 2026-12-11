export default function Loading() {
  return (
    <div className="container-page py-10" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-10 w-64" />
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (<div key={i} className="space-y-2"><div className="skeleton aspect-square w-full" /><div className="skeleton h-4 w-3/4" /><div className="skeleton h-4 w-1/3" /></div>))}
      </div>
    </div>
  );
}
