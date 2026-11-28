import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-paper px-6 text-center">
      <h1 className="font-display text-4xl font-bold">Page not found</h1>
      <p className="text-ink-soft">There's nothing here. Check the link, or head back.</p>
      <Link to="/login" className="mt-2 link">
        Go to sign in
      </Link>
    </div>
  );
}
