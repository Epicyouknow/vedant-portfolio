'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';

export default function AnalyticsScripts() {
  const pathname = usePathname();
  const [allowTracking, setAllowTracking] = useState(false);

  const gaId = process.env.NEXT_PUBLIC_GA_ID || 'G-50KTBS74YJ';
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID;

  useEffect(() => {
    if (pathname?.startsWith('/admin')) {
      setAllowTracking(false);
      return;
    }

    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('notrack') === '1') {
        localStorage.setItem('vv_internal', '1');
        setAllowTracking(false);
        return;
      }
      if (localStorage.getItem('vv_internal') === '1') {
        setAllowTracking(false);
        return;
      }
    } catch {
      // Ignore localStorage access errors in restricted contexts
    }

    setAllowTracking(true);
  }, [pathname]);

  if (!allowTracking || pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <>
      {/* Google Tag Manager */}
      <Script
        src="https://www.googletagmanager.com/gtm.js?id=GTM-5RS9HGXB"
        strategy="afterInteractive"
      />
      {gaId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}', {
                page_path: window.location.pathname,
                send_page_view: true
              });
            `}
          </Script>
        </>
      )}
      {clarityId && (
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`
            (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window,document,"clarity","script","${clarityId}");
          `}
        </Script>
      )}
    </>
  );
}
