"use client";

import Script from "next/script";

/** API.Bible Fair Use Management System reporting, required when displaying API.Bible text. */
export function Fums({ token }: { token: string }) {
  return (
    <>
      <Script src="https://cdn.scripture.api.bible/fums/fumsv2.min.js" strategy="afterInteractive" />
      <Script id={`fums-${token}`} strategy="afterInteractive">{`window._BAPI=window._BAPI||{};if(typeof window._BAPI.t!=='undefined'){window._BAPI.t(${JSON.stringify(token)});}else{window.addEventListener('load',function(){window._BAPI&&window._BAPI.t&&window._BAPI.t(${JSON.stringify(token)})})}`}</Script>
    </>
  );
}
