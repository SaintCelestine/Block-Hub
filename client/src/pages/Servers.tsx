import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWebSocket } from "@/hooks/useWebSocket";
import { Search, Filter, X, Server as ServerIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ServerCard } from "@/components/ServerCard";
import { ServerCardSkeleton } from "@/components/ServerCardSkeleton";
import type { ServerWithTags, ServerTag } from "@shared/schema";

export default function Servers() {
  // Enable WebSocket for real-time updates
  useWebSocket();

  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [selectedVersion, setSelectedVersion] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("newest");

  const { data: servers, isLoading } = useQuery<ServerWithTags[]>({
    queryKey: ["/api/servers"],
  });

  const { data: tags } = useQuery<ServerTag[]>({
    queryKey: ["/api/tags"],
  });

  const versions = servers
    ? Array.from(new Set(servers.map((s) => s.version).filter(Boolean)))
    : [];

  const filteredServers = servers
    ?.filter((server) => {
      const matchesSearch =
        !search ||
        server.name.toLowerCase().includes(search.toLowerCase()) ||
        server.description?.toLowerCase().includes(search.toLowerCase()) ||
        server.ipAddress.toLowerCase().includes(search.toLowerCase());

      const matchesTag =
        selectedTag === "all" ||
        server.tags?.some((tag) => tag.id.toString() === selectedTag);

      const matchesVersion =
        selectedVersion === "all" || server.version === selectedVersion;

      return matchesSearch && matchesTag && matchesVersion;
    })
    ?.sort((a, b) => {
      switch (sortBy) {
        case "players":
          return (b.currentPlayers || 0) - (a.currentPlayers || 0);
        case "name":
          return a.name.localeCompare(b.name);
        case "newest":
        default:
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
    });

  const hasActiveFilters = selectedTag !== "all" || selectedVersion !== "all" || search;

  const clearFilters = () => {
    setSearch("");
    setSelectedTag("all");
    setSelectedVersion("all");
  };

  return (
    <div className="min-h-screen py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8">
          <h1
            className="text-3xl font-bold md:text-4xl"
            style={{ fontFamily: "Space Grotesk, sans-serif" }}
            data-testid="text-page-title"
          >
            Переглянути сервери
          </h1>
          <p className="mt-2 text-muted-foreground">
            Знайди ідеальний сервер Minecraft з нашої колекції
          </p>
        </div>

        <div className="mb-6 space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Пошук серверів за назвою, описом або IP..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={selectedTag} onValueChange={setSelectedTag}>
                <SelectTrigger className="w-[140px]" data-testid="select-category">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Категорія" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Всі категорії</SelectItem>
                  {tags?.map((tag) => (
                    <SelectItem key={tag.id} value={tag.id.toString()}>
                      {tag.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedVersion} onValueChange={setSelectedVersion}>
                <SelectTrigger className="w-[130px]" data-testid="select-version">
                  <SelectValue placeholder="Версія" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Всі версії</SelectItem>
                  {versions.map((version) => (
                    <SelectItem key={version} value={version!}>
                      {version}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[130px]" data-testid="select-sort">
                  <SelectValue placeholder="Сортувати за" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Найновіші</SelectItem>
                  <SelectItem value="players">Найбільше гравців</SelectItem>
                  <SelectItem value="name">Назва А-Я</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">Активні фільтри:</span>
              {search && (
                <Badge variant="secondary" className="gap-1">
                  Пошук: {search}
                  <button onClick={() => setSearch("")}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
              {selectedTag !== "all" && (
                <Badge variant="secondary" className="gap-1">
                  {tags?.find((t) => t.id.toString() === selectedTag)?.name}
                  <button onClick={() => setSelectedTag("all")}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
              {selectedVersion !== "all" && (
                <Badge variant="secondary" className="gap-1">
                  {selectedVersion}
                  <button onClick={() => setSelectedVersion("all")}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Очистити все
              </Button>
            </div>
          )}
        </div>

        <div className="mb-4 text-sm text-muted-foreground" data-testid="text-results-count">
          {isLoading
            ? "Завантаження серверів..."
            : `Знайдено ${filteredServers?.length || 0} серверів`}
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {isLoading ? (
            Array.from({ length: 9 }).map((_, i) => <ServerCardSkeleton key={i} />)
          ) : filteredServers && filteredServers.length > 0 ? (
            filteredServers.map((server) => (
              <ServerCard key={server.id} server={server} />
            ))
          ) : (
            <div className="col-span-full flex flex-col items-center justify-center py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-4">
                <ServerIcon className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Серверів не знайдено</h3>
              <p className="text-muted-foreground max-w-md">
                {hasActiveFilters
                  ? "Спробуй змінити фільтри або пошукові терміни, щоб знайти те, що шукаєш."
                  : "Поки що немає серверів у списку. Завітай пізніше!"}
              </p>
              {hasActiveFilters && (
                <Button variant="outline" className="mt-4" onClick={clearFilters}>
                  Очистити фільтри
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
