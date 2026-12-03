// Fades each [data-reveal] block up once, as it first scrolls into view.
// What is already on screen, or above it, is left alone: hiding something
// somebody can see in order to show it again is a flicker, not an entrance.
(() => {
    const blocks = [...document.querySelectorAll("[data-reveal]")];
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion || !("IntersectionObserver" in window)) {
        return;
    }

    // Blocks arriving together (pricing cards side by side) follow one another
    const STAGGER_MS = 60;

    const reveal = (block, delay) => {
        block.style.setProperty("--delay", `${delay}ms`);
        block.setAttribute("data-revealed", "");
        observer.unobserve(block);
    };

    const observer = new IntersectionObserver((entries) => {
        const arriving = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
        if (arriving.length === 0) {
            return;
        }

        // A jump (End, a link, a fast flick) passes over blocks without their
        // ever intersecting; whatever is above the lowest arrival is off screen
        // by now, so it is shown at once rather than left to fade in on the way back
        const lowest = Math.max(...arriving.map((block) => blocks.indexOf(block)));
        blocks
            .slice(0, lowest)
            .filter((block) => !arriving.includes(block) && !block.hasAttribute("data-revealed"))
            .forEach((block) => reveal(block, 0));

        arriving.forEach((block, index) => reveal(block, index * STAGGER_MS));
    }, { rootMargin: "0px 0px -8% 0px" });

    // Measured and hidden in one task, so no frame paints between the two
    for (const block of blocks) {
        if (block.getBoundingClientRect().top < innerHeight) {
            block.setAttribute("data-revealed", "");
        } else {
            observer.observe(block);
        }
    }

    document.documentElement.classList.add("motion");
})();
