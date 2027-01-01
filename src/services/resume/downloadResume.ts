import { trackEvent } from '../analytics/tracker';
import { ProfileData } from '../../types/portfolio';
import { PortfolioLanguage } from '../../context/LanguageContext';

export interface ResumeDownloadResult {
  success: boolean;
  message: string;
}

/**
 * Resolves the appropriate resume URL and filename for the selected language,
 * falling back to the primary English resume if the German file is not set.
 */
export function resolveResumeForLanguage(
  profile: Pick<ProfileData, 'resumeUrl' | 'resumeFileName' | 'resumeUrlDe' | 'resumeFileNameDe'>,
  language: PortfolioLanguage
): { url: string; fileName: string; lang: PortfolioLanguage } {
  if (language === 'de' && profile.resumeUrlDe) {
    return {
      url: profile.resumeUrlDe,
      fileName: profile.resumeFileNameDe || 'Gokul_Kiran_Radhakrishnan_Lebenslauf.pdf',
      lang: 'de',
    };
  }
  return {
    url: profile.resumeUrl,
    fileName: profile.resumeFileName || 'Gokul_Kiran_Radhakrishnan_Resume.pdf',
    lang: 'en',
  };
}

/**
 * Downloads the active resume PDF using fetch() so we can verify HTTP 200 and
 * non-empty PDF payload before counting a successful download.
 */
export async function downloadResumeFile(
  resumeUrl: string,
  fileName: string,
  sourcePage: string
): Promise<ResumeDownloadResult> {
  await trackEvent('resume_click', sourcePage);

  if (!resumeUrl) {
    await trackEvent('resume_download_failed', sourcePage, { reason: 'no_url' });
    return {
      success: false,
      message: 'Resume file is not yet uploaded. Please upload a PDF in the Admin Dashboard.',
    };
  }

  try {
    const response = await fetch(resumeUrl, { method: 'GET' });
    if (!response.ok) {
      await trackEvent('resume_download_failed', sourcePage, { status: response.status });
      return {
        success: false,
        message: `Resume file unavailable (HTTP ${response.status}).`,
      };
    }

    const contentType = response.headers.get('content-type') || '';
    const blob = await response.blob();

    // Verify we actually received a PDF or binary document, not an HTML SPA fallback
    if (blob.size === 0 || contentType.includes('text/html')) {
      await trackEvent('resume_download_failed', sourcePage, { reason: 'invalid_content' });
      return {
        success: false,
        message:
          'Resume PDF not found on server yet. Upload it via Admin → Resume Management or place it in public/resume/.',
      };
    }

    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName || 'Gokul_Kiran_Radhakrishnan_Resume.pdf';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);

    await trackEvent('resume_download_success', sourcePage, { size: blob.size });
    return {
      success: true,
      message: 'Resume downloaded successfully.',
    };
  } catch {
    await trackEvent('resume_download_failed', sourcePage, { reason: 'network_error' });
    return {
      success: false,
      message: 'Network error while downloading resume.',
    };
  }
}
