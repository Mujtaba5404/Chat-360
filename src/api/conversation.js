import { upperFirst } from "@mantine/hooks";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showNotification } from "src/notifications/showNotification";
import api, { getActiveWorkspace, workspaceUrl } from ".";

// Conversations of the workspace in the URL — /:slug/conversations. Visitors start them
// from the widget, agents from the Visitors page; agents assign, prioritise and close
// them here.

export const useGetAllConversationsQuery = (options = {}) => {
  return useQuery({
    queryKey: ["conversations", getActiveWorkspace(), "all"],
    queryFn: () =>
      api.get(workspaceUrl("conversations/all")).then(({ data }) => data),
    ...options,
  });
};

// { website, widget, visitor } ids, all required. The backend doesn't reuse the visitor's
// open conversation, so callers check for one first.
export const useCreateConversationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) =>
      api.post(workspaceUrl("conversations"), payload).then(({ data }) => data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      showNotification({
        title: upperFirst("conversation successfully started"),
        type: "success",
      });
    },
    onError: (error) =>
      showNotification({
        title: upperFirst(error.response?.data?.message || "error"),
        type: "error",
      }),
  });
};

export const useUpdateConversationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...payload }) =>
      api.patch(workspaceUrl(`conversations/${id}`), payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      // Closing or reopening adds a system message to the thread.
      queryClient.invalidateQueries({ queryKey: ["messages"] });
      showNotification({
        title: upperFirst("conversation successfully updated"),
        type: "success",
      });
    },
    onError: (error) =>
      showNotification({
        title: upperFirst(error.response?.data?.message || "error"),
        type: "error",
      }),
  });
};
