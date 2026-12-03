/** TJ's answer as rendered markdown: bold, paragraphs, links (bare URLs and emails linkified). Shared by
 *  the docked panel and the first screen, which style it through the class props. */
import ReactMarkdown from 'react-markdown';

/** Auto-close unclosed bold markers for progressive markdown rendering during streaming */
function autoCloseMarkdown(text: string): string {
  const boldCount = (text.match(/\*\*/g) || []).length;
  if (boldCount % 2 === 1) text += '**';
  return text;
}

/** Convert bare URLs in text to markdown links so ReactMarkdown renders them */
function linkifyUrls(text: string): string {
  // First: fix malformed markdown links — [text](url without closing )
  let fixed = text.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)(?:\)\s*)?/g,
    (_match, label, url) => {
      const cleanUrl = url.replace(/[.,;:!?]+$/, '');
      return `[${label}](${cleanUrl})`;
    },
  );

  // Then: linkify bare URLs not already inside markdown link syntax
  fixed = fixed.replace(
    /(https?:\/\/[^\s)]+|(?:[\w-]+\.)+(?:io|com|org|net|dev|app|co)(?:\/[^\s)]*)?)/g,
    (match, _url, offset) => {
      // Skip if inside a markdown link: check for [...]( before or [ before
      const before = fixed.slice(Math.max(0, offset - 200), offset);
      if (/\]\($/.test(before)) return match;
      if (/\[[^\]]*$/.test(before)) return match;
      return `[${match}](${match.startsWith('http') ? match : `https://${match}`})`;
    },
  );

  return fixed;
}

interface Props {
  content: string;
  /** While the reply is still streaming in: close an open bold marker so it renders progressively */
  streaming?: boolean;
  strongClass?: string;
  linkClass?: string;
  paragraphClass?: string;
}

export default function MessageMarkdown({
  content,
  streaming = false,
  strongClass = 'font-semibold text-primary',
  linkClass = 'text-primary underline hover:text-primary/80 transition-colors',
  paragraphClass = 'mb-3 last:mb-0',
}: Props) {
  return (
    <ReactMarkdown
      components={{
        strong: ({ children }) => <strong className={strongClass}>{children}</strong>,
        p: ({ children }) => <p className={paragraphClass}>{children}</p>,
        a: ({ href, children }) => (
          <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {children}
          </a>
        ),
      }}
      urlTransform={(url) => {
        // Auto-linkify emails
        if (url.includes('@') && !url.startsWith('mailto:')) return `mailto:${url}`;
        // Add https:// if missing
        if (!url.startsWith('http') && !url.startsWith('mailto:')) return `https://${url}`;
        return url;
      }}
    >
      {linkifyUrls(streaming ? autoCloseMarkdown(content) : content)}
    </ReactMarkdown>
  );
}
