import Link from 'next/link';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <main className="lost">
      <h1>This trace leads nowhere.</h1>
      <p>There is no page at this address.</p>
      <p className="go"><Link href="/">Back to the board</Link></p>
    </main>
  );
}
