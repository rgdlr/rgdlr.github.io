export function initGameMenu(triggerEl, dialogEl) {
  if (!triggerEl || !dialogEl) {
    return { closeMenu() {} };
  }

  function closeMenu() {
    if (dialogEl.open) {
      dialogEl.close();
    }
  }

  triggerEl.addEventListener("click", () => {
    if (dialogEl.open) {
      closeMenu();
    } else {
      dialogEl.showModal();
      triggerEl.setAttribute("aria-expanded", "true");
    }
  });

  dialogEl.addEventListener("close", () => {
    triggerEl.setAttribute("aria-expanded", "false");
    if (!document.querySelector(".modal[open]")) {
      triggerEl.focus();
    }
  });

  dialogEl.addEventListener("click", (event) => {
    if (event.target === dialogEl) {
      closeMenu();
    }
  });

  return { closeMenu };
}
