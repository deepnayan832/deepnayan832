(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(pointer: fine)");
  var ring = document.querySelector(".cursor-ring");

  if (finePointer.matches && !reduced.matches && ring) {
    var x = -100;
    var y = -100;
    var frame = 0;
    window.addEventListener("pointermove", function (event) {
      x = event.clientX;
      y = event.clientY;
      if (!frame) {
        frame = requestAnimationFrame(function () {
          ring.style.transform = "translate3d(" + x + "px," + y + "px,0)";
          ring.classList.add("active");
          frame = 0;
        });
      }
    }, { passive: true });
    document.addEventListener("pointerover", function (event) {
      var target = event.target;
      ring.classList.toggle("hovering", target instanceof Element && Boolean(target.closest("a, button")));
    });
  }

  var canvas = document.getElementById("network-canvas");
  var ctx = canvas ? canvas.getContext("2d", { alpha: true }) : null;
  if (!canvas || !ctx) return;

  var width = 0;
  var height = 0;
  var nodes = [];
  var pointerX = 0;
  var pointerY = 0;
  var animationId = 0;
  var visible = true;

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = width < 700 ? 28 : width < 1100 ? 44 : 64;
    nodes = Array.from({ length: count }, function (_, index) {
      var seed = (index * 97.31) % 100;
      return {
        x: (seed / 100) * width,
        y: ((seed * 1.73) % 100 / 100) * height,
        vx: ((index % 5) - 2) * 0.018,
        vy: ((index % 7) - 3) * 0.012
      };
    });
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    nodes.forEach(function (node, index) {
      if (!reduced.matches) {
        node.x += node.vx;
        node.y += node.vy;
        if (node.x < -20 || node.x > width + 20) node.vx *= -1;
        if (node.y < -20 || node.y > height + 20) node.vy *= -1;
      }
      var dx = pointerX ? node.x - pointerX : 0;
      var dy = pointerY ? node.y - pointerY : 0;
      var distanceToPointer = Math.sqrt(dx * dx + dy * dy);
      ctx.beginPath();
      ctx.arc(node.x, node.y, distanceToPointer < 120 ? 1.8 : 1.1, 0, Math.PI * 2);
      ctx.fillStyle = distanceToPointer < 120 ? "rgba(114,213,195,.85)" : "rgba(124,174,255,.38)";
      ctx.fill();

      for (var next = index + 1; next < nodes.length; next += 1) {
        var other = nodes[next];
        var gapX = node.x - other.x;
        var gapY = node.y - other.y;
        var gap = Math.sqrt(gapX * gapX + gapY * gapY);
        if (gap < 145) {
          ctx.beginPath();
          ctx.moveTo(node.x, node.y);
          ctx.lineTo(other.x, other.y);
          ctx.strokeStyle = "rgba(124,174,255," + (0.11 * (1 - gap / 145)) + ")";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    });
  }

  function loop() {
    if (!visible || document.hidden || reduced.matches) {
      draw();
      animationId = 0;
      return;
    }
    draw();
    animationId = requestAnimationFrame(loop);
  }

  function syncLoop() {
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = 0;
    }
    if (!reduced.matches) animationId = requestAnimationFrame(loop);
    else draw();
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", function (event) {
    pointerX = event.clientX;
    pointerY = event.clientY;
  }, { passive: true });
  document.addEventListener("visibilitychange", syncLoop);
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      visible = Boolean(entries[0] && entries[0].isIntersecting);
      syncLoop();
    });
    observer.observe(document.body);
  }
  reduced.addEventListener("change", syncLoop);
  resize();
  syncLoop();
})();
