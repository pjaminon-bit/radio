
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
