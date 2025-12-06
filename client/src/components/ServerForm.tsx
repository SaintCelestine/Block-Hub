import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ServerWithTags, ServerTag } from "@shared/schema";

const serverFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  ipAddress: z.string().min(1, "IP address is required").max(255),
  port: z.coerce.number().min(1).max(65535).default(25565),
  description: z.string().max(2000).optional(),
  version: z.string().max(50).optional(),
  maxPlayers: z.coerce.number().min(1).max(10000).default(100),
  currentPlayers: z.coerce.number().min(0).default(0),
  iconUrl: z.string().url().max(500).optional().or(z.literal("")),
  websiteUrl: z.string().url().max(500).optional().or(z.literal("")),
  discordUrl: z.string().url().max(500).optional().or(z.literal("")),
  isOnline: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  tagIds: z.array(z.number()).default([]),
});

type ServerFormValues = z.infer<typeof serverFormSchema>;

interface ServerFormProps {
  server?: ServerWithTags | null;
  onSuccess: () => void;
}

export function ServerForm({ server, onSuccess }: ServerFormProps) {
  const { toast } = useToast();

  const { data: tags } = useQuery<ServerTag[]>({
    queryKey: ["/api/tags"],
  });

  const form = useForm<ServerFormValues>({
    resolver: zodResolver(serverFormSchema),
    defaultValues: {
      name: server?.name || "",
      ipAddress: server?.ipAddress || "",
      port: server?.port || 25565,
      description: server?.description || "",
      version: server?.version || "",
      maxPlayers: server?.maxPlayers || 100,
      currentPlayers: server?.currentPlayers || 0,
      iconUrl: server?.iconUrl || "",
      websiteUrl: server?.websiteUrl || "",
      discordUrl: server?.discordUrl || "",
      isOnline: server?.isOnline ?? true,
      isFeatured: server?.isFeatured ?? false,
      tagIds: server?.tags?.map((t) => t.id) || [],
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: ServerFormValues) => {
      if (server) {
        return apiRequest("PATCH", `/api/servers/${server.id}`, data);
      }
      return apiRequest("POST", "/api/servers", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/servers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: server ? "Server updated" : "Server created",
        description: server
          ? "The server has been updated successfully."
          : "The server has been added to the directory.",
      });
      onSuccess();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save server",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ServerFormValues) => {
    mutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Server Name *</FormLabel>
                <FormControl>
                  <Input placeholder="My Awesome Server" {...field} data-testid="input-server-name" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="version"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Minecraft Version</FormLabel>
                <FormControl>
                  <Input placeholder="1.20.4" {...field} data-testid="input-version" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <FormField
            control={form.control}
            name="ipAddress"
            render={({ field }) => (
              <FormItem className="md:col-span-2">
                <FormLabel>IP Address *</FormLabel>
                <FormControl>
                  <Input placeholder="play.myserver.com" {...field} data-testid="input-ip" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="port"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Port</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="25565" {...field} data-testid="input-port" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Describe your server, its features, and what makes it unique..."
                  className="min-h-[100px]"
                  {...field}
                  data-testid="input-description"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="maxPlayers"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Max Players</FormLabel>
                <FormControl>
                  <Input type="number" {...field} data-testid="input-max-players" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="currentPlayers"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Current Players</FormLabel>
                <FormControl>
                  <Input type="number" {...field} data-testid="input-current-players" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="iconUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Icon URL</FormLabel>
              <FormControl>
                <Input placeholder="https://example.com/icon.png" {...field} data-testid="input-icon-url" />
              </FormControl>
              <FormDescription>URL to a 64x64 server icon image</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="websiteUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Website URL</FormLabel>
                <FormControl>
                  <Input placeholder="https://myserver.com" {...field} data-testid="input-website-url" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="discordUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Discord URL</FormLabel>
                <FormControl>
                  <Input placeholder="https://discord.gg/xxxxx" {...field} data-testid="input-discord-url" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {tags && tags.length > 0 && (
          <FormField
            control={form.control}
            name="tagIds"
            render={() => (
              <FormItem>
                <FormLabel>Categories</FormLabel>
                <div className="flex flex-wrap gap-3 mt-2">
                  {tags.map((tag) => (
                    <FormField
                      key={tag.id}
                      control={form.control}
                      name="tagIds"
                      render={({ field }) => (
                        <FormItem className="flex items-center gap-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value?.includes(tag.id)}
                              onCheckedChange={(checked) => {
                                const current = field.value || [];
                                if (checked) {
                                  field.onChange([...current, tag.id]);
                                } else {
                                  field.onChange(current.filter((id) => id !== tag.id));
                                }
                              }}
                              data-testid={`checkbox-tag-${tag.id}`}
                            />
                          </FormControl>
                          <FormLabel
                            className="font-normal cursor-pointer"
                            style={{ color: tag.color }}
                          >
                            {tag.name}
                          </FormLabel>
                        </FormItem>
                      )}
                    />
                  ))}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <div className="flex gap-6">
          <FormField
            control={form.control}
            name="isOnline"
            render={({ field }) => (
              <FormItem className="flex items-center gap-2">
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    data-testid="switch-online"
                  />
                </FormControl>
                <FormLabel className="!mt-0">Online</FormLabel>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="isFeatured"
            render={({ field }) => (
              <FormItem className="flex items-center gap-2">
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    data-testid="switch-featured"
                  />
                </FormControl>
                <FormLabel className="!mt-0">Featured</FormLabel>
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-3">
          <Button type="submit" disabled={mutation.isPending} data-testid="button-submit-server">
            {mutation.isPending ? "Saving..." : server ? "Update Server" : "Add Server"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
