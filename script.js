/* =========================================================
   iPortfolio — Meryem Meftah — script.js (JavaScript vanilla)
   1. Menu mobile  2. Ombre du header  3. Lien actif au scroll
   4. Apparition au scroll  5. Formulaire  6. Divers
   ========================================================= */
document.documentElement.classList.add("js");

const header = document.getElementById("header");
const nav = document.getElementById("nav");
const burger = document.getElementById("burger");
const navLinks = document.querySelectorAll(".nav a[href^='#']:not(.btn)");

/* ---------- 1. Menu mobile ---------- */
function setMenu(open) {
  nav.classList.toggle("is-open", open);
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
}
burger.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
navLinks.forEach((link) => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

/* ---------- 2. Ombre du header quand on descend ---------- */
function onScroll() {
  header.classList.toggle("is-scrolled", window.scrollY > 10);
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---------- 3. Lien actif selon la section visible ---------- */
const sections = [...navLinks]
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

const spy = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    // La section « Langues » fait partie visuellement de « Formation »
    const id = entry.target.id === "langues" ? "formation" : entry.target.id;
    navLinks.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === "#" + id));
  });
}, { rootMargin: "-45% 0px -50% 0px" });
sections.forEach((s) => spy.observe(s));
spy.observe(document.getElementById("langues"));

/* ---------- 4. Apparition douce des éléments au scroll ---------- */
const reveals = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  reveals.forEach((el, i) => {
    el.style.transitionDelay = (i % 3) * 90 + "ms"; // léger décalage entre cartes voisines
    io.observe(el);
  });
} else {
  reveals.forEach((el) => el.classList.add("is-visible"));
}

/* ---------- 5. Formulaire de contact ---------- */
const form = document.getElementById("contactForm");
const status = document.getElementById("formStatus");
const MY_EMAIL = "merriemem2004@gmail.com";

function showStatus(text, type) {
  status.textContent = text;
  status.className = "form__status " + type;
}

// Service d'envoi d'e-mails (FormSubmit) : aucun serveur à gérer.
// Endpoint AJAX officiel : https://formsubmit.co/ajax/<adresse e-mail>
const FORM_ENDPOINT = "https://formsubmit.co/ajax/" + MY_EMAIL;

// Lit un champ par son nom (accepte aussi les anciens noms "nom" et "objet")
function field(name, ...aliases) {
  for (const n of [name, ...aliases]) {
    const el = form.elements.namedItem(n);
    if (el) return el;
  }
  return null;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (form.dataset.sending === "true") return; // évite les doubles envois

  const inputs = {
    name: field("name", "nom"),
    email: field("email"),
    subject: field("subject", "objet"),
    message: field("message"),
  };
  let valid = true;
  const values = {};

  Object.entries(inputs).forEach(([key, input]) => {
    const value = input ? input.value.trim() : "";
    values[key] = value;
    const ok = value !== "" && (key !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
    if (input) input.classList.toggle("is-invalid", !ok);
    if (!ok) valid = false;
  });

  if (!valid) {
    showStatus("Merci de remplir tous les champs avec une adresse e-mail valide.", "is-error");
    return;
  }

  const button = form.querySelector("button[type='submit']");
  form.dataset.sending = "true";
  button.disabled = true;
  showStatus("Envoi en cours…", "");

  const fallback = "Veuillez réessayer ou m’écrire directement à " + MY_EMAIL + ".";
  try {
    let response;
    try {
      response = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          subject: values.subject,
          message: values.message,
          _subject: values.subject, // objet du mail que tu recevras
          _captcha: "false",
        }),
      });
    } catch (networkError) {
      // La requête n'a pas pu partir : connexion coupée, bloqueur de publicités, CORS…
      console.error("[Formulaire] Requête bloquée avant d'atteindre FormSubmit :", networkError);
      showStatus("Impossible de contacter le service d’envoi (connexion internet ou bloqueur de publicités ?). " + fallback, "is-error");
      return;
    }

    // FormSubmit répond souvent HTTP 200 même en cas de refus : on lit donc le contenu réel.
    const raw = await response.text();
    let result = {};
    try { result = JSON.parse(raw); } catch (parseError) { /* réponse non JSON */ }
    console.info("[Formulaire] Réponse de FormSubmit :", response.status, raw);

    // FormSubmit envoie "success" sous forme de texte : "true" ou "false"
    const sent = response.ok && (result.success === true || result.success === "true" || result.ok === true);
    if (!sent) {
      const detail = result.message || (raw ? raw.slice(0, 120) : "réponse vide");
      showStatus("Le message n’a pas pu être envoyé (HTTP " + response.status + " : " + detail + "). " + fallback, "is-error");
      return;
    }

    form.reset();
    showStatus("Merci ! Votre message a bien été envoyé. Je vous répondrai dès que possible.", "is-ok");
  } finally {
    form.dataset.sending = "false";
    button.disabled = false;
  }
});

form.addEventListener("input", (e) => e.target.classList.remove("is-invalid"));

/* ---------- 7. Fenêtres de détails des projets ("En savoir plus") ---------- */
document.querySelectorAll("[data-modal]").forEach((trigger) => {
  trigger.addEventListener("click", (e) => {
    e.preventDefault();
    const dialog = document.getElementById(trigger.dataset.modal);
    if (!dialog) return;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", ""); // anciens navigateurs
    document.documentElement.classList.add("modal-open");
    dialog.querySelector(".modal__scroll").scrollTop = 0;
  });
});

document.querySelectorAll("dialog.modal").forEach((dialog) => {
  // Bouton ×
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  // Clic en dehors de la fenêtre (sur le fond sombre)
  dialog.addEventListener("click", (e) => {
    const r = dialog.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) dialog.close();
  });
  // Réactive le scroll de la page à la fermeture (bouton, fond ou touche Échap)
  dialog.addEventListener("close", () => document.documentElement.classList.remove("modal-open"));
});

/* ---------- 6. Divers ---------- */
document.getElementById("year").textContent = new Date().getFullYear();

// Liens de projets/réseaux encore vides ("#") : on évite le saut en haut de page
document.querySelectorAll("a[href='#']").forEach((a) => {
  a.addEventListener("click", (e) => e.preventDefault());
});