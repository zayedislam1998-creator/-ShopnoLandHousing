import { cache } from 'react'
import { getCurrentUser } from '../auth'
import { prisma } from '../prisma'
import { groups, isGroup } from './catalog'

export const getOperationsAccess = cache(async () => {
  const session=await getCurrentUser()
  if(!session)return {user:null,allowed:[] as string[]}
  const user={id:session.id,role:session.role}
  if(user.role==='ADMIN')return {user,allowed:Object.keys(groups)}
  if(user.role!=='AGENT')return {user,allowed:[] as string[]}
  const settings=await prisma.operationsSettings.findUnique({where:{id:'default'},select:{agentGroups:true}})
  return {user,allowed:(settings?.agentGroups??[]).filter(g=>isGroup(g) && g!=='configuration')}
})
