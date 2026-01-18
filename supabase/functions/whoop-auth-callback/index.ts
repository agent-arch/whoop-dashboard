import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const WHOOP_TOKEN_URL = 'https://api.prod.whoop.com/oauth/oauth2/token';

serve(async (req) => {
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const error = url.searchParams.get('error');
    const errorDescription = url.searchParams.get('error_description');

    // Default redirect URL if something goes wrong
    let redirectUrl = 'https://id-preview--3448fb85-4bf9-4f02-86cd-fd10b51d59b9.lovable.app/settings';

    // Parse state to get user info and redirect URL
    let userId: string | null = null;
    if (state) {
      try {
        const stateData = JSON.parse(atob(state));
        userId = stateData.userId;
        redirectUrl = stateData.redirectUrl || redirectUrl;
      } catch (e) {
        console.error('Failed to parse state:', e);
      }
    }

    // Handle OAuth errors
    if (error) {
      console.error('OAuth error:', error, errorDescription);
      const errorUrl = new URL(redirectUrl);
      errorUrl.searchParams.set('whoop_error', errorDescription || error);
      return Response.redirect(errorUrl.toString(), 302);
    }

    if (!code) {
      const errorUrl = new URL(redirectUrl);
      errorUrl.searchParams.set('whoop_error', 'No authorization code received');
      return Response.redirect(errorUrl.toString(), 302);
    }

    if (!userId) {
      const errorUrl = new URL(redirectUrl);
      errorUrl.searchParams.set('whoop_error', 'Invalid state parameter');
      return Response.redirect(errorUrl.toString(), 302);
    }

    // Get credentials
    const clientId = Deno.env.get('WHOOP_CLIENT_ID');
    const clientSecret = Deno.env.get('WHOOP_CLIENT_SECRET');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    if (!clientId || !clientSecret) {
      const errorUrl = new URL(redirectUrl);
      errorUrl.searchParams.set('whoop_error', 'Whoop credentials not configured');
      return Response.redirect(errorUrl.toString(), 302);
    }

    // Exchange code for tokens
    const callbackUrl = `${supabaseUrl}/functions/v1/whoop-auth-callback`;
    
    const tokenResponse = await fetch(WHOOP_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: callbackUrl,
      }).toString(),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error('Token exchange failed:', tokenResponse.status, errorText);
      const errorUrl = new URL(redirectUrl);
      errorUrl.searchParams.set('whoop_error', 'Failed to exchange authorization code');
      return Response.redirect(errorUrl.toString(), 302);
    }

    const tokenData = await tokenResponse.json();
    console.log('Token exchange successful for user:', userId);
    console.log('Token response keys:', Object.keys(tokenData));
    console.log('Has refresh_token:', !!tokenData.refresh_token);

    // Calculate expiration time
    const expiresAt = new Date(Date.now() + tokenData.expires_in * 1000).toISOString();

    // Store tokens in database using service role (bypasses RLS)
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    
    // Handle case where Whoop might not return refresh_token on re-auth
    let refreshToken = tokenData.refresh_token;
    
    if (!refreshToken) {
      console.log('No refresh_token in response, checking for existing token...');
      // Try to get existing refresh token from database
      const { data: existingToken } = await supabase
        .from('whoop_tokens')
        .select('refresh_token')
        .eq('user_id', userId)
        .single();
      
      if (existingToken?.refresh_token) {
        console.log('Using existing refresh_token from database');
        refreshToken = existingToken.refresh_token;
      } else {
        console.warn('No refresh_token available - using access_token as fallback');
        refreshToken = tokenData.access_token; // Fallback to prevent NULL constraint
      }
    }

    // Upsert the tokens (update if exists, insert if not)
    const { error: upsertError } = await supabase
      .from('whoop_tokens')
      .upsert({
        user_id: userId,
        access_token: tokenData.access_token,
        refresh_token: refreshToken,
        expires_at: expiresAt,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id'
      });

    if (upsertError) {
      console.error('Failed to store tokens:', upsertError);
      const errorUrl = new URL(redirectUrl);
      errorUrl.searchParams.set('whoop_error', 'Failed to save authorization');
      return Response.redirect(errorUrl.toString(), 302);
    }

    console.log('Tokens stored successfully for user:', userId);

    // Redirect back to the app with success
    const successUrl = new URL(redirectUrl);
    successUrl.searchParams.set('whoop_connected', 'true');
    return Response.redirect(successUrl.toString(), 302);

  } catch (error) {
    console.error('Error in whoop-auth-callback:', error);
    // Redirect to settings with error
    const errorUrl = new URL('https://id-preview--3448fb85-4bf9-4f02-86cd-fd10b51d59b9.lovable.app/settings');
    errorUrl.searchParams.set('whoop_error', 'An unexpected error occurred');
    return Response.redirect(errorUrl.toString(), 302);
  }
});
