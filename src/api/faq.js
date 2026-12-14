import { upperFirst } from "@mantine/hooks";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showNotification } from "src/notifications/showNotification";
import api, { getActiveWorkspace, workspaceUrl } from ".";

// FAQs of the workspace in the URL — /:slug/faqs.

export const useGetAllFaqsQuery = () => {
  return useQuery({
    queryKey: ["faqs", getActiveWorkspace(), "all"],
    queryFn: () => api.get(workspaceUrl("faqs/all")).then(({ data }) => data),
  });
};

export const useCreateFaqMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) =>
      api.post(workspaceUrl("faqs"), payload).then(({ data }) => data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["faqs"] });
      showNotification({
        title: upperFirst("FAQ successfully created"),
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

export const useUpdateFaqMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...payload }) =>
      api.patch(workspaceUrl(`faqs/${id}`), payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["faqs"] });
      showNotification({
        title: upperFirst("FAQ successfully updated"),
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

export const useDeleteFaqMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => api.delete(workspaceUrl(`faqs/${id}`)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["faqs"] });
      showNotification({
        title: upperFirst("FAQ successfully deleted"),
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
