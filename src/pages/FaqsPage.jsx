import {
  Badge,
  Button,
  Collapse,
  EmptyState,
  Group,
  Highlight,
  Loader,
  SegmentedControl,
  Text,
  UnstyledButton,
} from "@mantine/core";
import {
  IconChevronRight,
  IconHelpCircle,
  IconPencil,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useMemo, useState } from "react";
import {
  useDeleteFaqMutation,
  useGetAllFaqsQuery,
  useUpdateFaqMutation,
} from "../api/faq";
import ConfirmDialog from "../components/ConfirmDialog";
import Page from "../components/Page";
import RowActions from "../components/RowActions";
import SearchInput from "../components/SearchInput";
import TablePagination from "../components/TablePagination";
import FAQ, { sentenceCase, toFaqPayload, toFaqValues } from "../constants/FAQ";
import FaqFormDrawer from "../features/faqs/FaqFormDrawer";
import useFilters from "../hooks/useFilters";
import useTableQuery from "../hooks/useTableQuery";
import formatRelative from "../utils/formatRelative";
import pluralize from "../utils/pluralize";
import classes from "./FaqsPage.module.css";

const SEARCH_FIELDS = ["question", "answer"];
const NO_FAQS = [];

const FaqsPage = () => {
  const { filters, setFilters } = useFilters();
  const { edit: editId } = filters;
  const { data = NO_FAQS, isLoading } = useGetAllFaqsQuery();
  const updateMutation = useUpdateFaqMutation();
  const deleteMutation = useDeleteFaqMutation();
  const [deleting, setDeleting] = useState(null);
  const [expanded, setExpanded] = useState(() => new Set());

  // `status` is flattened so the list can filter on it.
  const faqs = useMemo(
    () =>
      data.map((faq) => ({
        ...faq,
        status: faq.isActive ? "active" : "inactive",
      })),
    [data],
  );
  const table = useTableQuery(faqs, {
    searchFields: SEARCH_FIELDS,
    initialFilters: { status: null },
    initialSort: { key: "createdAt", direction: "desc" },
    pageSize: 10,
  });

  const editing =
    editId && editId !== "new" ? faqs.find((faq) => faq._id === editId) : null;
  const counts = {
    all: faqs.length,
    active: faqs.filter((faq) => faq.isActive).length,
    inactive: faqs.filter((faq) => !faq.isActive).length,
  };
  const query = table.query.trim();

  const toggle = (id) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleActive = (faq) =>
    updateMutation.mutate({
      id: faq._id,
      ...toFaqPayload({ ...toFaqValues(faq), isActive: !faq.isActive }),
    });

  return (
    <Page
      title="FAQs"
      description={
        isLoading
          ? "Answers to the questions visitors ask most"
          : `${pluralize(counts.all, "question")} · ${counts.active} shown to visitors`
      }
      actions={
        <Button
          leftSection={<IconPlus size={14} />}
          onClick={() => setFilters({ edit: "new" })}
        >
          Add FAQ
        </Button>
      }
    >
      <div className={classes.panel}>
        <div className={classes.toolbar}>
          <SearchInput
            value={table.query}
            onChange={table.setQuery}
            placeholder="Search questions and answers"
            w={{ base: "100%", sm: 300 }}
          />
          <SegmentedControl
            size="xs"
            ml={{ sm: "auto" }}
            value={table.filters.status ?? "all"}
            onChange={(value) =>
              table.setFilter("status", value === "all" ? null : value)
            }
            data={FAQ.STATUSES.map((status) => ({
              value: status.value,
              label: `${status.label} · ${counts[status.value]}`,
            }))}
          />
        </div>

        {table.pageItems.length ? (
          <ul className={classes.list}>
            {table.pageItems.map((faq) => {
              const isOpen = expanded.has(faq._id) || Boolean(query);
              return (
                <li
                  key={faq._id}
                  className={classes.item}
                  data-inactive={!faq.isActive || undefined}
                >
                  <div className={classes.row}>
                    <UnstyledButton
                      className={classes.toggle}
                      onClick={() => toggle(faq._id)}
                      aria-expanded={isOpen}
                      aria-controls={`faq-${faq._id}`}
                    >
                      <IconChevronRight
                        size={16}
                        className={classes.chevron}
                        data-open={isOpen || undefined}
                      />
                      <div className={classes.question}>
                        <Group gap="xs" wrap="nowrap" miw={0}>
                          <Highlight
                            highlight={query}
                            size="sm"
                            fw={600}
                            className={classes.questionText}
                          >
                            {sentenceCase(faq.question)}
                          </Highlight>
                          {!faq.isActive && (
                            <Badge variant="default" size="sm">
                              Inactive
                            </Badge>
                          )}
                        </Group>
                        <Text size="xs" c="dimmed" mt={2}>
                          Updated {formatRelative(faq.updatedAt)}
                          {faq.createdBy?.name && (
                            <Text span inherit tt="capitalize">
                              {" "}
                              · by {faq.createdBy.name}
                            </Text>
                          )}
                        </Text>
                      </div>
                    </UnstyledButton>
                    <RowActions
                      items={[
                        {
                          label: "Edit",
                          icon: IconPencil,
                          onClick: () => setFilters({ edit: faq._id }),
                        },
                        {
                          label: faq.isActive ? "Deactivate" : "Activate",
                          icon: faq.isActive ? IconPlayerPause : IconPlayerPlay,
                          onClick: () => toggleActive(faq),
                        },
                        { divider: true },
                        {
                          label: "Delete",
                          icon: IconTrash,
                          color: "red",
                          onClick: () => setDeleting(faq),
                        },
                      ]}
                    />
                  </div>
                  <Collapse expanded={isOpen}>
                    <div id={`faq-${faq._id}`} className={classes.answer}>
                      <Highlight highlight={query} size="sm" c="dimmed">
                        {sentenceCase(faq.answer)}
                      </Highlight>
                    </div>
                  </Collapse>
                </li>
              );
            })}
          </ul>
        ) : isLoading ? (
          <Group justify="center" py="xl">
            <Loader size="sm" />
          </Group>
        ) : (
          <EmptyState
            size="sm"
            withIndicatorBackground
            icon={<IconHelpCircle size={20} />}
            title={table.isFiltered ? "No matching FAQs" : "No FAQs yet"}
            description={
              table.isFiltered
                ? "Try another search or status."
                : "Answer the questions visitors ask most, so they get help before they start a chat."
            }
            className={classes.empty}
          >
            {!table.isFiltered && (
              <Button
                variant="default"
                mt="md"
                leftSection={<IconPlus size={14} />}
                onClick={() => setFilters({ edit: "new" })}
              >
                Add your first FAQ
              </Button>
            )}
          </EmptyState>
        )}

        {table.total > 0 && <TablePagination state={table} />}
      </div>

      {(editId === "new" || editing) && (
        <FaqFormDrawer
          key={editId}
          faq={editing}
          faqs={faqs}
          onClose={() => setFilters({ edit: null })}
        />
      )}

      <ConfirmDialog
        opened={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleteMutation.mutate(deleting._id)}
        title="Delete FAQ"
        message={`“${sentenceCase(deleting?.question)}” will no longer be shown to visitors.`}
        confirmLabel="Delete FAQ"
      />
    </Page>
  );
};

export default FaqsPage;
