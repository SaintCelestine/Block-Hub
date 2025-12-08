import { useRoute, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  Users,
  Copy,
  Check,
  Heart,
  Globe,
  ExternalLink,
  MessageCircle,
} from "lucide-react";
import { SiDiscord } from "react-icons/si";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Progress } from "@/components/ui/progress";
import type { ServerWithTags } from "@shared/schema";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function ServerDetail() {
  const [, params] = useRoute("/servers/:id");
  const serverId = params?.id;
  const [copied, setCopied] = useState(false);
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const { data: server, isLoading, error } = useQuery<ServerWithTags>({
    queryKey: ["/api/servers", serverId],
    enabled: !!serverId,
  });

  const favoriteMutation = useMutation({
    mutationFn: async () => {
      if (server?.isFavorited) {
        await apiRequest("DELETE", `/api/favorites/${server.id}`);
      } else {
        await apiRequest("POST", "/api/favorites", { serverId: Number(serverId) });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/servers", serverId] });
      queryClient.invalidateQueries({ queryKey: ["/api/favorites"] });
    },
    onError: () => {
      toast({
        title: "Помилка",
        description: "Не вдалося оновити обране",
        variant: "destructive",
      });
    },
  });

  const copyIp = async () => {
    if (!server) return;
    const fullAddress = server.port === 25565 ? server.ipAddress : `${server.ipAddress}:${server.port}`;
    await navigator.clipboard.writeText(fullAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen py-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <Skeleton className="h-10 w-32 mb-8" />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-64" />
              <Skeleton className="h-40" />
            </div>
            <div className="space-y-6">
              <Skeleton className="h-48" />
              <Skeleton className="h-32" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !server) {
    return (
      <div className="min-h-screen py-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <Link href="/servers">
            <Button variant="ghost" className="gap-2 mb-8">
              <ArrowLeft className="h-4 w-4" />
              Back to Servers
            </Button>
          </Link>
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Globe className="h-16 w-16 text-muted-foreground mb-4" />
              <h2 className="text-xl font-semibold mb-2">Сервер не знайдено</h2>
              <p className="text-muted-foreground mb-4">
                Сервер, який ти шукаєш, не існує або був видалений.
              </p>
              <Link href="/servers">
                <Button>Переглянути сервери</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const playerPercentage = server.maxPlayers
    ? Math.round((server.currentPlayers || 0) / server.maxPlayers * 100)
    : 0;

  return (
    <div className="min-h-screen py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <Link href="/servers">
              <Button variant="ghost" className="gap-2 mb-8" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
            Назад до серверів
          </Button>
        </Link>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="h-20 w-20 rounded-lg bg-muted flex items-center justify-center overflow-hidden">
                      {server.iconUrl ? (
                        <img
                          src={server.iconUrl}
                          alt={server.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Globe className="h-10 w-10 text-muted-foreground" />
                      )}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h1
                          className="text-2xl font-bold md:text-3xl"
                          style={{ fontFamily: "Space Grotesk, sans-serif" }}
                          data-testid="text-server-name"
                        >
                          {server.name}
                        </h1>
                        <div className="flex items-center gap-3 mt-2 flex-wrap">
                          <div className="flex items-center gap-1">
                            <div
                              className={`h-2.5 w-2.5 rounded-full ${
                                server.isOnline ? "bg-status-online" : "bg-status-offline"
                              }`}
                            />
                            <span className="text-sm text-muted-foreground">
                              {server.isOnline ? "Онлайн" : "Офлайн"}
                            </span>
                          </div>
                          {server.version && (
                            <Badge variant="secondary">{server.version}</Badge>
                          )}
                          {server.isFeatured && (
                            <Badge variant="default">Рекомендований</Badge>
                          )}
                        </div>
                      </div>

                      {isAuthenticated && (
                        <Button
                          variant={server.isFavorited ? "default" : "outline"}
                          size="icon"
                          onClick={() => favoriteMutation.mutate()}
                          disabled={favoriteMutation.isPending}
                          data-testid="button-favorite"
                        >
                          <Heart
                            className={`h-5 w-5 ${
                              server.isFavorited ? "fill-current" : ""
                            }`}
                          />
                        </Button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 mt-4">
                      {server.tags?.map((tag) => (
                        <Badge
                          key={tag.id}
                          variant="outline"
                          style={{ borderColor: tag.color, color: tag.color }}
                        >
                          {tag.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {server.description && (
              <Card>
                <CardHeader>
                  <CardTitle>Про цей сервер</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground whitespace-pre-wrap" data-testid="text-description">
                    {server.description}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Підключення</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2 bg-muted rounded-lg px-4 py-3">
                  <code className="flex-1 font-mono text-sm" data-testid="text-ip">
                    {server.port === 25565
                      ? server.ipAddress
                      : `${server.ipAddress}:${server.port}`}
                  </code>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={copyIp}
                        data-testid="button-copy-ip"
                      >
                        {copied ? (
                          <Check className="h-4 w-4 text-primary" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{copied ? "Скопійовано!" : "Скопіювати IP"}</TooltipContent>
                  </Tooltip>
                </div>

                <div className="space-y-2">
                  {server.websiteUrl && (
                    <Button
                      variant="outline"
                      className="w-full gap-2 justify-start"
                      onClick={() => window.open(server.websiteUrl!, "_blank")}
                      data-testid="button-website"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Відвідати сайт
                    </Button>
                  )}
                  {server.discordUrl && (
                    <Button
                      variant="outline"
                      className="w-full gap-2 justify-start"
                      onClick={() => window.open(server.discordUrl!, "_blank")}
                      data-testid="button-discord"
                    >
                      <SiDiscord className="h-4 w-4" />
                      Приєднатися до Discord
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Гравці</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm" data-testid="text-player-count">
                      {server.currentPlayers}/{server.maxPlayers} онлайн
                    </span>
                  </div>
                  <span className="text-sm text-muted-foreground">{playerPercentage}%</span>
                </div>
                <Progress value={playerPercentage} />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
