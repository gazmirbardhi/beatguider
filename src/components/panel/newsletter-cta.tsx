"use client";

/* ════════════════════════════════════════════════════════════════
   SimpleNewsletterCta — the homepage newsletter block.
   CLIENT component: the submit handler updates the status readout via
   DOM query (the form is honest UI-only — nothing is transmitted or
   stored; see /privacy). Split out of home-sections.tsx so the
   hook-less hero/latest/category sections render as server components
   instead of shipping into the client bundle.
   ════════════════════════════════════════════════════════════════ */

/* ─── 4. SIMPLE NEWSLETTER CTA ─── */
export function SimpleNewsletterCta() {
  return (
    <section id="newsletter" className="chassis-seam py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="electronics p-5 sm:p-6 max-w-160 mx-auto">
          <div className="flex items-center gap-2 mb-3">
            <span className="led led-a transmit-led" aria-hidden="true" />
            <span className="silk-lg" style={{ color: "var(--amber)", textShadow: "0 0 4px rgba(0,0,0,0.3)"}}>Field log dispatch</span>
            <span className="ml-auto codechip">SUB-01</span>
          </div>
          <p className="lcd text-sm! bg-transparent! leading-relaxed mb-4" style={{ color: "var(--amber)", textShadow: "0 0 4px rgba(0,0,0,0.3)"}}>
            &gt; occasional dispatch with new gear tests, fix guides and lab notes.
            No sponsored emails, no rented list.
          </p>
          {/* The [data-status] readout lives outside the form (sibling in this
             card) — query it from the form's parent, not from inside the form. */}
          <form
            className="flex flex-col sm:flex-row gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget as HTMLFormElement;
              const input = form.querySelector("input[type=email]") as HTMLInputElement;
              if (input?.value) {
                input.value = "";
                const status = form.parentElement?.querySelector("[data-status]") as HTMLElement | null;
                if (status) status.textContent = "> not connected yet — launching soon · nothing was sent or stored";
              }
            }}
          >
            <input
              type="email"
              required
              placeholder="you@yourdomain.com"
              className="flex-1 px-3 py-2.5 lcd bg-[#060606]! text-sm! outline-none"
              style={{ color: "var(--amber)", textShadow: "0 0 4px rgba(0,0,0,0.3)", border: "1px solid var(--disp-b)" }}
              aria-label="Email address"
            />
            <button type="submit" className="hwbtn hwbtn-amber justify-center">
              <span>Transmit</span>
            </button>
          </form>
          <p data-status className="lcd text-xs! bg-transparent! mt-2" style={{ color: "rgba(255,176,0,0.55)" }}>
            &gt; not connected yet — launching soon
          </p>
        </div>
      </div>
    </section>
  );
}
