import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getTrackingConfig } from '@/lib/trackingConfig';
import { pushDataLayerEvent } from '@/lib/dataLayer';

export default function TrackingScripts() {
  const location = useLocation();

  // Initialize scripts once
  useEffect(() => {
    const config = getTrackingConfig();

    // ── 1. Ensure dataLayer exists early ──
    (window as any).dataLayer = (window as any).dataLayer || [];

    // ── 2. Consent defaults (before GTM loads) ──
    pushDataLayerEvent('consent', {
      consent: {
        ad_storage: 'granted',
        analytics_storage: 'granted',
        functionality_storage: 'granted',
        personalization_storage: 'granted',
        security_storage: 'granted',
      },
    });

    // ── 3. Google Tag Manager ──
    if (config.gtmEnabled && config.gtmId) {
      if (!document.getElementById('gtm-script')) {
        const script = document.createElement('script');
        script.id = 'gtm-script';
        script.innerHTML = `
          (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
          new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
          j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
          'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
          })(window,document,'script','dataLayer','${config.gtmId}');
        `;
        document.head.appendChild(script);

        const noscript = document.createElement('noscript');
        noscript.id = 'gtm-noscript';
        const iframe = document.createElement('iframe');
        iframe.src = `https://www.googletagmanager.com/ns.html?id=${config.gtmId}`;
        iframe.height = '0';
        iframe.width = '0';
        iframe.style.display = 'none';
        iframe.style.visibility = 'hidden';
        noscript.appendChild(iframe);
        document.body.insertBefore(noscript, document.body.firstChild);
      }
    }

    // ── 4. Google Analytics 4 (gtag.js) ──
    if (config.ga4Enabled && config.ga4Id) {
      if (!document.getElementById('ga4-script')) {
        const gtagScript = document.createElement('script');
        gtagScript.id = 'ga4-script';
        gtagScript.async = true;
        gtagScript.src = `https://www.googletagmanager.com/gtag/js?id=${config.ga4Id}`;
        document.head.appendChild(gtagScript);

        const initScript = document.createElement('script');
        initScript.id = 'ga4-init';
        initScript.innerHTML = `
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('consent', 'default', {
            'ad_storage': 'granted',
            'analytics_storage': 'granted'
          });
          gtag('js', new Date());
          gtag('config', '${config.ga4Id}', { send_page_view: false });
        `;
        document.head.appendChild(initScript);
      }
    }

    // ── 5. Facebook Pixel ──
    if (config.fbPixelEnabled && config.fbPixelId) {
      if (!document.getElementById('fb-pixel-script')) {
        const script = document.createElement('script');
        script.id = 'fb-pixel-script';
        script.innerHTML = `
          !function(f,b,e,v,n,t,s)
          {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
          n.callMethod.apply(n,arguments):n.queue.push(arguments)};
          if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
          n.queue=[];t=b.createElement(e);t.async=!0;
          t.src=v;s=b.getElementsByTagName(e)[0];
          s.parentNode.insertBefore(t,s)}(window,document,'script',
          'https://connect.facebook.net/en_US/fbevents.js');
          fbq('init', '${config.fbPixelId}');
        `;
        document.head.appendChild(script);

        const noscript = document.createElement('noscript');
        noscript.id = 'fb-pixel-noscript';
        noscript.innerHTML = `<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${config.fbPixelId}&ev=PageView&noscript=1"/>`;
        document.head.appendChild(noscript);
      }
    }
  }, []);

  // ── Track page views on route change ──
  useEffect(() => {
    const config = getTrackingConfig();

    // GTM dataLayer page_view
    pushDataLayerEvent('page_view', {
      page_path: location.pathname + location.search,
      page_title: document.title,
      page_location: typeof window !== 'undefined' ? window.location.href : '',
    });

    // GA4 page_view
    if (config.ga4Enabled && config.ga4Id && typeof (window as any).gtag === 'function') {
      (window as any).gtag('event', 'page_view', {
        page_path: location.pathname + location.search,
        page_title: document.title,
        page_location: window.location.href,
      });
    }

    // FB Pixel PageView
    if (config.fbPixelEnabled && config.fbPixelId && typeof (window as any).fbq === 'function') {
      (window as any).fbq('track', 'PageView');
    }
  }, [location.pathname, location.search]);

  return null;
}
