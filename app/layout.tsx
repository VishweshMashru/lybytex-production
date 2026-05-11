import type { Metadata } from "next";
import Script from "next/script";
import LangToggle from "@/components/LangToggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "LybyTex Production",
  description: "Factory floor tracking system",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div id="google_translate_element" style={{ display: "none" }} />
        <LangToggle />
        {children}
        <Script
          src="//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
          strategy="afterInteractive"
        />
        <Script id="google-translate-init" strategy="afterInteractive">
          {`
            function googleTranslateElementInit() {
              new google.translate.TranslateElement({
                pageLanguage: 'en',
                includedLanguages: 'hi,en',
                autoDisplay: false
              }, 'google_translate_element');
            }

            window.__currentLang = 'en';

            window.toggleLanguage = function() {
              var select = document.querySelector('.goog-te-combo');
              if (select) {
                var next = window.__currentLang === 'en' ? 'hi' : 'en';
                select.value = next;
                select.dispatchEvent(new Event('change'));
                window.__currentLang = next;
              }
            }

            function initTranslate() {
              if (typeof google !== 'undefined' && google.translate) {
                googleTranslateElementInit();
              } else {
                setTimeout(initTranslate, 300);
              }
            }

            if (document.readyState === 'complete') {
              initTranslate();
            } else {
              window.addEventListener('load', initTranslate);
            }
          `}
        </Script>
      </body>
    </html>
  );
}
