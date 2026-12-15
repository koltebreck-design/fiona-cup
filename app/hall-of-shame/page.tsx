import { redirect } from "next/navigation";

// The Hall of Shame now shares a page with the Hall of Fame.
export default function HallOfShameRedirect() {
  redirect("/hall?show=shame");
}
