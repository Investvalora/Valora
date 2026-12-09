alter table public.sec_dividend_tasks
  add column last_completion_key bytea,
  add column last_completion_result jsonb;

create function public.complete_sec_dividends(
  p_ticker text, p_claim_token uuid, p_cik text, p_events jsonb,
  p_error text, p_inspected integer, p_partial boolean
)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare
  task public.sec_dividend_tasks;
  request_key bytea;
  result jsonb;
begin
  request_key := sha256(convert_to(jsonb_build_array(
    p_claim_token,p_cik,p_events,p_error,p_inspected,p_partial
  )::text,'UTF8'));

  -- Serialize concurrent completions and save the response in the same transaction.
  select * into task from public.sec_dividend_tasks where ticker=p_ticker for update;
  if found and task.claim_token is null and task.last_completion_key=request_key then
    return task.last_completion_result;
  end if;

  result := public.finish_sec_dividends(p_ticker,p_claim_token,p_cik,p_events,p_error,p_inspected,p_partial);
  update public.sec_dividend_tasks
    set last_completion_key=request_key,last_completion_result=result
    where ticker=p_ticker;
  return result;
end $$;

revoke all on function public.complete_sec_dividends(text,uuid,text,jsonb,text,integer,boolean) from public,anon,authenticated;
grant execute on function public.complete_sec_dividends(text,uuid,text,jsonb,text,integer,boolean) to service_role;
