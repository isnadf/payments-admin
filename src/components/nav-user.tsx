"use client"

import {
  IconLogout,
} from "@tabler/icons-react"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "~/components/ui/avatar"
import {
  SidebarMenu,
  SidebarMenuItem,
} from "~/components/ui/sidebar"
import { signOut } from "next-auth/react"

export function NavUser({
  user,
}: {
  user: {
    name: string
    email: string
    avatar: string
  }
}) {
  const handleLogout = async () => {
    try {
      // Use NextAuth's client-side signOut function
      await signOut({ 
        redirect: true,
        callbackUrl: '/auth/signin'
      })
    } catch (error) {
      console.error('Logout error:', error)
      // Fallback: manual redirect if signOut fails
      window.location.href = '/auth/signin'
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <div className="flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm h-12">
          <Avatar className="h-8 w-8 rounded-lg grayscale bg-transparent">
            <AvatarImage src={user.avatar} alt={user.name} />
            <AvatarFallback className="rounded-lg bg-transparent">CN</AvatarFallback>
          </Avatar>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-medium">{user.name}</span>
            <span className="text-muted-foreground truncate text-xs">
              {user.email}
            </span>
          </div>
          <div
            onClick={() => void handleLogout()}
            className="ml-auto p-1 rounded-md hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors cursor-pointer"
            title="Logout"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                void handleLogout()
              }
            }}
          >
            <IconLogout className="size-4" />
          </div>
        </div>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
