/**
 * Links inside running text: a soft gold highlight instead of an underline,
 * so they still stand out without relying on colour alone.
 */
export const textLinkClass =
  "rounded bg-yellow-200/10 box-decoration-clone px-1 py-0.5 font-medium text-yellow-200 outline-none ring-yellow-300 transition-colors hover:bg-yellow-200/25 hover:text-yellow-100 focus-visible:ring-2";

/** The same look for the links inside a `prose` block. */
export const proseLinkClass =
  "prose-a:rounded prose-a:bg-yellow-200/10 prose-a:box-decoration-clone prose-a:px-1 prose-a:py-0.5 prose-a:font-medium prose-a:text-yellow-200 prose-a:no-underline prose-a:outline-none prose-a:ring-yellow-300 prose-a:transition-colors hover:prose-a:bg-yellow-200/25 hover:prose-a:text-yellow-100 focus-visible:prose-a:ring-2";
