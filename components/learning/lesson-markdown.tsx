"use client";

import React from "react";

type Props = { content: string };

function inlineParts(text: string, keyPrefix: string): React.ReactNode[] {
  const pattern = /(\!\[[^\]]*\]\([^\s)]+\)|\[[^\]]+\]\([^\s)]+\)|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|\x60[^\x60]+\x60)/g;
  return text.split(pattern).filter(Boolean).map((part, index) => {
    const key = keyPrefix + "-" + index;
    const image = part.match(/^\!\[([^\]]*)\]\(([^\s)]+)\)$/);
    if (image) {
      const url = image[2];
      if (!/^https:\/\//i.test(url)) return image[1] || "Image unavailable";
      return <figure className="lesson-markdown-image" key={key}><img src={url} alt={image[1] || "Lesson illustration"} loading="lazy"/>{image[1] && <figcaption>{image[1]}</figcaption>}</figure>;
    }
    const link = part.match(/^\[([^\]]+)\]\(([^\s)]+)\)$/);
    if (link) {
      const url = link[2];
      if (!/^https:\/\//i.test(url)) return link[1];
      return <a href={url} key={key} target="_blank" rel="noopener noreferrer">{link[1]}</a>;
    }
    if ((part.startsWith("**") && part.endsWith("**")) || (part.startsWith("__") && part.endsWith("__"))) return <strong key={key}>{part.slice(2, -2)}</strong>;
    if ((part.startsWith("*") && part.endsWith("*")) || (part.startsWith("_") && part.endsWith("_"))) return <em key={key}>{part.slice(1, -1)}</em>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={key}>{part.slice(1, -1)}</code>;
    return part;
  });
}

function isTableRow(line: string) { return line.trim().startsWith("|") && line.trim().endsWith("|"); }
function cells(line: string) { return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim()); }
function isTableDivider(line: string) { return isTableRow(line) && cells(line).every((cell) => /^:?-{3,}:?$/.test(cell)); }

