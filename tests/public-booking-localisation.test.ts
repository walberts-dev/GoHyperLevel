import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { berlinDay, startTestApp } from './helpers.js';

describe('public booking localisation', () => {
  const t = startTestApp();
  let slug = '';
  let manageToken = '';

  beforeAll(async () => {
    const app = await t;
    await app.setup();
    const everyDay = Object.fromEntries(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((day) => [day, [['09:00', '17:00']]]));
    const created = await app.api.post('/api/calendars', {
      name: 'Localisation regression',
      duration: 30,
      interval: 30,
      min_notice: 0,
      max_days: 30,
      availability: everyDay,
      settings: { notify_team: false, confirmation_email: false, reminder_hours: 0 },
    });
    expect(created.status, JSON.stringify(created.data)).toBe(200);
    slug = created.data.slug;
  });

  afterAll(async () => {
    await (await t).close();
  });

  it('defaults to English and preserves explicit German localisation', async () => {
    const app = await t;
    const defaultPage = await (await app.api.raw(`/book/${slug}`)).text();
    expect(defaultPage).toContain('<html lang="en">');
    expect(defaultPage).toContain('Book appointment');
    expect(defaultPage).toContain('Loading available times…');
    expect(defaultPage).not.toContain('Termin buchen');
    expect(defaultPage).not.toContain("toLocaleDateString('de-DE'");

    const germanPage = await (await app.api.raw(`/book/${slug}?lang=de`)).text();
    expect(germanPage).toContain('<html lang="de">');
    expect(germanPage).toContain('Termin buchen');
    expect(germanPage).toContain('Lade freie Termine…');
    expect(germanPage).toContain("toLocaleDateString(CFG.locale");
  });

  it('localises validation, confirmation status, and cancellation pages', async () => {
    const app = await t;
    const missingEmail = await app.api.post(`/api/public/calendars/${slug}/book?lang=en`, { start: 'not-a-time' });
    expect(missingEmail.status).toBe(400);
    expect(missingEmail.data.error).toBe('Email is required');
    const missingEmailGerman = await app.api.post(`/api/public/calendars/${slug}/book?lang=de`, { start: 'not-a-time' });
    expect(missingEmailGerman.status).toBe(400);
    expect(missingEmailGerman.data.error).toBe('E-Mail fehlt');

    const slots = (await app.api.get(`/api/public/calendars/${slug}/slots?from=${berlinDay(1)}&days=7`)).data.days.flatMap((day: { slots: string[] }) => day.slots);
    expect(slots.length).toBeGreaterThan(0);
    const booked = await app.api.post(`/api/public/calendars/${slug}/book?lang=en`, { start: slots[0], first_name: 'English', email: 'booking-localisation@example.test' });
    expect(booked.status, JSON.stringify(booked.data)).toBe(200);
    manageToken = String(booked.data.manageUrl).split('/').pop()!;

    const germanManage = await (await app.api.raw(`/book/manage/${manageToken}?lang=de`)).text();
    expect(germanManage).toContain('<html lang="de">');
    expect(germanManage).toContain('Status: <strong>bestätigt</strong>');
    expect(germanManage).toContain('Termin absagen');

    const englishManage = await (await app.api.raw(`/book/manage/${manageToken}?lang=en`)).text();
    expect(englishManage).toContain('<html lang="en">');
    expect(englishManage).toContain('Status: <strong>confirmed</strong>');
    expect(englishManage).toContain('Cancel appointment');
    expect(englishManage).not.toContain('Termin absagen');

    const cancelled = await app.api.post(`/api/public/appointments/${manageToken}/cancel?lang=en`);
    expect(cancelled.status, JSON.stringify(cancelled.data)).toBe(200);
    const cancelledPage = await (await app.api.raw(`/book/manage/${manageToken}?lang=en`)).text();
    expect(cancelledPage).toContain('cancelled');
    expect(cancelledPage).toContain('Book a new appointment');
  });
});
