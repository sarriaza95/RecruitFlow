import { Send, ArrowRight } from "lucide-react";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className="login">
      <section className="card">
        <div className="brand">
          <i>
            <Send />
          </i>
          RecruitFlow
        </div>
        <h1>Welcome back</h1>
        <p>Sign in to your recruiting workspace.</p>
        {error && (
          <div role="alert">
            Incorrect username or password. Try a demo account below.
          </div>
        )}
        <form method="post" action="/api/session">
          <label>
            Username
            <input
              name="username"
              autoComplete="username"
              placeholder="Enter your username"
              required
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              required
            />
          </label>
          <button className="primary">
            Sign in <ArrowRight />
          </button>
        </form>
        <aside>
          <div className="eyebrow">Demo accounts</div>
          <p>
            Username <span>Password</span>
          </p>
          <p>
            <strong>dana</strong>
            <code>Dana123!</code>
          </p>
          <p>
            <strong>omar</strong>
            <code>Omar123!</code>
          </p>
        </aside>
      </section>
    </div>
  );
}
