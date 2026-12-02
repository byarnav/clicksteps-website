/* ClickSteps website. Only the home page uses this: the hero demo and the film button.
   With no script, the demo shows its finished state (steps 4-6 of 6) and the film button is a plain #film link. */
(() => {
  // Film button: scroll to the film and start it in the same click, so the browser allows sound.
  const filmBtn = document.getElementById("film-btn");
  const video = document.querySelector("#film video");
  const reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
  if (filmBtn && video) {
    filmBtn.addEventListener("click", (event) => {
      event.preventDefault();
      video.scrollIntoView({ behavior: reduceMQ.matches ? "auto" : "smooth", block: "center" });
      const started = video.play();
      if (started) started.catch(() => {});
    });
  }

  const demo = document.getElementById("demo");
  if (!demo) return;

  // "?reduced" in the address is a test switch for reduced motion
  const isCalm = () => reduceMQ.matches || /[?&]reduced\b/.test(location.search);

  const pointer = demo.querySelector(".pointer");
  const badge = demo.querySelector(".ext b");
  const list = demo.querySelector(".steps");
  const cards = [...demo.querySelectorAll(".step")];
  const countLine = demo.querySelector(".count");
  const countNum = document.getElementById("step-count");
  const countWord = document.getElementById("step-word");
  const button = document.getElementById("pp");
  const atEls = [...demo.querySelectorAll("[data-at]")];
  const offEls = [...demo.querySelectorAll("[data-off]")];

  // Where each click lands on the clinic page, in page points
  const clicks = [
    [200, 168], // Full name
    [476, 168], // Email
    [230, 240], // Visit type
    [338, 317], // Thu 3
    [230, 462], // Password
    [338, 522], // Book appointment
  ];
  const START = [820, 520];
  const LEAD = 700; // before the first click
  const MOVE = 900; // pointer travel (matches the CSS transition)
  const GAP = 1875; // one step to the next
  const HOLD = 4000; // the finished guide stays this long
  const FADE = 800; // fade out before the next loop

  let calm = isCalm();
  let events = [];
  let loopLength = 0;
  let clock = 0;
  let next = 0;
  let last = 0;
  let frameId = 0;
  let paused = false;
  let onScreen = false;

  const point = ([x, y]) => {
    pointer.style.setProperty("--x", x);
    pointer.style.setProperty("--y", y);
  };
  // The card window shows 3 cards. --off moves the list down by that many card slots:
  // 3 shows steps 1-3, 0 shows steps 4-6 (the finished state).
  const setOff = (off) => list.style.setProperty("--off", off);

  const show = (step, { keepOff = false } = {}) => {
    atEls.forEach((el) => el.classList.toggle("is-on", Number(el.dataset.at) <= step));
    offEls.forEach((el) => el.classList.toggle("is-off", Number(el.dataset.off) <= step));
    badge.textContent = String(step);
    countLine.style.visibility = step > 0 ? "" : "hidden";
    countNum.textContent = String(step);
    countWord.textContent = step === 1 ? "step" : "steps";
    if (!keepOff) setOff(step <= 3 ? 3 : calm ? 0 : 6 - step);
  };

  // The start state, with no animation
  const reset = () => {
    demo.classList.add("no-anim", "is-playing");
    demo.classList.toggle("calm", calm);
    cards.forEach((c) => c.classList.remove("is-past"));
    show(0);
    point(START);
    void demo.offsetWidth;
    demo.classList.remove("no-anim");
  };

  const build = () => {
    events = [{ t: 0, fn: reset }];
    clicks.forEach((target, i) => {
      const at = LEAD + i * GAP;
      if (!calm) events.push({ t: at, fn: () => point(target) });
      if (calm && i === 3) {
        // Calm page turn: steps 1-3 fade out, the window moves while nothing shows, then 4 fades in
        events.push({ t: at + MOVE - 700, fn: () => cards.slice(0, 3).forEach((c) => c.classList.add("is-past")) });
        events.push({ t: at + MOVE - 80, fn: () => setOff(0) });
      }
      events.push({ t: at + MOVE + 80, fn: () => show(i + 1) });
    });
    const done = LEAD + (clicks.length - 1) * GAP + MOVE + 80;
    events.push({ t: done + HOLD, fn: () => { show(0, { keepOff: true }); if (!calm) point(START); } });
    loopLength = done + HOLD + FADE;
    events.sort((a, b) => a.t - b.t);
  };

  const running = () => !paused && onScreen && !document.hidden;

  const frame = (now) => {
    frameId = 0;
    if (!running()) return;
    if (last) clock += Math.min(now - last, 100);
    last = now;
    while (next < events.length && events[next].t <= clock) events[next++].fn();
    if (clock >= loopLength) {
      clock = 0;
      next = 0;
    }
    frameId = requestAnimationFrame(frame);
  };
  const kick = () => {
    if (running() && !frameId) {
      last = 0;
      frameId = requestAnimationFrame(frame);
    }
  };
  const restart = () => {
    calm = isCalm();
    build();
    clock = 0;
    next = 0;
    reset();
    kick();
  };

  const setPaused = (value) => {
    paused = value;
    demo.classList.toggle("is-paused", paused);
    button.classList.toggle("is-paused", paused);
    button.setAttribute("aria-label", paused ? "Play demo" : "Pause demo");
    button.querySelector("span").textContent = paused ? "Play" : "Pause";
    kick();
  };

  // Set the start state before the first paint, so the finished state never flashes
  build();
  reset();

  button.hidden = false;
  button.addEventListener("click", () => setPaused(!paused));

  // Play only while the demo is on screen
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    kick();
  }, { threshold: 0.2 }).observe(demo);
  document.addEventListener("visibilitychange", kick);
  reduceMQ.addEventListener("change", restart);
})();
