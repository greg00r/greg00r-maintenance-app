import React from 'react';
import { Badge, Button, HorizontalGroup, LinkButton, Table } from '@grafana/ui';
import { CellProps, Column } from 'react-table';
import { MaintenanceWindow } from '../types/maintenance';

interface Props {
  items: MaintenanceWindow[];
  onEdit: (item: MaintenanceWindow) => void;
  onApprove: (item: MaintenanceWindow) => void;
  onReject: (item: MaintenanceWindow) => void;
  onDelete: (item: MaintenanceWindow) => void;
}

export function MaintenanceList({ items, onEdit, onApprove, onReject, onDelete }: Props) {
  const columns: Array<Column<MaintenanceWindow>> = [
    { Header: 'Serwis', accessor: 'serviceName' },
    { Header: 'Środowisko', accessor: 'environment' },
    { Header: 'Lokalizacja', accessor: 'location' },
    { Header: 'Jira', accessor: 'jiraTicket', Cell: ({ value }: CellProps<MaintenanceWindow, string>) => <LinkButton size="sm" fill="text" href={`https://jira.example.com/browse/${value}`} target="_blank">{value}</LinkButton> },
    { Header: 'Start', accessor: 'startTime', Cell: ({ value }: CellProps<MaintenanceWindow, string>) => new Date(value).toLocaleString() },
    { Header: 'Koniec', accessor: 'endTime', Cell: ({ value }: CellProps<MaintenanceWindow, string>) => new Date(value).toLocaleString() },
    { Header: 'Status', accessor: 'status', Cell: ({ value }: CellProps<MaintenanceWindow, string>) => <Badge text={value} color={value === 'approved' ? 'green' : value === 'rejected' ? 'red' : 'blue'} /> },
    {
      Header: 'Akcje',
      id: 'actions',
      Cell: ({ row }: CellProps<MaintenanceWindow>) => (
        <HorizontalGroup spacing="xs">
          <Button size="sm" icon="edit" variant="secondary" onClick={() => onEdit(row.original)} aria-label="Edytuj" />
          <Button size="sm" icon="check" variant="secondary" disabled={row.original.status === 'approved'} onClick={() => onApprove(row.original)} aria-label="Zatwierdź" />
          <Button size="sm" icon="times" variant="secondary" disabled={row.original.status === 'rejected'} onClick={() => onReject(row.original)} aria-label="Odrzuć" />
          <Button size="sm" icon="trash-alt" variant="destructive" onClick={() => onDelete(row.original)} aria-label="Usuń" />
        </HorizontalGroup>
      ),
    },
  ];
  return <Table columns={columns} data={items} />;
}
