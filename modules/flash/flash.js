(function () {
  function zone() {
    let node = document.getElementById("flashZone");
    if (!node) {
      node = document.createElement("div");
      node.id = "flashZone";
      node.className = "flash-zone";
      document.body.appendChild(node);
    }
    return node;
  }

  function show(message, type) {
    const item = document.createElement("div");
    item.className = "flash flash-" + (type || "info");
    item.textContent = message;
    zone().appendChild(item);
    window.setTimeout(function () {
      item.classList.add("is-out");
      window.setTimeout(function () {
        item.remove();
      }, 220);
    }, 3200);
  }

  window.AtelierFlash = {
    show
  };
})();