export default function LessonMarkdown({ content }: Props) {
  const lines = content.replace(/\r\n?/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) { i++; continue; }
    const key = "block-" + i;
    if (/^\x60{3,}/.test(line) || /^~~~/.test(line)) {
      const fence = line.startsWith("~~~") ? "~~~" : "```";
      const code: string[] = []; i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence)) code.push(lines[i++]);
      if (i < lines.length) i++;
      blocks.push(<pre className="lesson-markdown-code" key={key}><code>{code.join("\n")}</code></pre>);
      continue;
    }
    const callout = line.match(/^:::(concept|explanation|example|case-study|practice|reflection|caution|important|takeaway|summary|knowledge-check|answer-key)\\s*(.*)$/i);
    if (callout) {
      const kind = callout[1].toLowerCase();
      const title = callout[2].trim() || ({concept:"KEY CONCEPT", explanation:"DEEP EXPLANATION", example:"WORKED EXAMPLE", "case-study":"CASE STUDY", practice:"PRACTICAL APPLICATION", reflection:"REFLECTION", caution:"CAUTION", important:"IMPORTANT NOTE", takeaway:"KEY TAKEAWAYS", summary:"SUMMARY", "knowledge-check":"KNOWLEDGE CHECK", "answer-key":"ANSWER KEY"} as Record<string,string>)[kind];
      const body: string[] = []; i++;
      while (i < lines.length && lines[i].trim() !== ":::") body.push(lines[i++].trim());
      if (i < lines.length) i++;
      const palette: Record<string,{bg:string;border:string;color:string}> = {
        concept:{bg:"#f7efe1",border:"#b78a43",color:"#4b2c1d"}, explanation:{bg:"#fffdf8",border:"#d8c5a4",color:"#4b3828"},
        example:{bg:"#f5f0e7",border:"#8d7048",color:"#3e3023"}, "case-study":{bg:"#f5f0e7",border:"#8d7048",color:"#3e3023"},
        practice:{bg:"#f4ead8",border:"#9a7138",color:"#4b2c1d"}, reflection:{bg:"#fbf8f2",border:"#b9a58a",color:"#5a4938"},
        caution:{bg:"#fff4ee",border:"#b85c42",color:"#71331f"}, important:{bg:"#fff8e8",border:"#c79a52",color:"#5b421e"},
        takeaway:{bg:"#f7efe1",border:"#b78a43",color:"#4b2c1d"}, summary:{bg:"#f7efe1",border:"#b78a43",color:"#4b2c1d"},
        "knowledge-check":{bg:"#fffdf8",border:"#9a7138",color:"#4b2c1d"}, "answer-key":{bg:"#f4f1e9",border:"#8b9b78",color:"#34432c"}
      };
      const tone=palette[kind]||palette.concept;
      blocks.push(<section key={key} aria-label={title} style={{margin:"1.25rem 0",padding:"1rem 1.15rem",border:"1px solid "+tone.border,borderLeft:"4px solid "+tone.border,borderRadius:"10px",background:tone.bg,color:tone.color,boxShadow:"0 2px 10px rgba(75,44,29,.04)"}}>
        <div style={{fontSize:".72rem",fontWeight:800,letterSpacing:".12em",textTransform:"uppercase",marginBottom:".6rem",color:tone.border}}>{title}</div>
        <div style={{fontSize:"inherit",lineHeight:1.8}}>{body.filter(Boolean).map((paragraph,n)=><p key={n} style={{margin:n===body.filter(Boolean).length-1?"0":"0 0 .75rem"}}>{inlineParts(paragraph,key+"c"+n)}</p>)}</div>
      </section>);
      continue;
    }
    if (/^---+$|^\*\*\*+$|^___+$/.test(line)) { blocks.push(<hr key={key}/>); i++; continue; }
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = Math.min(heading[1].length, 4);
      const children = inlineParts(heading[2], key);
      if (level === 1) blocks.push(<h2 key={key}>{children}</h2>);
      else if (level === 2) blocks.push(<h3 key={key}>{children}</h3>);
      else if (level === 3) blocks.push(<h4 key={key}>{children}</h4>);
      else blocks.push(<h5 key={key}>{children}</h5>);
      i++; continue;
    }
    if (isTableRow(line) && i + 1 < lines.length && isTableDivider(lines[i + 1].trim())) {
      const header = cells(line); i += 2; const rows: string[][] = [];
      while (i < lines.length && isTableRow(lines[i].trim())) rows.push(cells(lines[i++]));
      blocks.push(<div className="lesson-markdown-table-wrap" key={key}><table className="lesson-markdown-table"><thead><tr>{header.map((cell, n) => <th key={n}>{inlineParts(cell, key+"h"+n)}</th>)}</tr></thead><tbody>{rows.map((row, r) => <tr key={r}>{header.map((_, c) => <td key={c}>{inlineParts(row[c] || "", key+"r"+r+"c"+c)}</td>)}</tr>)}</tbody></table></div>);
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) quote.push(lines[i++].trim().replace(/^>\s?/, ""));
      blocks.push(<blockquote key={key}>{quote.map((q, n) => <p key={n}>{inlineParts(q, key+"q"+n)}</p>)}</blockquote>);
      continue;
    }
    if (/^[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) items.push(lines[i++].trim().replace(/^[-*+]\s+/, ""));
      blocks.push(<ul key={key}>{items.map((item, n) => <li key={n}>{inlineParts(item, key+"u"+n)}</li>)}</ul>);
      continue;
    }
    if (/^\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i++].trim().replace(/^\d+[.)]\s+/, ""));
      blocks.push(<ol key={key}>{items.map((item, n) => <li key={n}>{inlineParts(item, key+"o"+n)}</li>)}</ol>);
      continue;
    }
    const paragraph: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|---+$|\*\*\*+$|___+$|>\s?|[-*+]\s+|\d+[.)]\s+)/.test(lines[i].trim()) && !(isTableRow(lines[i].trim()) && i+1<lines.length && isTableDivider(lines[i+1].trim()))) paragraph.push(lines[i++].trim());
    if (!paragraph.length) { paragraph.push(line); i++; }
    blocks.push(<p key={key}>{inlineParts(paragraph.join(" "), key)}</p>);
  }
  return <div className="lesson-markdown-rendered">{blocks}</div>;
}
