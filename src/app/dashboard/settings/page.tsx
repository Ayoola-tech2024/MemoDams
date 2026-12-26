'use client';

import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { Laptop, Mail, MessageSquare, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useSessionUser } from '@/lib/auth/use-session';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const { user } = useSessionUser();

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [birthday, setBirthday] = useState('');
  const [hasBirthday, setHasBirthday] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.profile) {
          setDisplayName(d.profile.display_name || user?.name || '');
          setBio(d.profile.bio || '');
          if (d.profile.birthday) {
            setBirthday(String(d.profile.birthday).slice(0, 10));
            setHasBirthday(true);
          }
        }
      });
  }, [user?.name]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: displayName.trim() || undefined,
          bio,
          birthday: !hasBirthday && birthday ? birthday : undefined,
        }),
      });
      if (res.ok) {
        if (!hasBirthday && birthday) setHasBirthday(true);
        toast({ title: 'Settings saved' });
      } else {
        const err = await res.json().catch(() => ({}));
        toast({ variant: 'destructive', title: 'Save failed', description: err.error || 'Try again.' });
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold">Settings</h1>

      <Card>
        <form onSubmit={handleSave}>
          <CardHeader>
            <CardTitle className="font-display text-xl">Profile details</CardTitle>
            <CardDescription>Update how your name appears on shared notes.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="s-name">Full name</Label>
              <Input id="s-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-email">Email</Label>
              <Input id="s-email" value={user?.email || ''} readOnly />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-bio">Short bio</Label>
              <Textarea
                id="s-bio"
                rows={3}
                placeholder="Tell us a little about yourself"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-birthday">Birthday (can only be set once)</Label>
              <Input
                id="s-birthday"
                type="date"
                value={birthday}
                disabled={hasBirthday}
                onChange={(e) => setBirthday(e.target.value)}
              />
            </div>
          </CardContent>
          <CardFooter className="border-t pt-4">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">Theme</CardTitle>
          <CardDescription>Choose light, dark, or match your device.</CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup value={theme} onValueChange={setTheme} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'system', label: 'System', icon: Laptop },
            ].map((item) => (
              <Label
                key={item.id}
                htmlFor={`theme-${item.id}`}
                className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent cursor-pointer [&:has([data-state=checked])]:border-primary"
              >
                <RadioGroupItem value={item.id} id={`theme-${item.id}`} className="sr-only" />
                <item.icon className="mb-2 h-5 w-5" />
                {item.label}
              </Label>
            ))}
          </RadioGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-xl">Support</CardTitle>
          <CardDescription>Report an issue or send feedback.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <a href="mailto:damisileayoola@gmail.com?subject=MemoDams%20Support">
              <Mail className="mr-2 h-4 w-4" />
              Email support
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href="https://wa.me/2348169787869?text=Hello%20from%20MemoDams" target="_blank" rel="noopener noreferrer">
              <MessageSquare className="mr-2 h-4 w-4" />
              WhatsApp
            </a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
