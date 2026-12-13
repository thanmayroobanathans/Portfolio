// rehype plugin: a last line of defence on rendered Markdown.
// Content is written by the site owner, but raw HTML in Markdown is still treated as untrusted:
// executable elements, event handlers and script URLs are removed, and external links are marked.
import { visit, SKIP } from 'unist-util-visit';

const BLOCKED = new Set(['script', 'iframe', 'object', 'embed', 'style', 'base', 'meta', 'link', 'form', 'frame', 'frameset', 'applet', 'template']);
const URL_ATTRS = ['href', 'src', 'action', 'formAction', 'xLinkHref', 'poster', 'cite', 'srcSet'];

export function isUnsafeUrl(v: unknown, attr = 'href'): boolean {
  if (typeof v !== 'string') return false;
  const s = v.replace(/[\u0000-\u001F\u007F\s]+/g, '').toLowerCase();
  if (s.startsWith('javascript:') || s.startsWith('vbscript:')) return true;
  if (s.startsWith('data:')) return !(attr === 'src' && /^data:image\/(png|jpe?g|gif|webp|avif);/.test(s));
  return false;
}

export function rehypeSafety(opts: { siteOrigin?: string } = {}) {
  const origin = opts.siteOrigin ?? '';
  return (tree: any) => {
    visit(tree, (node: any, index: number | undefined, parent: any) => {
      if (node.type === 'raw' && parent && index !== undefined) {
        // Raw HTML that survived parsing: drop anything that looks executable.
        if (/<\s*(script|iframe|object|embed|style|form|base|meta)\b|\son\w+\s*=|javascript:/i.test(node.value)) {
          parent.children.splice(index, 1);
          return [SKIP, index];
        }
        return;
      }
      if (node.type !== 'element') return;
      if (BLOCKED.has(node.tagName) && parent && index !== undefined) {
        parent.children.splice(index, 1);
        return [SKIP, index];
      }
      const p = node.properties ?? {};
      for (const k of Object.keys(p)) {
        if (/^on/i.test(k)) delete p[k];
        else if (URL_ATTRS.includes(k) && isUnsafeUrl(p[k], k === 'src' ? 'src' : 'href')) delete p[k];
      }
      if (node.tagName === 'a' && typeof p.href === 'string' && /^https?:\/\//i.test(p.href) && !(origin && p.href.startsWith(origin))) {
        p.rel = ['noopener', 'noreferrer'];
        p.className = [...([] as string[]).concat(p.className ?? []), 'external'];
      }
      if (node.tagName === 'img') { p.loading ??= 'lazy'; p.decoding ??= 'async'; }
      node.properties = p;
    });
  };
}
