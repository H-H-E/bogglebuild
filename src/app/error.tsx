"use client";
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="main-content" className="page-shell empty-page">
      <p className="eyebrow">A small interruption</p>
      <h1>Let’s try that again.</h1>
      <p>
        The page could not finish loading. Your saved progress is still in this
        browser.
      </p>
      <button className="button" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
