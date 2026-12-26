{
  // Modo claro u oscuro: manda lo que eligió la persona; si no ha elegido, lo que use su equipo
  const root = document.documentElement,
    system = matchMedia("(prefers-color-scheme: dark)"),
    key = "portafolio-tema";
  const read = () => {
    try {
      const t = localStorage.getItem(key);
      return t === "dark" || t === "light" ? t : null;
    } catch {
      return null;
    }
  };
  const paint = (theme) => {
    const dark = theme === "dark";
    root.dataset.theme = theme;
    // Se cambia la etiqueta completa: hay versiones de Safari que no notan si solo cambia su valor
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = dark ? "#2e0719" : "#ffb52e";
    document.querySelector('meta[name="theme-color"]').replaceWith(meta);
    document.getElementById("tema")?.setAttribute("aria-pressed", dark);
  };
  const auto = () => paint(read() || (system.matches ? "dark" : "light"));
  auto();
  system.addEventListener("change", auto);
  document.addEventListener("DOMContentLoaded", () => {
    auto();
    document.getElementById("tema")?.addEventListener("click", () => {
      const theme = root.dataset.theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(key, theme);
      } catch {
        // Sin permiso para guardar: el cambio dura mientras la página esté abierta
      }
      paint(theme);
    });
  });
}
