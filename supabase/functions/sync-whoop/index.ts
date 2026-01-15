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

// Map Whoop sport IDs to readable names
function mapSportIdToName(sportId: number | undefined): string {
  const sportMap: Record<number, string> = {
    [-1]: 'Activity',
    0: 'Running',
    1: 'Cycling',
    2: 'Weightlifting',
    3: 'Bootcamp',
    4: 'Hiking',
    5: 'Swimming',
    6: 'Triathlon',
    7: 'Stretching',
    8: 'Yoga',
    9: 'Rowing',
    10: 'HIIT',
    11: 'Pilates',
    12: 'Meditation',
    13: 'Dance',
    14: 'Boxing',
    15: 'Martial Arts',
    16: 'Kickboxing',
    17: 'Golf',
    18: 'Tennis',
    19: 'Padel',
    20: 'Basketball',
    21: 'Soccer',
    22: 'Football',
    23: 'Hockey',
    24: 'Baseball',
    25: 'Volleyball',
    26: 'CrossFit',
    27: 'Spin',
    28: 'Skiing',
    29: 'Snowboarding',
    30: 'Surfing',
    31: 'Climbing',
    32: 'Elliptical',
    33: 'Walking',
    34: 'Stairmaster',
    35: 'Jump Rope',
    36: 'Calisthenics',
    37: 'Functional Fitness',
    38: 'Circus Arts',
    39: 'Water Sports',
    40: 'Motorsports',
    41: 'Horseback Riding',
    42: 'Sailing',
    43: 'Skateboarding',
    44: 'Squash',
    45: 'Badminton',
    46: 'Table Tennis',
    47: 'Cricket',
    48: 'Rugby',
    49: 'Lacrosse',
    50: 'Handball',
    51: 'Softball',
    52: 'Fencing',
    53: 'Wrestling',
    54: 'Gymnastics',
    55: 'Ice Skating',
    56: 'Roller Skating',
    57: 'Diving',
    58: 'Kayaking',
    59: 'Paddleboarding',
    60: 'Jogging',
    61: 'Sprinting',
    62: 'Trail Running',
    63: 'Mountain Biking',
    64: 'Track Cycling',
    65: 'Powerlifting',
    66: 'Olympic Lifting',
    67: 'Bodybuilding',
    68: 'TRX',
    69: 'Barre',
    70: 'Hot Yoga',
    71: 'Restorative Yoga',
    72: 'Vinyasa',
    73: 'Ashtanga',
    82: 'Activity',
    84: 'Running',
    96: 'Weightlifting',
  };
  
  return sportMap[sportId ?? -1] || 'Activity';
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
        const parsed = JSON.parse(content.text);
        // Handle Whoop API response wrapper - extract records array if present
        if (parsed && typeof parsed === 'object' && 'records' in parsed && Array.isArray(parsed.records)) {
          return parsed.records;
        }
        return parsed;
      } catch {
        return content.text;
      }
    }
  }
  
  return result;
}

// Helper to get date range
function getDateRange(days: number): { startDate: string; endDate: string } {
  const endDate = new Date().toISOString().split('T')[0];
  const startDateObj = new Date();
  startDateObj.setDate(startDateObj.getDate() - days);
  const startDate = startDateObj.toISOString().split('T')[0];
  return { startDate, endDate };
}

// Helper to get date range from a specific start date
function getDateRangeFromStart(startDateStr: string): { startDate: string; endDate: string } {
  const endDate = new Date().toISOString().split('T')[0];
  return { startDate: startDateStr, endDate };
}

