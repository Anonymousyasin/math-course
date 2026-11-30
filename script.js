document.addEventListener("DOMContentLoaded", () => {
  // Set current year in footer
  document.getElementById("year").textContent = new Date().getFullYear();

  // Subject cards are placeholders for now (no other content yet).
  // Clicking one shows a small message instead of navigating away.
  const cards = document.querySelectorAll(".subject-card");
  cards.forEach((card) => {
    card.addEventListener("click", (event) => {
      event.preventDefault();
      const subject = card.textContent.trim();
      const level = card.closest(".level").querySelector("h2").textContent.trim();

      const toast = document.createElement("div");
      toast.textContent = `${subject} (${level}) — content coming soon.`;
      toast.style.position = "fixed";
      toast.style.top = "1rem";
      toast.style.left = "50%";
      toast.style.transform = "translateX(-50%)";
      toast.style.background = "#111827";
      toast.style.color = "#ffffff";
      toast.style.padding = "0.75rem 1.25rem";
      toast.style.borderRadius = "8px";
      toast.style.fontSize = "0.95rem";
      toast.style.zIndex = "1000";
      toast.style.boxShadow = "0 10px 15px rgba(0, 0, 0, 0.1)";
      document.body.appendChild(toast);

      setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transition = "opacity 0.3s";
        setTimeout(() => toast.remove(), 300);
      }, 2000);
    });
  });
});
