// Bird appears in the middle of the screen, glides to its place, then floats gently
const bird = document.getElementById("bird");
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (bird && !calm) {
  // distance from the bird's resting place to the middle of the screen
  const box = bird.getBoundingClientRect();
  const x = window.innerWidth / 2 - (box.left + box.width / 2);
  const y = window.innerHeight / 2 - (box.top + box.height / 2);

  document.querySelectorAll(".wing").forEach(wing =>
    wing.animate(
      [{ transform: "scaleY(1)" }, { transform: "scaleY(0.7)" }, { transform: "scaleY(1)" }],
      { duration: 800, iterations: 4, easing: "ease-in-out" }
    )
  );

  const flyIn = bird.animate(
    [
      { transform: `translate(${x}px, ${y}px) scale(0.4)`, opacity: 0 },
      { opacity: 1, offset: 0.3 },
      { transform: "translate(0, 0) scale(1)", opacity: 1 }
    ],
    { duration: 3200, easing: "cubic-bezier(0.45, 0, 0.2, 1)", fill: "backwards" }
  );

  flyIn.onfinish = () => {
    bird.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(-4px)" }],
      { duration: 2500, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }
    );
  };
}
