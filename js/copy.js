/* A block with something to copy. x-ref="source" is what is copied: its text,
   or with copy(true) its markup too, for pasting into an email signature.
   Where the clipboard is refused, the source is selected to copy by hand. */
window.copyable = () => ({
    copied: false,
    timer: null,

    async copy(rich = false) {
        const source = this.$refs.source;
        const text = rich ? source.innerText.trim() : source.textContent.replace(/\s+/g, " ").trim();

        try {
            if (rich) {
                await navigator.clipboard.write([new ClipboardItem({
                    "text/html": new Blob([this.markup(source)], { type: "text/html" }),
                    "text/plain": new Blob([text], { type: "text/plain" }),
                })]);
            } else {
                await navigator.clipboard.writeText(text);
            }
        } catch {
            getSelection().selectAllChildren(source);
            return;
        }

        this.copied = true;
        clearTimeout(this.timer);
        this.timer = setTimeout(() => { this.copied = false; }, 1600);
    },

    // The image needs a full address, and the translations stay behind
    markup(source) {
        const clone = source.cloneNode(true);
        for (const image of clone.querySelectorAll("img")) {
            image.setAttribute("src", new URL(image.getAttribute("src"), "https://sonco.ai").href);
        }
        for (const el of clone.querySelectorAll("[data-es]")) {
            for (const name of Object.keys(el.dataset)) delete el.dataset[name];
        }
        return clone.innerHTML;
    },
});
