import sanitizeHtml from 'sanitize-html'

export function formatPropertyDescription(description: string) {
  const richText = /<\/?(?:p|div|b|strong|i|em|u|h[1-6]|ul|ol|li|br|span|mark|img)\b[^>]*>/i
  if (!richText.test(description)) return { text: description, html: null }

  const html = sanitizeHtml(description, {
    allowedTags: ['p', 'div', 'b', 'strong', 'i', 'em', 'u', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'br', 'span', 'mark', 'img'],
    allowedAttributes: { img: ['src', 'alt', 'loading'], span: ['style'] },
    allowedStyles: { span: { 'background-color': [/^#fef08a$/i, /^rgb\(254,\s*240,\s*138\)$/] } },
    allowedSchemes: ['https', 'http'],
    allowProtocolRelative: false,
    transformTags: { img: sanitizeHtml.simpleTransform('img', { loading: 'lazy' }) },
  })
  return { text: null, html }
}
