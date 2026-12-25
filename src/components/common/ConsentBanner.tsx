import React, { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import {
  applyGoogleConsent,
  ConsentState,
  getConsentState,
  setConsentState,
} from '../../services/analytics/tracker';
import './ConsentBanner.css';

interface ConsentBannerProps {
  forceOpen?: boolean;
  onCloseForce?: () => void;
}

export const ConsentBanner: React.FC<ConsentBannerProps> = ({ forceOpen, onCloseForce }) => {
  const [consent, setConsent] = useState<ConsentState>(() => getConsentState());

  useEffect(() => {
    if (consent === 'accepted' || consent === 'declined') {
      applyGoogleConsent(consent);
    }
  }, [consent]);

  if (consent !== 'unset' && !forceOpen) return null;

  const choose = (choice: 'accepted' | 'declined') => {
    setConsentState(choice);
    setConsent(choice);
    onCloseForce?.();
  };

  return (
    <div className="consent-banner glass-card" role="dialog" aria-label="Analytics & Cookie Consent">
      <div className="consent-banner__text">
        <Shield size={18} className="consent-banner__icon" />
        <p>
          In accordance with EU/Germany GDPR, analytics tags (Google Tag Manager{' '}
          <code>GTM-5P2LL5J9</code> &amp; aggregate metrics) remain disabled until you consent. No
          personal data or IP addresses are stored.
        </p>
      </div>
      <div className="consent-banner__actions">
        <button className="btn btn-secondary" onClick={() => choose('declined')}>
          Decline
        </button>
        <button className="btn btn-primary" onClick={() => choose('accepted')}>
          Accept Analytics
        </button>
      </div>
    </div>
  );
};
