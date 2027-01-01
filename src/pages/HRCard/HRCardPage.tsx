import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HRCardContent } from '../../components/HRCard/HRCardModal';
import { SeoManager } from '../../components/common/SeoManager';

export const HRCardPage: React.FC = () => {
  return (
    <main className="hr-card-page container">
      <SeoManager title="HR Profile Card | Gokul Kiran Radhakrishnan" />
      <div style={{ maxWidth: 820, margin: '0 auto 1.25rem' }}>
        <Link to="/" className="case-study-back">
          <ArrowLeft size={16} /> Back to Portfolio
        </Link>
      </div>
      <HRCardContent standalone />
    </main>
  );
};
