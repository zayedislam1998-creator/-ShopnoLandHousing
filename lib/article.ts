export type ArticleRun = {insert:string; attributes?:{bold?:boolean;italic?:boolean;underline?:boolean}}
const prefix='SLH-ARTICLE-1\n'

export function articleRuns(content:string):ArticleRun[] {
  if (content.startsWith(prefix)) {
    try {
      const runs:unknown=JSON.parse(content.slice(prefix.length))
      if(Array.isArray(runs) && runs.every(r=>r && typeof r.insert==='string')) {
        return runs.map(r=>({insert:r.insert,attributes:{
          bold:r.attributes?.bold===true,italic:r.attributes?.italic===true,underline:r.attributes?.underline===true,
        }}))
      }
    } catch { /* Display legacy or malformed text literally. */ }
  }
  return [{insert:content}]
}
export function encodeArticle(runs:ArticleRun[]) {
  if (!runs.some(r=>r.insert.trim())) return ''
  return prefix+JSON.stringify(runs)
}
