import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useWebSocket } from "@/hooks/useWebSocket";
import {
  Server,
  Plus,
  Edit,
  Trash2,
  Tag,
  Users,
  Globe,
  Shield,
  Search,
  RefreshCw,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ServerWithTags, ServerTag, User } from "@shared/schema";
import { ServerForm } from "@/components/ServerForm";
import { TagForm } from "@/components/TagForm";

export default function Admin() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [serverFormOpen, setServerFormOpen] = useState(false);
  const [tagFormOpen, setTagFormOpen] = useState(false);
  const [editingServer, setEditingServer] = useState<ServerWithTags | null>(null);
  const [editingTag, setEditingTag] = useState<ServerTag | null>(null);
  const [deleteServerOpen, setDeleteServerOpen] = useState(false);
  const [deleteTagOpen, setDeleteTagOpen] = useState(false);
  const [serverToDelete, setServerToDelete] = useState<number | null>(null);
  const [tagToDelete, setTagToDelete] = useState<number | null>(null);

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !user?.isAdmin)) {
      toast({
        title: "Неавторизовано",
        description: "У тебе немає доступу до панелі адміна.",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 500);
    }
  }, [isAuthenticated, authLoading, user, toast]);

  // Enable WebSocket for real-time updates
  useWebSocket();

  const { data: servers, isLoading: serversLoading } = useQuery<ServerWithTags[]>({
    queryKey: ["/api/servers"],
    enabled: isAuthenticated && user?.isAdmin,
    // Removed refetchInterval - now using WebSocket for real-time updates
  });

  const { data: tags, isLoading: tagsLoading } = useQuery<ServerTag[]>({
    queryKey: ["/api/tags"],
    enabled: isAuthenticated && user?.isAdmin,
  });

  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
    enabled: isAuthenticated && user?.isAdmin,
  });

  const { data: stats } = useQuery<{ servers: number; players: number }>({
    queryKey: ["/api/stats"],
    enabled: isAuthenticated && user?.isAdmin,
  });

  const deleteServerMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/servers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/servers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({ title: "Server deleted successfully" });
      setDeleteServerOpen(false);
      setServerToDelete(null);
    },
    onError: () => {
      toast({ title: "Failed to delete server", variant: "destructive" });
    },
  });

  const deleteTagMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/tags/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      queryClient.invalidateQueries({ queryKey: ["/api/servers"] });
      toast({ title: "Tag deleted successfully" });
      setDeleteTagOpen(false);
      setTagToDelete(null);
    },
    onError: () => {
      toast({ title: "Failed to delete tag", variant: "destructive" });
    },
  });

  const checkServerMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("POST", `/api/servers/${id}/check`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/servers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Server status updated",
        description: "The server status has been checked and updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to check server status",
        variant: "destructive",
      });
    },
  });

  const checkAllServersMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/admin/check-all-servers");
    },
    onSuccess: () => {
      toast({
        title: "Server check initiated",
        description: "Checking all servers. This may take a few moments.",
      });
      // Refresh after a delay
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["/api/servers"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      }, 3000);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to check servers",
        variant: "destructive",
      });
    },
  });

  const filteredServers = servers?.filter(
    (server) =>
      server.name.toLowerCase().includes(search.toLowerCase()) ||
      server.ipAddress.toLowerCase().includes(search.toLowerCase())
  );

  if (authLoading || !user?.isAdmin) {
    return (
      <div className="min-h-screen py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Skeleton className="h-10 w-48 mb-8" />
          <div className="grid gap-4 md:grid-cols-4 mb-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
              <Shield className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1
                className="text-2xl font-bold"
                style={{ fontFamily: "Space Grotesk, sans-serif" }}
                data-testid="text-admin-title"
              >
                Панель адміна
              </h1>
              <p className="text-sm text-muted-foreground">Керування серверами, тегами та користувачами</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <Server className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <div className="text-2xl font-bold" data-testid="text-total-servers">
                    {stats?.servers || servers?.length || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Всього серверів</div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <div className="text-2xl font-bold" data-testid="text-total-players">
                    {stats?.players?.toLocaleString() || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Гравців онлайн</div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <Tag className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <div className="text-2xl font-bold" data-testid="text-total-tags">
                    {tags?.length || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Категорії</div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <Globe className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <div className="text-2xl font-bold" data-testid="text-online-servers">
                    {servers?.filter((s) => s.isOnline).length || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Серверів онлайн</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="servers" className="space-y-6">
          <TabsList>
            <TabsTrigger value="servers" className="gap-2" data-testid="tab-servers">
              <Server className="h-4 w-4" />
              Сервери
            </TabsTrigger>
            <TabsTrigger value="tags" className="gap-2" data-testid="tab-tags">
              <Tag className="h-4 w-4" />
              Теги
            </TabsTrigger>
          </TabsList>

          <TabsContent value="servers" className="space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Пошук серверів..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-servers"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => checkAllServersMutation.mutate()}
                  disabled={checkAllServersMutation.isPending}
                  className="gap-2"
                  data-testid="button-check-all-servers"
                >
                  <Activity className={`h-4 w-4 ${checkAllServersMutation.isPending ? "animate-spin" : ""}`} />
                  {checkAllServersMutation.isPending ? "Перевірка..." : "Перевірити всі"}
                </Button>
                <Button
                  onClick={() => {
                    setEditingServer(null);
                    setServerFormOpen(true);
                  }}
                  className="gap-2"
                  data-testid="button-add-server"
                >
                  <Plus className="h-4 w-4" />
                  Додати сервер
                </Button>
              </div>
            </div>

            <Card>
              <CardContent className="p-0">
                {serversLoading ? (
                  <div className="p-6 space-y-4">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : filteredServers && filteredServers.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Сервер</TableHead>
                        <TableHead>IP адреса</TableHead>
                        <TableHead>Гравці</TableHead>
                        <TableHead>Статус</TableHead>
                        <TableHead>Теги</TableHead>
                        <TableHead className="w-[150px]">Дії</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredServers.map((server) => (
                        <TableRow key={server.id} data-testid={`row-server-${server.id}`}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                                {server.iconUrl ? (
                                  <img
                                    src={server.iconUrl}
                                    alt=""
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <Globe className="h-4 w-4 text-muted-foreground" />
                                )}
                              </div>
                              <span className="truncate max-w-[150px]">{server.name}</span>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-sm">
                            {server.ipAddress}:{server.port || 25565}
                          </TableCell>
                          <TableCell>
                            {server.currentPlayers}/{server.maxPlayers}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div
                                className={`h-2 w-2 rounded-full ${
                                  server.isOnline ? "bg-status-online" : "bg-status-offline"
                                }`}
                              />
                              {server.isOnline ? "Онлайн" : "Офлайн"}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {server.tags?.slice(0, 2).map((tag) => (
                                <Badge
                                  key={tag.id}
                                  variant="outline"
                                  className="text-xs"
                                  style={{ borderColor: tag.color }}
                                >
                                  {tag.name}
                                </Badge>
                              ))}
                              {server.tags && server.tags.length > 2 && (
                                <Badge variant="outline" className="text-xs">
                                  +{server.tags.length - 2}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => checkServerMutation.mutate(server.id)}
                                disabled={checkServerMutation.isPending}
                                title="Check server status"
                                data-testid={`button-check-server-${server.id}`}
                              >
                                <RefreshCw className={`h-4 w-4 ${checkServerMutation.isPending ? "animate-spin" : ""}`} />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setEditingServer(server);
                                  setServerFormOpen(true);
                                }}
                                data-testid={`button-edit-server-${server.id}`}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setServerToDelete(server.id);
                                  setDeleteServerOpen(true);
                                }}
                                data-testid={`button-delete-server-${server.id}`}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <Server className="h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">Серверів не знайдено</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tags" className="space-y-4">
            <div className="flex justify-end">
              <Button
                onClick={() => {
                  setEditingTag(null);
                  setTagFormOpen(true);
                }}
                className="gap-2"
                data-testid="button-add-tag"
              >
                <Plus className="h-4 w-4" />
                Додати тег
              </Button>
            </div>

            <Card>
              <CardContent className="p-0">
                {tagsLoading ? (
                  <div className="p-6 space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : tags && tags.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Назва</TableHead>
                        <TableHead>Колір</TableHead>
                        <TableHead>Сервери</TableHead>
                        <TableHead className="w-[150px]">Дії</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tags.map((tag) => (
                        <TableRow key={tag.id} data-testid={`row-tag-${tag.id}`}>
                          <TableCell className="font-medium">
                            <Badge
                              variant="outline"
                              style={{ borderColor: tag.color, color: tag.color }}
                            >
                              {tag.name}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div
                                className="h-5 w-5 rounded"
                                style={{ backgroundColor: tag.color || "#22c55e" }}
                              />
                              <span className="font-mono text-sm">{tag.color}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {servers?.filter((s) =>
                              s.tags?.some((t) => t.id === tag.id)
                            ).length || 0}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setEditingTag(tag);
                                  setTagFormOpen(true);
                                }}
                                data-testid={`button-edit-tag-${tag.id}`}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setTagToDelete(tag.id);
                                  setDeleteTagOpen(true);
                                }}
                                data-testid={`button-delete-tag-${tag.id}`}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <Tag className="h-12 w-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">Теги ще не створені</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={serverFormOpen} onOpenChange={setServerFormOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingServer ? "Редагувати сервер" : "Додати новий сервер"}
            </DialogTitle>
            <DialogDescription>
              {editingServer
                ? "Онови інформацію про сервер нижче."
                : "Заповни деталі, щоб додати новий сервер Minecraft."}
            </DialogDescription>
          </DialogHeader>
          <ServerForm
            server={editingServer}
            onSuccess={() => setServerFormOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={tagFormOpen} onOpenChange={setTagFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTag ? "Редагувати тег" : "Додати новий тег"}</DialogTitle>
            <DialogDescription>
              {editingTag
                ? "Онови інформацію про тег нижче."
                : "Створи новий тег для категоризації серверів."}
            </DialogDescription>
          </DialogHeader>
          <TagForm tag={editingTag} onSuccess={() => setTagFormOpen(false)} />
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteServerOpen} onOpenChange={setDeleteServerOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Server</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this server? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => serverToDelete && deleteServerMutation.mutate(serverToDelete)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteTagOpen} onOpenChange={setDeleteTagOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Tag</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this tag? This will remove it from all servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => tagToDelete && deleteTagMutation.mutate(tagToDelete)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
