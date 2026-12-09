import { authorizeInternationalCollector } from './githubOidc.ts'
import { boundedBytes } from '../_shared/officialFiles.ts'
import { collectProviderFallbacks, providerOperationalFailure, providerCoverageGap } from './providers.ts'
import { jobRun } from '../_shared/jobRuns.ts'
import { collectSupplemental, supplementalOperationalFailure } from './supplemental.ts'
const url = Deno.env.get('SUPABASE_URL') ?? '', key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
async function rpc(name: string, body: unknown) {
  const r = await fetch(`${url}/rest/v1/rpc/${name}`, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) })
  if (!r.ok) {
    if (name === 'claim_sec_dividends' || name === 'complete_sec_dividends') {
      const failure = await r.json().catch(() => null)
      const code = typeof failure?.code === 'string' && /^(?:PGRST\d{3}|[A-Z0-9]{5})$/.test(failure.code) ? failure.code : null
      const knownRejections = ['SEC lease unavailable', 'Invalid SEC result', 'SEC identity changed', 'Invalid SEC announcement']
      const reason = code === 'P0001' && knownRejections.includes(failure?.message) ? failure.message : null
      console.error('sec_storage_failed', { rpc: name, status: r.status, code, reason })
      if (name === 'complete_sec_dividends' && code === 'P0001') throw new Error('sec_completion_rejected')
    }
    throw new Error('collector_storage_failed')
  }
  return r.json()
}
Deno.serve(async request => {
  if (request.method !== 'POST') return Response.json({ error: 'method_not_allowed' }, { status: 405 })
  if (!await authorizeInternationalCollector(request, url, key)) return Response.json({ error: 'unauthorized' }, { status: 401 })
  try {
    const body = JSON.parse(new TextDecoder().decode(await boundedBytes(new Response(request.body), 64*1024)))
    if (body.mode === 'health') return Response.json({ ...await rpc('international_queue_health', {}), supplemental:await rpc('supplemental_dividend_health', {}) })
    if (body.mode === 'providers') {
      const runId=crypto.randomUUID()
      const auditStarted=await jobRun(url,key,runId,undefined,fetch,'international-providers')
      const result=await collectProviderFallbacks(rpc, async name => {
      const configured = Deno.env.get(name)?.trim()
      if (configured) return configured
      if (/^(MARKETSTACK|ALPHA_VANTAGE)_API_KEY_[2-8]$/.test(name)) return ''
      const value = await rpc('get_dividend_provider_key', { p_provider: name === 'ALPHA_VANTAGE_API_KEY' ? 'alpha_vantage' : name === 'ALPHA_VANTAGE_API_KEYS' ? 'alpha_vantage_keys' : name === 'MARKETSTACK_API_KEYS' ? 'marketstack_keys' : 'marketstack' })
      return typeof value === 'string' ? value : ''
      }, new Date().toISOString().slice(0,10))
      const errors=result.results.filter(r=>providerOperationalFailure(r.error)).map(r=>r.error)
      const coverage=result.results.filter(providerCoverageGap).map(r=>`${r.provider}:${r.ticker}`)
      const supplemental=await collectSupplemental(rpc,async name=>Deno.env.get(name)?.trim()??'',new Date().toISOString().slice(0,10))
      for(const r of supplemental.results)if('error' in r && supplementalOperationalFailure(r.error))errors.push(String(r.error))
      const auditSaved=auditStarted&&await jobRun(url,key,runId,{linhas_gravadas:Object.fromEntries(result.results.map(r=>[r.provider,r.events])),erros:errors,coverage_gaps:coverage,provider_skips:result.skipped,provider_diagnostics:result.results.filter(r=>r.diagnostic),supplemental},fetch,'international-providers')
      return Response.json({...result,supplemental,audit_saved:auditSaved},{status:auditSaved?200:503})
    }
    if (body.mode === 'claim' || body.mode === 'claim_sec') {
      const tasks = await rpc(body.mode === 'claim_sec' ? 'claim_sec_dividends' : 'claim_international_announcements', {}) as { ticker: string; claim_token: string }[]
      return Response.json({ tasks: tasks.map(t => ({ ticker: t.ticker, claim_token: t.claim_token })) })
    }
    if(body.mode==='finish_primary') {
      if(!['PRT','META','BMN','CR','JNJ'].includes(body.ticker)||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(String(body.claim_token))
       ||!Array.isArray(body.events)||body.events.length>20||(body.error!==null&&!/^issuer_[a-z_]{1,60}$/.test(String(body.error))))return Response.json({error:'invalid_request'},{status:400})
      return Response.json(await rpc('finish_primary_dividends',{p_ticker:body.ticker,p_claim_token:body.claim_token,p_events:body.events,p_error:body.error}))
    }
    if (!['finish','finish_sec'].includes(body.mode) || !/^[A-Z][A-Z0-9.-]{0,9}$/.test(String(body.ticker))
      || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(String(body.claim_token)) || !Array.isArray(body.events) || body.events.length>100
      || (body.error !== null && !(body.mode === 'finish_sec' ? /^sec_[a-z0-9_]{1,60}$/ : /^(?:nasdaq|jpm|ma)_[a-z0-9_]{1,60}$/).test(String(body.error)))) return Response.json({ error: 'invalid_request' }, { status: 400 })
    if (body.mode === 'finish_sec') {
      if (body.events.length>4 || !Number.isInteger(body.inspected) || body.inspected<0 || body.inspected>4 || typeof body.partial!=='boolean' || (body.error===null && !/^\d{10}$/.test(String(body.cik)))) return Response.json({error:'invalid_request'},{status:400})
      return Response.json(await rpc('complete_sec_dividends',{p_ticker:body.ticker,p_claim_token:body.claim_token,p_cik:body.cik??null,p_events:body.events,p_error:body.error,p_inspected:body.inspected,p_partial:body.partial}))
    }
    if(body.missing!==undefined&&(!Number.isInteger(body.missing)||body.missing<0||body.missing>1000))return Response.json({error:'invalid_request'},{status:400})
    if(body.missing>0&&body.error!==null)return Response.json({error:'invalid_request'},{status:400})
    const result = body.missing>0
      ? await rpc('finish_partial_international_announcements',{p_ticker:body.ticker,p_claim_token:body.claim_token,p_events:body.events,p_missing:body.missing})
      : await rpc('finish_international_announcements', { p_ticker: body.ticker, p_claim_token: body.claim_token, p_events: body.events, p_error: body.error })
    return Response.json({ ...result, received_income_created: 0 })
  } catch (error) {
    if (error instanceof Error && error.message === 'sec_completion_rejected') return Response.json({ error: error.message }, { status: 422 })
    return Response.json({ error: 'collector_request_failed' }, { status: 503 })
  }
})
