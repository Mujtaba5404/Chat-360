import { upperFirst } from "@mantine/hooks";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showNotification } from "src/notifications/showNotification";
import api, { getActiveWorkspace, workspaceUrl } from ".";

// Messages of one conversation — /:slug/messages?conversation=<id>. Agents reply with
// senderType "user"; visitors send theirs through the widget's public routes.

export const useGetAllMessagesQuery = (conversationId, options = {}) => {
  return useQuery({
    queryKey: ["messages", getActiveWorkspace(), conversationId],
    queryFn: () =>
      api
        .get(workspaceUrl("messages/all"), {
          params: { conversation: conversationId },
        })
        .then(({ data }) => data),
    enabled: Boolean(conversationId),
    ...options,
  });
};

export const useCreateMessageMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) =>
      api
        .post(workspaceUrl("messages"), { senderType: "user", ...payload })
        .then(({ data }) => data),
    // No success toast: the reply shows up in the thread.
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["messages"] });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
    onError: (error) =>
      showNotification({
        title: upperFirst(error.response?.data?.message || "error"),
        type: "error",
      }),
  });
};
