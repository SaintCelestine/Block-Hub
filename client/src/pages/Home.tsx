import { Link } from "wouter";
import { Server, ArrowRight, Plus, Heart, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import type { ServerWithTags } from "@shared/schema";
import { ServerCard } from "@/components/ServerCard";
import { ServerCardSkeleton } from "@/components/ServerCardSkeleton";
import { useAuth } from "@/hooks/useAuth";

export default function Home() {
  const { user } = useAuth();

  const { data: servers, isLoading } = useQuery<ServerWithTags[]>({
    queryKey: ["/api/servers"],
  });

  const { data: favorites, isLoading: favoritesLoading } = useQuery<ServerWithTags[]>({
    queryKey: ["/api/favorites"],
  });

  const { data: stats } = useQuery<{ servers: number; players: number }>({
    queryKey: ["/api/stats"],
  });

  return (
    <div className="min-h-screen">
      <section className="border-b bg-muted/30 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h1
                className="text-3xl font-bold md:text-4xl"
                style={{ fontFamily: "Space Grotesk, sans-serif" }}
                data-testid="text-welcome"
              >
                Welcome back, {user?.firstName || "Player"}!
              </h1>
              <p className="mt-2 text-muted-foreground">
                Discover new Minecraft servers or check on your favorites
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link href="/servers">
                <Button className="gap-2" data-testid="button-browse">
                  <Server className="h-4 w-4" />
                  Browse Servers
                </Button>
              </Link>
              {user?.isAdmin && (
                <Link href="/admin">
                  <Button variant="outline" className="gap-2" data-testid="button-admin">
                    <Shield className="h-4 w-4" />
                    Admin Panel
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {stats && (
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-primary">{stats.servers}</div>
                  <div className="text-sm text-muted-foreground">Total Servers</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-primary">{stats.players.toLocaleString()}</div>
                  <div className="text-sm text-muted-foreground">Players Online</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-primary">{favorites?.length || 0}</div>
                  <div className="text-sm text-muted-foreground">Your Favorites</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-primary">
                    {servers?.filter((s) => s.isOnline).length || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Servers Online</div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </section>

      {(favoritesLoading || (favorites && favorites.length > 0)) && (
        <section className="py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-destructive" />
                <h2
                  className="text-2xl font-bold"
                  style={{ fontFamily: "Space Grotesk, sans-serif" }}
                >
                  Your Favorites
                </h2>
              </div>
              <Link href="/favorites">
                <Button variant="ghost" className="gap-2">
                  View All
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {favoritesLoading ? (
                Array.from({ length: 3 }).map((_, i) => <ServerCardSkeleton key={i} />)
              ) : (
                favorites?.slice(0, 3).map((server) => (
                  <ServerCard key={server.id} server={{ ...server, isFavorited: true }} />
                ))
              )}
            </div>
          </div>
        </section>
      )}

      <section className="py-12 bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2
                className="text-2xl font-bold"
                style={{ fontFamily: "Space Grotesk, sans-serif" }}
              >
                Recently Added
              </h2>
              <p className="text-muted-foreground">New servers added to our directory</p>
            </div>
            <Link href="/servers">
              <Button variant="ghost" className="gap-2">
                View All
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => <ServerCardSkeleton key={i} />)
            ) : (
              servers?.slice(0, 6).map((server) => (
                <ServerCard key={server.id} server={server} />
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
