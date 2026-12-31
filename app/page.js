import CopyEmail from '@/components/CopyEmail';
import CrawlixDemo from '@/components/CrawlixDemo';
import IcarusDemo from '@/components/IcarusDemo';
import KuralDemo from '@/components/KuralDemo';
import PaperHero from '@/components/PaperHero';
import SafeSpaceDemo from '@/components/SafeSpaceDemo';
import TracksDemo from '@/components/TracksDemo';
import { links, shipped, site } from '@/lib/site';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'Srinivas Krishna S K',
  alternateName: 'Krinc',
  url: site.url,
  email: `mailto:${site.email}`,
  jobTitle: 'Engineer',
  sameAs: [site.github, site.linkedin],
};

function Project({ className, name, kind, children, links: items, demo }) {
  return (
    <article className={`project ${className}`} id={className}>
      <header>
        <h3>{name}</h3>
        <p className="kind">{kind}</p>
        <p>{children}</p>
        <ul className="project-links">
          {items.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}
        </ul>
      </header>
      {demo}
    </article>
  );
}

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
      <a className="skip" href="#made">Skip to projects</a>

      <header className="top">
        <p>Srinivas Krishna</p>
        <nav aria-label="Main">
          <a href="#made">Projects</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <main>
        <section className="hero" aria-label="Introduction">
          <PaperHero>
            <h1>I make small tools that never ask for your email.</h1>
            <p>
              I’m Krishna, an engineer and tinkerer. I take an everyday annoyance apart, build something
              that fixes it, and give it away.
            </p>
          </PaperHero>
        </section>

        <section className="made" id="made">
          <div className="section-head">
            <h2>Everything on this bench works</h2>
            <p>These are cut-down versions, made for this page. Try one, then take the full thing. All of them are free.</p>
          </div>

          <Project
            className="kuralagam" name="Kuralagam" kind="Web app, the newest one"
            links={[['Open Kuralagam', links.kuralagam.live], ['Source code', links.kuralagam.code]]}
            demo={<KuralDemo />}
          >
            The Thirukkural is 1,330 Tamil couplets on how to live, about two thousand years old. Kuralagam lets
            you read them, hear them and learn them, with meanings in 26 languages. The Tamil text was checked
            against three sources. The plain meanings are written with AI, and labelled so.
          </Project>

          <Project
            className="tracks" name="Tracks" kind="Android app"
            links={[['Download the APK', links.tracks.apk], ['About Tracks', links.tracks.live], ['Source code', links.tracks.code]]}
            demo={<TracksDemo />}
          >
            A money tracker for India. Type one line, or share a bank SMS or a payment screenshot, and it fills
            in the rest. The app makes no network calls, so your spending stays on your phone.
          </Project>

          <Project
            className="icarus-project" name="Icarus" kind="Browser game"
            links={[['Play the full game', links.icarus.live], ['Source code', links.icarus.code]]}
            demo={<IcarusDemo />}
          >
            You fall, and you try not to hit anything. Steer with the arrow keys, or drag. The full game adds more skies, power-ups and an underworld.
          </Project>

          <Project
            className="safespace-project" name="SafeSpace" kind="Web app and Chrome extension"
            links={[['Open SafeSpace', links.safespace.live], ['Chrome extension', links.safespace.extension], ['Source code', links.safespace.code]]}
            demo={<SafeSpaceDemo />}
          >
            Check a suspicious link before you open it. The full version explains the risk in plain words and shows
            the page in a sandbox. The extension puts a score beside every Google result.
          </Project>

          <Project
            className="crawlix-project" name="Crawlix" kind="Web app"
            links={[['Open Crawlix', links.crawlix.live], ['Source code', links.crawlix.code]]}
            demo={<CrawlixDemo />}
          >
            Paste a web address and find out what search engines will struggle with. Eight checks, a score, and a
            report you can export. No sign-up.
          </Project>

          <article className="filo" id="filo">
            <h3>Filo</h3>
            <p>
              Still being cut. Share a message, PDF or screenshot, and Filo turns it into a reminder using AI that
              can run on the phone itself. The app isn’t public yet, but <a href={links.filo.models}>its offline model is</a>.
            </p>
          </article>
        </section>

        <section className="year" aria-labelledby="year-title">
          <h2 id="year-title">What left the bench in 2026</h2>
          <div className="ruler">
            <div className="ruler-scale" aria-hidden="true">
              {MONTHS.map((m) => <span key={m}>{m}</span>)}
            </div>
            <ol>
              {shipped.map((s, i) => (
                <li key={s.date} style={{ '--at': s.at, '--row': i % 2 }}>
                  <time dateTime={s.date}>{s.label}</time>
                  <strong>{s.what}</strong>
                  <span>{s.note}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="about" id="about">
          <div>
            <h2>I like knowing how things work</h2>
            <p>
              I’ve spent more than three years building web and mobile products for clients, mostly in React,
              React Native, Flutter and Next.js. I’m often the one on the call when something breaks in
              production, finding the fault and explaining it in normal words.
            </p>
            <p>
              On one performance and accessibility push across several SaaS and education products, we improved
              Core Web Vitals by 20 to 35 percent.
            </p>
            <p>The tools on this page are what I build in my own time.</p>
          </div>
          <div>
            <h3>My rules for them</h3>
            <ul className="rules">
              <li><strong>No account.</strong> You should be able to use it the moment you find it.</li>
              <li><strong>Keep data close.</strong> If a phone or browser can do the work, no server should see it.</li>
              <li><strong>Test on the slow phone.</strong> If it’s quick on a mid-range Android with weak signal, it’s quick everywhere.</li>
              <li><strong>Say what the AI did.</strong> If a machine wrote it, the label says so.</li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="contact" id="contact">
        <div className="contact-paper">
          <h2>Got something that needs fixing?</h2>
          <p>Write to me about a project, a job or a stubborn bug.</p>
          <a className="email" href={`mailto:${site.email}`}>{site.email}</a>
          <CopyEmail email={site.email} />
        </div>
        <ul className="elsewhere">
          <li><a href={site.github}>GitHub</a></li>
          <li><a href={site.linkedin}>LinkedIn</a></li>
          <li><a href={site.sponsor}>Sponsor my work</a></li>
        </ul>
      </footer>
    </>
  );
}
