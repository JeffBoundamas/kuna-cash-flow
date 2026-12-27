/** Installe les nouvelles versions sans attendre : vérifie au retour dans l'app, puis recharge à un moment où rien n'est en cours de saisie. */
export const keepAppFresh = () => {
  if (!("serviceWorker" in navigator)) return;
  const hadVersion = !!navigator.serviceWorker.controller;
  let pending = false;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadVersion || pending) return;
    pending = true;
    if (performance.now() < 15_000 && !document.querySelector('[role="dialog"]')) window.location.reload();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      if (pending && !document.querySelector('[role="dialog"]')) window.location.reload();
      return;
    }
    navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
  });
};
