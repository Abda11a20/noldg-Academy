/* Applies the saved color theme before first paint (external file: CSP forbids inline scripts). */
(function () {
  try {
    var saved = window.localStorage.getItem("noldg:theme");
    var theme = saved === "sky" ? "sky" : "green";
    document.documentElement.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "sky" ? "#eef0f2" : "#f4efe4");
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "green");
  }
})();
