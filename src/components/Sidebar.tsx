"use client"

import * as React from "react"
import { ArrowUpCircleIcon, FileCodeIcon, FileIcon, FileTextIcon, UsersIcon } from "lucide-react"
import { NavMain } from "@/components/sidebar/nav-main"
import { NavUser } from "@/components/sidebar/nav-user"
import { Sidebar,  SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,} from "@/components/ui/sidebar"

const data = {
    user: {
        name: "user",
        email: "user@example.com",
        avatar: "/avatars/user.jpg",
    },
    navMain: [
        {
            title: "Notes",
            url: "#",
            icon: FileTextIcon,
        },
        {
            title: "Documents",
            url: "#",
            icon: FileIcon,
        },
        {
            title: "Prompts",
            url: "#",
            icon: FileCodeIcon,
        },
        {
            title: "Team",
            url: "#",
            icon: UsersIcon,
        }
    ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    return (
        <Sidebar collapsible="offcanvas" {...props}>
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            className="data-[slot=sidebar-menu-button]:!p-1.5"
                        >
                            <a href="#">
                                <ArrowUpCircleIcon className="h-5 w-5" />
                                <span className="text-base font-semibold">Snap</span>
                            </a>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent>
                <NavMain items={data.navMain} />
            </SidebarContent>
            <SidebarFooter>
                <NavUser user={data.user} />
            </SidebarFooter>
        </Sidebar>
    )
}