// Helper to chunk date range into smaller periods
function chunkDateRange(startDate: string, endDate: string, chunkDays: number): Array<{ start: string; end: string }> {
  const chunks: Array<{ start: string; end: string }> = [];
  const endDateObj = new Date(endDate);
  let currentStart = new Date(startDate);
  
  while (currentStart < endDateObj) {
    const chunkEnd = new Date(currentStart);
    chunkEnd.setDate(chunkEnd.getDate() + chunkDays - 1);
    
    if (chunkEnd > endDateObj) {
      chunkEnd.setTime(endDateObj.getTime());
    }
    
    chunks.push({
      start: currentStart.toISOString().split('T')[0],
      end: chunkEnd.toISOString().split('T')[0],
    });
    
    currentStart = new Date(chunkEnd);
    currentStart.setDate(currentStart.getDate() + 1);
  }
  
  return chunks;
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

    // Check token validity by trying a simple API call
    if (action === 'check-token') {
      try {
        const result = await callTool('whoop_get_body_measurements', {});
        const data = parseToolContent(result);
        return new Response(JSON.stringify({ 
          valid: true, 
          message: 'Whoop token is valid',
          data,
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      } catch (e: unknown) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        const isExpired = errorMsg.toLowerCase().includes('token') || 
                          errorMsg.toLowerCase().includes('unauthorized') ||
                          errorMsg.toLowerCase().includes('expired');
        return new Response(JSON.stringify({ 
          valid: false, 
          expired: isExpired,
          message: isExpired ? 'Whoop token is expired. Please refresh your token.' : errorMsg,
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // Full import from a specific start date (fetches in chunks)
    if (action === 'full-import') {
      const startDateInput = body.start_date || '2025-01-01';
      const { startDate, endDate } = getDateRangeFromStart(startDateInput);
      const chunks = chunkDateRange(startDate, endDate, 30); // 30-day chunks
      
      console.log(`Full import from ${startDate} to ${endDate} in ${chunks.length} chunks`);
      
      const results: Record<string, unknown> = {};
      const errors: string[] = [];
      let totalSaved = { recovery: 0, sleep: 0, strain: 0, workouts: 0 };

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        console.log(`Processing chunk ${i + 1}/${chunks.length}: ${chunk.start} to ${chunk.end}`);

        // Fetch and save recovery data for this chunk
        try {
          const recoveryResult = await callTool('whoop_get_recovery', { 
            limit: 25,
            start_date: chunk.start,
            end_date: chunk.end,
          });
          
          const recoveryData = parseToolContent(recoveryResult);
          
          if (recoveryData && Array.isArray(recoveryData)) {
            for (const item of recoveryData) {
              const rec = item as Record<string, unknown>;
              const score = rec.score as Record<string, unknown> | undefined;
              
              let recordDate = chunk.start;
              const cycle = rec.cycle as Record<string, unknown> | undefined;
              if (cycle?.start) {
                recordDate = (cycle.start as string).split('T')[0];
              } else if (rec.created_at) {
                recordDate = (rec.created_at as string).split('T')[0];
              }
              
              if (score) {
                const { error: insertError } = await supabase
                  .from('daily_recovery')
                  .upsert({
                    user_id: user.id,
                    date: recordDate,
                    recovery_score: Math.round(Number(score.recovery_score) || 0),
                    hrv_ms: score.hrv_rmssd_milli ? Number(score.hrv_rmssd_milli) : null,
                    resting_hr: score.resting_heart_rate ? Math.round(Number(score.resting_heart_rate)) : null,
                    spo2_percentage: score.spo2_percentage ? Number(score.spo2_percentage) : null,
                    skin_temp_celsius: score.skin_temp_celsius ? Number(score.skin_temp_celsius) : null,
                  }, { onConflict: 'user_id,date' });
                
                if (!insertError) totalSaved.recovery++;
              }
            }
          }
        } catch (e: unknown) {
          const errorMsg = e instanceof Error ? e.message : String(e);
          console.error(`Error fetching recovery for chunk ${i + 1}:`, e);
          errors.push(`Recovery chunk ${i + 1}: ${errorMsg}`);
        }

        // Fetch and save sleep data for this chunk
        try {
          const sleepResult = await callTool('whoop_get_sleep', { 
            limit: 25,
            start_date: chunk.start,
            end_date: chunk.end,
          });
          
          const sleepData = parseToolContent(sleepResult);
          
          if (sleepData && Array.isArray(sleepData)) {
            for (const item of sleepData) {
              const slp = item as Record<string, unknown>;
              const score = slp.score as Record<string, unknown> | undefined;
              
              let recordDate = chunk.start;
              if (slp.start) {
                recordDate = (slp.start as string).split('T')[0];
              } else if (slp.end) {
                recordDate = (slp.end as string).split('T')[0];
              }
              
            if (score) {
              const msToHours = (ms: unknown) => ms ? Number(ms) / 3600000 : null;
              // Sleep data is nested in score.stage_summary
              const stageSummary = score.stage_summary as Record<string, unknown> | undefined;
              
              const { error: insertError } = await supabase
                .from('daily_sleep')
                .upsert({
                  user_id: user.id,
                  date: recordDate,
                  total_hours: msToHours(stageSummary?.total_in_bed_time_milli),
                  deep_sleep_hours: msToHours(stageSummary?.total_slow_wave_sleep_time_milli),
                  rem_sleep_hours: msToHours(stageSummary?.total_rem_sleep_time_milli),
                  light_sleep_hours: msToHours(stageSummary?.total_light_sleep_time_milli),
                  awake_hours: msToHours(stageSummary?.total_awake_time_milli),
                  performance_percentage: score.sleep_performance_percentage ? Math.round(Number(score.sleep_performance_percentage)) : null,
                  efficiency_percentage: score.sleep_efficiency_percentage ? Math.round(Number(score.sleep_efficiency_percentage)) : null,
                  consistency_percentage: score.sleep_consistency_percentage ? Math.round(Number(score.sleep_consistency_percentage)) : null,
                  respiratory_rate: score.respiratory_rate ? Number(score.respiratory_rate) : null,
                }, { onConflict: 'user_id,date' });
                
                if (!insertError) totalSaved.sleep++;
              }
            }
          }
        } catch (e: unknown) {
          const errorMsg = e instanceof Error ? e.message : String(e);
          console.error(`Error fetching sleep for chunk ${i + 1}:`, e);
          errors.push(`Sleep chunk ${i + 1}: ${errorMsg}`);
        }

        // Fetch and save strain/cycle data for this chunk
        try {
          const cycleResult = await callTool('whoop_get_cycles', { 
            limit: 25,
            start_date: chunk.start,
            end_date: chunk.end,
          });
          
          const cycleData = parseToolContent(cycleResult);
          
          if (cycleData && Array.isArray(cycleData)) {
            for (const item of cycleData) {
              const cycle = item as Record<string, unknown>;
              const score = cycle.score as Record<string, unknown> | undefined;
              
              let recordDate = chunk.start;
              if (cycle.start) {
                recordDate = (cycle.start as string).split('T')[0];
              }
              
              if (score) {
                const kjToKcal = (kj: unknown) => kj ? Math.round(Number(kj) * 0.239) : null;
                
                const { error: insertError } = await supabase
                  .from('daily_strain')
                  .upsert({
                    user_id: user.id,
                    date: recordDate,
                    strain_score: score.strain ? Number(score.strain) : null,
                    calories_burned: kjToKcal(score.kilojoule),
                    avg_heart_rate: score.average_heart_rate ? Math.round(Number(score.average_heart_rate)) : null,
                    max_heart_rate: score.max_heart_rate ? Math.round(Number(score.max_heart_rate)) : null,
                  }, { onConflict: 'user_id,date' });
                
                if (!insertError) totalSaved.strain++;
              }
            }
          }
        } catch (e: unknown) {
          const errorMsg = e instanceof Error ? e.message : String(e);
          console.error(`Error fetching strain for chunk ${i + 1}:`, e);
          errors.push(`Strain chunk ${i + 1}: ${errorMsg}`);
        }

        // Fetch and save workouts for this chunk
        try {
          const workoutsResult = await callTool('whoop_get_workouts', { 
            limit: 25,
            start_date: chunk.start,
            end_date: chunk.end,
          });
          
          const workoutsData = parseToolContent(workoutsResult);
          
          if (workoutsData && Array.isArray(workoutsData)) {
            for (const workout of workoutsData) {
              const w = workout as Record<string, unknown>;
              const score = w.score as Record<string, unknown> | undefined;
              
              const startTime = w.start as string | undefined;
              const workoutDate = startTime ? startTime.split('T')[0] : chunk.start;
              
              const sportId = w.sport_id as number | undefined;
              const sportName = mapSportIdToName(sportId);
              
              let durationMinutes: number | null = null;
              if (w.start && w.end) {
                const startMs = new Date(w.start as string).getTime();
                const endMs = new Date(w.end as string).getTime();
                durationMinutes = Math.round((endMs - startMs) / 60000);
              }
              
              const kjToKcal = (kj: unknown) => kj ? Math.round(Number(kj) * 0.239) : null;
              
              const { error: insertError } = await supabase
                .from('workouts')
                .upsert({
                  id: w.id as string,
                  user_id: user.id,
                  date: workoutDate,
                  workout_type: sportName,
                  strain_score: score?.strain ? Number(score.strain) : null,
                  calories: kjToKcal(score?.kilojoule),
                  duration_minutes: durationMinutes,
                  avg_heart_rate: score?.average_heart_rate ? Math.round(Number(score.average_heart_rate)) : null,
                  max_heart_rate: score?.max_heart_rate ? Math.round(Number(score.max_heart_rate)) : null,
                }, { 
                  onConflict: 'id',
                  ignoreDuplicates: false,
                });
              
              if (!insertError) totalSaved.workouts++;
            }
          }
        } catch (e: unknown) {
          const errorMsg = e instanceof Error ? e.message : String(e);
          console.error(`Error fetching workouts for chunk ${i + 1}:`, e);
          errors.push(`Workouts chunk ${i + 1}: ${errorMsg}`);
        }
      }

      // Update profile with body measurements
      try {
        console.log('Updating profile with body measurements...');
        const bodyResult = await callTool('whoop_get_body_measurements', {});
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
            errors.push(`Profile update error: ${updateError.message}`);
          }
        }
      } catch (e: unknown) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        errors.push(`Profile: ${errorMsg}`);
      }

      console.log(`Full import completed. Saved: ${JSON.stringify(totalSaved)}`);

      return new Response(JSON.stringify({ 
        success: errors.length === 0,
        message: errors.length === 0 
          ? `Volledig geïmporteerd vanaf ${startDate}!` 
          : 'Import voltooid met enkele fouten',
        totalSaved,
        chunks: chunks.length,
        dateRange: { start: startDate, end: endDate },
        errors: errors.length > 0 ? errors : undefined,
        syncedAt: new Date().toISOString(),
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Bulk sync historical data
    if (action === 'bulk-sync') {
      const days = Math.min(Math.max(body.days || 30, 1), 90);
      const { startDate, endDate } = getDateRange(days);
      
      console.log(`Bulk syncing ${days} days of data from ${startDate} to ${endDate}`);
      
      const results: Record<string, unknown> = {};
      const errors: string[] = [];
      let totalSaved = { recovery: 0, sleep: 0, strain: 0, workouts: 0 };

      // Fetch and save recovery data
      try {
        console.log('Bulk fetching recovery data...');
        const recoveryResult = await callTool('whoop_get_recovery', { 
          limit: days,
          start_date: startDate,
          end_date: endDate,
        });
        
        const recoveryData = parseToolContent(recoveryResult);
        results.recovery = { count: Array.isArray(recoveryData) ? recoveryData.length : 0 };
        
        if (recoveryData && Array.isArray(recoveryData)) {
          for (const item of recoveryData) {
            const rec = item as Record<string, unknown>;
            const score = rec.score as Record<string, unknown> | undefined;
            
            // Extract date from cycle or use created_at
            let recordDate = today;
            const cycle = rec.cycle as Record<string, unknown> | undefined;
            if (cycle?.start) {
              recordDate = (cycle.start as string).split('T')[0];
            } else if (rec.created_at) {
              recordDate = (rec.created_at as string).split('T')[0];
            }
            
            if (score) {
              const { error: insertError } = await supabase
                .from('daily_recovery')
                .upsert({
                  user_id: user.id,
                  date: recordDate,
                  recovery_score: Math.round(Number(score.recovery_score) || 0),
                  hrv_ms: score.hrv_rmssd_milli ? Number(score.hrv_rmssd_milli) : null,
                  resting_hr: score.resting_heart_rate ? Math.round(Number(score.resting_heart_rate)) : null,
                  spo2_percentage: score.spo2_percentage ? Number(score.spo2_percentage) : null,
                  skin_temp_celsius: score.skin_temp_celsius ? Number(score.skin_temp_celsius) : null,
                }, { onConflict: 'user_id,date' });
              
              if (!insertError) totalSaved.recovery++;
            }
          }
          console.log(`Saved ${totalSaved.recovery} recovery records`);
        }
      } catch (e: unknown) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        console.error('Error fetching recovery:', e);
        errors.push(`Recovery: ${errorMsg}`);
      }

      // Fetch and save sleep data
      try {
        console.log('Bulk fetching sleep data...');
        const sleepResult = await callTool('whoop_get_sleep', { 
          limit: days,
          start_date: startDate,
          end_date: endDate,
        });
        
        const sleepData = parseToolContent(sleepResult);
        results.sleep = { count: Array.isArray(sleepData) ? sleepData.length : 0 };
        
        if (sleepData && Array.isArray(sleepData)) {
          for (const item of sleepData) {
            const slp = item as Record<string, unknown>;
            const score = slp.score as Record<string, unknown> | undefined;
            
            // Extract date from start time
            let recordDate = today;
            if (slp.start) {
              recordDate = (slp.start as string).split('T')[0];
            } else if (slp.end) {
              recordDate = (slp.end as string).split('T')[0];
            }
            
            if (score) {
              const msToHours = (ms: unknown) => ms ? Number(ms) / 3600000 : null;
              // Sleep data is nested in score.stage_summary
              const stageSummary = score.stage_summary as Record<string, unknown> | undefined;
              
              const { error: insertError } = await supabase
                .from('daily_sleep')
                .upsert({
                  user_id: user.id,
                  date: recordDate,
                  total_hours: msToHours(stageSummary?.total_in_bed_time_milli),
                  deep_sleep_hours: msToHours(stageSummary?.total_slow_wave_sleep_time_milli),
                  rem_sleep_hours: msToHours(stageSummary?.total_rem_sleep_time_milli),
                  light_sleep_hours: msToHours(stageSummary?.total_light_sleep_time_milli),
                  awake_hours: msToHours(stageSummary?.total_awake_time_milli),
                  performance_percentage: score.sleep_performance_percentage ? Math.round(Number(score.sleep_performance_percentage)) : null,
                  efficiency_percentage: score.sleep_efficiency_percentage ? Math.round(Number(score.sleep_efficiency_percentage)) : null,
                  consistency_percentage: score.sleep_consistency_percentage ? Math.round(Number(score.sleep_consistency_percentage)) : null,
                  respiratory_rate: score.respiratory_rate ? Number(score.respiratory_rate) : null,
                }, { onConflict: 'user_id,date' });
              
              if (!insertError) totalSaved.sleep++;
            }
          }
          console.log(`Saved ${totalSaved.sleep} sleep records`);
        }
      } catch (e: unknown) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        console.error('Error fetching sleep:', e);
        errors.push(`Sleep: ${errorMsg}`);
      }

      // Fetch and save strain/cycle data
      try {
        console.log('Bulk fetching strain/cycle data...');
        const cycleResult = await callTool('whoop_get_cycles', { 
          limit: days,
          start_date: startDate,
          end_date: endDate,
        });
        
        const cycleData = parseToolContent(cycleResult);
        results.strain = { count: Array.isArray(cycleData) ? cycleData.length : 0 };
        
        if (cycleData && Array.isArray(cycleData)) {
          for (const item of cycleData) {
            const cycle = item as Record<string, unknown>;
            const score = cycle.score as Record<string, unknown> | undefined;
            
            // Extract date from start time
            let recordDate = today;
            if (cycle.start) {
              recordDate = (cycle.start as string).split('T')[0];
            }
            
            if (score) {
              const kjToKcal = (kj: unknown) => kj ? Math.round(Number(kj) * 0.239) : null;
              
              const { error: insertError } = await supabase
                .from('daily_strain')
                .upsert({
                  user_id: user.id,
                  date: recordDate,
                  strain_score: score.strain ? Number(score.strain) : null,
                  calories_burned: kjToKcal(score.kilojoule),
                  avg_heart_rate: score.average_heart_rate ? Math.round(Number(score.average_heart_rate)) : null,
                  max_heart_rate: score.max_heart_rate ? Math.round(Number(score.max_heart_rate)) : null,
                }, { onConflict: 'user_id,date' });
              
              if (!insertError) totalSaved.strain++;
            }
          }
          console.log(`Saved ${totalSaved.strain} strain records`);
        }
      } catch (e: unknown) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        console.error('Error fetching strain:', e);
        errors.push(`Strain: ${errorMsg}`);
      }

      // Fetch and save workouts
      try {
        console.log('Bulk fetching workouts...');
        const workoutsResult = await callTool('whoop_get_workouts', { 
          limit: days * 3, // Allow multiple workouts per day
          start_date: startDate,
          end_date: endDate,
        });
        
        const workoutsData = parseToolContent(workoutsResult);
        results.workouts = { count: Array.isArray(workoutsData) ? workoutsData.length : 0 };
        
        if (workoutsData && Array.isArray(workoutsData)) {
          for (const workout of workoutsData) {
            const w = workout as Record<string, unknown>;
            const score = w.score as Record<string, unknown> | undefined;
            
            const startTime = w.start as string | undefined;
            const workoutDate = startTime ? startTime.split('T')[0] : today;
            
            const sportId = w.sport_id as number | undefined;
            const sportName = mapSportIdToName(sportId);
            
            let durationMinutes: number | null = null;
            if (w.start && w.end) {
              const startMs = new Date(w.start as string).getTime();
              const endMs = new Date(w.end as string).getTime();
              durationMinutes = Math.round((endMs - startMs) / 60000);
            }
            
            const kjToKcal = (kj: unknown) => kj ? Math.round(Number(kj) * 0.239) : null;
            
            const { error: insertError } = await supabase
              .from('workouts')
              .upsert({
                id: w.id as string,
                user_id: user.id,
                date: workoutDate,
                workout_type: sportName,
                strain_score: score?.strain ? Number(score.strain) : null,
                calories: kjToKcal(score?.kilojoule),
                duration_minutes: durationMinutes,
                avg_heart_rate: score?.average_heart_rate ? Math.round(Number(score.average_heart_rate)) : null,
                max_heart_rate: score?.max_heart_rate ? Math.round(Number(score.max_heart_rate)) : null,
              }, { 
                onConflict: 'id',
                ignoreDuplicates: false,
              });
            
            if (!insertError) totalSaved.workouts++;
          }
          console.log(`Saved ${totalSaved.workouts} workouts`);
        }
      } catch (e: unknown) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        console.error('Error fetching workouts:', e);
        errors.push(`Workouts: ${errorMsg}`);
      }

      // Update profile with body measurements
      try {
        console.log('Updating profile with body measurements...');
        const bodyResult = await callTool('whoop_get_body_measurements', {});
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
            errors.push(`Profile update error: ${updateError.message}`);
          } else {
            console.log('Profile updated successfully');
          }
        }
      } catch (e: unknown) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        console.error('Error updating profile:', e);
        errors.push(`Profile: ${errorMsg}`);
      }

      return new Response(JSON.stringify({ 
        success: errors.length === 0,
        message: errors.length === 0 
          ? `Successfully imported ${days} days of Whoop data!` 
          : 'Import completed with some errors',
        totalSaved,
        results,
        errors: errors.length > 0 ? errors : undefined,
        syncedAt: new Date().toISOString(),
      }), {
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
            // Whoop returns durations in milliseconds, nested in stage_summary
            const msToHours = (ms: unknown) => ms ? Number(ms) / 3600000 : null;
            const stageSummary = score.stage_summary as Record<string, unknown> | undefined;
            
            const { error: insertError } = await supabase
              .from('daily_sleep')
              .upsert({
                user_id: user.id,
                date: today,
                total_hours: msToHours(stageSummary?.total_in_bed_time_milli),
                deep_sleep_hours: msToHours(stageSummary?.total_slow_wave_sleep_time_milli),
                rem_sleep_hours: msToHours(stageSummary?.total_rem_sleep_time_milli),
                light_sleep_hours: msToHours(stageSummary?.total_light_sleep_time_milli),
                awake_hours: msToHours(stageSummary?.total_awake_time_milli),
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

      // Fetch workouts using whoop_get_workouts
      try {
        console.log('Fetching workouts...');
        // Get workouts from the last 7 days
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const startDate = sevenDaysAgo.toISOString().split('T')[0];
        
        const workoutsResult = await callTool('whoop_get_workouts', { 
          limit: 20,
          start_date: startDate,
          end_date: today,
        });
        console.log('Workouts result:', JSON.stringify(workoutsResult).slice(0, 1500));
        
        const workoutsData = parseToolContent(workoutsResult);
        results.workouts = workoutsData;
        
        if (workoutsData && Array.isArray(workoutsData)) {
          let savedCount = 0;
          
          for (const workout of workoutsData) {
            const w = workout as Record<string, unknown>;
            const score = w.score as Record<string, unknown> | undefined;
            
            // Extract workout date from start time
            const startTime = w.start as string | undefined;
            const workoutDate = startTime ? startTime.split('T')[0] : today;
            
            // Get sport name - Whoop uses sport_id, we need to map it
            const sportId = w.sport_id as number | undefined;
            const sportName = mapSportIdToName(sportId);
            
            // Calculate duration in minutes from start/end times
            let durationMinutes: number | null = null;
            if (w.start && w.end) {
              const startMs = new Date(w.start as string).getTime();
              const endMs = new Date(w.end as string).getTime();
              durationMinutes = Math.round((endMs - startMs) / 60000);
            }
            
            // Convert kilojoules to calories
            const kjToKcal = (kj: unknown) => kj ? Math.round(Number(kj) * 0.239) : null;
            
            const { error: insertError } = await supabase
              .from('workouts')
              .upsert({
                id: w.id as string, // Use Whoop's workout ID to prevent duplicates
                user_id: user.id,
                date: workoutDate,
                workout_type: sportName,
                strain_score: score?.strain ? Number(score.strain) : null,
                calories: kjToKcal(score?.kilojoule),
                duration_minutes: durationMinutes,
                avg_heart_rate: score?.average_heart_rate ? Math.round(Number(score.average_heart_rate)) : null,
                max_heart_rate: score?.max_heart_rate ? Math.round(Number(score.max_heart_rate)) : null,
              }, { 
                onConflict: 'id',
                ignoreDuplicates: false,
              });
            
            if (insertError) {
              console.error('Error saving workout:', insertError);
            } else {
              savedCount++;
            }
          }
          
          console.log(`Saved ${savedCount} workouts`);
        }
      } catch (e: unknown) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        console.error('Error fetching workouts:', e);
        errors.push(`Workouts: ${errorMsg}`);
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
