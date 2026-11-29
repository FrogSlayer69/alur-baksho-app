// XSS-Safe Discord-Style Rich Text, Code Block (`js/c/py/...`), Link, Spoiler, & Tenor GIF/Sticker Renderer
// Used across Posts, Nested Comments, and Realtime Box Chat in Alur Baksho V2.

const CODE_KEYWORDS = new Set([
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do', 'switch', 'case',
  'break', 'continue', 'class', 'extends', 'new', 'async', 'await', 'try', 'catch', 'finally', 'throw',
  'import', 'from', 'export', 'default', 'true', 'false', 'null', 'undefined', 'void', 'int', 'float',
  'double', 'char', 'long', 'short', 'unsigned', 'signed', 'struct', 'typedef', 'enum', 'sizeof',
  'include', 'define', 'def', 'elif', 'None', 'True', 'False', 'lambda', 'yield', 'with', 'as', 'in',
  'is', 'not', 'and', 'or', 'pass', 'global', 'public', 'private', 'protected', 'static', 'select',
  'where', 'insert', 'update', 'delete', 'create', 'table'
]);

function mdEscape(raw = '') {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeHttpUrl(url = '') {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

function isSafeMediaUrl(url = '') {
  if (!isSafeHttpUrl(url)) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname.endsWith('tenor.com') ||
      parsed.hostname.endsWith('giphy.com') ||
      parsed.hostname.endsWith('supabase.co') ||
      /\.(gif|webp|png|jpe?g)$/i.test(parsed.pathname)
    );
  } catch (_) {
    return false;
  }
}

function highlightCodeSnippet(rawCode, lang = '') {
  const escaped = mdEscape(rawCode);
  if (!lang) return escaped;

  // Tokenize comments, strings, numbers, and keywords in a single non-overlapping regex pass
  const tokenRegex =
    /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/)|(&quot;(?:\\.|[^&])*?&quot;|&#39;(?:\\.|[^&])*?&#39;)|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_][A-Za-z0-9_]*)\b/g;

  return escaped.replace(tokenRegex, (full, comment, str, num, ident) => {
    if (comment) return `<span class="md-tok-comment">${comment}</span>`;
    if (str) return `<span class="md-tok-str">${str}</span>`;
    if (num) return `<span class="md-tok-num">${num}</span>`;
    if (ident && CODE_KEYWORDS.has(ident)) return `<span class="md-tok-kw">${ident}</span>`;
    return full;
  });
}

