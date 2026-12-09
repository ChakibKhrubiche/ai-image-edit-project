"use server";

import { UserButton } from "@daveyplate/better-auth-ui";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
} from "../ui/sidebar";
import Credits from "./credits";
import { getUserCredits } from "~/actions/users";
import SidebarMenuItems from "./sidebar-menu-items";
import { User, Lock, Settings } from "lucide-react";
import Upgrade from "./upgrade";
import MobileSidebarClose from "./mobile-sidebar-close";
import Link from "next/link";

export async function AppSidebar() {
  // The price is only shown once the free try-ons are used up
  const credits = await getUserCredits();
  return (
    <Sidebar className="border-r border-sand/70 from-white bg-cream/60">
      <SidebarContent className="px-3">
        <MobileSidebarClose />
        <SidebarGroup>
          <SidebarGroupLabel className="text-caramel mt-0 mb-32 flex flex-col items-start justify-start px-5">
            <Link href="/" className="mb-5 flex items-center gap-3 w-full hover:opacity-80 transition-opacity">              
              <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-sand/70 bg-cream/60">
                <img
                  src="https://ik.imagekit.io/u4odjerit/HijabAISaas/1769806122.png?updatedAt=1769860375771"
                  alt="Hijab TryOn"
                  className="w-8 h-8 object-contain"
                />
              </div>
              <span className="font-bold text-sm hidden sm:inline text-chocolate font-heading">
                Hijab TryOn
              </span>
            </Link>
            
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              <SidebarMenuItems />
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sand/70 bg-white/50 p-3 space-y-3">
        <div className="flex w-full items-center justify-center gap-2 text-xs">
          <Credits />
          {credits !== null && credits <= 0 && <Upgrade />}
        </div>
        <UserButton
          variant="outline"
          className="border-sand/70 hover:border-sand/70 hover:bg-cream w-full transition-all text-chocolate/80"
          disableDefaultLinks={true}
          additionalLinks={[
            {
              label: "Customer Portal",
              href: "/dashboard/customer-portal",
              icon: <User className="h-4 w-4 text-caramel" />,
            },
            {
              label: "Settings",
              href: "/dashboard/settings",
              icon: <Settings className="h-4 w-4 text-caramel" />,
            },
          ]}
        />
      </SidebarFooter>
    </Sidebar>
  );
}