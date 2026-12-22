import Script from 'next/script';

interface AnalyticsScriptsProps {
  ga4Id?: string | null;
  gtmId?: string | null;
}

const GA4_ID_REGEX = /^G-[A-Z0-9]{4,20}$/i;
const GTM_ID_REGEX = /^GTM-[A-Z0-9]{4,20}$/i;

export function AnalyticsScripts({ ga4Id, gtmId }: AnalyticsScriptsProps) {
  const rawGa4 = (ga4Id || process.env.NEXT_PUBLIC_GA4_ID || '').trim();
  const rawGtm = (gtmId || process.env.NEXT_PUBLIC_GTM_ID || '').trim();
  const effectiveGa4 = GA4_ID_REGEX.test(rawGa4) ? rawGa4 : '';
  const effectiveGtm = GTM_ID_REGEX.test(rawGtm) ? rawGtm : '';

  return (
    <>
      {effectiveGa4 && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${effectiveGa4}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${effectiveGa4}');
            `}
          </Script>
        </>
      )}
      {effectiveGtm && (
        <Script id="gtm-init" strategy="afterInteractive">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${effectiveGtm}');
          `}
        </Script>
      )}
    </>
  );
}
