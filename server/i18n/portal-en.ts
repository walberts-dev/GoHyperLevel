import type { UiLocale } from '../modules/language.js';

const PORTAL_AUTH_EN: Readonly<Record<string, string>> = {
  Anmelden: 'Sign in',
  Mitgliederbereich: 'Members area',
  'Melde dich mit deiner E-Mail-Adresse an. Du bekommst einen Link, mit dem du ohne Passwort hineinkommst.':
    'Enter your email address and we’ll send you a link to sign in without a password.',
  'E-Mail-Adresse': 'Email address',
  'du@beispiel.de': 'you@example.com',
  'Login-Link senden': 'Send sign-in link',
  'Fragen?': 'Need help?',
  'Bitte die Seite neu laden und noch einmal versuchen.': 'Reload the page and try again.',
  'Zu viele Versuche – bitte in ein paar Minuten noch einmal.': 'Too many attempts. Try again in a few minutes.',
  'Bitte eine gültige E-Mail-Adresse eingeben.': 'Enter a valid email address.',
  'E-Mail unterwegs': 'Email on its way',
  'Schau in dein Postfach': 'Check your inbox',
  'Wenn {email} für einen Kurs freigeschaltet ist, kommt gleich eine E-Mail mit deinem Login-Link. Er gilt 30 Minuten.':
    'If {email} has access to a course, you’ll receive a sign-in link by email. The link is valid for 30 minutes.',
  'Nichts angekommen? Schau im Spam-Ordner nach oder {link}.': 'Can’t find the email? Check your junk folder or {link}.',
  'fordere einen neuen Link an': 'request a new link',
  'Link ungültig': 'Invalid link',
  'Link abgelaufen': 'Link expired',
  'Dieser Login-Link ist abgelaufen oder wurde schon benutzt. Fordere einfach einen neuen an.':
    'This sign-in link has expired or has already been used. Request a new link to continue.',
  'Neuen Link anfordern': 'Request a new link',
  'Willkommen zurück': 'Welcome back',
  'Angemeldet wirst du als {email}.': 'You’ll sign in as {email}.',
  'Jetzt anmelden': 'Sign in',
};

export const portalAuthTranslator = (locale: UiLocale) => (source: string): string =>
  locale === 'en' && Object.hasOwn(PORTAL_AUTH_EN, source) ? PORTAL_AUTH_EN[source] : source;
