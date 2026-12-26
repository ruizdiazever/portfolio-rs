import { renderComponent, type ColumnDef } from "@tanstack/svelte-table";
import type { Organization } from "$lib/common/getOrgs";
import { DataTableColumnHeader, DataTableNameCell } from "./index.js";
import type { Features } from "./features";
import * as m from "@paraglide/messages.js";

export const columns: ColumnDef<Features, Organization>[] = [
  {
    accessorKey: "name",
    header: ({ column }) =>
      renderComponent(DataTableColumnHeader<Organization, unknown>, {
        column,
        title: m.name(),
      }),
    cell: ({ row }) => {
      let labelValue = row.original.sponsor;

      return renderComponent(DataTableNameCell, {
        labelValue,
        id: "name",
        url: row.original.url,
        value: row.original.name,
      });
    },
  },
  {
    accessorKey: "founded",
    header: ({ column }) =>
      renderComponent(DataTableColumnHeader<Organization, unknown>, {
        column,
        title: m.founded(),
      }),
    cell: ({ row }) => {
      return renderComponent(DataTableNameCell, {
        value: row.original.founded,
      });
    },
    enableSorting: true,
  },
  {
    accessorKey: "industry",
    header: ({ column }) =>
      renderComponent(DataTableColumnHeader<Organization, unknown>, {
        column,
        title: m.industry(),
      }),
    cell: ({ row }) => {
      return renderComponent(DataTableNameCell, {
        value: row.original.industry,
      });
    },
    enableSorting: true,
  },
  {
    accessorKey: "country",
    header: ({ column }) =>
      renderComponent(DataTableColumnHeader<Organization, unknown>, {
        column,
        title: m.country(),
      }),
    cell: ({ row }) => {
      return renderComponent(DataTableNameCell, {
        value: row.original.country,
      });
    },
    enableSorting: true,
  },
];
