import { afterEach, beforeEach, expect, it, vi } from 'vitest'
vi.mock('../../../supabase/functions/sync-international-announcements/githubOidc.ts',()=>({authorizeInternationalCollector:async(r:Request)=>r.headers.get('authorization')==='Bearer internal-test-key'}))
let handler:(r:Request)=>Promise<Response>
let fetchMock:ReturnType<typeof vi.fn>
beforeEach(async()=>{
 vi.resetModules();vi.stubGlobal('Deno',{env:{get:(n:string)=>n==='SUPABASE_URL'?'https://internal.invalid':'internal-test-key'},serve:(h:typeof handler)=>{handler=h}})
 fetchMock=vi.fn(async(url:string)=>(url.includes('claim_international')||url.includes('claim_sec_dividends'))?Response.json([{ticker:'AAPL',claim_token:'11111111-1111-4111-8111-111111111111',internal_field:'not-returned'}]):Response.json({saved:1,conflicts:0,error:null}))
 vi.stubGlobal('fetch',fetchMock);const path='../../../supabase/functions/sync-international-announcements/index.ts';await import(path)
})
afterEach(()=>vi.unstubAllGlobals())
const invoke=(body:unknown)=>handler(new Request('https://internal.invalid',{method:'POST',headers:{Authorization:'Bearer internal-test-key'},body:JSON.stringify(body)}))
it('rejects unauthenticated collection before accessing queue',async()=>{expect((await handler(new Request('https://internal.invalid',{method:'POST'}))).status).toBe(401);expect(fetchMock).not.toHaveBeenCalled()})
it('returns only leased tickers and claim tokens',async()=>{expect(await(await invoke({mode:'claim'})).json()).toEqual({tasks:[{ticker:'AAPL',claim_token:'11111111-1111-4111-8111-111111111111'}]});expect(fetchMock).toHaveBeenCalledTimes(1)})
it('exposes queue health only through the authenticated collector',async()=>{
 expect((await invoke({mode:'health'})).status).toBe(200)
 expect(fetchMock.mock.calls[0][0]).toContain('international_queue_health')
})
it('keeps provider credentials at the Edge and does not return Vault values to the collector',async()=>{
 vi.stubGlobal('Deno',{env:{get:()=>undefined}})
 let auditId=''
 fetchMock.mockImplementation(async(url:string,init?:RequestInit)=>{
  if(url.includes('operational_job_runs')){const b=JSON.parse(String(init?.body));if(b.id)auditId=b.id;return Response.json([{id:auditId}])}
  return url.includes('get_dividend_provider_key')?Response.json('private-vendor-key'):Response.json([])
 })
 const response=await invoke({mode:'providers'})
 expect(response.status).toBe(200)
 const result=await response.json()
 expect(result).toEqual({results:[],skipped:[{provider:'alpha_vantage',reason:'provider_no_due_task_or_global_budget'},{provider:'marketstack',reason:'provider_key_budget_exhausted'}],received_income_created:0,audit_saved:true,supplemental:{results:[{provider:'massive',skipped:'credentials_missing'},{provider:'alpaca',skipped:'credentials_missing'}],received_income_created:0}})
 expect(JSON.stringify(result)).not.toContain('private-vendor-key')
 expect(fetchMock.mock.calls.map(c=>String(c[0])).filter(url=>url.includes('get_dividend_provider_key'))).toHaveLength(4)
 expect(fetchMock.mock.calls.every(c=>!String(c[0]).includes('private-vendor-key'))).toBe(true)
})
it('sends completion through the atomic lease RPC without personal receipts',async()=>{
 const r=await invoke({mode:'finish',ticker:'AAPL',claim_token:'11111111-1111-4111-8111-111111111111',events:[],error:null});expect(await r.json()).toMatchObject({saved:1,received_income_created:0});expect(fetchMock.mock.calls[0][0]).toContain('/finish_international_announcements')
})
it('routes partial Nasdaq coverage through the authenticated leased RPC',async()=>{
 const r=await invoke({mode:'finish',ticker:'WMT',claim_token:'11111111-1111-4111-8111-111111111111',events:[],error:null,missing:1})
 expect(r.status).toBe(200);expect(fetchMock.mock.calls[0][0]).toContain('/finish_partial_international_announcements')
})
it.each([-1,1.5,1001,'1'])('rejects malformed missing-field counts %j',async missing=>{
 expect((await invoke({mode:'finish',ticker:'WMT',claim_token:'11111111-1111-4111-8111-111111111111',events:[],error:null,missing})).status).toBe(400)
 expect(fetchMock).not.toHaveBeenCalled()
})
it('accepts bounded issuer diagnostics through the same authenticated lease path',async()=>{
 const r=await invoke({mode:'finish',ticker:'JPM',claim_token:'11111111-1111-4111-8111-111111111111',events:[],error:'jpm_identity_changed'})
 expect(r.status).toBe(200);expect(JSON.parse(String(fetchMock.mock.calls[0][1].body))).toMatchObject({p_ticker:'JPM',p_error:'jpm_identity_changed'})
})
it('claims SEC tasks through the same identity without exposing queue metadata',async()=>{
 expect(await(await invoke({mode:'claim_sec'})).json()).toMatchObject({tasks:[{ticker:'AAPL',claim_token:'11111111-1111-4111-8111-111111111111'}]})
 expect(fetchMock.mock.calls[0][0]).toContain('/claim_sec_dividends')
})
it('stores SEC discovery separately from eligible dividends',async()=>{
 const r=await invoke({mode:'finish_sec',ticker:'AAPL',claim_token:'11111111-1111-4111-8111-111111111111',cik:'0000320193',events:[],error:null,inspected:1,partial:false})
 expect(r.status).toBe(200);expect(fetchMock.mock.calls[0][0]).toContain('/complete_sec_dividends')
})
it.each([{cik:'bad',inspected:1,partial:false},{cik:'0000320193',inspected:5,partial:false},{cik:'0000320193',inspected:1,partial:'false'}])('rejects unbounded SEC metadata %j',async fields=>{
 expect((await invoke({mode:'finish_sec',ticker:'AAPL',claim_token:'11111111-1111-4111-8111-111111111111',events:[],error:null,...fields})).status).toBe(400);expect(fetchMock).not.toHaveBeenCalled()
})
it.each([{mode:'unknown'},{mode:'finish',ticker:'AAPL',claim_token:'------------------------------------',events:[],error:null},{mode:'finish',ticker:'AAPL',claim_token:'11111111-1111-4111-8111-111111111111',events:[],error:'remote body with secret'}])('rejects invalid mode, lease or unsafe error %j',async body=>{expect((await invoke(body)).status).toBe(400);expect(fetchMock).not.toHaveBeenCalled()})