function formatInlineDiscord(escapedLine, tokenStore) {
  let text = escapedLine;

  const stash = (html) => {
    const key = `\u0000MDTOK${tokenStore.length}\u0000`;
    tokenStore.push(html);
    return key;
  };

  // 1. Inline code spans (`code`)
  text = text.replace(/`([^`\n]+)`/g, (_, codeContent) => {
    return stash(`<code class="md-inline-code">${codeContent}</code>`);
  });

  // 2. Embedded Tenor GIF / Sticker syntax: [gif](url) or [sticker](url)
  text = text.replace(/\[(gif|sticker)\]\((https?:\/\/[^\s)]+)\)/gi, (full, kind, rawUrl) => {
    const unescapedUrl = rawUrl.replace(/&amp;/g, '&');
    if (!isSafeMediaUrl(unescapedUrl)) return full;
    const lowerKind = kind.toLowerCase();
    const cls = lowerKind === 'sticker' ? 'md-media-embed md-sticker-embed' : 'md-media-embed md-gif-embed';
    return stash(
      `<span class="${cls}"><img src="${mdEscape(unescapedUrl)}" alt="${lowerKind === 'sticker' ? 'Sticker' : 'GIF'}" loading="lazy"></span>`
    );
  });

  // 3. Markdown links: [label](https://...)
  text = text.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, (full, label, rawUrl) => {
    const unescapedUrl = rawUrl.replace(/&amp;/g, '&');
    if (!isSafeHttpUrl(unescapedUrl)) return full;
    return stash(
      `<a class="md-link" href="${mdEscape(unescapedUrl)}" target="_blank" rel="noopener noreferrer">${label}</a>`
    );
  });

  // 4. Bare URLs (auto-embed standalone Tenor GIFs, otherwise linkify)
  text = text.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (full, prefix, rawUrl) => {
    // Strip trailing punctuation like .,!?
    let cleanUrl = rawUrl;
    let trailing = '';
    while (/[.,!?;:]$/.test(cleanUrl)) {
      trailing = cleanUrl.slice(-1) + trailing;
      cleanUrl = cleanUrl.slice(0, -1);
    }
    const unescapedUrl = cleanUrl.replace(/&amp;/g, '&');
    if (!isSafeHttpUrl(unescapedUrl)) return full;

    if (/^https?:\/\/media1?\.tenor\.com\/.+\.(gif|webp)$/i.test(unescapedUrl)) {
      const isSticker = /AAAAm\/.+\.webp$/i.test(unescapedUrl);
      const cls = isSticker ? 'md-media-embed md-sticker-embed' : 'md-media-embed md-gif-embed';
      return `${prefix}${stash(`<span class="${cls}"><img src="${mdEscape(unescapedUrl)}" alt="GIF" loading="lazy"></span>`)}${trailing}`;
    }

    return `${prefix}${stash(
      `<a class="md-link" href="${mdEscape(unescapedUrl)}" target="_blank" rel="noopener noreferrer">${mdEscape(unescapedUrl)}</a>`
    )}${trailing}`;
  });

  // 5. Spoilers: ||spoiler||
  text = text.replace(/\|\|([^|\n]+)\|\|/g, (_, inner) => {
    return stash(`<span class="md-spoiler" data-md-spoiler title="Click to reveal spoiler">${inner}</span>`);
  });

  // 6. Bold + Italic: ***text***
  text = text.replace(/\*\*\*([^*\n]+)\*\*\*/g, '<strong><em>$1</em></strong>');

  // 7. Underline + Bold: __**text**__ or **__text__**
  text = text.replace(/__\*\*([^*\n]+)\*\*__/g, '<u><strong>$1</strong></u>');
  text = text.replace(/\*\*__([^_\n]+)__\*\*/g, '<strong><u>$1</u></strong>');

  // 8. Bold: **text**
  text = text.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');

  // 9. Underline (Discord style): __text__
  text = text.replace(/__([^_\n]+)__/g, '<u>$1</u>');

  // 10. Strikethrough: ~~text~~
  text = text.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');

  // 11. Italic: *text* or _text_ (word-boundary safe)
  text = text.replace(/(^|[^*])\*([^*\s][^*\n]*?)\*(?!\*)/g, '$1<em>$2</em>');
  text = text.replace(/(^|[\s(])_([^_\s][^_\n]*?)_(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');

  return text;
}

function renderDiscordMarkdown(rawInput = '') {
  const normalized = String(rawInput || '').replace(/\r\n/g, '\n');
  if (!normalized.trim()) return '';

  const tokenStore = [];
  const stashBlock = (html) => {
    const key = `\u0000MDBLK${tokenStore.length}\u0000`;
    tokenStore.push(html);
    return key;
  };

  // Step 1: Extract fenced code blocks ```lang ... ``` before escaping line-level markdown
  let working = normalized.replace(/```([A-Za-z0-9_+-]*)[ \t]*\n?([\s\S]*?)```/g, (_, langRaw, codeBody) => {
    const lang = String(langRaw || '').trim().toLowerCase().slice(0, 18);
    const trimmedCode = codeBody.replace(/\n$/, '');
    const highlighted = highlightCodeSnippet(trimmedCode, lang);
    return stashBlock(
      `<div class="md-codeblock">` +
        `<div class="md-codeblock-head">` +
          `<span class="md-code-lang">${mdEscape(lang || 'code')}</span>` +
          `<button type="button" class="md-copy-code" data-copy-code="${mdEscape(trimmedCode)}">Copy</button>` +
        `</div>` +
        `<pre><code>${highlighted}</code></pre>` +
      `</div>`
    );
  });

  // Step 2: Escape all remaining raw HTML
  working = mdEscape(working);

  // Handle Discord >>> multi-line blockquote (everything from `\n>>> ` or `^>>> ` to end)
  const multiQuoteMatch = working.match(/(?:^|\n)&gt;&gt;&gt;[ \t]?([\s\S]+)$/);
  let trailingMultiQuoteHtml = '';
  if (multiQuoteMatch) {
    const quoteStart = multiQuoteMatch.index + (working[multiQuoteMatch.index] === '\n' ? 1 : 0);
    const quoteBody = multiQuoteMatch[1];
    working = working.slice(0, quoteStart);
    const formattedQuoteLines = quoteBody
      .split('\n')
      .map((l) => formatInlineDiscord(l, tokenStore))
      .join('<br>');
    trailingMultiQuoteHtml = `<blockquote class="md-quote">${formattedQuoteLines}</blockquote>`;
  }

  // Step 3: Process lines into headings, lists, blockquotes, and paragraphs
  const lines = working.split('\n');
  const outHtml = [];
  let inUl = false;
  let inOl = false;
  let quoteBuffer = [];

  const flushLists = () => {
    if (inUl) {
      outHtml.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      outHtml.push('</ol>');
      inOl = false;
    }
  };

  const flushQuote = () => {
    if (quoteBuffer.length) {
      outHtml.push(`<blockquote class="md-quote">${quoteBuffer.join('<br>')}</blockquote>`);
      quoteBuffer = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Standalone stashed codeblock
    if (/^\u0000MDBLK\d+\u0000$/.test(trimmed)) {
      flushLists();
      flushQuote();
      outHtml.push(trimmed);
      continue;
    }

    // Single-line blockquote `> text`
    if (/^&gt;[ \t]?(.*)$/.test(trimmed)) {
      flushLists();
      const qContent = trimmed.replace(/^&gt;[ \t]?/, '');
      quoteBuffer.push(formatInlineDiscord(qContent, tokenStore));
      continue;
    } else {
      flushQuote();
    }

    // Horizontal rule `---` or `***`
    if (/^(?:---|\*\*\*)$/.test(trimmed)) {
      flushLists();
      outHtml.push('<hr class="md-hr">');
      continue;
    }

    // Headings: ###, ##, #, and Discord `-#` subtext
    const subtextMatch = line.match(/^\s*-#[ \t]+(.+)$/);
    if (subtextMatch) {
      flushLists();
      outHtml.push(`<small class="md-subtext">${formatInlineDiscord(subtextMatch[1], tokenStore)}</small>`);
      continue;
    }

    const h3Match = line.match(/^\s*###[ \t]+(.+)$/);
    if (h3Match) {
      flushLists();
      outHtml.push(`<h5 class="md-h3">${formatInlineDiscord(h3Match[1], tokenStore)}</h5>`);
      continue;
    }

    const h2Match = line.match(/^\s*##[ \t]+(.+)$/);
    if (h2Match) {
      flushLists();
      outHtml.push(`<h4 class="md-h2">${formatInlineDiscord(h2Match[1], tokenStore)}</h4>`);
      continue;
    }

    const h1Match = line.match(/^\s*#[ \t]+(.+)$/);
    if (h1Match) {
      flushLists();
      outHtml.push(`<h3 class="md-h1">${formatInlineDiscord(h1Match[1], tokenStore)}</h3>`);
      continue;
    }

    // Unordered list `- item` or `* item`
    const ulMatch = line.match(/^\s*[-*][ \t]+(.+)$/);
    if (ulMatch) {
      if (inOl) {
        outHtml.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        outHtml.push('<ul class="md-list">');
        inUl = true;
      }
      outHtml.push(`<li>${formatInlineDiscord(ulMatch[1], tokenStore)}</li>`);
      continue;
    }

    // Ordered list `1. item`
    const olMatch = line.match(/^\s*\d+\.[ \t]+(.+)$/);
    if (olMatch) {
      if (inUl) {
        outHtml.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        outHtml.push('<ol class="md-list">');
        inOl = true;
      }
      outHtml.push(`<li>${formatInlineDiscord(olMatch[1], tokenStore)}</li>`);
      continue;
    }

    flushLists();

    if (trimmed === '') {
      outHtml.push('<span class="md-line-gap"></span>');
    } else {
      outHtml.push(`<span class="md-line">${formatInlineDiscord(line, tokenStore)}</span>`);
    }
  }

  flushLists();
  flushQuote();
  if (trailingMultiQuoteHtml) {
    outHtml.push(trailingMultiQuoteHtml);
  }

  // Restore stashed tokens (run twice so nested inline tokens inside blocks resolve too)
  let finalHtml = outHtml.join('');
  for (let pass = 0; pass < 2; pass++) {
    finalHtml = finalHtml.replace(/\u0000MD(?:TOK|BLK)(\d+)\u0000/g, (_, idx) => tokenStore[Number(idx)] || '');
  }

  return finalHtml;
}

// Global click delegation for Discord spoilers & code-block Copy buttons
document.addEventListener('click', async (e) => {
  const spoiler = e.target.closest('[data-md-spoiler]');
  if (spoiler) {
    spoiler.classList.toggle('is-revealed');
    return;
  }

  const copyBtn = e.target.closest('[data-copy-code]');
  if (copyBtn) {
    const raw = copyBtn.dataset.copyCode || '';
    try {
      await navigator.clipboard.writeText(raw);
      const prev = copyBtn.textContent;
      copyBtn.textContent = 'Copied!';
      setTimeout(() => {
        copyBtn.textContent = prev || 'Copy';
      }, 1400);
    } catch (_) {}
  }
});

window.renderDiscordMarkdown = renderDiscordMarkdown;
