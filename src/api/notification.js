import { upperFirst } from "@mantine/hooks";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showNotification } from "src/notifications/showNotification";
import api, { getActiveWorkspace, workspaceUrl } from ".";

// The signed-in user's notifications in the workspace in the URL — /:slug/notifications.
// Each is { _id, type, title, message, readAt, metadata: { conversationId? }, createdAt }.

export const useGetNotificationsQuery = (params = {}, options = {}) => {
  return useQuery({
    queryKey: ["notifications", getActiveWorkspace(), "list", params],
    queryFn: () =>
      api
        .get(workspaceUrl("notifications"), { params })
        .then(({ data }) => data),
    ...options,
  });
};

// A bare number. Postman lists it as PATCH; only GET works.
export const useGetUnreadNotificationsCountQuery = (options = {}) => {
  return useQuery({
    queryKey: ["notifications", getActiveWorkspace(), "unread-count"],
    queryFn: () =>
      api
        .get(workspaceUrl("notifications/unread-count"))
        .then(({ data }) => Number(data) || 0),
    ...options,
  });
};

// No success toasts: the unread dot and the list show the change.
export const useReadNotificationMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => api.patch(workspaceUrl(`notifications/${id}`)),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    onError: (error) =>
      showNotification({
        title: upperFirst(error.response?.data?.message || "error"),
        type: "error",
      }),
  });
};

export const useReadAllNotificationsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.patch(workspaceUrl("notifications/all")),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    onError: (error) =>
      showNotification({
        title: upperFirst(error.response?.data?.message || "error"),
        type: "error",
      }),
  });
};
