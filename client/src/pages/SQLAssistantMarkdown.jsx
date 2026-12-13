import { Children, isValidElement, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Check, Copy } from 'lucide-react'

function markdownText(node) {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(markdownText).join('')
  if (isValidElement(node)) return markdownText(node.props.children)
  return ''
}

const SQL_KEYWORDS = new Set('select from where and or not in is null like ilike between exists as distinct all any some case when then else end join inner left right full outer cross on using group by having order asc desc limit offset fetch first rows only union intersect except with recursive insert into values update set delete create table view index primary key foreign references constraint unique check default alter drop cascade restrict truncate begin commit rollback returning over partition by rows range preceding following current row unbounded true false unknown'.split(' '))
const SQL_FUNCTIONS = new Set('count sum avg min max coalesce nullif lower upper length trim substring concat round abs cast date_trunc now current_date current_timestamp'.split(' '))
const SQL_TOKEN_PATTERN = /--[^\r\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"|\b\d+(?:\.\d+)?\b|\b[a-z_][\w$]*\b|<=|>=|<>|!=|:=|[=<>+*/%-]|[(),.;]/gi

function highlightSql(source) {
  const tokens = []
  let cursor = 0

  SQL_TOKEN_PATTERN.lastIndex = 0
  for (const match of source.matchAll(SQL_TOKEN_PATTERN)) {
    if (match.index > cursor) tokens.push(source.slice(cursor, match.index))

    const token = match[0]
    const lower = token.toLowerCase()
    let tokenClass = ''
    if (token.startsWith('--') || token.startsWith('/*')) tokenClass = 'assistant-sql-comment'
    else if (token.startsWith("'")) tokenClass = 'assistant-sql-string'
    else if (token.startsWith('"')) tokenClass = 'assistant-sql-identifier'
    else if (/^\d/.test(token)) tokenClass = 'assistant-sql-number'
    else if (SQL_KEYWORDS.has(lower)) tokenClass = 'assistant-sql-keyword'
    else if (
      SQL_FUNCTIONS.has(lower)
      && /^\s*\(/.test(source.slice(match.index + token.length))
    ) tokenClass = 'assistant-sql-function'
    else if (/^(?:<=|>=|<>|!=|:=|[=<>+*/%-])$/.test(token)) tokenClass = 'assistant-sql-operator'
    else if (/^[(),.;]$/.test(token)) tokenClass = 'assistant-sql-punctuation'

    tokens.push(tokenClass
      ? <span key={`token-${match.index}`} className={tokenClass}>{token}</span>
      : token)
    cursor = match.index + token.length
  }
  if (cursor < source.length) tokens.push(source.slice(cursor))
  return tokens
}

function MarkdownCodeBlock({ children, isDark, schemaProvided }) {
  const [copyState, setCopyState] = useState('idle')
  const codeNode = Children.toArray(children).find(isValidElement)
  const codeText = markdownText(codeNode?.props.children ?? children).replace(/\n$/, '')
  const className = codeNode?.props.className || ''
  const language = className.match(/language-([\w-]+)/i)?.[1]?.toLowerCase() || ''
  const sqlLanguage = ['sql', 'pgsql', 'postgres', 'postgresql'].includes(language)
  const isSql = sqlLanguage || (!language && /^\s*(?:SELECT|WITH|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|TRUNCATE|EXPLAIN|BEGIN|COMMIT)\b/im.test(codeText))

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(codeText)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
    window.setTimeout(() => setCopyState('idle'), 1600)
  }

  return (
    <div className={`assistant-code-block my-4 overflow-hidden rounded-lg border ${isDark ? 'border-[#344957] bg-[#101A24]' : 'border-[#DCE5E9] bg-[#F4F7F8]'}`}>
      <div className={`flex min-h-9 items-center justify-between gap-3 border-b px-3 py-1.5 text-[10px] ${isDark ? 'border-[#344957] text-[#A0B0BD]' : 'border-[#DCE5E9] text-[#657786]'}`}>
        <span className="font-semibold uppercase tracking-wide">
          {isSql ? (schemaProvided ? 'Based on your schema' : 'Example SQL') : (language || 'Code')}
        </span>
        <button
          type="button"
          onClick={copyCode}
          className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-semibold transition ${isDark ? 'hover:bg-[#263B49]' : 'hover:bg-[#E8EEF1]'}`}
          aria-label={copyState === 'copied' ? 'Code copied' : 'Copy code'}
        >
          {copyState === 'copied' ? <Check size={13} /> : <Copy size={13} />}
          {copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : 'Copy'}
        </button>
      </div>
      <pre className="assistant-code-scroll overflow-x-auto p-3 text-xs leading-5">
        <code className={className}>{isSql ? highlightSql(codeText) : codeText}</code>
      </pre>
    </div>
  )
}

export default function SQLAssistantMarkdown({ content, isDark, schemaProvided }) {
  const components = {
    h1: ({ children }) => <h1 className="assistant-md-heading assistant-md-h1">{children}</h1>,
    h2: ({ children }) => <h2 className="assistant-md-heading assistant-md-h2">{children}</h2>,
    h3: ({ children }) => <h3 className="assistant-md-heading assistant-md-h3">{children}</h3>,
    h4: ({ children }) => <h4 className="assistant-md-heading assistant-md-h4">{children}</h4>,
    h5: ({ children }) => <h5 className="assistant-md-heading assistant-md-h5">{children}</h5>,
    h6: ({ children }) => <h6 className="assistant-md-heading assistant-md-h6">{children}</h6>,
    p: ({ children }) => <p className="assistant-md-paragraph">{children}</p>,
    ul: ({ children }) => <ul className="assistant-md-list assistant-md-ul">{children}</ul>,
    ol: ({ children }) => <ol className="assistant-md-list assistant-md-ol">{children}</ol>,
    li: ({ children }) => <li className="assistant-md-list-item">{children}</li>,
    strong: ({ children }) => <strong className="font-bold">{children}</strong>,
    em: ({ children }) => <em className="italic">{children}</em>,
    blockquote: ({ children }) => <blockquote className="assistant-md-quote">{children}</blockquote>,
    hr: () => <hr className="assistant-md-rule" />,
    pre: ({ children }) => <MarkdownCodeBlock isDark={isDark} schemaProvided={schemaProvided}>{children}</MarkdownCodeBlock>,
    code: ({ className, children, ...props }) => (
      <code
        {...props}
        className={`${className || ''} ${className ? '' : 'assistant-inline-code'}`.trim()}
      >
        {children}
      </code>
    ),
    table: ({ children }) => (
      <div className={`assistant-table-scroll my-4 overflow-x-auto rounded-lg border ${isDark ? 'border-[#344957]' : 'border-[#DCE5E9]'}`}>
        <table className="w-full border-collapse text-left text-xs">{children}</table>
      </div>
    ),
    thead: ({ children }) => <thead className={isDark ? 'bg-[#203441]' : 'bg-[#EEF3F5]'}>{children}</thead>,
    th: ({ children }) => <th className="border-b border-inherit px-3 py-2 font-semibold">{children}</th>,
    td: ({ children }) => <td className={`border-t px-3 py-2 ${isDark ? 'border-[#344957]' : 'border-[#E5EBEF]'}`}>{children}</td>,
  }

  return (
    <div className={`assistant-markdown ${isDark ? 'assistant-markdown-dark' : 'assistant-markdown-light'}`}>
      <ReactMarkdown skipHtml remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  )
}
