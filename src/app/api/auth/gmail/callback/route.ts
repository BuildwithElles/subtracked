import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { GmailOAuthService } from '@/lib/gmail/oauth';
import { GmailEmailFetcher } from '@/lib/gmail/email-fetcher';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state'); // This contains the user ID
  const error = url.searchParams.get('error');

  if (error) {
    console.error('Gmail OAuth error:', error);
    return NextResponse.redirect(
      new URL('/onboarding?error=gmail_auth_failed', request.url)
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(
      new URL('/onboarding?error=invalid_oauth_response', request.url)
    );
  }

  try {
    const supabase = createClient();
    
    // Verify the user exists and matches the state
    const { data: user } = await supabase
      .from('users')
      .select('id, email')
      .eq('id', state)
      .single();

    if (!user) {
      throw new Error('Invalid user state');
    }

    const gmailOAuth = new GmailOAuthService();
    
    // Exchange code for tokens
    const tokens = await gmailOAuth.exchangeCodeForTokens(code);
    
    // Get user's Gmail email address
    const userEmail = await gmailOAuth.getUserEmail(state);
    if (!userEmail) {
      throw new Error('Failed to get user Gmail address');
    }

    // Store tokens in database
    await gmailOAuth.storeUserTokens(state, tokens, userEmail);

    // Update user's email sync settings
    await supabase
      .from('users')
      .update({
        email_sync_enabled: true,
        updated_at: new Date().toISOString()
      })
      .eq('id', state);

    // Trigger initial email sync in background
    // In production, you'd queue this as a background job
    const emailFetcher = new GmailEmailFetcher();
    emailFetcher.performInitialSync(state).catch(error => {
      console.error('Background initial sync failed:', error);
    });

    // Redirect back to onboarding with success
    return NextResponse.redirect(
      new URL('/onboarding?gmail_connected=true', request.url)
    );

  } catch (error) {
    console.error('Gmail OAuth callback error:', error);
    return NextResponse.redirect(
      new URL('/onboarding?error=gmail_setup_failed', request.url)
    );
  }
}
