export const THEME_KEY = "changuito_tema";

/** Se ejecuta antes de pintar para que no haya un destello claro: preferencia guardada o la del sistema. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;
