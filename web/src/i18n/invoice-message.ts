import { composedText } from './index';
import type { Locale } from './registry';

// Only for built-in invoice diagnostics. Document text, amounts and API payloads stay unchanged.
export const invoiceMessage = (locale: Locale, message: string): string => composedText('invoicediagnostics', message, locale);
