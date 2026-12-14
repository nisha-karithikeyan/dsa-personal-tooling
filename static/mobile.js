if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("/sw.js").catch(console.warn);
}

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  const install = document.createElement("button");
  install.textContent = "Install app";
  install.className = "install-button";
  document.querySelector(".header-actions").append(install);
  install.onclick = async () => {
    await event.prompt();
    await event.userChoice;
    install.remove();
  };
  window.addEventListener("appinstalled", () => install.remove(), {once: true});
});
