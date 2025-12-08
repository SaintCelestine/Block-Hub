import { Link } from "wouter";
import { Server, Users, Globe, ArrowRight, Gamepad2, Sword, Pickaxe, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import type { ServerWithTags } from "@shared/schema";
import { ServerCard } from "@/components/ServerCard";
import { ServerCardSkeleton } from "@/components/ServerCardSkeleton";
import { useWebSocket } from "@/hooks/useWebSocket";

export default function Landing() {
  // Enable WebSocket for real-time updates
  useWebSocket();

  const { data: featuredServers, isLoading } = useQuery<ServerWithTags[]>({
    queryKey: ["/api/servers?featured=true"],
  });

  const { data: stats } = useQuery<{ servers: number; players: number }>({
    queryKey: ["/api/stats"],
  });

  const features = [
    {
      icon: Server,
      title: "Відкривай сервери",
      description: "Переглядай тисячі серверів Minecraft з детальною інформацією та кількістю гравців",
    },
    {
      icon: Gamepad2,
      title: "Різні режими гри",
      description: "Знаходь сервери виживання, креативу, PvP, міні-ігор та інші типи",
    },
    {
      icon: Users,
      title: "Активна спільнота",
      description: "Приєднуйся до яскравих спільнот та спілкуйся з гравцями з усього світу",
    },
  ];

  const categories = [
    { name: "Survival", icon: Pickaxe, color: "text-green-500" },
    { name: "PvP", icon: Sword, color: "text-red-500" },
    { name: "Creative", icon: Sparkles, color: "text-purple-500" },
    { name: "Minigames", icon: Gamepad2, color: "text-blue-500" },
  ];

  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden py-20 md:py-32">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-background" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiMyMjI1MjYiIGZpbGwtb3BhY2l0eT0iMC40Ij48cGF0aCBkPSJNMzYgMzRoLTJWMGgydjM0em0tNCAwVjBoLTJ2MzRoMnptLTYgMFYwaC0ydjM0aDJ6bS02IDBoLTJWMGgydjM0em0tNiAwVjBoLTJ2MzRoMnptLTYgMFYwaC0ydjM0aDJ6bTQyIDBoLTJWMGgydjM0em0tNiAwVjBoLTJ2MzRoMnptMTIgMFYwaC0ydjM0aDJ6bS02IDBoLTJWMGgydjM0eiIvPjwvZz48L2c+PC9zdmc+')] opacity-20" />
        
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary">
                <Server className="h-7 w-7 text-primary-foreground" />
              </div>
            </div>
            
            <h1
              className="text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl"
              style={{ fontFamily: "Space Grotesk, sans-serif" }}
              data-testid="text-hero-title"
            >
              Відкривай найкращі
              <span className="block text-primary">Minecraft сервери</span>
            </h1>
            
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              Знаходь та підключайся до чудових серверів Minecraft. Переглядай сервери виживання, креативу, PvP, міні-ігор та інші.
              Твоя наступна пригода починається тут.
            </p>

            {stats && (
              <div className="mt-8 flex items-center justify-center gap-8">
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary" data-testid="text-server-count">
                    {stats.servers}+
                  </div>
                  <div className="text-sm text-muted-foreground">Серверів у списку</div>
                </div>
                <div className="h-8 w-px bg-border" />
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary" data-testid="text-player-count">
                    {stats.players.toLocaleString()}+
                  </div>
                  <div className="text-sm text-muted-foreground">Гравців онлайн</div>
                </div>
              </div>
            )}

            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/servers">
                <Button size="lg" className="gap-2 text-base" data-testid="button-browse-servers">
                  Переглянути сервери
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <Button
                size="lg"
                variant="outline"
                onClick={() => (window.location.href = "/login")}
                data-testid="button-sign-in-hero"
              >
                Увійти
              </Button>
              <Link href="/register">
                <Button size="lg" variant="secondary" data-testid="button-register-hero">
                  Створити акаунт
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2
              className="text-3xl font-bold"
              style={{ fontFamily: "Space Grotesk, sans-serif" }}
            >
              Перегляд за категоріями
            </h2>
            <p className="mt-2 text-muted-foreground">
              Знаходь сервери, які відповідають твоєму стилю гри
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {categories.map((category) => (
              <Link key={category.name} href={`/servers?category=${category.name.toLowerCase()}`}>
                <Card className="hover-elevate cursor-pointer transition-all">
                  <CardContent className="flex flex-col items-center justify-center p-6 text-center">
                    <category.icon className={`h-10 w-10 ${category.color} mb-3`} />
                    <span className="font-semibold">{category.name}</span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-8 md:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title} className="border-0 bg-transparent">
                <CardContent className="flex flex-col items-center p-6 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 mb-4">
                    <feature.icon className="h-7 w-7 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2" style={{ fontFamily: "Space Grotesk, sans-serif" }}>
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {(isLoading || (featuredServers && featuredServers.length > 0)) && (
        <section className="py-16 bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2
                  className="text-3xl font-bold"
                  style={{ fontFamily: "Space Grotesk, sans-serif" }}
                >
                  Рекомендовані сервери
                </h2>
                <p className="mt-2 text-muted-foreground">
                  Найкращі сервери, обрані нашою спільнотою
                </p>
              </div>
              <Link href="/servers">
                <Button variant="outline" className="gap-2">
                  Переглянути всі
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => <ServerCardSkeleton key={i} />)
              ) : (
                featuredServers?.slice(0, 3).map((server) => (
                  <ServerCard key={server.id} server={server} />
                ))
              )}
            </div>
          </div>
        </section>
      )}

      <footer className="border-t py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
                <Server className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-semibold" style={{ fontFamily: "Space Grotesk, sans-serif" }}>
                Block Hub
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Знаходь та підключайся до найкращих серверів Minecraft
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
