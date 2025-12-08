import { Link } from "wouter";
import { Users, Copy, Check, Heart, ExternalLink, Globe } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { ServerWithTags } from "@shared/schema";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface ServerCardProps {
  server: ServerWithTags;
}

export function ServerCard({ server }: ServerCardProps) {
  const [copied, setCopied] = useState(false);
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const copyIp = async () => {
    const fullAddress = server.port === 25565 ? server.ipAddress : `${server.ipAddress}:${server.port}`;
    await navigator.clipboard.writeText(fullAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const favoriteMutation = useMutation({
    mutationFn: async () => {
      if (server.isFavorited) {
        await apiRequest("DELETE", `/api/favorites/${server.id}`);
      } else {
        await apiRequest("POST", "/api/favorites", { serverId: server.id });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/servers"] });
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

  // Get the first tag's color for the card border
  const firstTagColor = server.tags && server.tags.length > 0 ? server.tags[0].color : undefined;
  const cardBorderStyle = firstTagColor ? { borderColor: firstTagColor, borderWidth: '2px' } : {};

  return (
    <Card 
      className="group overflow-visible hover-elevate transition-all duration-200" 
      data-testid={`card-server-${server.id}`}
      style={cardBorderStyle}
    >
      <CardContent className="p-4">
        <div className="flex gap-4">
          <div className="flex-shrink-0">
            <div className="h-16 w-16 rounded-md bg-muted flex items-center justify-center overflow-hidden">
              {server.iconUrl ? (
                <img
                  src={server.iconUrl}
                  alt={server.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Globe className="h-8 w-8 text-muted-foreground" />
              )}
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link href={`/servers/${server.id}`}>
                  <h3
                    className="font-bold text-lg truncate hover:text-primary transition-colors cursor-pointer"
                    style={{ fontFamily: "Space Grotesk, sans-serif" }}
                    data-testid={`text-server-name-${server.id}`}
                  >
                    {server.name}
                  </h3>
                </Link>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    <span data-testid={`text-player-count-${server.id}`}>
                      {server.currentPlayers}/{server.maxPlayers}
                    </span>
                  </div>
                  {server.version && (
                    <Badge variant="secondary" className="text-xs">
                      {server.version}
                    </Badge>
                  )}
                  <div className={`h-2 w-2 rounded-full ${server.isOnline ? "bg-status-online" : "bg-status-offline"}`} />
                </div>
              </div>

              <div className="flex items-center gap-1">
                {isAuthenticated && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => favoriteMutation.mutate()}
                        disabled={favoriteMutation.isPending}
                        data-testid={`button-favorite-${server.id}`}
                      >
                        <Heart
                          className={`h-4 w-4 ${server.isFavorited ? "fill-destructive text-destructive" : ""}`}
                        />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {server.isFavorited ? "Видалити з обраного" : "Додати в обране"}
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>
            </div>

            {server.description && (
              <p className="text-sm text-muted-foreground mt-2 line-clamp-2" data-testid={`text-description-${server.id}`}>
                {server.description}
              </p>
            )}

            <div className="flex items-center gap-2 mt-3 flex-wrap">
              {server.tags?.slice(0, 3).map((tag) => (
                <Badge
                  key={tag.id}
                  variant="outline"
                  className="text-xs"
                  style={{ borderColor: tag.color, color: tag.color }}
                >
                  {tag.name}
                </Badge>
              ))}
              {server.tags && server.tags.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{server.tags.length - 3}
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2 mt-3">
              <div className="flex-1 flex items-center gap-2 bg-muted rounded-md px-3 py-1.5">
                <code className="text-sm font-mono truncate" data-testid={`text-ip-${server.id}`}>
                  {server.port === 25565 ? server.ipAddress : `${server.ipAddress}:${server.port}`}
                </code>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 flex-shrink-0"
                      onClick={copyIp}
                      data-testid={`button-copy-ip-${server.id}`}
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-primary" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </TooltipTrigger>
                    <TooltipContent>{copied ? "Скопійовано!" : "Скопіювати IP"}</TooltipContent>
                </Tooltip>
              </div>

              {server.websiteUrl && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="flex-shrink-0"
                      onClick={() => window.open(server.websiteUrl!, "_blank")}
                      data-testid={`button-website-${server.id}`}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Відвідати сайт</TooltipContent>
                </Tooltip>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
