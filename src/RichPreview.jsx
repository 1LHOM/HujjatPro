import { alignmentValues, imageData, inlineStyles, lineSpacings } from './richContent'

function formattedText(node) {
  const {font, size, color, fill, bold, italics, underline, strike, link} = inlineStyles(node.marks)
  const decorations = [underline || link ? 'underline' : '', strike ? 'line-through' : ''].filter(Boolean)
  const text = <span style={{
    fontFamily: font,
    fontSize: size ? `calc(${size} * var(--word-pt))` : undefined,
    color: color ? '#' + color : undefined,
    backgroundColor: fill ? '#' + fill : undefined,
    fontWeight: bold ? 700 : undefined,
    fontStyle: italics ? 'italic' : undefined,
    textDecoration: decorations.join(' ') || undefined,
  }}>{node.text}</span>
  return link ? <a href={link} target="_blank" rel="noopener noreferrer">{text}</a> : text
}

function RichNode({node}) {
  const {type, attrs = {}, content = []} = node
  const children = content.map((child, i) => <RichNode key={i} node={child}/>)
  const blockStyle = {
    textAlign: alignmentValues.includes(attrs.textAlign) ? attrs.textAlign : undefined,
    lineHeight: lineSpacings.includes(attrs.lineSpacing) ? attrs.lineSpacing : undefined,
  }
  switch (type) {
    case 'text':
      return formattedText(node)
    case 'hardBreak':
      return <br/>
    case 'paragraph':
      return <p style={blockStyle}>{children.length ? children : '\u00a0'}</p>
    case 'heading': {
      const Tag = ['h4','h5','h6'][attrs.level - 1] ?? 'h4'
      return <Tag style={blockStyle}>{children}</Tag>
    }
    case 'orderedList':
      return <ol start={attrs.start}>{children}</ol>
    case 'bulletList':
      return <ul>{children}</ul>
    case 'listItem':
      return <li>{children}</li>
    case 'table':
      return <table><tbody>{children}</tbody></table>
    case 'tableRow':
      return <tr>{children}</tr>
    case 'tableCell':
      return <td colSpan={attrs.colspan} rowSpan={attrs.rowspan}>{children}</td>
    case 'tableHeader':
      return <th colSpan={attrs.colspan} rowSpan={attrs.rowspan}>{children}</th>
    case 'image':
      return imageData(attrs.src) ? <img src={attrs.src} alt={attrs.alt ?? ''}
        style={{width:Number(attrs.width) > 0 ? `calc(${Number(attrs.width) * .75} * var(--word-pt))` : undefined}}/> : null
    default:
      return children
  }
}

export default function RichPreview({content}) {
  return <div className="rich-preview"><RichNode node={content}/></div>
}
