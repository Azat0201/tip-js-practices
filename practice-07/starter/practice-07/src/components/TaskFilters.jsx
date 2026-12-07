export default function TaskFilters({ currentFilter, onFilterChange }) {
  const buttons = [
    { id: 'all', label: 'Все' },
    { id: 'active', label: 'В работе' },
    { id: 'completed', label: 'Завершенные' },
  ];

  return (
    <section aria-label="Фильтры">
      <h2>Фильтры</h2>
      <div className="actions">
        {buttons.map((btn) => {
          const isActive = currentFilter === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => onFilterChange(btn.id)}
              style={{
                backgroundColor: isActive ? '#2563eb' : '#e2e8f0',
                color: isActive ? '#ffffff' : '#1e293b',
                border: 'none',
                borderRadius: '6px',
                fontWeight: isActive ? 'bold' : 'normal',
              }}
            >
              {btn.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
