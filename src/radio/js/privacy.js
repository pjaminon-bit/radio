
/* Informatieve dialoog: geen opslag en geen koppeling met radio/audio. */
(() => {
  const trigger=document.getElementById("radioPrivacyButton");
  const dialog=document.getElementById("radioPrivacyDialog");
  const close=document.getElementById("radioPrivacyClose");
  const dismiss=document.getElementById("radioPrivacyDismiss");
  if (!trigger || !dialog || !close || !dismiss) return;
  trigger.addEventListener("click",()=>{
    if (dialog.open) return;
    dialog.showModal();
    close.focus();
  });
  const hide=()=>dialog.close();
  close.addEventListener("click",hide);
  dismiss.addEventListener("click",hide);
  dialog.addEventListener("click",event=>{
    if (event.target===dialog) hide();
  });
  dialog.addEventListener("close",()=>trigger.focus());
})();

/* Sharing and reporting never select a new station or start/stop audio. */
(() => {
  const share=document.getElementById("radioShareButton");
  const dialog=document.getElementById("radioShareDialog");
  const field=document.getElementById("radioShareUrl");
  const status=document.getElementById("radioShareStatus");
  const report=document.getElementById("radioReportLink");
  const currentLink=()=> (radioCanonicalOrigin || location.origin)+(radioAwaitingStation ? "/" : radioStationPath(stations[currentIndex]));
  const currentName=()=>radioAwaitingStation ? (document.querySelector('meta[name="radio-brand"]')?.content || "radio.") : stations[currentIndex].name;
  function showLink(url) {
    field.value=url;
    dialog.showModal(); field.focus(); field.select();
  }
  let statusTimer;
  share.addEventListener("click",async()=>{
    const url=currentLink(); clearTimeout(statusTimer); status.textContent="";
    if (typeof navigator.share==="function") {
      try { await navigator.share({title:currentName(),url}); return; }
      catch(error) { if (error?.name==="AbortError") return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      status.textContent="Luisterlink gekopieerd.";
      statusTimer=setTimeout(()=>{status.textContent="";},3500);
    }
    catch { showLink(url); }
  });
  document.getElementById("radioShareClose").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("close",()=>{
    if (share.getClientRects().length) share.focus();
    else document.getElementById("displaySettingsButton")?.focus();
  });
  report?.addEventListener("click",event=>{
    const email=report.dataset.contact;
    if (!email || !isRadioNavigationClick(event)) return;
    event.preventDefault();
    const subject=(radioAwaitingStation ? "Probleem: " : "Zenderprobleem: ")+currentName();
    const body="Luisterlink: "+currentLink()+"\n\nBeschrijf hier het probleem en wanneer het optrad:\n";
    location.href="mailto:"+email+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
  });
})();
