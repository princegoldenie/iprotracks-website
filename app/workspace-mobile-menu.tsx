import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";

export default function WorkspaceMobileMenu(){
 return <details className="workspace-mobile-menu"><summary aria-label="Open workspace menu"><span></span><span></span><span></span><b>Menu</b></summary><nav><Link href="/dashboard">My learning</Link><Link href="/profile">My profile</Link><Link href="/settings">Settings & devices</Link><Link href="/help">Help centre & FAQ</Link><Link href="/courses">Explore courses</Link><form action={logoutAction}><button type="submit">Sign out</button></form></nav></details>;
}
