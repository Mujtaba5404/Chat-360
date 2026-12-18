import { upperFirst } from "@mantine/hooks";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showNotification } from "src/notifications/showNotification";
import api, { getActiveWorkspace, workspaceUrl } from ".";


export const useGetAllVisitorsQuery = (options = {}) => {
  return useQuery({
    queryKey: ["visitors", getActiveWorkspace(), "all"],
    queryFn: () =>
      api.get(workspaceUrl("visitors/all")).then(({ data }) => data),
    refetchInterval: 5_000,
    ...options,
  });
};

export const useDeleteVisitorMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => api.delete(workspaceUrl(`visitors/${id}`)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visitors"] });
      showNotification({
        title: upperFirst("visitor successfully deleted"),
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
