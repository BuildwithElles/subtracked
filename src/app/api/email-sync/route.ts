import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { GmailEmailFetcher } from '@/lib/gmail/email-fetcher';

export async function GET(request: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const emailFetcher = new GmailEmailFetcher();
    const status = await emailFetcher.getSyncStatus(user.id);

    return NextResponse.json(status);

  } catch (error) {
    console.error('Get email sync status error:', error);
    return NextResponse.json(
      { error: 'Failed to get email sync status' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { action } = body;

    if (!action || !['initial_sync', 'weekly_sync', 'toggle_sync'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be initial_sync, weekly_sync, or toggle_sync' },
        { status: 400 }
      );
    }

    const emailFetcher = new GmailEmailFetcher();

    switch (action) {
      case 'initial_sync':
        // Trigger initial sync (background process)
        const initialResult = await emailFetcher.performInitialSync(user.id);
        return NextResponse.json({
          message: 'Initial sync completed',
          result: initialResult
        });

      case 'weekly_sync':
        // Trigger weekly sync (background process)
        const weeklyResult = await emailFetcher.performWeeklySync(user.id);
        return NextResponse.json({
          message: 'Weekly sync completed',
          result: weeklyResult
        });

      case 'toggle_sync':
        // Toggle sync enabled/disabled
        const { enabled } = body;
        if (typeof enabled !== 'boolean') {
          return NextResponse.json(
            { error: 'Missing or invalid enabled field for toggle_sync' },
            { status: 400 }
          );
        }

        await supabase
          .from('user_email_accounts' as any)
          .update({
            sync_enabled: enabled,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id)
          .eq('provider', 'gmail');

        // Note: email_sync_enabled would be added to users table schema in production
        // await supabase
        //   .from('users')
        //   .update({
        //     email_sync_enabled: enabled,
        //     updated_at: new Date().toISOString()
        //   })
        //   .eq('id', user.id);

        return NextResponse.json({
          message: `Email sync ${enabled ? 'enabled' : 'disabled'} successfully`
        });

      default:
        return NextResponse.json(
          { error: 'Unknown action' },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Email sync action error:', error);
    return NextResponse.json(
      { error: `Failed to perform email sync action: ${error}` },
      { status: 500 }
    );
  }
}
