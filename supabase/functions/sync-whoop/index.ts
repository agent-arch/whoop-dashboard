import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const WHOOP_API_BASE = 'https://api.prod.whoop.com/developer/v1';
const WHOOP_TOKEN_URL = 'https://api.prod.whoop.com/oauth/oauth2/token';

// Sport ID to name mapping
function mapSportIdToName(sportId: number | undefined): string {
  const sportMap: Record<number, string> = {
    [-1]: 'Activity',
    0: 'Running',
    1: 'Cycling',
    16: 'Baseball',
    17: 'Basketball',
    18: 'Rowing',
    19: 'Fencing',
    20: 'Field Hockey',
    21: 'Football',
    22: 'Golf',
    24: 'Ice Hockey',
    25: 'Lacrosse',
    27: 'Rugby',
    28: 'Sailing',
    29: 'Skiing',
    30: 'Soccer',
    31: 'Softball',
    32: 'Squash',
    33: 'Swimming',
    34: 'Tennis',
    35: 'Track & Field',
    36: 'Volleyball',
    37: 'Water Polo',
    38: 'Wrestling',
    39: 'Boxing',
    42: 'Dance',
    43: 'Pilates',
    44: 'Yoga',
    45: 'Weightlifting',
    47: 'Cross Country Skiing',
    48: 'Functional Fitness',
    49: 'Duathlon',
    51: 'Gymnastics',
    52: 'HIIT',
    53: 'Horseback Riding',
    55: 'Kayaking',
    56: 'Martial Arts',
    57: 'Mountain Biking',
    59: 'Powerlifting',
    60: 'Rock Climbing',
    61: 'Paddleboarding',
    62: 'Triathlon',
    63: 'Walking',
    64: 'Surfing',
    65: 'Elliptical',
    66: 'Stairmaster',
    70: 'Meditation',
    71: 'Other',
    73: 'Diving',
    82: 'Ultimate',
    83: 'Climbing',
    84: 'Jumping Rope',
    85: 'Kickboxing',
    86: 'Stretching',
    87: 'Rowing Machine',
    88: 'Assault Bike',
    89: 'Bench Press',
    90: 'Deadlift',
    91: 'Squat',
    92: 'Spin',
    93: 'Jiu Jitsu',
    94: 'Sauna',
    95: 'Hot Yoga',
    96: 'Barre',
    97: 'Snowboarding',
    98: 'Badminton',
    99: 'Pickleball',
    100: 'Hyrox',
  };
  return sportMap[sportId ?? 71] || 'Other';
}

interface WhoopTokens {
  user_id: string;
  access_token: string;
  refresh_token: string;
  expires_at: string;
}

// Get tokens for user
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getTokens(supabase: any, userId: string): Promise<WhoopTokens | null> {
  const { data, error } = await supabase
    .from('whoop_tokens')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    return null;
  }
  return data as WhoopTokens;
}

// Refresh expired tokens
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function refreshTokens(supabase: any, userId: string, refreshToken: string): Promise<string> {
  const clientId = Deno.env.get('WHOOP_CLIENT_ID');
  const clientSecret = Deno.env.get('WHOOP_CLIENT_SECRET');

  if (!clientId || !clientSecret) {
    throw new Error('Whoop credentials not configured');
  }

  console.log('Refreshing tokens for user:', userId);

  const response = await fetch(WHOOP_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
    }).toString(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Token refresh failed:', response.status, errorText);
    throw new Error('Failed to refresh token - please reconnect Whoop');
  }

  const tokenData = await response.json();
  const expiresAt = new Date(Date.now() + tokenData.expires_in * 1000).toISOString();

  // Update tokens in database
  const { error: updateError } = await supabase
    .from('whoop_tokens')
    .update({
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId);

  if (updateError) {
    console.error('Failed to update tokens:', updateError);
    throw new Error('Failed to save refreshed tokens');
  }

  console.log('Tokens refreshed successfully');
  return tokenData.access_token;
}

// Get valid access token (refresh if needed)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getValidAccessToken(supabase: any, userId: string): Promise<string> {
  const tokens = await getTokens(supabase, userId);
  
  if (!tokens) {
    throw new Error('Whoop not connected - please connect your Whoop account first');
  }

  const expiresAt = new Date(tokens.expires_at);
  const now = new Date();
  
  // Refresh if token expires in less than 5 minutes
  if (expiresAt.getTime() - now.getTime() < 5 * 60 * 1000) {
    return await refreshTokens(supabase, userId, tokens.refresh_token);
  }

  return tokens.access_token;
}

// Make authenticated request to Whoop API
async function whoopRequest(accessToken: string, endpoint: string, params?: Record<string, string>): Promise<Record<string, unknown>> {
  const url = new URL(`${WHOOP_API_BASE}${endpoint}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });
  }

  const response = await fetch(url.toString(), {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Whoop API error for ${endpoint}:`, response.status, errorText);
    throw new Error(`Whoop API error: ${response.status}`);
  }

  return response.json();
}

