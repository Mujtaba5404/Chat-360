import { upperFirst } from "@mantine/hooks";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showNotification } from "src/notifications/showNotification";
import api, { getActiveWorkspace, workspaceUrl } from ".";

export const useGetAllMembershipsQuery = () => {
  return useQuery({
    queryKey: ["memberships", getActiveWorkspace(), "all"],
    queryFn: () =>
      api.get(workspaceUrl("memberships/all")).then(({ data }) => data),
  });
};

export const useCreateMembershipMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) =>
      api.post(workspaceUrl("memberships"), payload).then(({ data }) => data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["memberships"] });
      showNotification({
        title: upperFirst("member successfully added"),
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

export const useUpdateMembershipMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...payload }) =>
      api.patch(workspaceUrl(`memberships/${id}`), payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["memberships"] });
      showNotification({
        title: upperFirst("member successfully updated"),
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

export const useDeleteMembershipMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => api.delete(workspaceUrl(`memberships/${id}`)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["memberships"] });
      showNotification({
        title: upperFirst("member successfully removed"),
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
