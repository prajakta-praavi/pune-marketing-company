import { useState } from "react";
import { MessageCircle, ArrowUpRight, Instagram, Facebook, Linkedin, Youtube } from "lucide-react";
import { sections } from "./content";
import { Site, useFeed, api, photo } from "./feed";
export function Social() {
  const { site } = useFeed();
  return (
    <div className="social">
      {[Instagram, Facebook, Linkedin, Youtube].map((Icon, i) => {
        const name = ["Instagram", "Facebook", "LinkedIn", "YouTube"][i]!,
          url = site[name];
        return url?.startsWith("https://") ? (
          <a key={name} href={url} aria-label={name}>
            <Icon />
          </a>
        ) : (
          <span key={name} title={name + " · Profile coming soon"}>
            <Icon />
          </span>
        );
      })}
    </div>
  );
}
export function Chat() {
  const { site } = useFeed();
  return /^\d{8,15}$/.test(site["whatsapp"] || "") ? (
    <a className="btn" href={"https://wa.me/" + site["whatsapp"]}>
      <MessageCircle />
      Connect on WhatsApp
    </a>
  ) : (
    <small>WhatsApp · Number coming soon</small>
  );
}
export function Form({ type = "Inquiries", service = "" }) {
  const { posts } = useFeed(),
    story = type === "Submissions",
    letter = type === "Newsletter";
  const [status, set] = useState("");
  if (import.meta.env.STATIC_EDITION)
    return (
      <p role="status">
        {letter ? "Newsletter signup" : story ? "Story submissions" : "Online inquiries"}{" "}
        temporarily unavailable in this demo edition.
      </p>
    );
  return (
    <form
      className={letter ? "letter" : "form"}
      onSubmit={async (e) => {
        e.preventDefault();
        const f = e.currentTarget,
          d = new FormData(f);
        set("Sending…");
        try {
          const file = d.get("photo") as File | null;
          await api("send", {
            ...Object.fromEntries(d),
            type,
            photo: file?.size ? await photo(file) : undefined,
          });
          f.reset();
          set(
            story
              ? "Submitted for editorial review."
              : letter
                ? "You’re subscribed."
                : "Thank you. Your inquiry was received.",
          );
        } catch (err) {
          set((err as Error).message);
        }
      }}
    >
      <h3>
        {letter ? "The Pune newsletter" : story ? "Submit your story" : "Get a Free Consultation"}
      </h3>
      {(letter
        ? ["email"]
        : story
          ? ["name", "company", "role", "industry", "phone", "email", "website"]
          : ["name", "phone", "email"]
      ).map((k) => (
        <label key={k}>
          {
            (
              {
                name: "Full name",
                company: "Business name",
                role: "Designation",
                industry: "Industry",
                phone: "Contact number",
                email: "Email address",
                website: "Website or social link",
              } as Site
            )[k]
          }
          <input
            name={k}
            required
            type={
              k === "email" ? "email" : k === "website" ? "url" : k === "phone" ? "tel" : "text"
            }
            maxLength={250}
          />
        </label>
      ))}
      {!letter && (
        <>
          {!story && (
            <label>
              Service
              <select name="service" defaultValue={service}>
                <option value="General inquiry">General inquiry</option>
                {posts
                  .filter((p) => p.section === sections[5])
                  .map((p) => (
                    <option key={p.id}>{p.title}</option>
                  ))}
              </select>
            </label>
          )}
          <label>
            {story ? "Brief business story" : "How can we help?"}
            <textarea name="message" required minLength={5} maxLength={8000} />
          </label>
          {story && (
            <>
              <label>
                Optional image · under 3 MB
                <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" />
              </label>
              <label>
                <input type="checkbox" name="consent" required /> I have permission to share these
                materials and consent to editorial review and contact.
              </label>
            </>
          )}
        </>
      )}
      <button className="btn" disabled={status === "Sending…"}>
        {letter ? "Subscribe" : story ? "Submit for review" : "Send inquiry"}
        <ArrowUpRight />
      </button>
      <output>{status}</output>
    </form>
  );
}
