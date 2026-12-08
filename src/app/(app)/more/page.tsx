import { redirect } from "next/navigation";

/** Old address: everything from "More" now lives under Profile. */
export default function MorePage() {
  redirect("/profile");
}
