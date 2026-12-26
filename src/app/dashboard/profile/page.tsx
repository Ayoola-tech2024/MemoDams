'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { Cake, Calendar, Settings } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useSessionUser } from '@/lib/auth/use-session';

interface ProfileData {
  display_name: string | null;
  email: string;
  bio: string;
  birthday: string | null;
  plan_id: string;
  created_at?: string;
}

export default function ProfilePage() {
  const { user, isLoading: userLoading } = useSessionUser();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.profile) setProfile(d.profile);
      })
      .finally(() => setLoading(false));
  }, []);

  const isBusy = userLoading || loading;
  const displayName = profile?.display_name || user?.name || user?.email || 'User';

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold">Profile</h1>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/settings">
            <Settings className="mr-2 h-4 w-4" />
            Edit settings
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">Your information</CardTitle>
          <CardDescription>Account details stored in your Neon Postgres workspace.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              {isBusy ? (
                <Skeleton className="h-16 w-16 rounded-full" />
              ) : (
                <>
                  <AvatarImage src={user?.image || undefined} />
                  <AvatarFallback>{initials || 'U'}</AvatarFallback>
                </>
              )}
            </Avatar>
            <div>
              <h2 className="text-lg font-semibold">{isBusy ? 'Loading...' : displayName}</h2>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Bio</h3>
            <p className="mt-1 text-sm">{profile?.bio || 'No bio added yet.'}</p>
          </div>

          <div className="grid gap-3 text-sm pt-2 border-t border-border/70">
            <div className="flex items-center gap-2.5">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span>
                Plan: <strong className="capitalize">{profile?.plan_id || 'free'}</strong>
              </span>
            </div>
            {user?.createdAt && (
              <div className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>Joined {format(new Date(user.createdAt), 'PPP')}</span>
              </div>
            )}
            {profile?.birthday && (
              <div className="flex items-center gap-2.5">
                <Cake className="h-4 w-4 text-muted-foreground" />
                <span>Birthday: {format(new Date(profile.birthday), 'PPP')}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
