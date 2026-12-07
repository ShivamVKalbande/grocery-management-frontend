import { pickNames } from '../features/names/names';
import { useNamePrefs } from '../features/names/useNamePrefs';

/**
 * A product's name in the reader's language, with a smaller second name under it (their own choice, else the
 * shop's: English + मराठी for a new shop). A name the shop hasn't filled in falls back to English.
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
  const prefs = useNamePrefs();
  const n = pickNames({ name, nameHi, nameMr }, prefs);
  const Second = Tag === 'span' ? 'span' : 'div';
  return (
    <>
      <Tag className={className} lang={n.mainLang}>
        {n.main}
        {size && (
          <span lang="en" className="ml-1.5 whitespace-nowrap rounded-sm bg-paper-dim px-1.5 py-px align-middle text-xs font-medium text-ink-soft [font-stretch:100%]">
            {size}
          </span>
        )}
      </Tag>
      {n.second && (
        // Inside a span (a line of text), the second name must be a span too.
        <Second className="block text-sm text-ink-soft" lang={n.secondLang!}>
          {n.second}
        </Second>
      )}
    </>
  );
}
