import React, { useMemo, useState } from 'react';
import { Badge, Button, HorizontalGroup, useStyles2 } from '@grafana/ui';
import { css } from '@emotion/css';
import { MaintenanceWindow } from '../types/maintenance';

interface Props {
  items: MaintenanceWindow[];
  onEdit: (item: MaintenanceWindow) => void;
}

export function MaintenanceCalendar({ items, onEdit }: Props) {
  const styles = useStyles2(getStyles);
  const [cursor, setCursor] = useState(() => new Date());
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const days = useMemo(() => {
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const start = new Date(year, month, 1 - startOffset);
    return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }, [month, year]);
  const itemsByDay = useMemo(() => {
    const map = new Map<string, MaintenanceWindow[]>();
    for (const item of items.filter((candidate) => candidate.status === 'approved')) {
      const key = item.startTime.slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return map;
  }, [items]);
  const shiftMonth = (delta: number) => setCursor(new Date(year, month + delta, 1));
  return (
    <div className={styles.wrap}>
      <HorizontalGroup justify="space-between">
        <Button icon="angle-left" variant="secondary" onClick={() => shiftMonth(-1)} aria-label="Poprzedni miesiąc" />
        <h3>{cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3>
        <Button icon="angle-right" variant="secondary" onClick={() => shiftMonth(1)} aria-label="Następny miesiąc" />
      </HorizontalGroup>
      <div className={styles.grid}>
        {['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nd'].map((day) => <strong key={day}>{day}</strong>)}
        {days.map((day) => {
          const key = day.toISOString().slice(0, 10);
          const dayItems = itemsByDay.get(key) ?? [];
          return (
            <div key={key} className={day.getMonth() === month ? styles.day : styles.mutedDay}>
              <span>{day.getDate()}</span>
              {dayItems.map((item) => (
                <button key={item.id ?? `${item.serviceName}-${item.startTime}`} className={styles.event} onClick={() => onEdit(item)}>
                  <strong>{item.serviceName}</strong>
                  <span>{item.environment} · {item.location}</span>
                  <small>{new Date(item.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(item.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
                  <Badge text={item.jiraTicket} color="blue" />
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const getStyles = () => ({
  wrap: css({ marginTop: 16 }),
  grid: css({ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(7, minmax(120px, 1fr))' }),
  day: css({ border: '1px solid var(--border-weak)', minHeight: 142, padding: 8 }),
  mutedDay: css({ border: '1px solid var(--border-weak)', minHeight: 142, opacity: 0.45, padding: 8 }),
  event: css({ background: 'var(--background-secondary)', border: '1px solid var(--border-weak)', borderRadius: 6, color: 'inherit', cursor: 'pointer', display: 'grid', gap: 2, marginTop: 6, padding: 6, textAlign: 'left', width: '100%' }),
});
