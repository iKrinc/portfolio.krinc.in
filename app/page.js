import Board from '@/components/Board';
import { ABOUT, PROJECTS } from '@/game/projects';
import { shipped, site } from '@/lib/site';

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

export default function Home() {
  const projects = PROJECTS.filter((p) => p.id !== 'contact');
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
      <Board />
      <article id="text">
        <h1>Krishna</h1>
        <p className="lead">{ABOUT[0].text}</p>
        <p className="go">{ABOUT[0].links.map(([label, url]) => <a key={label} href={url}>{label}</a>)}</p>
        {ABOUT.slice(1).map((p) => (
          <section key={p.id}>
            <h2>{p.name}</h2>
            <p>{p.text}{p.more ? ` ${p.more}` : ''}</p>
            <p className="go">{p.links.map(([label, url]) => <a key={label} href={url}>{label}</a>)}</p>
          </section>
        ))}
        {projects.map((p) => (
          <section key={p.id}>
            <h2>{p.name}</h2>
            <p>{p.text}</p>
            <p className="go">
              {[...p.links, ...(p.code ? [['Source code', p.code]] : [])].map(([label, url]) => <a key={label} href={url}>{label}</a>)}
            </p>
          </section>
        ))}
        <section>
          <h2>Released in 2026</h2>
          <ul className="dates">
            {shipped.map((s) => <li key={s.date}><time dateTime={s.date}>{s.label}</time> {s.what}, {s.note}</li>)}
          </ul>
        </section>
        <section>
          <h2>Say hello</h2>
          <p>Something to build, fix or take apart? Write to me.</p>
          <p className="go"><a href={`mailto:${site.email}`}>{site.email}</a><a href={site.github}>GitHub</a><a href={site.linkedin}>LinkedIn</a><a href={site.sponsor}>Sponsor my work</a></p>
        </section>
      </article>
    </main>
  );
}
