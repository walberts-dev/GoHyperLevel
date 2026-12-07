import { useT } from '../i18n';
import { api } from '../api';
import { Icon } from '../icons';
import type { SaasAccount } from '../saas-account';
import { Link, act } from '../ui';

export async function openPortal() {
  const r = await act(() => api.post<{ url: string }>('/api/saas/account/portal'));
  if (r?.url) window.location.href = r.url;
}

/** Billing banner above every page of a sub-account (past due, paused, ending, trial ending). */
export function SaasBanner({ account, onChange }: { account?: SaasAccount | null; onChange?: () => void }) {
  const t = useT('saasadmin');
  const b = account?.banner;
  if (!b) return null;
  return (
    <div className={`saas-banner ${b.tone}`} role={b.tone === 'info' ? 'status' : 'alert'}>
      <Icon name={b.tone === 'info' ? 'pending' : b.tone === 'warn' ? 'card' : 'lock'} size={18} />
      <span className="grow">{b.text}</span>
      {b.action === 'portal' && (
        <button className="btn small" onClick={openPortal}>
          {t('Zahlung aktualisieren')}
        </button>
      )}
      {b.action === 'undo_cancel' && (
        <button className="btn small secondary" onClick={() => act(() => api.post('/api/saas/account/cancel', { undo: true }), t('Abo läuft weiter')).then((r) => r && onChange?.())}>
          {t('Kündigung zurücknehmen')}
        </button>
      )}
      {b.action !== 'portal' && b.tone !== 'info' && <Link to="settings/subscription">{t('Abo & Rechnung')}</Link>}
    </div>
  );
}

/** Shown instead of a page the plan doesn't include. */
export function PlanLocked() {
  const t = useT('saasadmin');
  return (
    <div className="card plan-locked">
      <Icon name="lock" size={28} />
      <h2>{t('Nicht in deinem Tarif')}</h2>
      <p className="muted">{t('Dieser Bereich ist in deinem aktuellen Tarif nicht enthalten. Mit einem größeren Tarif schaltest du ihn frei.')}</p>
      <Link to="settings/subscription" className="btn">
        {t('Tarif ansehen')}
      </Link>
    </div>
  );
}
