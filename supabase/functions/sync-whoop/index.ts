import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const WHOOP_MCP_URL = 'https://whoop-mcp-vercel.vercel.app/api/mcp';

// MCP JSON-RPC request helper with SSE support
async function mcpRequest(method: string, params: Record<string, unknown> = {}) {
  console.log(`MCP Request: ${method}`, JSON.stringify(params));
  
  const response = await fetch(WHOOP_MCP_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now(),
      method,
      params,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    console.error(`MCP Error: ${response.status}`, text);
    throw new Error(`MCP request failed: ${response.status} - ${text}`);
  }

  const contentType = response.headers.get('content-type') || '';
  console.log('Response content-type:', contentType);

  // Handle SSE response
  if (contentType.includes('text/event-stream')) {
    const text = await response.text();
    console.log('SSE Response:', text.slice(0, 2000));
    
    // Parse SSE events - look for data lines
    const lines = text.split('\n');
    let result = null;
    
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          console.log('Parsed SSE data:', JSON.stringify(data).slice(0, 500));
          if (data.result) {
            result = data.result;
          } else if (data.error) {
            throw new Error(`MCP error: ${data.error.message || JSON.stringify(data.error)}`);
          }
        } catch (parseError) {
          console.log('Failed to parse SSE line:', line.slice(0, 200));
        }
      }
    }
    
    return result;
  }

  // Handle regular JSON response
  const data = await response.json();
  console.log(`MCP Response:`, JSON.stringify(data).slice(0, 500));
  
  if (data.error) {
    throw new Error(`MCP error: ${data.error.message || JSON.stringify(data.error)}`);
  }
  
  return data.result;
}

// Call an MCP tool
async function callTool(toolName: string, args: Record<string, unknown> = {}) {
  return mcpRequest('tools/call', {
    name: toolName,
    arguments: args,
  });
}

// List available tools
async function listTools() {
  return mcpRequest('tools/list');
}

