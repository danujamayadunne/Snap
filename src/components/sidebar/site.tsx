
import { SidebarTrigger } from "@/components/ui/sidebar"

export function SiteHeader() {
    return (
        <header className="group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 flex h-12 shrink-0 items-center gap-2 transition-[width,height] ease-linear">
            <div className="px-[19px]">
                <SidebarTrigger className="-ml-1" />
            </div>
        </header>
    )
}