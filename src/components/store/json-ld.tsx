export function JsonLd({ data }: { data: unknown }) {
  // Content is built from our own database fields and JSON-escaped; "<" is escaped to prevent </script> injection.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
