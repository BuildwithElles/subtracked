import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { GmailOAuthService } from '@/lib/gmail/oauth';

export async function GET(request: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const gmailOAuth = new GmailOAuthService();
    const authUrl = gmailOAuth.generateAuthUrl(user.id);

    return NextResponse.json({ authUrl });
  } catch (error) {
    console.error('Gmail OAuth initiation error:', error);
    return NextResponse.json(
      { error: 'Failed to initiate Gmail OAuth' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const gmailOAuth = new GmailOAuthService();
    await gmailOAuth.revokeAccess(user.id);

    return NextResponse.json({ message: 'Gmail access revoked successfully' });
  } catch (error) {
    console.error('Gmail OAuth revocation error:', error);
    return NextResponse.json(
      { error: 'Failed to revoke Gmail access' },
      { status: 500 }
    );
  }
}
