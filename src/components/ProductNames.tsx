/**
 * A product's name in English with its Marathi and Hindi names under it, so customers who don't read English
 * can still find what they want. Shows only the names the shop has filled in.
 */
export function ProductNames({
  name,
  nameMr,
  nameHi,
  className = 'font-medium',
  as: Tag = 'div',
  size,
}: {
  name: string;
  /** "200 g", "Pack of 4": shown after the name. */
  size?: string | null;
  nameMr?: string | null;
  nameHi?: string | null;
  className?: string;
  as?: 'div' | 'h3' | 'span';
}) {
  const others = [nameMr && { text: nameMr, lang: 'mr' }, nameHi && nameHi !== nameMr && { text: nameHi, lang: 'hi' }].filter(Boolean) as { text: string; lang: string }[];
  return (
    <>
      <Tag className={className}>
        {name}
        {size && <span className="ml-1.5 whitespace-nowrap rounded-sm bg-paper-dim px-1.5 py-px align-middle text-xs font-medium text-ink-soft [font-stretch:100%]">{size}</span>}
      </Tag>
      {others.length > 0 && (
        <div className="text-sm text-ink-soft">
          {others.map((o, i) => (
            <span key={o.lang} lang={o.lang}>
              {i > 0 && ' · '}
              {o.text}
            </span>
          ))}
        </div>
      )}
    </>
  );
}
