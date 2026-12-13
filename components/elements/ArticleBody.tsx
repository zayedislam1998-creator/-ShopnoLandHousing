import { articleRuns } from '@/lib/article'
export default function ArticleBody({content}:{content:string}) {
  return <div style={{whiteSpace:'pre-wrap', lineHeight:1.8}}>{articleRuns(content).map((run,i)=>
    <span key={i} style={{fontWeight:run.attributes?.bold?'bold':undefined,fontStyle:run.attributes?.italic?'italic':undefined,textDecoration:run.attributes?.underline?'underline':undefined}}>{run.insert}</span>
  )}</div>
}
