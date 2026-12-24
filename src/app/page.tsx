import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start justify-center gap-6 px-6 py-24">
      <p className="text-sm font-medium uppercase tracking-widest text-neutral-500">Beam Portfolio</p>
      <h1 className="text-4xl font-semibold tracking-tight">Your professional portfolio, published in minutes.</h1>
      <p className="text-lg text-neutral-600">Project scaffold. Features are being built.</p>
      <div className="flex gap-3">
        <Button size="lg">Get started</Button>
        <Button size="lg" variant="outline">Learn more</Button>
      </div>
    </main>
  );
}
