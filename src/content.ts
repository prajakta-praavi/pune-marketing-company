export const brand = "The Pune Marketing Co.";
export const sections = [
  "Business Leaders",
  "Case Studies",
  "Business News",
  "Startup Stories",
  "Interviews",
  "Marketing Services",
];
export const nav = ["Home", ...sections, "About Us", "Contact Us"];
export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const link = (s: string) => (s === "Home" ? "/" : "/" + slug(s));
export type Post = {
  id: string;
  section: string;
  title: string;
  summary: string;
  category: string;
  image: string;
  date: string;
  body: string;
  name: string;
  company: string;
  role: string;
  demo: boolean;
  published: boolean;
  featured: boolean;
  trending: boolean;
  ticker: boolean;
  views: number;
  media?: string;
  gallery?: string;
  tags?: string;
  seo?: string;
  description?: string;
  alt?: string;
  headline?: string;
};
export const path = (p: Post) => link(p.section) + "/" + p.id;
export const news = [
  "Pune Business",
  "Industry Updates",
  "Startup Announcements",
  "Marketing Trends",
  "Business Events",
];
export const subjects = [
  "Meera Patil|Tana Studio|Retail|Narayana Peth|Taking Paithani beyond the showroom|show the true colour of silk over a phone screen|film each weave by a window and send a swatch before taking a deposit|swatch requests that lead to appointments",
  "Vikram Jadhav|Axis Forge|Manufacturing|Chakan|Inside Chakan’s precision manufacturing revival|quote small batches without holding up the shop floor|group similar tooling jobs on a shared production calendar|setup hours per batch",
  "Riya Shah|Loopworks|Technology|Hinjawadi|Can a Pune startup simplify the factory floor?|capture shift notes while operators wear gloves|put a voice recorder by the exit and ask the next shift to confirm the handover|unresolved handovers",
  "Aditya Joshi|Courtyard Works|Real Estate|Kothrud|Designing homes around a shared courtyard|explain afternoon heat to buyers looking at a floor plan|host a late afternoon walk through a model courtyard|requests for a second visit",
  "Neha Kulkarni|Sakhi Clinics|Healthcare|Aundh|Rethinking the neighbourhood waiting room|keep patients informed when consultations run late|offer an optional callback before a slot opens|time spent in reception",
  "Sagar More|Tiffin House|Food and Hospitality|Camp|A family kitchen takes a fresh look at lunch delivery|plan lunch quantities before the morning market opens|invite regulars to reserve tomorrow’s thali at dinner time|portions left at closing",
  "Anuja Sathe|Open Bench|Education|Deccan|Making room for experiments after school|give students time with equipment they cannot take home|offer short open lab sessions with a mentor|repeat lab bookings",
  "Kabir Rao|Sound Lane|Startups|Baner|Building a home for Marathi podcasts|help first-time hosts feel at ease|record a private rehearsal before inviting a guest|hosts who book a recording after rehearsal",
  "Usha Kale|Hill Basket|Local Businesses|Mulshi|A shorter route from farm to neighbourhood|avoid sending half-full vans into town|combine orders at a neighbourhood pickup point|distance per delivered crate",
  "Ananya Deshpande|Wada Living|Retail|Sadashiv Peth|Ananya Deshpande on Building a Modern Brand with Pune Roots|bring the tactile appeal of a handwoven fabric to online shoppers|pair each product with a short film of the artisan at the loom|enquiries about individual weaves",
].map((s) => s.split("|") as [string, string, string, string, string, string, string, string]);
const headlines = [
  "Chakan suppliers explore shared tooling for small orders",
  "Pune design studios turn to natural light for product shoots",
  "Hinjawadi founders test voice tools for shift changes",
  "Marathi video moves into the product catalogue",
  "Baner hosts a conversation on independent audio",
  "Camp kitchens rethink office lunch routes",
  "Kothrud architects explore passive cooling",
  "Mulshi growers plan collective deliveries",
  "Local retailers experiment with appointment shopping",
  "Deccan educators plan an open lab weekend",
  "Aundh clinics explore callback queues",
  "Textile studios look at low-waste sample kits",
  "Pune makers test a neighbourhood pickup network",
  "Behind the scenes of a bilingual brand launch",
  "Founders gather for a discussion on small-batch retail",
];
const services = [
  "Social Media Management|Plan a consistent publishing calendar|a channel audit, content calendar and monthly review|a café’s weekly menu series",
  "Instagram Marketing|Turn visual stories into conversations|profile updates, carousel designs and story scripts|a silk studio’s weave guide",
  "Facebook Marketing|Reach neighbourhood communities|page optimisation, event posts and moderation guidelines|a local workshop invitation",
  "Meta Ads|Find audiences for your next campaign|audience research, creative tests and conversion reports|trial class registrations",
  "Google Ads|Reach people actively searching|keyword groups, ad copy and conversion tracking|search ads for a Baner studio",
  "Reels and Video Production|Show your craft in motion|storyboards, filming, edits and subtitles|a day on the factory floor",
  "Content Creation|Answer real customer questions|editorial briefs, copy and a publishing plan|a guide to choosing handwoven silk",
  "Graphic Design|Make your message easy to recognise|layouts, templates and export files|a seasonal festival catalogue",
  "Branding and Brand Strategy|Define a distinctive market position|positioning, visual identity and brand guidelines|a family kitchen relaunch",
  "Influencer Marketing|Partner with relevant local voices|creator research, briefs and reporting|a Pune food walk",
  "Website Development|Give customers a clear path to enquiry|site maps, responsive templates and launch checks|a bilingual showroom catalogue",
  "SEO, AEO and GEO|Help search engines understand your expertise|technical checks, topic maps and structured content|a neighbourhood service guide",
  "Lead Generation|Connect campaigns to qualified enquiries|landing pages, intake forms and lead reporting|a site visit booking campaign",
];
export function seed(now: number) {
  const posts: Post[] = [];
  function add(
    k: number,
    i: number,
    title: string,
    summary: string,
    body: string,
    category = subjects[i]![2],
    img = i,
  ) {
    const [name, company, , ,] = subjects[i]!;
    posts.push({
      id: slug(title),
      section: sections[k]!,
      title,
      summary,
      body,
      name,
      company,
      role: "Founder",
      category,
      image: "/" + img + ".webp",
      date: new Date(now - posts.length * 3600000).toISOString(),
      demo: true,
      published: true,
      featured: posts.length < 4,
      trending: k === 2 || k === 4,
      ticker: k === 2,
      views: 0,
    });
  }
  function story(k: number, i: number, custom?: string, index = 0) {
    const [n, c, industry, area, t, q, a, m] = subjects[i]!;
    const s =
      k === 3 && index === 0
        ? "How Loopworks is testing a voice-first handover for small factories in Hinjawadi."
        : i === 9
          ? "From the lanes of Sadashiv Peth to a contemporary design studio, the founder of Wada Living shares her journey."
          : "Inside " + c + " in " + area + ", where " + n + " is exploring how to " + q + ".";
    const plan =
      "The proposal is to " +
      a +
      ". Before expanding the pilot, the team would keep a weekly record of " +
      m +
      ".";
    const body =
      "## Business overview\n" +
      s +
      " The first test centres on one customer interaction, from the initial request to the follow-up.\n\n## Founder journey\nFor " +
      n +
      ", the starting point was a question raised during a working day in " +
      area +
      ". What would a customer need to know before making a commitment? The founder’s first task was to map the steps that still depended on a personal explanation.\n\n## Business challenges\nThe team needs to " +
      q +
      ". A larger advertising budget alone would leave that operational question unanswered.\n\n## Strategies implemented\n" +
      plan +
      "\n\n## Growth journey\nA second location would introduce different working hours and travel patterns. The proposed next step is to repeat the test outside " +
      area +
      " and compare the reasons customers give for dropping out.\n\n## Achievements and results\nNo verified outcomes are available for this demonstration. The measure to watch is **" +
      m +
      "**.\n\n> Editorial question — What would make this useful enough for a customer to return?\n\n## Key business learnings\nAsk the person responsible for the handover to record exceptions. Compare those notes with " +
      m +
      " before deciding whether to expand.";
    add(
      k,
      i,
      custom || t,
      s,
      k === 4
        ? "## Interview brief\n" +
            s +
            "\n\n## Questions for " +
            n +
            "\nHow did " +
            area +
            " influence the launch of " +
            c +
            "? What makes it difficult to " +
            q +
            "?\n\n## Editor’s notes\n" +
            plan +
            " This is a sample interview outline. No recorded quotes are attributed to the founder."
        : k === 2
          ? "## Around " + area + "\n" + s + "\n\n## What to watch\n" + plan
          : k === 0
            ? "## Biography\n" +
              n +
              " is the founder of " +
              c +
              ", a " +
              industry.toLowerCase() +
              " business based in " +
              area +
              ", Pune.\n\n" +
              body
            : body,
      k === 2 ? news[index % 5] : industry,
      k === 3 && index === 0 ? 10 : i,
    );
  }
  story(0, 9);
  story(1, 0, "How a Pune Textile Brand Is Taking Paithani Online");
  story(3, 2, "Inside Pune’s New Wave of Manufacturing Startups");
  story(4, 7, "Kabir Rao on the Rise of Marathi Podcasts");
  headlines.forEach((h, j) => story(2, [1, 9, 2, 0, 7, 5, 3, 8, 0, 6, 4, 0, 8, 9, 9][j]!, h, j));
  for (let i = 0; i < 9; i++) story(0, i, subjects[i]![0] + " · " + subjects[i]![1]);
  for (let i = 1; i <= 11; i++)
    story(
      1,
      i % 10,
      i === 10
        ? "Testing a fabric swatch service in Pune"
        : i === 11
          ? "When should a workshop share its tools?"
          : undefined,
    );
  [8, 5, 6, 3, 7].forEach((i, j) =>
    story(3, i, "Starting in " + subjects[i]![3] + " · " + subjects[i]![1], j + 1),
  );
  [4, 1, 9].forEach((i) => story(4, i, "In conversation with " + subjects[i]![0]));
  services.forEach((v, i) => {
    const [t, s, d, e] = v.split("|") as [string, string, string, string];
    add(
      5,
      i % 10,
      t,
      s,
      "## Business benefits\n" +
        s +
        " with a plan tailored to your audience in Pune.\n\n## Deliverables\nThe proposed scope includes " +
        d +
        ".\n\n## Our process\nWe review your current channels, agree on one objective, prepare a pilot for approval and review customer response with you.\n\n## Sample campaign\nConsider " +
        e +
        ". Start with a single audience and track enquiries from the campaign.\n\n## Frequently asked questions\n### What is included?\nWe scope " +
        d +
        " around your priorities.\n\n### What should I prepare?\nShare your audience, launch date and current brand assets during the consultation.",
      "Marketing",
    );
  });
  return posts;
}
