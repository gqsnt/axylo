import { escapeHtml } from './markdown.mjs';

const KEYWORDS = 'as|async|await|case|class|const|declare|default|else|export|extends|false|for|from|function|if|import|in|interface|let|new|null|of|return|satisfies|switch|this|throw|true|try|type|typeof|undefined|var|void|while';
const COMMENT = String.raw`(?<comment>/\*[\s\S]*?\*/|<!--[\s\S]*?-->|(?<=^|\s)//[^\n]*)`;
const STRING = String.raw`(?<string>"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\x60(?:[^\x60\\]|\\.)*\x60)`;
const TAG = String.raw`(?<tag></?[A-Za-z][\w-]*|(?<=[\w"'}\s])/?>)`;
const NUMBER = String.raw`(?<number>(?<![\w#.-])\d[\d_]*(?:\.\d+)?(?![\w-]))`;
const KEYWORD = String.raw`(?<keyword>(?<![\w.$-])(?:${KEYWORDS})(?![\w$:-]))`;

const script = [COMMENT, STRING, KEYWORD, NUMBER];
const markup = [COMMENT, STRING, TAG, KEYWORD, NUMBER];
const LANGUAGES = {
  ts: script, js: script, mjs: script, tsx: markup, jsx: markup, vue: markup, svelte: markup,
  html: markup, css: [COMMENT, STRING, NUMBER],
};

/** Escaped HTML for `code`, with comments, strings, keywords, numbers and tags in spans the stylesheet colours. */
export function highlight(code, language) {
  const patterns = LANGUAGES[language];
  if (!patterns) return escapeHtml(code);
  let html = '';
  let end = 0;
  for (const match of code.matchAll(new RegExp(patterns.join('|'), 'gm'))) {
    const [kind] = Object.entries(match.groups).find(([, text]) => text !== undefined);
    html += `${escapeHtml(code.slice(end, match.index))}<span class="tok-${kind}">${escapeHtml(match[0])}</span>`;
    end = match.index + match[0].length;
  }
  return html + escapeHtml(code.slice(end));
}
