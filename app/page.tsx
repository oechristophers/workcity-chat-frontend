import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] gap-6">
      <h1 className="text-3xl font-bold">Welcome to Workcity Chat</h1>
      <p className="text-muted-foreground">
        A modern real-time chat experience.
      </p>
      <Link
        className="px-4 py-2 rounded bg-primary text-primary-foreground"
        href="/login"
      >
        Get Started
      </Link>
    </div>
  );
}
