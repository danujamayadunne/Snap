import { AppSidebar } from "@/components/Sidebar"
import { SiteHeader } from "@/components/sidebar/site"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

export default function Page({ children }: { children: React.ReactNode }) {
    return (
        <SidebarProvider>
            <AppSidebar variant="inset" />
            <SidebarInset>
                <SiteHeader />
                <div className="flex flex-1 flex-col">
                    <div className="@container/main flex flex-1 flex-col gap-2">
                        {children}
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    )
}