
window.__radioCastApiAvailable = false;

window.__onGCastApiAvailable = function(isAvailable) {
  window.__radioCastApiAvailable =
    Boolean(isAvailable);

  if (
    window.__radioInitCastApi &&
    window.__radioCastApiAvailable
  ) {
    window.__radioInitCastApi();
  }
};
