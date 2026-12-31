import Link from 'next/link';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <main className="lost">
      <h1>This piece was cut off.</h1>
      <p>There is no page at this address.</p>
      <Link className="button" href="/">Go to the bench</Link>
    </main>
  );
}
