import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Heart, Server } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ServerCard } from "@/components/ServerCard";
import { ServerCardSkeleton } from "@/components/ServerCardSkeleton";
import type { ServerWithTags } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

export default function Favorites() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Неавторизовано",
        description: "Ви вийшли з системи. Вхід знову...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: favorites, isLoading } = useQuery<ServerWithTags[]>({
    queryKey: ["/api/favorites"],
    enabled: isAuthenticated,
  });

  if (authLoading) {
    return (
      <div className="min-h-screen py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 space-y-2">
            <div className="h-10 w-48 bg-muted rounded animate-pulse" />
            <div className="h-5 w-64 bg-muted rounded animate-pulse" />
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <ServerCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8">
          <div className="flex items-center gap-2">
            <Heart className="h-8 w-8 text-destructive" />
            <h1
              className="text-3xl font-bold md:text-4xl"
              style={{ fontFamily: "Space Grotesk, sans-serif" }}
              data-testid="text-page-title"
            >
              Твоє обране
            </h1>
          </div>
          <p className="mt-2 text-muted-foreground">
            Сервери, які ти зберіг для швидкого доступу
          </p>
        </div>

        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <ServerCardSkeleton key={i} />
            ))}
          </div>
        ) : favorites && favorites.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {favorites.map((server) => (
              <ServerCard key={server.id} server={{ ...server, isFavorited: true }} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-4">
              <Heart className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Поки що немає обраного</h3>
            <p className="text-muted-foreground max-w-md mb-6">
              Почни переглядати сервери та натискай на іконку серця, щоб додати їх до обраного.
            </p>
            <Link href="/servers">
              <Button className="gap-2" data-testid="button-browse-servers">
                <Server className="h-4 w-4" />
                Переглянути сервери
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
