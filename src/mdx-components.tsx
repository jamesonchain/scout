import type { MDXComponents } from "mdx/types";
import Link from "next/link";

/**
 * Global MDX components. Styling comes from the Prose wrapper around each
 * post; here internal links become client-side Links and external links open
 * safely.
 */
const components: MDXComponents = {
  a: ({ href = "", children, ...props }) =>
    href.startsWith("/") ? (
      <Link href={href} {...props}>
        {children}
      </Link>
    ) : (
      <a href={href} rel="noopener noreferrer" {...props}>
        {children}
      </a>
    ),
  blockquote: (props) => <blockquote className="my-6 border-l-2 border-brand pl-4 text-muted-foreground" {...props} />,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
