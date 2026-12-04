import Link from "next/link";
export default function NotFound() {
  return (
    <main id="main-content" className="page-shell empty-page">
      <p className="eyebrow">A missing piece</p>
      <h1>That page isn’t in the tray.</h1>
      <p>Let’s get back to building words.</p>
      <Link className="button" href="/">
        Back to the word lab
      </Link>
    </main>
  );
}
