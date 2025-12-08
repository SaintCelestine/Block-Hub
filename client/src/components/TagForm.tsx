import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ServerTag } from "@shared/schema";

const tagFormSchema = z.object({
  name: z.string().min(1, "Назва обов'язкова").max(50),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Невірний hex колір"),
});

type TagFormValues = z.infer<typeof tagFormSchema>;

interface TagFormProps {
  tag?: ServerTag | null;
  onSuccess: () => void;
}

const colorPresets = [
  "#22c55e", // Green
  "#3b82f6", // Blue
  "#ef4444", // Red
  "#f59e0b", // Amber
  "#8b5cf6", // Purple
  "#ec4899", // Pink
  "#06b6d4", // Cyan
  "#84cc16", // Lime
];

export function TagForm({ tag, onSuccess }: TagFormProps) {
  const { toast } = useToast();

  const form = useForm<TagFormValues>({
    resolver: zodResolver(tagFormSchema),
    defaultValues: {
      name: tag?.name || "",
      color: tag?.color || "#22c55e",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: TagFormValues) => {
      if (tag) {
        return apiRequest("PATCH", `/api/tags/${tag.id}`, data);
      }
      return apiRequest("POST", "/api/tags", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      queryClient.invalidateQueries({ queryKey: ["/api/servers"] });
      toast({
        title: tag ? "Tag updated" : "Tag created",
        description: tag
          ? "The tag has been updated successfully."
          : "The new tag has been created.",
      });
      onSuccess();
    },
    onError: (error: Error) => {
      toast({
        title: "Помилка",
        description: error.message || "Не вдалося зберегти тег",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: TagFormValues) => {
    mutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Назва тегу *</FormLabel>
              <FormControl>
                <Input placeholder="Виживання" {...field} data-testid="input-tag-name" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="color"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Колір *</FormLabel>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {colorPresets.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`h-8 w-8 rounded-md transition-all ${
                        field.value === color
                          ? "ring-2 ring-offset-2 ring-primary"
                          : ""
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => form.setValue("color", color)}
                      data-testid={`button-color-${color.slice(1)}`}
                    />
                  ))}
                </div>
                <FormControl>
                  <div className="flex items-center gap-3">
                    <div
                      className="h-9 w-9 rounded-md border flex-shrink-0"
                      style={{ backgroundColor: field.value }}
                    />
                    <Input
                      placeholder="#22c55e"
                      {...field}
                      data-testid="input-tag-color"
                    />
                  </div>
                </FormControl>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-3">
          <Button type="submit" disabled={mutation.isPending} data-testid="button-submit-tag">
            {mutation.isPending ? "Збереження..." : tag ? "Оновити тег" : "Створити тег"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
