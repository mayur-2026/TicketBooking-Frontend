import { Link } from "@tanstack/react-router";
import { Ticket } from "lucide-react";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

export function Footer() {
  const { city } = useTiqora();

  return (
    <footer className="border-t bg-card text-card-foreground">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-4">
        <div className="space-y-2 md:col-span-2">
          <Link to="/" className="inline-flex items-center gap-2 font-display text-lg font-bold">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Ticket className="h-4 w-4" />
            </span>
            <span>Tiqora</span>
          </Link>
          <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
            Movies, theatre shows, live events, and concerts in {city} and across the United States.
          </p>
        </div>

        <div className="space-y-2 text-xs">
          <div className="font-semibold text-foreground">Categories</div>
          <ul className="space-y-1.5 text-muted-foreground">
            <li>
              <Link to="/movies" className="hover:text-foreground">
                Movies
              </Link>
            </li>
            <li>
              <Link to="/shows" className="hover:text-foreground">
                Theatre &amp; Shows
              </Link>
            </li>
            <li>
              <Link to="/events" className="hover:text-foreground">
                Events &amp; Festivals
              </Link>
            </li>
            <li>
              <Link to="/concerts" className="hover:text-foreground">
                Concerts
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2 text-xs">
          <div className="font-semibold text-foreground">Support &amp; Legal</div>
          <ul className="space-y-1.5 text-muted-foreground">
            <li>
              <Link to="/about" className="hover:text-foreground">
                About
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-foreground">
                Contact
              </Link>
            </li>
            <li>
              <Link to="/help" className="hover:text-foreground">
                Help &amp; FAQ
              </Link>
            </li>
            <li>
              <Link to="/terms" className="hover:text-foreground">
                Terms
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-foreground">
                Privacy
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