// Get date range for days back
function getDateRange(days: number): { start: string; end: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);
  return {
    start: start.toISOString(),
    end: end.toISOString(),
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    // Verify user with anon key
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userError } = await supabaseAuth.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Use service role for database operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json().catch(() => ({}));
    const action = body.action || 'sync';

    console.log(`Processing action: ${action} for user: ${user.id}`);

    // Check token status
    if (action === 'check-token') {
      const tokens = await getTokens(supabase, user.id);
      if (!tokens) {
        return new Response(
          JSON.stringify({ 
            valid: false, 
            connected: false,
            message: 'Whoop not connected' 
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const expiresAt = new Date(tokens.expires_at);
      const now = new Date();
      const isExpired = expiresAt <= now;

      return new Response(
        JSON.stringify({ 
          valid: !isExpired,
          connected: true,
          expired: isExpired,
          expiresAt: tokens.expires_at,
          message: isExpired ? 'Token expired, will auto-refresh on next sync' : 'Token valid' 
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Disconnect Whoop
    if (action === 'disconnect') {
      const { error: deleteError } = await supabase
        .from('whoop_tokens')
        .delete()
        .eq('user_id', user.id);

      if (deleteError) {
        throw new Error('Failed to disconnect Whoop');
      }

      return new Response(
        JSON.stringify({ success: true, message: 'Whoop disconnected' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get valid access token for sync operations
    let accessToken: string;
    try {
      accessToken = await getValidAccessToken(supabase, user.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return new Response(
        JSON.stringify({ 
          success: false, 
          message,
          needsReconnect: true
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const errors: string[] = [];
    const results: Record<string, unknown> = {};
    const totalSaved = { recovery: 0, sleep: 0, strain: 0, workouts: 0 };

    // Determine date range based on action
    let dateRange: { start: string; end: string };
    if (action === 'bulk-sync') {
      const days = body.days || 30;
      dateRange = getDateRange(days);
    } else if (action === 'full-import') {
      const startDate = body.start_date || '2020-01-01';
      dateRange = {
        start: new Date(startDate).toISOString(),
        end: new Date().toISOString(),
      };
    } else {
      // Regular sync - last 2 days
      dateRange = getDateRange(2);
    }

    console.log(`Date range: ${dateRange.start} to ${dateRange.end}`);

    // Sync Recovery data
    try {
      const recoveryData = await whoopRequest(accessToken, '/recovery', {
        start: dateRange.start,
        end: dateRange.end,
      });

      const records = recoveryData.records as Array<Record<string, unknown>> | undefined;
      if (records && records.length > 0) {
        for (const record of records) {
          const score = record.score as Record<string, unknown> | undefined;
          if (!score) continue;

          const createdAt = record.created_at as string | undefined;
          const date = createdAt?.split('T')[0] || new Date().toISOString().split('T')[0];
          
          const { error } = await supabase.from('daily_recovery').upsert({
            user_id: user.id,
            date,
            recovery_score: Math.round(Number(score.recovery_score) || 0),
            hrv_ms: score.hrv_rmssd_milli ? Number(score.hrv_rmssd_milli) : null,
            resting_hr: Math.round(Number(score.resting_heart_rate) || 0),
            spo2_percentage: score.spo2_percentage ? Number(score.spo2_percentage) : null,
            skin_temp_celsius: score.skin_temp_celsius ? Number(score.skin_temp_celsius) : null,
          }, { onConflict: 'user_id,date' });

          if (!error) totalSaved.recovery++;
        }
        results.recovery = { count: totalSaved.recovery };
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Recovery sync error:', error);
      errors.push(`Recovery: ${message}`);
    }

    // Sync Sleep data
    try {
      const sleepData = await whoopRequest(accessToken, '/activity/sleep', {
        start: dateRange.start,
        end: dateRange.end,
      });

      const records = sleepData.records as Array<Record<string, unknown>> | undefined;
      if (records && records.length > 0) {
        for (const record of records) {
          const score = record.score as Record<string, unknown> | undefined;
          if (!score) continue;

          const createdAt = record.created_at as string | undefined;
          const date = createdAt?.split('T')[0] || new Date().toISOString().split('T')[0];
          
          // Convert milliseconds to hours
          const msToHours = (ms: unknown) => typeof ms === 'number' ? ms / (1000 * 60 * 60) : null;
          const stageSummary = score.stage_summary as Record<string, unknown> | undefined;

          const { error } = await supabase.from('daily_sleep').upsert({
            user_id: user.id,
            date,
            total_hours: msToHours(stageSummary?.total_in_bed_time_milli),
            deep_sleep_hours: msToHours(stageSummary?.total_slow_wave_sleep_time_milli),
            rem_sleep_hours: msToHours(stageSummary?.total_rem_sleep_time_milli),
            light_sleep_hours: msToHours(stageSummary?.total_light_sleep_time_milli),
            awake_hours: msToHours(stageSummary?.total_awake_time_milli),
            performance_percentage: Math.round(Number(score.sleep_performance_percentage) || 0),
            efficiency_percentage: Math.round(Number(score.sleep_efficiency_percentage) || 0),
            consistency_percentage: Math.round(Number(score.sleep_consistency_percentage) || 0),
            respiratory_rate: score.respiratory_rate ? Number(score.respiratory_rate) : null,
          }, { onConflict: 'user_id,date' });

          if (!error) totalSaved.sleep++;
        }
        results.sleep = { count: totalSaved.sleep };
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Sleep sync error:', error);
      errors.push(`Sleep: ${message}`);
    }

    // Sync Strain/Cycle data
    try {
      const cycleData = await whoopRequest(accessToken, '/cycle', {
        start: dateRange.start,
        end: dateRange.end,
      });

      const records = cycleData.records as Array<Record<string, unknown>> | undefined;
      if (records && records.length > 0) {
        for (const record of records) {
          const score = record.score as Record<string, unknown> | undefined;
          if (!score) continue;

          const createdAt = record.created_at as string | undefined;
          const date = createdAt?.split('T')[0] || new Date().toISOString().split('T')[0];

          const { error } = await supabase.from('daily_strain').upsert({
            user_id: user.id,
            date,
            strain_score: score.strain ? Number(score.strain) : null,
            calories_burned: Math.round(Number(score.kilojoule) ? Number(score.kilojoule) / 4.184 : 0),
            avg_heart_rate: Math.round(Number(score.average_heart_rate) || 0),
            max_heart_rate: Math.round(Number(score.max_heart_rate) || 0),
          }, { onConflict: 'user_id,date' });

          if (!error) totalSaved.strain++;
        }
        results.strain = { count: totalSaved.strain };
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Strain sync error:', error);
      errors.push(`Strain: ${message}`);
    }

    // Sync Workouts
    try {
      const workoutData = await whoopRequest(accessToken, '/activity/workout', {
        start: dateRange.start,
        end: dateRange.end,
      });

      const records = workoutData.records as Array<Record<string, unknown>> | undefined;
      if (records && records.length > 0) {
        for (const record of records) {
          const score = record.score as Record<string, unknown> | undefined;
          const createdAt = record.created_at as string | undefined;
          const date = createdAt?.split('T')[0] || new Date().toISOString().split('T')[0];
          
          // Calculate duration in minutes
          let durationMinutes = 0;
          const startTime = record.start as string | undefined;
          const endTime = record.end as string | undefined;
          if (startTime && endTime) {
            const startMs = new Date(startTime).getTime();
            const endMs = new Date(endTime).getTime();
            durationMinutes = Math.round((endMs - startMs) / (1000 * 60));
          }

          const { error } = await supabase.from('workouts').upsert({
            user_id: user.id,
            date,
            workout_type: mapSportIdToName(record.sport_id as number | undefined),
            duration_minutes: durationMinutes,
            strain_score: score?.strain ? Number(score.strain) : null,
            calories: Math.round(score?.kilojoule ? Number(score.kilojoule) / 4.184 : 0),
            avg_heart_rate: Math.round(Number(score?.average_heart_rate) || 0),
            max_heart_rate: Math.round(Number(score?.max_heart_rate) || 0),
          }, { onConflict: 'user_id,date,workout_type' });

          if (!error) totalSaved.workouts++;
        }
        results.workouts = { count: totalSaved.workouts };
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Workout sync error:', error);
      errors.push(`Workouts: ${message}`);
    }

    // Sync body measurements to profile (only for regular sync)
    if (action === 'sync') {
      try {
        const bodyData = await whoopRequest(accessToken, '/user/measurement/body');
        
        if (bodyData) {
          const { error } = await supabase.from('profiles').update({
            height_m: bodyData.height_meter ? Number(bodyData.height_meter) : null,
            weight_kg: bodyData.weight_kilogram ? Number(bodyData.weight_kilogram) : null,
            max_heart_rate: bodyData.max_heart_rate ? Number(bodyData.max_heart_rate) : null,
          }).eq('id', user.id);

          if (!error) {
            results.profile = { updated: true };
          }
        }
      } catch (error) {
        console.error('Body measurement sync error:', error);
        // Don't add to errors - this is optional
      }
    }

    const totalRecords = totalSaved.recovery + totalSaved.sleep + totalSaved.strain + totalSaved.workouts;
    const success = errors.length === 0 || totalRecords > 0;

    return new Response(
      JSON.stringify({
        success,
        message: success 
          ? `Synced ${totalRecords} records successfully`
          : 'Sync completed with errors',
        results,
        totalSaved,
        errors: errors.length > 0 ? errors : undefined,
        syncedAt: new Date().toISOString(),
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in sync-whoop:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: message,
        syncedAt: new Date().toISOString(),
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
