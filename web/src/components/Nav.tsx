import Link from "next/link";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/live", label: "Live" },
  { href: "/clips", label: "Clips" },
  { href: "/map", label: "Map" },
];

export default function Nav() {
  return (
    <nav className="bg-gray-900 border-b border-gray-800 px-4 py-3">
      <div className="max-w-6xl mx-auto flex items-center gap-6">
        <span className="font-bold text-lg text-white">Dog Cam</span>
        <div className="flex gap-4">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-gray-400 hover:text-white transition-colors text-sm"
            >
              {l.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