// Parse tool response content
function parseToolContent(result: unknown): unknown {
  if (!result) return null;
  
  const res = result as Record<string, unknown>;
  
  // If result has content array (standard MCP tool response)
  if (res.content && Array.isArray(res.content)) {
    const content = res.content[0] as Record<string, unknown> | undefined;
    if (content && typeof content.text === 'string') {
      try {
        return JSON.parse(content.text);
      } catch {
        return content.text;
      }
    }
  }
  
  return result;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get user from JWT
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      console.error('Auth error:', userError);
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`Syncing Whoop data for user: ${user.id}`);

    // Parse request body
    const body = await req.json().catch(() => ({}));
    const action = body.action || 'sync';
    const today = new Date().toISOString().split('T')[0];

    if (action === 'list-tools') {
      const tools = await listTools();
      return new Response(JSON.stringify({ tools }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'sync') {
      const results: Record<string, unknown> = {};
      const errors: string[] = [];

      // Fetch recovery data using whoop_get_recovery
      try {
        console.log('Fetching recovery data...');
        const recoveryResult = await callTool('whoop_get_recovery', { 
          limit: 1,
          start_date: today,
          end_date: today,
        });
        console.log('Recovery result:', JSON.stringify(recoveryResult).slice(0, 1000));
        
        const recoveryData = parseToolContent(recoveryResult);
        results.recovery = recoveryData;
        
        if (recoveryData && Array.isArray(recoveryData) && recoveryData.length > 0) {
          const latest = recoveryData[0] as Record<string, unknown>;
          const score = latest.score as Record<string, unknown> | undefined;
          
          if (score) {
            const { error: insertError } = await supabase
              .from('daily_recovery')
              .upsert({
                user_id: user.id,
                date: today,
                recovery_score: Math.round(Number(score.recovery_score) || 0),
                hrv_ms: score.hrv_rmssd_milli ? Number(score.hrv_rmssd_milli) : null,
                resting_hr: score.resting_heart_rate ? Math.round(Number(score.resting_heart_rate)) : null,
                spo2_percentage: score.spo2_percentage ? Number(score.spo2_percentage) : null,
                skin_temp_celsius: score.skin_temp_celsius ? Number(score.skin_temp_celsius) : null,
              }, { onConflict: 'user_id,date' });
            
            if (insertError) {
              console.error('Error saving recovery:', insertError);
              errors.push(`Recovery save error: ${insertError.message}`);
            } else {
              console.log('Recovery data saved successfully');
            }
          }
        }
      } catch (e: unknown) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        console.error('Error fetching recovery:', e);
        errors.push(`Recovery: ${errorMsg}`);
      }

      // Fetch sleep data using whoop_get_sleep
      try {
        console.log('Fetching sleep data...');
        const sleepResult = await callTool('whoop_get_sleep', { 
          limit: 1,
          start_date: today,
          end_date: today,
        });
        console.log('Sleep result:', JSON.stringify(sleepResult).slice(0, 1000));
        
        const sleepData = parseToolContent(sleepResult);
        results.sleep = sleepData;
        
        if (sleepData && Array.isArray(sleepData) && sleepData.length > 0) {
          const latest = sleepData[0] as Record<string, unknown>;
          const score = latest.score as Record<string, unknown> | undefined;
          
          if (score) {
            // Whoop returns durations in milliseconds
            const msToHours = (ms: unknown) => ms ? Number(ms) / 3600000 : null;
            
            const { error: insertError } = await supabase
              .from('daily_sleep')
              .upsert({
                user_id: user.id,
                date: today,
                total_hours: msToHours(score.total_in_bed_time_milli || score.total_sleep_time_milli),
                deep_sleep_hours: msToHours(score.slow_wave_sleep_time_milli),
                rem_sleep_hours: msToHours(score.rem_sleep_time_milli),
                light_sleep_hours: msToHours(score.light_sleep_time_milli),
                awake_hours: msToHours(score.awake_time_milli),
                performance_percentage: score.sleep_performance_percentage ? Math.round(Number(score.sleep_performance_percentage)) : null,
                efficiency_percentage: score.sleep_efficiency_percentage ? Math.round(Number(score.sleep_efficiency_percentage)) : null,
                consistency_percentage: score.sleep_consistency_percentage ? Math.round(Number(score.sleep_consistency_percentage)) : null,
                respiratory_rate: score.respiratory_rate ? Number(score.respiratory_rate) : null,
              }, { onConflict: 'user_id,date' });
            
            if (insertError) {
              console.error('Error saving sleep:', insertError);
              errors.push(`Sleep save error: ${insertError.message}`);
            } else {
              console.log('Sleep data saved successfully');
            }
          }
        }
      } catch (e: unknown) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        console.error('Error fetching sleep:', e);
        errors.push(`Sleep: ${errorMsg}`);
      }

      // Fetch strain/cycle data using whoop_get_cycles
      try {
        console.log('Fetching strain/cycle data...');
        const cycleResult = await callTool('whoop_get_cycles', { 
          limit: 1,
          start_date: today,
          end_date: today,
        });
        console.log('Cycle result:', JSON.stringify(cycleResult).slice(0, 1000));
        
        const cycleData = parseToolContent(cycleResult);
        results.strain = cycleData;
        
        if (cycleData && Array.isArray(cycleData) && cycleData.length > 0) {
          const latest = cycleData[0] as Record<string, unknown>;
          const score = latest.score as Record<string, unknown> | undefined;
          
          if (score) {
            // Convert kilojoules to calories (1 kJ = 0.239 kcal)
            const kjToKcal = (kj: unknown) => kj ? Math.round(Number(kj) * 0.239) : null;
            
            const { error: insertError } = await supabase
              .from('daily_strain')
              .upsert({
                user_id: user.id,
                date: today,
                strain_score: score.strain ? Number(score.strain) : null,
                calories_burned: kjToKcal(score.kilojoule),
                avg_heart_rate: score.average_heart_rate ? Math.round(Number(score.average_heart_rate)) : null,
                max_heart_rate: score.max_heart_rate ? Math.round(Number(score.max_heart_rate)) : null,
              }, { onConflict: 'user_id,date' });
            
            if (insertError) {
              console.error('Error saving strain:', insertError);
              errors.push(`Strain save error: ${insertError.message}`);
            } else {
              console.log('Strain data saved successfully');
            }
          }
        }
      } catch (e: unknown) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        console.error('Error fetching strain:', e);
        errors.push(`Strain: ${errorMsg}`);
      }

      // Also sync body measurements to profile
      try {
        console.log('Fetching body measurements...');
        const bodyResult = await callTool('whoop_get_body_measurements', {});
        console.log('Body result:', JSON.stringify(bodyResult).slice(0, 500));
        
        const bodyData = parseToolContent(bodyResult) as Record<string, unknown> | null;
        results.body = bodyData;
        
        if (bodyData) {
          const { error: updateError } = await supabase
            .from('profiles')
            .update({
              height_m: bodyData.height_meter ? Number(bodyData.height_meter) : null,
              weight_kg: bodyData.weight_kilogram ? Number(bodyData.weight_kilogram) : null,
              max_heart_rate: bodyData.max_heart_rate ? Math.round(Number(bodyData.max_heart_rate)) : null,
            })
            .eq('id', user.id);
          
          if (updateError) {
            console.error('Error updating profile:', updateError);
            errors.push(`Profile update error: ${updateError.message}`);
          } else {
            console.log('Profile updated with body measurements');
          }
        }
      } catch (e: unknown) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        console.error('Error fetching body measurements:', e);
        errors.push(`Body measurements: ${errorMsg}`);
      }

      return new Response(JSON.stringify({ 
        success: errors.length === 0,
        message: errors.length === 0 ? 'Whoop data synced successfully!' : 'Sync completed with some errors',
        results,
        errors: errors.length > 0 ? errors : undefined,
        syncedAt: new Date().toISOString(),
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('Error in sync-whoop function:', error);
    return new Response(JSON.stringify({ 
      error: errorMsg,
      details: 'Check edge function logs for more details'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
