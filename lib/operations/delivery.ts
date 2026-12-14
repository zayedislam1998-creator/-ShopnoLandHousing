import { prisma } from '../prisma'
import { InputError } from './mutate'

// The gateway must honor Idempotency-Key across retries, including after an HTTP timeout.
export async function deliverMessage(id:string) {
  const log=await prisma.communicationLog.findUniqueOrThrow({where:{id}})
  if(log.status==='SENT')return
  const prefix=log.channel==='EMAIL'?'ERP_EMAIL':'ERP_SMS'
  const gateway=process.env[prefix+'_GATEWAY_URL']
  const token=process.env[prefix+'_GATEWAY_TOKEN']
  if(!gateway || !token)throw new InputError('Configure the delivery gateway and token on the server.')
  let parsedGateway: URL
  try {
    parsedGateway = new URL(gateway)
  } catch {
    throw new InputError('Delivery gateway URL is invalid.')
  }
  if(parsedGateway.protocol!=='https:')throw new InputError('Delivery gateway requires HTTPS.')
  const claimed=await prisma.communicationLog.updateMany({where:{id,status:{in:['QUEUED','FAILED']}},data:{status:'SENDING',error:null}})
  if(!claimed.count)throw new InputError('This delivery is already being processed.')
  try {
    const response=await fetch(gateway,{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,'Idempotency-Key':log.id},
      body:JSON.stringify({id:log.id,channel:log.channel,to:log.recipient,subject:log.subject,body:log.body})})
    if(!response.ok)throw new Error('Gateway returned '+response.status)
    await prisma.communicationLog.update({where:{id},data:{status:'SENT',error:null}})
  } catch(error) {
    await prisma.communicationLog.update({where:{id},data:{status:'FAILED',error:error instanceof Error?error.message.slice(0,180):'Delivery failed'}})
    throw new InputError('Delivery failed. Review the queue and retry using the same message reference.')
  }
}
