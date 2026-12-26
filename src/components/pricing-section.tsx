'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { MEMODAMS_PLANS } from '@/lib/plans';
import { Button } from '@/components/ui/button';

export function PricingSection() {
  const [currency, setCurrency] = useState<'USD' | 'NGN'>('USD');

  return (
    <section id="pricing" className="mx-auto max-w-5xl px-4 py-20 sm:py-24">
      <div className="text-center space-y-4">
        <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
          Simple pricing. No hidden fees.
        </h2>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Start free with encrypted notes and 7-day expiring share links. Upgrade when you need more storage or burn-after-read sharing.
        </p>
        <div className="inline-flex items-center rounded-full border border-border bg-secondary/50 p-1">
          <button
            type="button"
            onClick={() => setCurrency('USD')}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              currency === 'USD' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            $ USD
          </button>
          <button
            type="button"
            onClick={() => setCurrency('NGN')}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              currency === 'NGN' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            ₦ NGN
          </button>
        </div>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {MEMODAMS_PLANS.map((plan) => {
          const price =
            currency === 'USD'
              ? `$${plan.priceUsdMonthly}`
              : `₦${plan.priceNgnMonthly.toLocaleString('en-NG')}`;
          return (
            <div
              key={plan.id}
              className={`rounded-2xl border p-6 flex flex-col justify-between bg-card ${
                plan.highlighted ? 'border-primary ring-1 ring-primary/20' : 'border-border'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-semibold">{plan.name}</h3>
                  {plan.highlighted && (
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                      Most popular
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{plan.tagline}</p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-semibold">{price}</span>
                  <span className="text-sm text-muted-foreground">/month</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-sm">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-primary mt-0.5" />
                      <span className="text-muted-foreground">{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Button
                asChild
                variant={plan.highlighted ? 'default' : 'outline'}
                className="mt-8 w-full rounded-full"
              >
                <Link href="/signup">{plan.cta}</Link>
              </Button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
